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

  const { data, error } = await supabase.rpc('search_users', { query: term, page_limit: 20, page_offset: 0 });
  if (error) throw error;

  const blocked = new Set(await getBlockedIds());
  return (data || []).filter((p) => !blocked.has(p.id));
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

// ---------- Blocking and reporting ----------

export async function getBlockedIds() {
  const { data } = await supabase.from('blocked_users').select('blocked_id');
  return (data || []).map((row) => row.blocked_id);
}

export async function getBlockedUsers() {
  const { data, error } = await supabase
    .from('blocked_users')
    .select('blocked_id, created_at, profile:profiles!blocked_users_blocked_id_fkey(id, username, name, avatar_url)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function isBlocked(otherUserId) {
  const { data } = await supabase.from('blocked_users').select('blocked_id').eq('blocked_id', otherUserId).maybeSingle();
  return !!data;
}

export async function blockUser(userId, otherUserId) {
  const { error } = await supabase.from('blocked_users').insert({ blocker_id: userId, blocked_id: otherUserId });
  if (error && error.code !== '23505') throw error;
}

export async function unblockUser(userId, otherUserId) {
  const { error } = await supabase
    .from('blocked_users')
    .delete()
    .eq('blocker_id', userId)
    .eq('blocked_id', otherUserId);
  if (error) throw error;
}

// targetType: 'user' | 'post' | 'comment' | 'message'
export async function reportContent(userId, targetType, targetId, reason) {
  const { error } = await supabase
    .from('reports')
    .insert({ reporter_id: userId, target_type: targetType, target_id: targetId, reason: reason || null });
  // 23505 = already reported by this user, which is fine.
  if (error && error.code !== '23505') throw error;
}
