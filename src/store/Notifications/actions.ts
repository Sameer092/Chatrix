import { setUnreadCount } from '@store/Common/actions';
import * as api from './api';

const getNotifications = (userId, page = 0) => () => api.getNotifications(userId, page);
const getUnreadCount = (userId) => () => api.getUnreadCount(userId);
const markAsRead = (id) => () => api.markAsRead(id);

const markAllAsRead = (userId) => async (dispatch) => {
  await api.markAllAsRead(userId);
  dispatch(setUnreadCount(0));
};

const createNotification = (params) => () => api.createNotification(params);
const registerForPush = () => () => api.registerForPush();

export {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  createNotification,
  registerForPush,
};
