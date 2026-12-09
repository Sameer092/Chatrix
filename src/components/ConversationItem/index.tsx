import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import colors from '@colors';
import { Bold, Regular, SemiBold, Medium } from '@fonts';
import { wp, hp, timeAgo, isUserOnline } from '@utils/utilities';
import { messageSnippet } from '@utils/messageContent';
import { Avatar } from '@components/common';

function ConversationItem({ conversation, onPress }) {
  const other = conversation.other_member;
  const lastMsg = conversation.last_message;
  const unread = conversation.unread_count || 0;
  const hasUnread = unread > 0;

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.6}>
      <View style={styles.avatarWrap}>
        <Avatar
          uri={other && other.avatar_url}
          name={(other && other.name) || ''}
          size={wp(14)}
          online={isUserOnline(other && other.is_online, other && other.last_seen)}
        />
      </View>
      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={[styles.name, hasUnread && styles.nameUnread]} numberOfLines={1}>
            {(other && other.name) || 'Unknown'}
          </Text>
          <Text style={[styles.time, hasUnread && styles.timeUnread]}>
            {lastMsg ? timeAgo(lastMsg.created_at) : ''}
          </Text>
        </View>
        <View style={styles.bottomRow}>
          <Text style={[styles.preview, hasUnread && styles.previewUnread]} numberOfLines={1}>
            {lastMsg ? messageSnippet(lastMsg) : 'No messages yet'}
          </Text>
          {hasUnread ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unread > 99 ? '99+' : unread}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default ConversationItem;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: wp(3),
    marginVertical: hp(0.4),
    paddingHorizontal: wp(3),
    paddingVertical: hp(1.5),
    borderRadius: wp(5),
    backgroundColor: colors.surface
  },
  avatarWrap: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3
  },
  info: {
    flex: 1,
    marginLeft: wp(3.5)
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: hp(0.5)
  },
  name: {
    fontWeight: SemiBold,
    fontSize: wp(4.1),
    color: colors.txtDark,
    flex: 1,
    marginRight: wp(2)
  },
  nameUnread: {
    fontWeight: Bold
  },
  time: {
    fontWeight: Medium,
    fontSize: wp(2.9),
    color: colors.txtTertiary
  },
  timeUnread: {
    color: colors.primary,
    fontWeight: SemiBold
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  preview: {
    fontWeight: Regular,
    fontSize: wp(3.4),
    color: colors.txtSecondary,
    flex: 1,
    marginRight: wp(2)
  },
  previewUnread: {
    color: colors.txtDark,
    fontWeight: Medium
  },
  badge: {
    backgroundColor: colors.primary,
    borderRadius: wp(3),
    minWidth: wp(5.5),
    height: wp(5.5),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(1.8),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 3
  },
  badgeText: {
    fontWeight: Bold,
    color: colors.white,
    fontSize: wp(2.8)
  }
});
