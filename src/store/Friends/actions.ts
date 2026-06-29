import * as api from './api';

const getFriends = (userId) => () => api.getFriends(userId);
const getFriendCount = (userId) => () => api.getFriendCount(userId);
const getFriendRequests = (userId) => () => api.getFriendRequests(userId);
const sendFriendRequest = (senderId, receiverId) => () => api.sendFriendRequest(senderId, receiverId);
const acceptFriendRequest = (requestId) => () => api.acceptFriendRequest(requestId);
const rejectFriendRequest = (requestId) => () => api.rejectFriendRequest(requestId);
const unfriend = (userId, friendId) => () => api.unfriend(userId, friendId);
const checkFriendship = (userId, otherUserId) => () => api.checkFriendship(userId, otherUserId);

export {
  getFriends,
  getFriendCount,
  getFriendRequests,
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  unfriend,
  checkFriendship,
};
