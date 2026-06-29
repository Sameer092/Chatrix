const SHARED_PREFIX = 'CHATRIX_SHARED_POST::';
const REPLY_PREFIX = 'CHATRIX_REPLY::';

export function encodeSharedPost(post) {
  const images = (post.image_urls || []).slice(0, 4);
  return SHARED_PREFIX + JSON.stringify({
    id: post.id,
    content: (post.content || '').slice(0, 280),
    images,
    authorName: post.author ? post.author.name : '',
    authorUsername: post.author ? post.author.username : '',
    authorAvatar: post.author ? post.author.avatar_url : null,
  });
}

export function decodeSharedPost(content) {
  if (!content || content.indexOf(SHARED_PREFIX) !== 0) return null;
  try {
    return JSON.parse(content.slice(SHARED_PREFIX.length));
  } catch (e) {
    return null;
  }
}

export function encodeReply(text, toSender, snippet) {
  return REPLY_PREFIX + JSON.stringify({ text, toSender, snippet });
}

export function decodeReply(content) {
  if (!content || content.indexOf(REPLY_PREFIX) !== 0) return null;
  try {
    return JSON.parse(content.slice(REPLY_PREFIX.length));
  } catch (e) {
    return null;
  }
}

export function messageSnippet(message) {
  if (!message) return '';
  if (message.is_deleted) return 'Message deleted';
  if (message.message_type === 'image') return '📷 Photo';
  if (message.message_type === 'voice') return '🎤 Voice note';
  if (message.message_type === 'file') return `📎 ${message.file_name || 'File'}`;
  if (decodeSharedPost(message.content)) return '🔗 Shared a post';
  const reply = decodeReply(message.content);
  return reply ? reply.text : message.content || '';
}
