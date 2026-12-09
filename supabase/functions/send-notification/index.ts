import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Push text is built here from the stored notification, never taken from the
// caller, so a client cannot push arbitrary text to another user.
const MESSAGES: Record<string, string> = {
  like: 'liked your post',
  comment: 'commented on your post',
  friend_request: 'sent you a friend request',
  friend_accepted: 'accepted your friend request',
  message: 'sent you a message',
  group_invite: 'added you to a group',
  group_message: 'sent a message in a group',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status,
  })
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Identify the caller from their JWT.
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    const { data: auth, error: authError } = await admin.auth.getUser(jwt)
    if (authError || !auth?.user) return json({ error: 'Not authenticated' }, 401)

    const { notification_id } = await req.json()
    if (!notification_id) return json({ error: 'notification_id is required' }, 400)

    const { data: notification } = await admin
      .from('notifications')
      .select('id, user_id, actor_id, type, entity_id, entity_type, actor:profiles!notifications_actor_id_fkey(name, username)')
      .eq('id', notification_id)
      .maybeSingle()

    // A caller may only push a notification they created themselves.
    if (!notification || notification.actor_id !== auth.user.id) {
      return json({ error: 'Notification not found' }, 404)
    }

    const { data: target } = await admin
      .from('push_tokens')
      .select('token')
      .eq('user_id', notification.user_id)
      .maybeSingle()

    if (!target?.token) return json({ success: false, reason: 'No push token' })

    const actor = Array.isArray(notification.actor) ? notification.actor[0] : notification.actor
    const actorName = actor?.name || actor?.username || 'Someone'

    const expoResponse = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: target.token,
        sound: 'default',
        title: 'Chatrix',
        body: `${actorName} ${MESSAGES[notification.type] ?? 'sent you a notification'}`,
        data: {
          notification_id: notification.id,
          type: notification.type,
          entity_id: notification.entity_id,
          entity_type: notification.entity_type,
        },
      }),
    })

    return json({ success: true, result: await expoResponse.json() })
  } catch (error) {
    return json({ error: error.message }, 500)
  }
})
