import { supabase } from '../../lib/supabase';

export async function reserveSeat(rideId: string, passengerId: string) {
  const { data, error } = await supabase.rpc('reserve_seat', { p_ride_id: rideId, p_passenger_id: passengerId });
  if (error) throw error;
  if (!data) throw new Error('Não foi possível reservar. A viagem pode estar lotada, cancelada ou já reservada por você.');
}

export async function cancelBooking(bookingId: string) {
  const { data, error } = await supabase.rpc('cancel_booking', { p_booking_id: bookingId });
  if (error) throw error;
  if (!data) throw new Error('Não foi possível cancelar a reserva.');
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
