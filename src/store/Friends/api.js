import { supabase } from '@library/supabase';

export async function getFriends(userId) {
  const { data, error } = await supabase
    .from('friendships')
    .select('*, friend:profiles!friendships_friend_id_fkey(id, username, name, avatar_url, is_online, last_seen)')
    .eq('user_id', userId);
  if (error) throw error;
  return data || [];
}

export async function getFriendCount(userId) {
  // RLS only shows friendships the viewer is part of, so other users' counts come from a function.
  const { data, error } = await supabase.rpc('get_friend_count', { target_user_id: userId });
  if (error) throw error;
  return data || 0;
}

export async function getFriendRequests(userId) {
  const { data, error } = await supabase
    .from('friend_requests')
    .select('*, sender:profiles!friend_requests_sender_id_fkey(id, username, name, avatar_url), receiver:profiles!friend_requests_receiver_id_fkey(id, username, name, avatar_url)')
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
    .eq('status', 'pending');
  if (error) throw error;
  return data || [];
}

export async function sendFriendRequest(senderId, receiverId) {
  // An answered request between the two users would block a new one (unique sender/receiver pair).
  await supabase
    .from('friend_requests')
    .delete()
    .or(`and(sender_id.eq.${senderId},receiver_id.eq.${receiverId}),and(sender_id.eq.${receiverId},receiver_id.eq.${senderId})`)
    .neq('status', 'pending');

  const { data, error } = await supabase
    .from('friend_requests')
    .insert({ sender_id: senderId, receiver_id: receiverId, status: 'pending' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function acceptFriendRequest(requestId) {
  const { error } = await supabase
    .from('friend_requests')
    .update({ status: 'accepted', updated_at: new Date().toISOString() })
    .eq('id', requestId);
  if (error) throw error;
}

export async function rejectFriendRequest(requestId) {
  // Rejecting removes the request, so the sender can ask again later.
  const { error } = await supabase.from('friend_requests').delete().eq('id', requestId);
  if (error) throw error;
}

export async function unfriend(userId, friendId) {
  const { error } = await supabase
    .from('friendships')
    .delete()
    .or(`and(user_id.eq.${userId},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${userId})`);
  if (error) throw error;
}

export async function checkFriendship(userId, otherUserId) {
  const [{ data: friendship }, { data: requests }] = await Promise.all([
    supabase
      .from('friendships')
      .select('id')
      .eq('user_id', userId)
      .eq('friend_id', otherUserId)
      .maybeSingle(),
    supabase
      .from('friend_requests')
      .select('id, sender_id, status')
      .or(`and(sender_id.eq.${userId},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${userId})`)
      .eq('status', 'pending'),
  ]);

  const pendingRequest = requests && requests[0];
  return {
    isFriend: !!friendship,
    requestSent: !!pendingRequest && pendingRequest.sender_id === userId,
    requestReceived: !!pendingRequest && pendingRequest.sender_id === otherUserId,
    requestId: pendingRequest && pendingRequest.id,
  };
}
