import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { supabase } from '@library/supabase';
import { PAGE_SIZE } from '@config/constant';

export async function getNotifications(userId, page = 0) {
  const limit = PAGE_SIZE;
  const { data, error } = await supabase
    .from('notifications')
    .select('*, actor:profiles!notifications_actor_id_fkey(id, username, name, avatar_url)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(page * limit, (page + 1) * limit - 1);
  if (error) throw error;
  return data || [];
}

export async function getUnreadCount(userId) {
  const { count } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  return count || 0;
}

export async function markAsRead(id) {
  await supabase.from('notifications').update({ is_read: true }).eq('id', id);
}

export async function markAllAsRead(userId) {
  await supabase.rpc('mark_all_notifications_read');
}

export async function createNotification({ userId, actorId, type, entityId, entityType }) {
  if (userId === actorId) return;
  const row = {
    user_id: userId,
    actor_id: actorId,
    type,
    entity_id: entityId || null,
    entity_type: entityType || null,
  };
  const { data, error } = await supabase.from('notifications').insert(row).select('id').single();
  // Reading the row back needs migration 009; without it, still create the notification.
  if (error) await supabase.from('notifications').insert(row);

  // Ask the server to push it to the recipient's device. Never blocks or fails the action.
  if (data && data.id) {
    supabase.functions.invoke('send-notification', { body: { notification_id: data.id } }).catch(() => {});
  }
}

export async function registerForPush() {
  if (!Device.isDevice) return null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#10B981',
    });
  }

  // Expo push tokens need an EAS project id; without one push is simply off.
  const projectId = process.env.EXPO_PUBLIC_PROJECT_ID;
  if (!projectId) return null;

  const token = await Notifications.getExpoPushTokenAsync({ projectId });

  return token.data;
}

export function subscribeToNotifications(userId, callback) {
  return supabase
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
      async (payload) => {
        const { data } = await supabase
          .from('notifications')
          .select('*, actor:profiles!notifications_actor_id_fkey(id, username, name, avatar_url)')
          .eq('id', payload.new.id)
          .single();
        if (data) callback(data);
      },
    )
    .subscribe();
}
