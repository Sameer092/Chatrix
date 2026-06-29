import * as api from './api';

const getProfile = (userId) => () => api.getProfile(userId);

const updateProfile = (userId, updates) => async (dispatch, getState) => {
  const updated = await api.updateProfile(userId, updates);
  const current = getState().Auth.auth.get('user');
  if (current && current.id === userId) {
    dispatch({ type: 'UPDATE_USER', payload: updated });
  }
  return updated;
};

const searchUsers = (query) => () => api.searchUsers(query);

const updateOnlineStatus = (userId, isOnline) => () => api.updateOnlineStatus(userId, isOnline);

const updatePushToken = (userId, token) => () => api.updatePushToken(userId, token);

export { getProfile, updateProfile, searchUsers, updateOnlineStatus, updatePushToken };
