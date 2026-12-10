import { supabase } from '../../lib/supabase';

// Mensagens levantadas pelas funções reserve_seat / cancel_booking (ver migration).
const BOOKING_ERRORS: Record<string, string> = {
  AUTH_REQUIRED: 'Faça login para continuar.',
  RIDE_UNAVAILABLE: 'Esta viagem não está mais disponível (lotada, cancelada ou já saiu).',
  OWN_RIDE: 'Você não pode reservar a sua própria viagem.',
  ALREADY_BOOKED: 'Você já tem uma vaga nesta viagem.',
  BOOKING_NOT_FOUND: 'Reserva não encontrada.',
  NOT_ALLOWED: 'Você não pode cancelar esta reserva.',
};

function friendlyError(message: string) {
  const code = Object.keys(BOOKING_ERRORS).find((c) => message.includes(c));
  return new Error(code ? BOOKING_ERRORS[code] : message);
}

/** Reserva um assento para o usuário logado. Quem reserva é definido no banco (auth.uid()), não pelo app. */
export async function reserveSeat(rideId: string) {
  const { data, error } = await supabase.rpc('reserve_seat', { p_ride_id: rideId });
  if (error) throw friendlyError(error.message);
  if (!data) throw new Error('Não foi possível reservar a vaga.');
}

export async function cancelBooking(bookingId: string) {
  const { data, error } = await supabase.rpc('cancel_booking', { p_booking_id: bookingId });
  if (error) throw friendlyError(error.message);
  if (!data) throw new Error('Esta reserva já estava cancelada.');
}

export async function getMyActiveBooking(rideId: string, userId: string) {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('ride_id', rideId)
    .eq('passenger_id', userId)
    .eq('status', 'reserved')
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listMyBookings(userId: string) {
  const { data, error } = await supabase
    .from('bookings')
    .select('id, status, created_at, ride:rides!bookings_ride_id_fkey(*)')
    .eq('passenger_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function listRidePassengers(rideId: string) {
  const { data, error } = await supabase
    .from('bookings')
    .select('id, passenger:profiles!bookings_passenger_id_fkey(display_name)')
    .eq('ride_id', rideId)
    .eq('status', 'reserved');
  if (error) throw error;
  return data;
}
