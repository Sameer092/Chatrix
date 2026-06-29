export const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co';
export const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key';

export const PAGE_SIZE = 20;
export const MESSAGES_PAGE_SIZE = 30;

export const BUCKETS = {
  avatars: 'avatars',
  covers: 'covers',
  posts: 'posts',
  messages: 'messages',
  groups: 'groups',
};
