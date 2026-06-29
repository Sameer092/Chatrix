import { supabase, removeChannel } from '@library/supabase';

const MESSAGES_LIMIT = 30;

const SENDER_SELECT = '*, sender:profiles!group_messages_sender_id_fkey(id, username, name, avatar_url)';

export async function getUserGroups(userId) {
  const { data, error } = await supabase
    .from('groups')
    .select('*, group_members!inner(user_id, role), member_count:group_members(count)')
    .eq('group_members.user_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((g) => ({
    ...g,
    member_count: g.member_count && g.member_count[0] ? g.member_count[0].count : 0,
    my_role: g.group_members && g.group_members[0] ? g.group_members[0].role : undefined,
  }));
}

export async function getGroup(groupId, userId) {
  const { data, error } = await supabase
    .from('groups')
    .select('*')
    .eq('id', groupId)
    .single();
  if (error) throw error;

  const { count } = await supabase
    .from('group_members')
    .select('*', { count: 'exact', head: true })
    .eq('group_id', groupId);

  const { data: myMembership } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .maybeSingle();

  return {
    ...data,
    member_count: count || 0,
    my_role: myMembership ? myMembership.role : undefined,
  };
}

export async function createGroup({ name, description, avatarUrl, memberIds, createdBy }) {
  const { data: group, error } = await supabase
    .from('groups')
    .insert({
      name,
      description: description || null,
      avatar_url: avatarUrl || null,
      created_by: createdBy,
    })
    .select()
    .single();
  if (error) throw error;

  const members = [createdBy, ...memberIds].map((uid) => ({
    group_id: group.id,
    user_id: uid,
    role: uid === createdBy ? 'admin' : 'member',
  }));
  await supabase.from('group_members').insert(members);
  return group;
}

export async function getGroupMembers(groupId) {
  const { data, error } = await supabase
    .from('group_members')
    .select('*, profile:profiles(id, username, name, avatar_url, is_online, last_seen)')
    .eq('group_id', groupId);
  if (error) throw error;
  return data || [];
}

export async function addMember(groupId, userId) {
  const { error } = await supabase
    .from('group_members')
    .insert({ group_id: groupId, user_id: userId, role: 'member' });
  if (error) throw error;
}

export async function removeMember(groupId, userId) {
  const { error } = await supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function leaveGroup(groupId, userId) {
  return removeMember(groupId, userId);
}

export async function updateGroup(groupId, updates) {
  const { data, error } = await supabase
    .from('groups')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', groupId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getGroupMessages(groupId, page = 0) {
  const { data, error } = await supabase
    .from('group_messages')
    .select(SENDER_SELECT)
    .eq('group_id', groupId)
    .order('created_at', { ascending: false })
    .range(page * MESSAGES_LIMIT, (page + 1) * MESSAGES_LIMIT - 1);
  if (error) throw error;
  return (data || []).reverse();
}

export async function sendGroupMessage({ groupId, senderId, content, messageType, fileUrl, fileName, fileSize, duration }) {
  const { data, error } = await supabase
    .from('group_messages')
    .insert({
      group_id: groupId,
      sender_id: senderId,
      content: content || null,
      message_type: messageType || 'text',
      file_url: fileUrl || null,
      file_name: fileName || null,
      file_size: fileSize || null,
      duration: duration || null,
    })
    .select(SENDER_SELECT)
    .single();
  if (error) throw error;
  await supabase.from('groups').update({ updated_at: new Date().toISOString() }).eq('id', groupId);
  return data;
}

export async function deleteGroupMessage(messageId) {
  const { error } = await supabase
    .from('group_messages')
    .update({ is_deleted: true, content: null })
    .eq('id', messageId);
  if (error) throw error;
}

export async function editGroupMessage(messageId, content) {
  const { error } = await supabase
    .from('group_messages')
    .update({ content })
    .eq('id', messageId);
  if (error) throw error;
}

export function subscribeToGroupMessages(groupId, callback) {
  const name = `group_messages:${groupId}`;
  supabase.getChannels().filter((c) => c.topic === `realtime:${name}`).forEach((c) => removeChannel(c));
  const channel = supabase.channel(name);
  channel
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'group_messages', filter: `group_id=eq.${groupId}` },
      async (payload) => {
        const { data } = await supabase
          .from('group_messages')
          .select(SENDER_SELECT)
          .eq('id', payload.new.id)
          .single();
        if (data) callback(data);
      },
    )
    .subscribe();
  return channel;
}
