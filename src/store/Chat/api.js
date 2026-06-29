import { supabase, removeChannel } from '@library/supabase';

const MESSAGES_LIMIT = 30;

export async function getConversations(userId) {
  const { data, error } = await supabase
    .from('conversations')
    .select(`
      *,
      members:conversation_members(
        user_id,
        last_read_at,
        profile:profiles(id, username, name, avatar_url, is_online, last_seen)
      )
    `)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  if (!data) return [];

  return Promise.all(
    data.map(async (conv) => {
      const members = conv.members || [];
      const otherMember = (members.find((m) => m.user_id !== userId) || {}).profile;
      const myMembership = members.find((m) => m.user_id === userId);
      const lastReadAt = myMembership && myMembership.last_read_at;

      const { data: lastMsgRows } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conv.id)
        .order('created_at', { ascending: false })
        .limit(1);
      const lastMessage = lastMsgRows && lastMsgRows[0];

      let unreadCount = 0;
      if (lastReadAt) {
        const { count } = await supabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('conversation_id', conv.id)
          .neq('sender_id', userId)
          .gt('created_at', lastReadAt);
        unreadCount = count || 0;
      }

      return {
        ...conv,
        other_member: otherMember,
        last_message: lastMessage,
        unread_count: unreadCount,
      };
    })
  );
}

export async function getOrCreateConversation(otherUserId) {
  const { data, error } = await supabase.rpc('get_or_create_conversation', {
    other_user_id: otherUserId,
  });
  if (error) throw error;
  return data;
}

export async function getMessages(conversationId, page = 0) {
  const { data, error } = await supabase
    .from('messages')
    .select(`
      *,
      sender:profiles!messages_sender_id_fkey(id, username, name, avatar_url)
    `)
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .range(page * MESSAGES_LIMIT, (page + 1) * MESSAGES_LIMIT - 1);
  if (error) throw error;
  return (data || []).reverse();
}

export async function sendMessage(params) {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: params.conversationId,
      sender_id: params.senderId,
      content: params.content == null ? null : params.content,
      message_type: params.messageType || 'text',
      file_url: params.fileUrl == null ? null : params.fileUrl,
      file_name: params.fileName == null ? null : params.fileName,
      file_size: params.fileSize == null ? null : params.fileSize,
      duration: params.duration == null ? null : params.duration,
    })
    .select(`*, sender:profiles!messages_sender_id_fkey(id, username, name, avatar_url)`)
    .single();
  if (error) throw error;
  return data;
}

export async function markMessagesRead(conversationId, userId) {
  const { data: messages } = await supabase
    .from('messages')
    .select('id')
    .eq('conversation_id', conversationId)
    .neq('sender_id', userId);

  if (!messages || !messages.length) return;

  const reads = messages.map((m) => ({ message_id: m.id, user_id: userId }));
  await supabase.from('message_reads').upsert(reads, { onConflict: 'message_id,user_id' });

  await supabase
    .from('conversation_members')
    .update({ last_read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);
}

export async function deleteMessage(messageId) {
  const { error } = await supabase
    .from('messages')
    .update({ is_deleted: true, content: null })
    .eq('id', messageId);
  if (error) throw error;
}

export async function editMessage(messageId, content) {
  const { error } = await supabase
    .from('messages')
    .update({ content })
    .eq('id', messageId);
  if (error) throw error;
}

export function subscribeToMessages(conversationId, callback) {
  const name = `messages:${conversationId}`;
  supabase.getChannels().filter((c) => c.topic === `realtime:${name}`).forEach((c) => removeChannel(c));
  const channel = supabase.channel(name);
  channel
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
      async (payload) => {
        const { data } = await supabase
          .from('messages')
          .select(`*, sender:profiles!messages_sender_id_fkey(id, username, name, avatar_url)`)
          .eq('id', payload.new.id)
          .single();
        if (data) callback(data);
      }
    )
    .subscribe();
  return channel;
}

export function subscribeToTyping(conversationId, userId, callbacks) {
  const channel = supabase.channel(`typing:${conversationId}`);
  channel
    .on('broadcast', { event: 'typing_start' }, (payload) => {
      if (payload.payload.user_id !== userId) callbacks.onTypingStart(payload.payload.user_id);
    })
    .on('broadcast', { event: 'typing_stop' }, (payload) => {
      if (payload.payload.user_id !== userId) callbacks.onTypingStop(payload.payload.user_id);
    })
    .subscribe();
  return channel;
}

export async function broadcastTyping(conversationId, userId, isTyping) {
  await supabase.channel(`typing:${conversationId}`).send({
    type: 'broadcast',
    event: isTyping ? 'typing_start' : 'typing_stop',
    payload: { user_id: userId },
  });
}
