-- ============================================
-- PRIVACY, MODERATION AND ACCOUNT DELETION
--
--   1. Chat attachments become private: only the uploader and members of the
--      conversation/group can read them (the app now uses signed URLs).
--   2. Image buckets accept image types only again (HEIC/HEIF included).
--   3. Users can delete their own uploaded files.
--   4. Blocking: a block removes the friendship and stops direct messages
--      and friend requests between the two users.
--   5. Reporting: users can report a user, post, comment or message.
--   6. delete_own_account(): lets a signed-in user delete their account.
--   7. A group moves to the top of the list when anyone sends a message.
--   8. Unfriending clears the old friend request so a new one can be sent.
--   9. The creator of a notification can read it back (needed for push).
--  10. Drops the unused uploaded_files table (only if it is empty).
--
-- Runs in one transaction: if any statement fails, nothing is applied.
-- Run AFTER 001-008. Safe to re-run.
-- ============================================

BEGIN;

-- ============================================
-- 1. PRIVATE CHAT ATTACHMENTS
-- Files live at "{uploaderId}/{conversationId or groupId}/{name}".
-- ============================================
CREATE OR REPLACE FUNCTION public.can_read_message_file(object_name TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  chat_id UUID;
BEGIN
  IF split_part(object_name, '/', 1) = auth.uid()::text THEN
    RETURN true;
  END IF;
  BEGIN
    chat_id := split_part(object_name, '/', 2)::UUID;
  EXCEPTION WHEN others THEN
    RETURN false; -- second folder is not a chat id
  END;
  RETURN public.is_conversation_member(chat_id) OR public.is_group_member(chat_id);
END;
$$;

UPDATE storage.buckets SET public = false WHERE id = 'messages';

DROP POLICY IF EXISTS "Message files accessible to authenticated users" ON storage.objects;
DROP POLICY IF EXISTS "Message files readable by chat members" ON storage.objects;
CREATE POLICY "Message files readable by chat members"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'messages' AND public.can_read_message_file(name));

-- ============================================
-- 2. IMAGE BUCKETS: IMAGE TYPES ONLY
-- 007 removed the allowlist because HEIC and a wrong "image/jpg" type were
-- rejected. The app now always sends a valid image type, so the allowlist
-- returns with HEIC/HEIF added. The messages bucket stays open to any type
-- (documents), but is private as of section 1.
-- ============================================
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']
WHERE id IN ('avatars', 'covers', 'posts', 'groups');

-- ============================================
-- 3. USERS CAN DELETE THEIR OWN FILES
-- ============================================
DROP POLICY IF EXISTS "Users can delete their own files" ON storage.objects;
CREATE POLICY "Users can delete their own files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('avatars', 'covers', 'posts', 'messages')
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- ============================================
-- 4. BLOCKING
-- ============================================
CREATE TABLE IF NOT EXISTS public.blocked_users (
  blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id != blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_blocked_users_blocked_id ON public.blocked_users(blocked_id);

ALTER TABLE public.blocked_users ENABLE ROW LEVEL SECURITY;

-- A user sees only the blocks they made, never who blocked them.
DROP POLICY IF EXISTS "Users can view their own blocks" ON public.blocked_users;
CREATE POLICY "Users can view their own blocks"
  ON public.blocked_users FOR SELECT
  USING (auth.uid() = blocker_id);

DROP POLICY IF EXISTS "Users can block others" ON public.blocked_users;
CREATE POLICY "Users can block others"
  ON public.blocked_users FOR INSERT
  WITH CHECK (auth.uid() = blocker_id);

DROP POLICY IF EXISTS "Users can unblock" ON public.blocked_users;
CREATE POLICY "Users can unblock"
  ON public.blocked_users FOR DELETE
  USING (auth.uid() = blocker_id);

CREATE OR REPLACE FUNCTION public.is_blocked_between(user_a UUID, user_b UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.blocked_users
    WHERE (blocker_id = user_a AND blocked_id = user_b)
       OR (blocker_id = user_b AND blocked_id = user_a)
  );
$$;

CREATE OR REPLACE FUNCTION public.conversation_has_block(conv_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversation_members m1
    JOIN public.conversation_members m2 ON m2.conversation_id = m1.conversation_id
    JOIN public.blocked_users b ON b.blocker_id = m1.user_id AND b.blocked_id = m2.user_id
    WHERE m1.conversation_id = conv_id
  );
$$;

-- Blocking ends the friendship and clears requests in both directions.
CREATE OR REPLACE FUNCTION public.handle_user_blocked()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.friendships
  WHERE (user_id = NEW.blocker_id AND friend_id = NEW.blocked_id)
     OR (user_id = NEW.blocked_id AND friend_id = NEW.blocker_id);

  DELETE FROM public.friend_requests
  WHERE (sender_id = NEW.blocker_id AND receiver_id = NEW.blocked_id)
     OR (sender_id = NEW.blocked_id AND receiver_id = NEW.blocker_id);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_user_blocked ON public.blocked_users;
CREATE TRIGGER on_user_blocked
  AFTER INSERT ON public.blocked_users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_blocked();

-- No direct messages while either side has blocked the other.
DROP POLICY IF EXISTS "Users can send messages in their conversations" ON public.messages;
CREATE POLICY "Users can send messages in their conversations"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND public.is_conversation_member(conversation_id)
    AND NOT public.conversation_has_block(conversation_id)
  );

-- No friend requests either.
DROP POLICY IF EXISTS "Users can send friend requests" ON public.friend_requests;
CREATE POLICY "Users can send friend requests"
  ON public.friend_requests FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND NOT public.is_blocked_between(sender_id, receiver_id)
  );

-- ============================================
-- 5. REPORTING
-- Reports are reviewed from the Supabase dashboard (Table Editor → reports).
-- ============================================
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('user', 'post', 'comment', 'message')),
  target_id UUID NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (reporter_id, target_type, target_id)
);

CREATE INDEX IF NOT EXISTS idx_reports_target ON public.reports(target_type, target_id);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can file reports" ON public.reports;
CREATE POLICY "Users can file reports"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Users can view their own reports" ON public.reports;
CREATE POLICY "Users can view their own reports"
  ON public.reports FOR SELECT
  USING (auth.uid() = reporter_id);

-- ============================================
-- 6. ACCOUNT DELETION
-- Deleting the auth user cascades to the profile and, through it, to posts,
-- comments, likes, messages, friendships, memberships and notifications.
-- Uploaded files are removed by the app before it calls this.
-- ============================================
CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;

REVOKE EXECUTE ON FUNCTION public.delete_own_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;

-- ============================================
-- 7. GROUP LIST ORDER
-- The app bumped groups.updated_at itself, which only works for admins.
-- ============================================
CREATE OR REPLACE FUNCTION public.update_group_on_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.groups SET updated_at = NOW() WHERE id = NEW.group_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_new_group_message ON public.group_messages;
CREATE TRIGGER on_new_group_message
  AFTER INSERT ON public.group_messages
  FOR EACH ROW EXECUTE FUNCTION public.update_group_on_message();

-- ============================================
-- 8. RE-SENDING FRIEND REQUESTS
-- friend_requests has UNIQUE(sender_id, receiver_id), so an old accepted row
-- blocked any new request after an unfriend.
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_friendship_removed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.friend_requests
  WHERE (sender_id = OLD.user_id AND receiver_id = OLD.friend_id)
     OR (sender_id = OLD.friend_id AND receiver_id = OLD.user_id);
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS on_friendship_removed ON public.friendships;
CREATE TRIGGER on_friendship_removed
  AFTER DELETE ON public.friendships
  FOR EACH ROW EXECUTE FUNCTION public.handle_friendship_removed();

-- Clear requests left over from earlier unfriends and rejections.
DELETE FROM public.friend_requests fr
WHERE fr.status = 'rejected'
   OR (
     fr.status = 'accepted'
     AND NOT EXISTS (
       SELECT 1 FROM public.friendships f
       WHERE f.user_id = fr.sender_id AND f.friend_id = fr.receiver_id
     )
   );

-- ============================================
-- 9. PUSH NOTIFICATIONS
-- The app inserts a notification and passes its id to the send-notification
-- function. Reading the id back requires the creator to see their own row.
-- ============================================
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
CREATE POLICY "Users can view their own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id OR auth.uid() = actor_id);

-- ============================================
-- 10. UNUSED TABLE
-- ============================================
DO $$
BEGIN
  IF to_regclass('public.uploaded_files') IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.uploaded_files) THEN
      DROP TABLE public.uploaded_files;
    ELSE
      RAISE NOTICE 'uploaded_files has rows; left in place';
    END IF;
  END IF;
END;
$$;

COMMIT;

SELECT 'Chatrix privacy, moderation and account deletion applied' AS message;
