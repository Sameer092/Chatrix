import * as api from './api';

const getConversations = (userId) => () => api.getConversations(userId);

const getOrCreateConversation = (otherUserId) => () => api.getOrCreateConversation(otherUserId);

const getMessages = (conversationId, page) => () => api.getMessages(conversationId, page);

const sendMessage = (params) => () => api.sendMessage(params);

const markMessagesRead = (conversationId, userId) => () => api.markMessagesRead(conversationId, userId);

const deleteMessage = (messageId) => () => api.deleteMessage(messageId);

const editMessage = (messageId, content) => () => api.editMessage(messageId, content);

export {
  getConversations,
  getOrCreateConversation,
  getMessages,
  sendMessage,
  markMessagesRead,
  deleteMessage,
  editMessage,
};
