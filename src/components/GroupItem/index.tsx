import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from '@expo/vector-icons/Ionicons';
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
    <TouchableOpacity style={styles.item} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.avatarRing}>
        <Avatar uri={group.avatar_url} name={group.name} size={wp(13)} />
      </View>
      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>{group.name}</Text>
          {last ? <Text style={styles.time}>{timeAgo(last.created_at)}</Text> : null}
        </View>
        <View style={styles.metaRow}>
          <Icon name="people" size={wp(3.4)} color={colors.txtTertiary} />
          <Text style={styles.members} numberOfLines={1}>
            {group.member_count || 0} members
          </Text>
          {isAdmin ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Admin</Text>
            </View>
          ) : null}
        </View>
        {preview ? (
          <Text style={styles.preview} numberOfLines={1}>{preview}</Text>
        ) : (
          <Text style={styles.previewMuted} numberOfLines={1}>No messages yet</Text>
        )}
      </View>
      <Icon name="chevron-forward" size={wp(4.4)} color={colors.txtTertiary} style={styles.chevron} />
    </TouchableOpacity>
  );
}

export default GroupItem;

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: wp(4.5),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: wp(3.5),
    gap: wp(3.5),
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 3,
  },
  avatarRing: {
    borderRadius: wp(13),
    borderWidth: 2,
    borderColor: colors.primarySoft,
    padding: 2,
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
    fontSize: wp(4.2),
    color: colors.txtDark,
  },
  time: {
    fontWeight: Regular,
    fontSize: wp(2.9),
    color: colors.txtTertiary,
    marginLeft: wp(2),
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.4),
    marginTop: hp(0.4),
  },
  members: {
    fontWeight: Regular,
    fontSize: wp(3),
    color: colors.txtSecondary,
  },
  preview: {
    fontWeight: Regular,
    fontSize: wp(3.3),
    color: colors.txtSecondary,
    marginTop: hp(0.4),
  },
  previewMuted: {
    fontWeight: Regular,
    fontSize: wp(3.3),
    color: colors.txtTertiary,
    marginTop: hp(0.4),
    fontStyle: 'italic',
  },
  badge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.3),
    borderRadius: wp(2),
    borderWidth: 1,
    borderColor: colors.primary,
    marginLeft: wp(1),
  },
  badgeText: {
    fontWeight: SemiBold,
    fontSize: wp(2.6),
    color: colors.primaryLight,
    letterSpacing: 0.3,
  },
  chevron: {
    marginLeft: wp(0.5),
  },
});
