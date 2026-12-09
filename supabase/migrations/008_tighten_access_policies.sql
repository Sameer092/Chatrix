-- ============================================
-- TIGHTEN ACCESS POLICIES
--
-- Closes holes left by 002/005/006 where a signed-in user could act outside
-- their own data:
--   1. join any group (as admin) or any private conversation by inserting
--      their own membership row
--   2. accept their own friend request, or insert a friendship directly
--   3. create notifications posing as another user
--   4. move their own message into another conversation/group by updating
--      its foreign key
--   5. read every user's push token and find private profiles through search
--   6. overwrite any group's avatar image
--
-- Runs in one transaction: if any statement fails, nothing is applied.
-- Run AFTER 001-007. Safe to re-run.
-- ============================================

BEGIN;

-- ============================================
-- 1. MEMBERSHIPS
-- ============================================

-- Conversations and their members are only created by
-- get_or_create_conversation() (SECURITY DEFINER), so clients need no INSERT.
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
DROP POLICY IF EXISTS "Users can add themselves or others to conversations" ON public.conversation_members;

-- Only a group's admins or its creator may add members. The creator rule
-- covers the initial insert when a group is created (no admin row exists yet).
DROP POLICY IF EXISTS "Group admins can add members" ON public.group_members;
CREATE POLICY "Group admins can add members"
  ON public.group_members FOR INSERT
  WITH CHECK (public.is_group_admin(group_id) OR public.is_group_creator(group_id));

-- ============================================
-- 2. FRIEND REQUESTS / FRIENDSHIPS
-- ============================================

-- Friendships are created by the handle_friend_request_accepted() trigger.
DROP POLICY IF EXISTS "Users can create friendships" ON public.friendships;

-- Only the receiver answers a request.
DROP POLICY IF EXISTS "Users can update friend requests they received" ON public.friend_requests;
CREATE POLICY "Users can update friend requests they received"
  ON public.friend_requests FOR UPDATE
  USING (auth.uid() = receiver_id)
  WITH CHECK (auth.uid() = receiver_id);

-- ============================================
-- 3. NOTIFICATIONS
-- ============================================
DROP POLICY IF EXISTS "Anyone can insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can insert notifications as themselves" ON public.notifications;
CREATE POLICY "Users can insert notifications as themselves"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() = actor_id);

-- ============================================
-- 4. COLUMN-LEVEL UPDATE GRANTS
-- Row policies decide WHICH rows a user may update; these grants decide WHICH
-- columns. Without them a user could rewrite ids and foreign keys on rows
-- they own (e.g. point their message at another conversation).
-- ============================================
REVOKE UPDATE ON public.messages FROM anon, authenticated;
GRANT UPDATE (content, is_deleted) ON public.messages TO authenticated;

REVOKE UPDATE ON public.group_messages FROM anon, authenticated;
GRANT UPDATE (content, is_deleted) ON public.group_messages TO authenticated;

REVOKE UPDATE ON public.conversation_members FROM anon, authenticated;
GRANT UPDATE (last_read_at) ON public.conversation_members TO authenticated;

REVOKE UPDATE ON public.friend_requests FROM anon, authenticated;
GRANT UPDATE (status, updated_at) ON public.friend_requests TO authenticated;

REVOKE UPDATE ON public.notifications FROM anon, authenticated;
GRANT UPDATE (is_read) ON public.notifications TO authenticated;

-- ============================================
-- 5. PUSH TOKENS + SEARCH
-- Profiles are readable by everyone, so the push token moves to its own
-- table that only its owner (and the service role) can read.
-- ============================================
CREATE TABLE IF NOT EXISTS public.push_tokens (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own push token" ON public.push_tokens;
CREATE POLICY "Users can view their own push token"
  ON public.push_tokens FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can save their own push token" ON public.push_tokens;
CREATE POLICY "Users can save their own push token"
  ON public.push_tokens FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own push token" ON public.push_tokens;
CREATE POLICY "Users can update their own push token"
  ON public.push_tokens FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own push token" ON public.push_tokens;
CREATE POLICY "Users can delete their own push token"
  ON public.push_tokens FOR DELETE
  USING (auth.uid() = user_id);

-- Carry existing tokens over, then drop the public column.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'push_token'
  ) THEN
    INSERT INTO public.push_tokens (user_id, token)
    SELECT id, push_token FROM public.profiles WHERE push_token IS NOT NULL
    ON CONFLICT (user_id) DO NOTHING;

    ALTER TABLE public.profiles DROP COLUMN push_token;
  END IF;
END;
$$;

-- search_users ran as SECURITY DEFINER, which skipped RLS and returned
-- private profiles. As SECURITY INVOKER the profiles SELECT policy applies.
CREATE OR REPLACE FUNCTION public.search_users(query TEXT, page_limit INTEGER DEFAULT 20, page_offset INTEGER DEFAULT 0)
RETURNS SETOF public.profiles
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public, extensions
AS $$
BEGIN
  RETURN QUERY
  SELECT * FROM public.profiles
  WHERE (
    username ILIKE '%' || query || '%' OR
    name ILIKE '%' || query || '%'
  )
  AND id != auth.uid()
  ORDER BY
    CASE WHEN username ILIKE query || '%' THEN 0 ELSE 1 END,
    similarity(username, query) DESC
  LIMIT page_limit
  OFFSET page_offset;
END;
$$;

-- ============================================
-- 6. GROUP IMAGES
-- Group avatars live at "{groupId}/avatar.ext". Only that group's admins or
-- creator may write there (006 allowed any signed-in user).
-- ============================================
CREATE OR REPLACE FUNCTION public.can_manage_group_image(object_name TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  g_id UUID;
BEGIN
  BEGIN
    g_id := split_part(object_name, '/', 1)::UUID;
  EXCEPTION WHEN others THEN
    RETURN false; -- first folder is not a group id
  END;
  RETURN public.is_group_admin(g_id) OR public.is_group_creator(g_id);
END;
$$;

DROP POLICY IF EXISTS "Users can upload group images" ON storage.objects;
CREATE POLICY "Users can upload group images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'groups' AND public.can_manage_group_image(name));

DROP POLICY IF EXISTS "Users can update group images" ON storage.objects;
CREATE POLICY "Users can update group images"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'groups' AND public.can_manage_group_image(name));

COMMIT;

SELECT 'Chatrix access policies tightened' AS message;
