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
  const { error } = await supabase.from('profiles').update({ push_token: token }).eq('id', userId);
  if (error) throw error;
}
