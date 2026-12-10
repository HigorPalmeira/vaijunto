import { supabase } from '../../lib/supabase';
import type { NewRide, Shift } from '../../types/types';
import { endOfDay, startOfDay } from '../../utils/format';

export interface RideFilters {
  shift: Shift | null;
  origin: string;
  destination: string;
  date: Date | null;
}

/** Quantidade de viagens por página na listagem. */
export const RIDES_PAGE_SIZE = 20;

// Evita que "%" e "_" digitados pelo usuário virem curingas no ilike.
const escapeLike = (text: string) => text.trim().replace(/[%_]/g, (c) => `\\${c}`);

/**
 * Lista viagens futuras, abertas e com vagas, já filtradas no banco.
 * `page` começa em 0. Pedimos uma linha a mais que o tamanho da página para saber
 * se existe uma próxima, sem precisar de uma segunda consulta de contagem.
 */
export async function listOpenRides(filters: RideFilters, page = 0) {
  const from = page * RIDES_PAGE_SIZE;

  let query = supabase
    .from('rides')
    .select('*')
    .eq('status', 'awaiting')
    .gt('seats_available', 0)
    .gt('departure_at', new Date().toISOString())
    .order('departure_at', { ascending: true })
    .order('id', { ascending: true }) // desempate estável entre páginas
    .range(from, from + RIDES_PAGE_SIZE);

  if (filters.shift) query = query.eq('shift', filters.shift);
  if (filters.origin.trim()) query = query.ilike('origin_neighborhood', `%${escapeLike(filters.origin)}%`);
  if (filters.destination.trim()) {
    query = query.ilike('destination_neighborhood', `%${escapeLike(filters.destination)}%`);
  }
  if (filters.date) {
    query = query
      .gte('departure_at', startOfDay(filters.date).toISOString())
      .lte('departure_at', endOfDay(filters.date).toISOString());
  }

  const { data, error } = await query;
  if (error) throw error;
  return { rides: data.slice(0, RIDES_PAGE_SIZE), hasMore: data.length > RIDES_PAGE_SIZE };
}

export async function getRide(id: string) {
  const { data, error } = await supabase.from('rides').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function listMyRides(userId: string) {
  const { data, error } = await supabase
    .from('rides')
    .select('*')
    .eq('driver_id', userId)
    .order('departure_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function createRide(input: NewRide) {
  const { data, error } = await supabase.from('rides').insert(input).select('*').single();
  if (error) throw error;
  return data;
}

const RIDE_ERRORS: Record<string, string> = {
  AUTH_REQUIRED: 'Faça login para continuar.',
  RIDE_NOT_FOUND: 'Esta viagem não existe.',
  NOT_ALLOWED: 'Só o motorista pode cancelar a viagem.',
};

/** Cancela a viagem (só o motorista). Feito por RPC: o app não altera `rides` diretamente. */
export async function cancelRide(rideId: string) {
  const { data, error } = await supabase.rpc('cancel_ride', { p_ride_id: rideId });
  if (error) {
    const code = Object.keys(RIDE_ERRORS).find((c) => error.message.includes(c));
    throw new Error(code ? RIDE_ERRORS[code] : error.message);
  }
  if (!data) throw new Error('Esta viagem já estava cancelada ou concluída.');
}
