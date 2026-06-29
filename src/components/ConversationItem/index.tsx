import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import colors from '@colors';
import { Bold, Regular } from '@fonts';
import { wp, hp, timeAgo, isUserOnline } from '@utils/utilities';
import { messageSnippet } from '@utils/messageContent';
import { Avatar } from '@components/common';

function ConversationItem({ conversation, onPress }) {
  const other = conversation.other_member;
  const lastMsg = conversation.last_message;
  const unread = conversation.unread_count || 0;

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <Avatar
        uri={other && other.avatar_url}
        name={(other && other.name) || ''}
        size={wp(13)}
        online={isUserOnline(other && other.is_online, other && other.last_seen)}
      />
      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>
            {(other && other.name) || 'Unknown'}
          </Text>
          <Text style={styles.time}>{lastMsg ? timeAgo(lastMsg.created_at) : ''}</Text>
        </View>
        <View style={styles.bottomRow}>
          <Text style={styles.preview} numberOfLines={1}>
            {lastMsg ? messageSnippet(lastMsg) : 'No messages yet'}
          </Text>
          {unread > 0 ? (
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
    paddingHorizontal: wp(5),
    paddingVertical: hp(1.6),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
  },
  info: {
    flex: 1,
    marginLeft: wp(3.5)
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: hp(0.5)
  },
  name: {
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.txtDark,
    flex: 1,
    marginRight: wp(2)
  },
  time: {
    fontWeight: Regular,
    fontSize: wp(2.9),
    color: colors.txtSecondary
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
  badge: {
    backgroundColor: colors.primary,
    borderRadius: wp(2.5),
    minWidth: wp(5),
    height: wp(5),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(1.5)
  },
  badgeText: {
    fontWeight: Bold,
    color: colors.white,
    fontSize: wp(2.7)
  }
});
