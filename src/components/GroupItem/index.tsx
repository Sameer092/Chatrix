import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import colors from '@colors';
import { Bold, SemiBold, Regular } from '@fonts';
import { wp, hp, timeAgo } from '@utils/utilities';
import { Avatar } from '@components/common';
import { messageSnippet } from '@utils/messageContent';

function GroupItem({ group, onPress }) {
  const isAdmin = group.my_role === 'admin';
  const last = group.last_message;
  const preview = last ? messageSnippet(last) : null;

  return (
    <TouchableOpacity style={styles.item} onPress={onPress} activeOpacity={0.8}>
      <Avatar uri={group.avatar_url} name={group.name} size={wp(13)} />
      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>{group.name}</Text>
          {last ? <Text style={styles.time}>{timeAgo(last.created_at)}</Text> : null}
        </View>
        <Text style={styles.members} numberOfLines={1}>
          {group.member_count || 0} members
        </Text>
        {preview ? (
          <Text style={styles.preview} numberOfLines={1}>{preview}</Text>
        ) : null}
      </View>
      {isAdmin ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Admin</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

export default GroupItem;

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    padding: wp(3.5),
    gap: wp(3.5),
  },
  info: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    flex: 1,
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.txtDark,
  },
  time: {
    fontWeight: Regular,
    fontSize: wp(2.9),
    color: colors.txtTertiary,
    marginLeft: wp(2),
  },
  members: {
    fontWeight: Regular,
    fontSize: wp(3),
    color: colors.txtSecondary,
    marginTop: 2,
  },
  preview: {
    fontWeight: Regular,
    fontSize: wp(3.3),
    color: colors.txtSecondary,
    marginTop: 2,
  },
  badge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.4),
    borderRadius: wp(2),
    borderWidth: 1,
    borderColor: colors.primary,
  },
  badgeText: {
    fontWeight: SemiBold,
    fontSize: wp(2.7),
    color: colors.primary,
  },
});
