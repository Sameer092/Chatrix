import { supabase } from '@library/supabase';

export async function getProfile(userId) {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId, updates) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function searchUsers(query) {
  const term = (query || '').trim();
  if (!term) return [];

  const rpc = await supabase.rpc('search_users', { query: term, page_limit: 20, page_offset: 0 });
  if (!rpc.error) return rpc.data || [];

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .or(`name.ilike.%${term}%,username.ilike.%${term}%`)
    .limit(20);
  if (error) throw error;
  return data || [];
}

export async function updateOnlineStatus(userId, isOnline) {
  const { error } = await supabase
    .from('profiles')
    .update({ is_online: isOnline, last_seen: new Date().toISOString() })
    .eq('id', userId);
  if (error) throw error;
}

export async function updatePushToken(userId, token) {
  // Tokens live in their own table: profiles are publicly readable, push tokens must not be.
  const { error } = await supabase
    .from('push_tokens')
    .upsert({ user_id: userId, token, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw error;
}
