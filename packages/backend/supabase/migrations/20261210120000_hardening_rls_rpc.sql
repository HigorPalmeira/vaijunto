-- =============================================================================
-- vaijunto — migration 20261210120000: schema, constraints, índices, RLS e RPCs
-- =============================================================================
-- O que esta migration faz (nesta ordem):
--   1. Garante enums e tabelas do app (não altera tabelas que já existem).
--   2. Adiciona constraints e índices que protegem as regras de negócio.
--   3. Cria o trigger que gera perfil + contato após o cadastro no Supabase Auth.
--   4. Liga a RLS e RECRIA TODAS as políticas das 5 tabelas (as antigas são removidas).
--   5. Recria reserve_seat / cancel_booking e cria cancel_ride, sempre usando auth.uid().
--
-- ATENÇÃO ANTES DE RODAR
--   * Rode primeiro em um projeto Supabase de DESENVOLVIMENTO.
--   * Políticas existentes nas tabelas profiles, profile_contacts, vehicles, rides e
--     bookings são APAGADAS e substituídas pelas daqui (políticas antigas "permissivas"
--     somariam com as novas e anulariam a proteção).
--   * reserve_seat(uuid, uuid) (a versão que recebe o id do passageiro) é REMOVIDA:
--     ela permitia reservar em nome de outra pessoa. O app novo chama reserve_seat(uuid).
--   * As constraints CHECK entram como NOT VALID: valem para linhas novas/alteradas e não
--     quebram a migration por causa de dados antigos de teste. Depois de conferir os dados:
--         alter table public.rides validate constraint rides_seats_total_positive;  -- etc.
--   * O índice único parcial de reservas ativas falha se já houver duas reservas ativas
--     do mesmo passageiro na mesma viagem (corrija/cancele a duplicada e rode de novo).
--   * Depois de aplicar, regenere os tipos: npx supabase gen types typescript --linked
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Enums e tabelas (idênticos aos tipos gerados em apps/mobile/src/types)
-- -----------------------------------------------------------------------------
do $$ begin
  create type public.ride_shifts as enum ('06h', '14h', '22h');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ride_status as enum ('awaiting', 'cancelled', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_status as enum ('reserved', 'cancelled');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Contato separado do perfil: o telefone NÃO faz parte dos dados públicos.
create table if not exists public.profile_contacts (
  user_id         uuid primary key references public.profiles (id) on delete cascade,
  whatsapp_phone  text not null,
  updated_at      timestamptz not null default now()
);

create table if not exists public.vehicles (
  id                  uuid primary key default gen_random_uuid(),
  driver_id           uuid not null references public.profiles (id) on delete cascade,
  brand               text not null,
  model               text not null,
  color               text not null,
  fabrication_year    integer not null,
  license_plate       text not null,
  passenger_capacity  integer not null
);

create table if not exists public.rides (
  id                        uuid primary key default gen_random_uuid(),
  driver_id                 uuid not null references public.profiles (id) on delete cascade,
  vehicle_id                uuid not null references public.vehicles (id),
  vehicle_description       text not null,
  origin_city               text not null,
  origin_neighborhood       text not null,
  origin_point              text not null,
  destination_city          text not null,
  destination_neighborhood  text not null,
  destination_point         text not null,
  departure_at              timestamptz not null,
  shift                     public.ride_shifts not null,
  seats_total               integer not null,
  seats_available           integer not null,
  suggested_contribution    numeric(8, 2) not null,
  status                    public.ride_status not null default 'awaiting',
  created_at                timestamptz not null default now()
);

create table if not exists public.bookings (
  id            uuid primary key default gen_random_uuid(),
  ride_id       uuid not null references public.rides (id) on delete cascade,
  passenger_id  uuid not null references public.profiles (id) on delete cascade,
  status        public.booking_status not null default 'reserved',
  created_at    timestamptz not null default now(),
  cancelled_at  timestamptz
);

-- -----------------------------------------------------------------------------
-- 2. Constraints e índices
-- -----------------------------------------------------------------------------
-- Helper temporário (some ao fim da sessão): cria um CHECK só se o nome ainda não existe.
create or replace function pg_temp.add_check(p_table regclass, p_name text, p_expr text)
returns void language plpgsql as $$
begin
  if not exists (select 1 from pg_constraint where conrelid = p_table and conname = p_name) then
    execute format('alter table %s add constraint %I check (%s) not valid', p_table, p_name, p_expr);
  end if;
end $$;

select pg_temp.add_check('public.profiles', 'profiles_display_name_len',
  'char_length(btrim(display_name)) between 2 and 80');

select pg_temp.add_check('public.profile_contacts', 'profile_contacts_phone_digits',
  $$whatsapp_phone ~ '^[0-9]{10,13}$'$$);

select pg_temp.add_check('public.vehicles', 'vehicles_capacity_range', 'passenger_capacity between 1 and 7');
select pg_temp.add_check('public.vehicles', 'vehicles_year_range', 'fabrication_year between 1980 and 2100');
select pg_temp.add_check('public.vehicles', 'vehicles_plate_format',
  $$license_plate ~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$'$$);

select pg_temp.add_check('public.rides', 'rides_seats_total_positive', 'seats_total > 0');
select pg_temp.add_check('public.rides', 'rides_seats_available_range', 'seats_available >= 0 and seats_available <= seats_total');
select pg_temp.add_check('public.rides', 'rides_contribution_non_negative', 'suggested_contribution >= 0');
select pg_temp.add_check('public.rides', 'rides_places_not_blank',
  $$char_length(btrim(origin_neighborhood)) >= 2 and char_length(btrim(destination_neighborhood)) >= 2
    and char_length(btrim(origin_point)) >= 3 and char_length(btrim(destination_point)) >= 3$$);

select pg_temp.add_check('public.bookings', 'bookings_cancelled_at_consistent',
  $$(status = 'cancelled') = (cancelled_at is not null)$$);

-- Placa única (o app já trata o erro 23505 com a mensagem "Essa placa já está cadastrada").
create unique index if not exists vehicles_license_plate_uniq on public.vehicles (license_plate);

-- Um passageiro só pode ter UMA reserva ativa por viagem (cancelada não conta).
create unique index if not exists bookings_one_active_per_passenger
  on public.bookings (ride_id, passenger_id) where status = 'reserved';

-- Índices de apoio às consultas do app.
create index if not exists vehicles_driver_idx   on public.vehicles (driver_id);
create index if not exists rides_driver_idx      on public.rides (driver_id, departure_at desc);
create index if not exists rides_open_idx        on public.rides (departure_at) where status = 'awaiting';
create index if not exists rides_open_shift_idx  on public.rides (shift, departure_at) where status = 'awaiting';
create index if not exists bookings_passenger_idx on public.bookings (passenger_id, created_at desc);
create index if not exists bookings_ride_idx     on public.bookings (ride_id) where status = 'reserved';

-- Os filtros por bairro usam ILIKE '%texto%': índice trigram acelera esse padrão.
create extension if not exists pg_trgm with schema extensions;
create index if not exists rides_origin_trgm_idx
  on public.rides using gin (origin_neighborhood extensions.gin_trgm_ops);
create index if not exists rides_destination_trgm_idx
  on public.rides using gin (destination_neighborhood extensions.gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- 3. Perfil e contato criados automaticamente após o cadastro
-- -----------------------------------------------------------------------------
-- O app envia display_name e whatsapp_phone em options.data do signUp (raw_user_meta_data).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name  text := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  v_phone text := regexp_replace(coalesce(new.raw_user_meta_data ->> 'whatsapp_phone', ''), '\D', '', 'g');
begin
  if char_length(v_name) < 2 then
    v_name := btrim(split_part(coalesce(new.email, ''), '@', 1));
  end if;
  if char_length(v_name) < 2 then
    v_name := 'Usuário';
  end if;

  insert into public.profiles (id, display_name)
  values (new.id, left(v_name, 80))
  on conflict (id) do nothing;

  -- Telefone inválido não pode impedir o cadastro: o usuário completa depois no perfil.
  if v_phone ~ '^[0-9]{10,13}$' then
    insert into public.profile_contacts (user_id, whatsapp_phone)
    values (new.id, v_phone)
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 4. RLS
-- -----------------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.profile_contacts enable row level security;
alter table public.vehicles         enable row level security;
alter table public.rides            enable row level security;
alter table public.bookings         enable row level security;

-- Remove TODAS as políticas atuais dessas tabelas (nomes desconhecidos) antes de recriar.
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'profile_contacts', 'vehicles', 'rides', 'bookings')
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- Privilégios mínimos: escrita em rides/bookings só pelas regras abaixo e pelas RPCs.
revoke all on public.profiles, public.profile_contacts, public.vehicles, public.rides, public.bookings from anon;
revoke all on public.profiles, public.profile_contacts, public.vehicles, public.rides, public.bookings from authenticated;
grant select, insert, update on public.profiles, public.profile_contacts, public.vehicles to authenticated;
grant select, insert on public.rides to authenticated;   -- cancelar viagem: RPC cancel_ride
grant select on public.bookings to authenticated;        -- reservar/cancelar: RPCs

-- Funções auxiliares SECURITY DEFINER (evitam recursão de RLS entre rides e bookings).
drop function if exists public.is_ride_driver(uuid, uuid);
drop function if exists public.is_ride_passenger(uuid, uuid);
drop function if exists public.can_view_profile(uuid);
drop function if exists public.can_view_contact(uuid);

create function public.is_ride_driver(p_ride_id uuid, p_user_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.rides r where r.id = p_ride_id and r.driver_id = p_user_id);
$$;

-- "passageiro" = tem ou teve reserva (inclui cancelada, para continuar vendo o histórico).
create function public.is_ride_passenger(p_ride_id uuid, p_user_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.bookings b where b.ride_id = p_ride_id and b.passenger_id = p_user_id);
$$;

-- Perfil visível: o próprio; motorista de viagem aberta ou da qual participo; passageiro da minha viagem.
create function public.can_view_profile(p_user_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select p_user_id = auth.uid()
    or exists (
      select 1 from public.rides r
      where r.driver_id = p_user_id
        and ((r.status = 'awaiting' and r.departure_at > now())
             or exists (select 1 from public.bookings b where b.ride_id = r.id and b.passenger_id = auth.uid()))
    )
    or exists (
      select 1 from public.bookings b join public.rides r on r.id = b.ride_id
      where b.passenger_id = p_user_id and r.driver_id = auth.uid()
    );
$$;

-- Telefone do motorista: só para quem tem reserva ATIVA em alguma viagem dele.
create function public.can_view_contact(p_owner_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.bookings b join public.rides r on r.id = b.ride_id
    where r.driver_id = p_owner_id and b.passenger_id = auth.uid() and b.status = 'reserved'
  );
$$;

revoke all on function public.is_ride_driver(uuid, uuid), public.is_ride_passenger(uuid, uuid),
  public.can_view_profile(uuid), public.can_view_contact(uuid) from public, anon;
grant execute on function public.is_ride_driver(uuid, uuid), public.is_ride_passenger(uuid, uuid),
  public.can_view_profile(uuid), public.can_view_contact(uuid) to authenticated;

-- profiles
create policy profiles_select on public.profiles
  for select to authenticated using (public.can_view_profile(id));
create policy profiles_insert_self on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy profiles_update_self on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- profile_contacts
create policy contacts_select on public.profile_contacts
  for select to authenticated using (user_id = auth.uid() or public.can_view_contact(user_id));
create policy contacts_insert_self on public.profile_contacts
  for insert to authenticated with check (user_id = auth.uid());
create policy contacts_update_self on public.profile_contacts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- vehicles (placa e dados do veículo: só o dono; a viagem guarda vehicle_description)
create policy vehicles_select_owner on public.vehicles
  for select to authenticated using (driver_id = auth.uid());
create policy vehicles_insert_owner on public.vehicles
  for insert to authenticated with check (driver_id = auth.uid());
create policy vehicles_update_owner on public.vehicles
  for update to authenticated using (driver_id = auth.uid()) with check (driver_id = auth.uid());

-- rides
create policy rides_select on public.rides
  for select to authenticated using (
    driver_id = auth.uid()
    or (status = 'awaiting' and departure_at > now())
    or public.is_ride_passenger(id, auth.uid())
  );
-- Ao publicar: sou o motorista, a viagem está aberta, no futuro, com todas as vagas livres,
-- e o veículo é meu e comporta as vagas oferecidas.
create policy rides_insert_driver on public.rides
  for insert to authenticated with check (
    driver_id = auth.uid()
    and status = 'awaiting'
    and departure_at > now()
    and seats_available = seats_total
    and exists (
      select 1 from public.vehicles v
      where v.id = vehicle_id and v.driver_id = auth.uid() and v.passenger_capacity >= seats_total
    )
  );

-- bookings (somente leitura direta; escrita pelas RPCs)
create policy bookings_select on public.bookings
  for select to authenticated using (
    passenger_id = auth.uid() or public.is_ride_driver(ride_id, auth.uid())
  );

-- -----------------------------------------------------------------------------
-- 5. RPCs transacionais (identidade sempre vem de auth.uid())
-- -----------------------------------------------------------------------------
-- Ordem de travas: sempre a viagem (rides) primeiro e depois a reserva (bookings);
-- assim reservar e cancelar ao mesmo tempo não geram deadlock.
drop function if exists public.reserve_seat(uuid, uuid);
drop function if exists public.reserve_seat(uuid);
drop function if exists public.cancel_booking(uuid);
drop function if exists public.cancel_ride(uuid);

create function public.reserve_seat(p_ride_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user    uuid := auth.uid();
  v_ride    public.rides%rowtype;
  v_booking public.bookings%rowtype;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  -- Trava a viagem: reservas simultâneas pela última vaga ficam em fila.
  select * into v_ride from public.rides where id = p_ride_id for update;

  if not found then
    raise exception 'RIDE_UNAVAILABLE';
  end if;
  if v_ride.driver_id = v_user then
    raise exception 'OWN_RIDE';
  end if;
  if v_ride.status <> 'awaiting' or v_ride.departure_at <= now() or v_ride.seats_available <= 0 then
    raise exception 'RIDE_UNAVAILABLE';
  end if;

  select * into v_booking
  from public.bookings
  where ride_id = p_ride_id and passenger_id = v_user
  order by created_at desc
  limit 1
  for update;

  if found and v_booking.status = 'reserved' then
    raise exception 'ALREADY_BOOKED';
  end if;

  if found then
    -- Reserva cancelada antes: reativa (mantém o histórico em uma única linha).
    update public.bookings
    set status = 'reserved', cancelled_at = null, created_at = now()
    where id = v_booking.id;
  else
    insert into public.bookings (ride_id, passenger_id, status)
    values (p_ride_id, v_user, 'reserved');
  end if;

  update public.rides set seats_available = seats_available - 1 where id = p_ride_id;
  return true;
end;
$$;

create function public.cancel_booking(p_booking_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user    uuid := auth.uid();
  v_ride_id uuid;
  v_booking public.bookings%rowtype;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select ride_id into v_ride_id from public.bookings where id = p_booking_id and passenger_id = v_user;
  if not found then
    raise exception 'BOOKING_NOT_FOUND';   -- não revela se a reserva existe para outra pessoa
  end if;

  perform 1 from public.rides where id = v_ride_id for update;                      -- 1º a viagem
  select * into v_booking from public.bookings where id = p_booking_id for update;  -- 2º a reserva

  -- Chamada repetida: não faz nada e NÃO devolve a vaga outra vez.
  if v_booking.status = 'cancelled' then
    return false;
  end if;

  update public.bookings set status = 'cancelled', cancelled_at = now() where id = p_booking_id;
  update public.rides
  set seats_available = least(seats_available + 1, seats_total)
  where id = v_ride_id;
  return true;
end;
$$;

-- Cancelar a viagem: só o motorista. Reservas existentes continuam registradas.
create function public.cancel_ride(p_ride_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_ride public.rides%rowtype;
begin
  if v_user is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into v_ride from public.rides where id = p_ride_id for update;
  if not found then
    raise exception 'RIDE_NOT_FOUND';
  end if;
  if v_ride.driver_id <> v_user then
    raise exception 'NOT_ALLOWED';
  end if;
  if v_ride.status <> 'awaiting' then
    return false;
  end if;

  update public.rides set status = 'cancelled' where id = p_ride_id;
  return true;
end;
$$;

revoke all on function public.reserve_seat(uuid), public.cancel_booking(uuid), public.cancel_ride(uuid) from public, anon;
grant execute on function public.reserve_seat(uuid), public.cancel_booking(uuid), public.cancel_ride(uuid) to authenticated;

commit;
