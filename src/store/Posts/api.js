import { supabase } from '@library/supabase';
import { getBlockedIds } from '@store/Users/api';

const LIMIT = 10;
export const FEED_PAGE_SIZE = LIMIT;

export async function getFeed(page = 0) {
  // Posts from blocked users are excluded in the query so pages stay full.
  const blocked = await getBlockedIds();
  let query = supabase
    .from('posts')
    .select(`*, author:profiles!posts_user_id_fkey(id, username, name, avatar_url, is_online, last_seen)`);
  if (blocked.length) query = query.not('user_id', 'in', `(${blocked.join(',')})`);
  const { data, error } = await query
    .order('created_at', { ascending: false })
    .range(page * LIMIT, (page + 1) * LIMIT - 1);
  if (error) throw error;

  const userId = (await supabase.auth.getUser()).data.user && (await supabase.auth.getUser()).data.user.id;
  if (!userId || !data) return data || [];

  const postIds = data.map((p) => p.id);
  const { data: likes } = await supabase
    .from('post_likes')
    .select('post_id')
    .eq('user_id', userId)
    .in('post_id', postIds);

  const likedSet = new Set((likes || []).map((l) => l.post_id));
  return data.map((p) => ({ ...p, is_liked: likedSet.has(p.id) }));
}

export async function getUserPosts(userId, page = 0) {
  const { data, error } = await supabase
    .from('posts')
    .select(`*, author:profiles!posts_user_id_fkey(id, username, name, avatar_url, is_online, last_seen)`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(page * LIMIT, (page + 1) * LIMIT - 1);
  if (error) throw error;
  return data || [];
}

export async function getPost(postId) {
  const { data, error } = await supabase
    .from('posts')
    .select(`*, author:profiles!posts_user_id_fkey(id, username, name, avatar_url, is_online, last_seen)`)
    .eq('id', postId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createPost({ content, image_urls }, userId) {
  const { data, error } = await supabase
    .from('posts')
    .insert({ user_id: userId, content, image_urls: image_urls || [] })
    .select(`*, author:profiles!posts_user_id_fkey(id, username, name, avatar_url, is_online, last_seen)`)
    .single();
  if (error) throw error;
  return data;
}

export async function updatePost(postId, updates) {
  const { data, error } = await supabase
    .from('posts')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', postId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deletePost(postId) {
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) throw error;
}

export async function likePost(postId, userId) {
  const { error } = await supabase
    .from('post_likes')
    .insert({ post_id: postId, user_id: userId });
  if (error && error.code !== '23505') throw error;
}

export async function unlikePost(postId, userId) {
  const { error } = await supabase
    .from('post_likes')
    .delete()
    .eq('post_id', postId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function checkPostLiked(postId, userId) {
  const { data } = await supabase
    .from('post_likes')
    .select('id')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .maybeSingle();
  return !!data;
}

export async function getComments(postId) {
  const { data, error } = await supabase
    .from('comments')
    .select(`*, author:profiles!comments_user_id_fkey(id, username, name, avatar_url)`)
    .eq('post_id', postId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  const blocked = new Set(await getBlockedIds());
  return (data || []).filter((c) => !blocked.has(c.user_id));
}

export async function addComment(postId, userId, content, parentId) {
  const { data, error } = await supabase
    .from('comments')
    .insert({ post_id: postId, user_id: userId, content, parent_id: parentId || null })
    .select(`*, author:profiles!comments_user_id_fkey(id, username, name, avatar_url)`)
    .single();
  if (error) throw error;
  return data;
}

export async function deleteComment(commentId) {
  const { error } = await supabase.from('comments').delete().eq('id', commentId);
  if (error) throw error;
}
