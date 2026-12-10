import { supabase } from '../../lib/supabase';
import type { NewRide, Shift } from '../../types/types';
import { endOfDay, startOfDay } from '../../utils/format';

export interface RideFilters {
  shift: Shift | null;
  origin: string;
  destination: string;
  date: Date | null;
}

// Evita que "%" e "_" digitados pelo usuário virem curingas no ilike.
const escapeLike = (text: string) => text.trim().replace(/[%_]/g, (c) => `\\${c}`);

export async function listOpenRides(filters: RideFilters) {
  let query = supabase
    .from('rides')
    .select('*')
    .eq('status', 'awaiting')
    .gt('seats_available', 0)
    .gt('departure_at', new Date().toISOString())
    .order('departure_at', { ascending: true });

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
  return data;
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

export async function cancelRide(rideId: string, userId: string) {
  const { error } = await supabase
    .from('rides')
    .update({ status: 'cancelled' })
    .eq('id', rideId)
    .eq('driver_id', userId);
  if (error) throw error;
}
