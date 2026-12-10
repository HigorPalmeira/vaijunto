import { supabase } from '../../lib/supabase';
import type { NewVehicle } from '../../types/types';

export async function listMyVehicles(userId: string) {
  const { data, error } = await supabase.from('vehicles').select('*').eq('driver_id', userId).order('model');
  if (error) throw error;
  return data;
}

export async function createVehicle(input: NewVehicle) {
  const { data, error } = await supabase.from('vehicles').insert(input).select('*').single();
  if (error) {
    if (error.code === '23505') throw new Error('Essa placa já está cadastrada.');
    throw error;
  }
  return data;
}
