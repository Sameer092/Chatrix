import * as FileSystem from 'expo-file-system';
import { supabase } from '@library/supabase';
import { SUPABASE_URL, SUPABASE_ANON_KEY, BUCKETS } from '@config/constant';

function imageMimeFromUri(uri) {
  const ext = (uri.split('.').pop() || 'jpg').split('?')[0].toLowerCase();
  const map = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    heic: 'image/heic',
    heif: 'image/heif',
  };
  return { ext, mime: map[ext] || 'image/jpeg' };
}

export async function uploadFile(bucket, path, uri, contentType) {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) throw new Error('File not found');

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session && sessionData.session.access_token;
  if (!token) throw new Error('Not authenticated');

  const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${bucket}/${encodeURI(path)}`;
  const response = await FileSystem.uploadAsync(uploadUrl, uri, {
    httpMethod: 'POST',
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': contentType,
      'x-upsert': 'true',
      'cache-control': '3600',
    },
  });
  if (response.status !== 200 && response.status !== 201) {
    throw new Error(`Upload failed (${response.status})`);
  }
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

// The messages bucket is private. Messages store the object's public-style URL;
// this turns it into a short-lived signed URL the current user is allowed to read.
const MESSAGES_MARKER = `/storage/v1/object/public/${BUCKETS.messages}/`;
const SIGNED_TTL = 60 * 60;
const signedCache = new Map();

export async function resolveMessageFileUrl(fileUrl) {
  if (!fileUrl) return null;
  const at = fileUrl.indexOf(MESSAGES_MARKER);
  if (at === -1) return fileUrl;

  const path = decodeURI(fileUrl.slice(at + MESSAGES_MARKER.length).split('?')[0]);
  const cached = signedCache.get(path);
  if (cached && cached.expiresAt > Date.now()) return cached.url;

  const { data, error } = await supabase.storage.from(BUCKETS.messages).createSignedUrl(path, SIGNED_TTL);
  if (error || !data) throw error || new Error('Could not load file');
  // Reuse the link until shortly before it expires.
  signedCache.set(path, { url: data.signedUrl, expiresAt: Date.now() + (SIGNED_TTL - 300) * 1000 });
  return data.signedUrl;
}

// Removes every file the user uploaded. Used when an account is deleted.
export async function deleteAllUserFiles(userId) {
  const removeFolder = async (bucket, folder) => {
    const { data } = await supabase.storage.from(bucket).list(folder, { limit: 1000 });
    const entries = data || [];
    const files = entries.filter((e) => e.id).map((e) => `${folder}/${e.name}`);
    const subfolders = entries.filter((e) => !e.id).map((e) => `${folder}/${e.name}`);
    if (files.length) await supabase.storage.from(bucket).remove(files);
    for (const sub of subfolders) await removeFolder(bucket, sub);
  };
  for (const bucket of [BUCKETS.avatars, BUCKETS.covers, BUCKETS.posts, BUCKETS.messages]) {
    try {
      await removeFolder(bucket, userId);
    } catch (e) {
      // Best effort: a leftover file must not stop the account from being deleted.
    }
  }
}

export async function uploadAvatar(userId, uri) {
  const { ext, mime } = imageMimeFromUri(uri);
  return uploadFile(BUCKETS.avatars, `${userId}/avatar.${ext}`, uri, mime);
}

export async function uploadCover(userId, uri) {
  const { ext, mime } = imageMimeFromUri(uri);
  return uploadFile(BUCKETS.covers, `${userId}/cover.${ext}`, uri, mime);
}

export async function uploadPostImage(userId, postId, uri, index) {
  const { ext, mime } = imageMimeFromUri(uri);
  return uploadFile(BUCKETS.posts, `${userId}/${postId}_${index}.${ext}`, uri, mime);
}

export async function uploadGroupAvatar(groupId, uri) {
  const { ext, mime } = imageMimeFromUri(uri);
  return uploadFile(BUCKETS.groups, `${groupId}/avatar.${ext}`, uri, mime);
}

export async function uploadMessageFile(userId, conversationId, uri, type, fileName) {
  const name = fileName || `${Date.now()}.${(uri.split('.').pop() || 'dat').split('?')[0]}`;
  const path = `${userId}/${conversationId}/${name}`;
  const contentType =
    type === 'image' ? imageMimeFromUri(uri).mime : type === 'voice' ? 'audio/mpeg' : 'application/octet-stream';
  const url = await uploadFile(BUCKETS.messages, path, uri, contentType);
  const info = await FileSystem.getInfoAsync(uri);
  return { url, name, size: info.size || 0 };
}
