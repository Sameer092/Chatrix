import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Regular } from '@fonts';
import { wp, hp, timeAgo } from '@utils/utilities';
import { Avatar, EmptyState } from '@components/common';
import * as NotificationActions from '@store/Notifications/actions';

const ICONS = {
  like: 'heart',
  comment: 'chatbubble',
  friend_request: 'person-add',
  friend_accepted: 'people',
  message: 'chatbubbles',
  group_invite: 'people-circle',
  group_message: 'chatbubbles',
};

const TYPE_COLORS = {
  like: '#EF4444',
  comment: '#6C63FF',
  friend_request: '#22C55E',
  friend_accepted: '#22C55E',
  message: '#00D4FF',
  group_invite: '#F59E0B',
  group_message: '#6C63FF',
};

const MESSAGES = {
  like: 'liked your post',
  comment: 'commented on your post',
  friend_request: 'sent you a friend request',
  friend_accepted: 'accepted your friend request',
  message: 'sent you a message',
  group_invite: 'added you to a group',
  group_message: 'sent a message in a group',
};

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...NotificationActions });

function Notifications({ navigation, user, getNotifications, markAsRead, markAllAsRead }) {
  const [items, setItems] = useState([]);

  useFocusEffect(
    useCallback(() => {
      if (user) getNotifications(user.id).then(setItems).catch(() => {});
    }, [user]),
  );

  const onMarkAll = () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    markAllAsRead(user.id);
  };

  const onPress = (item) => {
    if (!item.is_read) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
      markAsRead(item.id);
    }
    if ((item.type === 'like' || item.type === 'comment') && item.entity_id) {
      navigation.navigate('PostDetail', { postId: item.entity_id });
    } else if (item.type === 'friend_request' || item.type === 'friend_accepted') {
      navigation.navigate('Friends');
    } else if (item.actor && item.actor.id) {
      navigation.navigate('UserProfile', { userId: item.actor.id });
    }
  };

  const hasUnread = items.some((n) => !n.is_read);

  const renderItem = ({ item }) => {
    const icon = ICONS[item.type] || 'notifications';
    const color = TYPE_COLORS[item.type] || colors.primary;
    const message = MESSAGES[item.type] || '';
    const actor = item.actor || {};

    return (
      <TouchableOpacity
        style={[styles.row, !item.is_read && styles.unread]}
        activeOpacity={0.7}
        onPress={() => onPress(item)}
      >
        <View style={styles.avatarWrap}>
          <Avatar uri={actor.avatar_url} name={actor.name} size={wp(12)} />
          <View style={[styles.badge, { backgroundColor: color }]}>
            <Icon name={icon} size={wp(2.6)} color={colors.white} />
          </View>
        </View>
        <View style={styles.info}>
          <Text style={styles.text}>
            <Text style={styles.actorName}>{actor.name || 'Someone'}</Text>
            {' '}{message}
          </Text>
          <Text style={styles.time}>{timeAgo(item.created_at)}</Text>
        </View>
        {!item.is_read ? <View style={styles.dot} /> : null}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
        {hasUnread ? (
          <TouchableOpacity onPress={onMarkAll}>
            <Text style={styles.markAll}>Mark all read</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="notifications-outline"
            title="No notifications yet"
            description="When someone likes your post or sends you a message, you'll see it here"
          />
        }
      />
    </SafeAreaView>
  );
}

export default enhancer(Notifications);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(5),
    paddingVertical: hp(1.5)
  },
  title: {
    fontWeight: Bold,
    fontSize: wp(6.5),
    color: colors.txtDark
  },
  markAll: {
    fontWeight: SemiBold,
    fontSize: wp(3.5),
    color: colors.primary
  },
  list: {
    flexGrow: 1,
    paddingBottom: hp(4)
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(5),
    paddingVertical: hp(1.6),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: wp(3.5)
  },
  unread: {
    backgroundColor: colors.surface
  },
  avatarWrap: {
    position: 'relative'
  },
  badge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: wp(5),
    height: wp(5),
    borderRadius: wp(2.5),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.background
  },
  info: {
    flex: 1
  },
  text: {
    fontWeight: Regular,
    fontSize: wp(3.6),
    color: colors.txtDark,
    lineHeight: hp(2.6)
  },
  actorName: {
    fontWeight: Bold
  },
  time: {
    fontWeight: Regular,
    fontSize: wp(3),
    color: colors.txtSecondary,
    marginTop: 3
  },
  dot: {
    width: wp(2.2),
    height: wp(2.2),
    borderRadius: wp(1.1),
    backgroundColor: colors.primary
  }
});
