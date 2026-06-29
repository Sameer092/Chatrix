import * as api from './api';

const getUserGroups = (userId) => () => api.getUserGroups(userId);
const getGroup = (groupId, userId) => () => api.getGroup(groupId, userId);
const createGroup = (params) => () => api.createGroup(params);
const getGroupMembers = (groupId) => () => api.getGroupMembers(groupId);
const addMember = (groupId, userId) => () => api.addMember(groupId, userId);
const removeMember = (groupId, userId) => () => api.removeMember(groupId, userId);
const leaveGroup = (groupId, userId) => () => api.leaveGroup(groupId, userId);
const updateGroup = (groupId, updates) => () => api.updateGroup(groupId, updates);
const getGroupMessages = (groupId, page) => () => api.getGroupMessages(groupId, page);
const sendGroupMessage = (params) => () => api.sendGroupMessage(params);
const deleteGroupMessage = (id) => () => api.deleteGroupMessage(id);
const editGroupMessage = (id, content) => () => api.editGroupMessage(id, content);

export {
  getUserGroups,
  getGroup,
  createGroup,
  getGroupMembers,
  addMember,
  removeMember,
  leaveGroup,
  updateGroup,
  getGroupMessages,
  sendGroupMessage,
  deleteGroupMessage,
  editGroupMessage,
};
