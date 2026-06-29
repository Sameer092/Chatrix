import * as api from './api';

const getFeed = (page) => () => api.getFeed(page);
const getUserPosts = (userId, page) => () => api.getUserPosts(userId, page);
const getPost = (postId) => () => api.getPost(postId);
const createPost = (payload, userId) => () => api.createPost(payload, userId);
const updatePost = (postId, updates) => () => api.updatePost(postId, updates);
const deletePost = (postId) => () => api.deletePost(postId);
const likePost = (postId, userId) => () => api.likePost(postId, userId);
const unlikePost = (postId, userId) => () => api.unlikePost(postId, userId);
const checkPostLiked = (postId, userId) => () => api.checkPostLiked(postId, userId);
const getComments = (postId) => () => api.getComments(postId);
const addComment = (postId, userId, content, parentId) => () => api.addComment(postId, userId, content, parentId);
const deleteComment = (commentId) => () => api.deleteComment(commentId);

export {
  getFeed,
  getUserPosts,
  getPost,
  createPost,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
  checkPostLiked,
  getComments,
  addComment,
  deleteComment,
};
