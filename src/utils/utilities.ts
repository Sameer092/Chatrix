import { Dimensions } from 'react-native';
import {
  heightPercentageToDP,
  widthPercentageToDP,
} from 'react-native-responsive-screen';

const isTablet = () => {
  const { width, height } = Dimensions.get('window');
  const shorter = Math.min(width, height);
  const aspectRatio = Math.max(width, height) / shorter;
  return shorter >= 600 && aspectRatio < 1.6;
};

export const wp = (width) => {
  return isTablet() ? heightPercentageToDP(width * 0.46) : widthPercentageToDP(width);
};

export const hp = (height) => {
  return heightPercentageToDP(height);
};

export const trunc = (text, length) => {
  if (!text) return '';
  return text.length > length ? `${text.slice(0, length)}...` : text;
};

export const getInitials = (name) => {
  if (!name) return '?';
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

export const avatarColor = (name) => {
  const palette = ['#6C63FF', '#FF6584', '#00D4FF', '#22C55E', '#F59E0B', '#EF4444'];
  const index = (name || '?').charCodeAt(0) % palette.length;
  return palette[index];
};

export const timeAgo = (dateString) => {
  if (!dateString) return '';
  const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (seconds < 60) return 'now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d`;
  if (seconds < 2592000) return `${Math.floor(seconds / 604800)}w`;
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export const formatTime = (dateString) => {
  return new Date(dateString).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

export const formatDuration = (seconds) => {
  const m = Math.floor((seconds || 0) / 60);
  const s = Math.floor((seconds || 0) % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

export const formatFileSize = (bytes) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
};

export const isUserOnline = (isOnline, lastSeen) => {
  if (!isOnline) return false;
  if (!lastSeen) return true;
  return (Date.now() - new Date(lastSeen).getTime()) / 1000 < 90;
};

export const presenceText = (isOnline, lastSeen) => {
  if (isUserOnline(isOnline, lastSeen)) return 'Online';
  if (lastSeen) return `Last seen ${timeAgo(lastSeen)}`;
  return 'Offline';
};
