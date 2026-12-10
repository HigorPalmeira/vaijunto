import type { User } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';

export async function getProfile(userId: string) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getContact(userId: string) {
  const { data, error } = await supabase.from('profile_contacts').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveProfile(userId: string, displayName: string, whatsapp: string) {
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ display_name: displayName.trim(), updated_at: new Date().toISOString() })
    .eq('id', userId);
  if (profileError) throw profileError;

  const { error: contactError } = await supabase
    .from('profile_contacts')
    .upsert({ user_id: userId, whatsapp_phone: whatsapp, updated_at: new Date().toISOString() });
  if (contactError) throw contactError;
}

/**
 * Garante que o usuário autenticado tenha linha em `profiles` e `profile_contacts`.
 * Usa os dados guardados no cadastro (user_metadata), o que também cobre o caso
 * em que o Supabase exige confirmação de e-mail antes de criar a sessão.
 */
export async function ensureProfile(user: User) {
  const meta = (user.user_metadata ?? {}) as { display_name?: string; whatsapp_phone?: string };

  const existing = await getProfile(user.id);
  if (!existing) {
    const fallbackName = user.email?.split('@')[0] ?? 'Usuário';
    const { error } = await supabase
      .from('profiles')
      .insert({ id: user.id, display_name: meta.display_name?.trim() || fallbackName });
    if (error) throw error;
  }

  if (meta.whatsapp_phone) {
    const contact = await getContact(user.id);
    if (!contact) {
      const { error } = await supabase
        .from('profile_contacts')
        .insert({ user_id: user.id, whatsapp_phone: meta.whatsapp_phone });
      if (error) throw error;
    }
  }
}
