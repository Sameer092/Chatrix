import {
  encodeSharedPost,
  decodeSharedPost,
  encodeReply,
  decodeReply,
} from '../messageContent';

describe('shared posts', () => {
  const post = {
    id: 'post-1',
    content: 'Hello world',
    image_urls: ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg', 'e.jpg'],
    author: { name: 'Alice', username: 'alice', avatar_url: 'avatar.jpg' },
  };

  it('round-trips a post through encode and decode', () => {
    const decoded = decodeSharedPost(encodeSharedPost(post));
    expect(decoded.id).toBe('post-1');
    expect(decoded.content).toBe('Hello world');
    expect(decoded.authorName).toBe('Alice');
    expect(decoded.authorUsername).toBe('alice');
  });

  it('keeps at most four images', () => {
    expect(decodeSharedPost(encodeSharedPost(post)).images).toHaveLength(4);
  });

  it('truncates long content to 280 characters', () => {
    const long = { ...post, content: 'x'.repeat(500) };
    expect(decodeSharedPost(encodeSharedPost(long)).content).toHaveLength(280);
  });

  it('handles a post without author or images', () => {
    const decoded = decodeSharedPost(encodeSharedPost({ id: 'p', content: null }));
    expect(decoded.images).toEqual([]);
    expect(decoded.authorName).toBe('');
  });

  it('returns null for ordinary text, empty input and corrupt payloads', () => {
    expect(decodeSharedPost('just a message')).toBeNull();
    expect(decodeSharedPost(null)).toBeNull();
    expect(decodeSharedPost('CHATRIX_SHARED_POST::{not json')).toBeNull();
  });
});

describe('replies', () => {
  it('round-trips a reply', () => {
    expect(decodeReply(encodeReply('Sure!', 'Bob', 'Are you coming?'))).toEqual({
      text: 'Sure!',
      toSender: 'Bob',
      snippet: 'Are you coming?',
    });
  });

  it('returns null for ordinary text and corrupt payloads', () => {
    expect(decodeReply('hello')).toBeNull();
    expect(decodeReply('')).toBeNull();
    expect(decodeReply('CHATRIX_REPLY::{oops')).toBeNull();
  });

  it('does not confuse a reply with a shared post', () => {
    expect(decodeSharedPost(encodeReply('a', 'b', 'c'))).toBeNull();
  });
});
