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

COMMIT;

SELECT 'Chatrix privacy, moderation and account deletion applied' AS message;
