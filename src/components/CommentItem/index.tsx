import React from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Medium, Regular } from '@fonts';
import { wp, hp, timeAgo } from '@utils/utilities';
import { Avatar } from '@components/common';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, {});

function CommentItem({ comment, isReply, onReply, onDelete, user }) {
  const navigation = useNavigation();
  const author = comment.author || {};
  const isOwn = comment.user_id === (user && user.id);

  const openProfile = () => {
    if (author.id && author.id !== (user && user.id)) {
      navigation.navigate('UserProfile', { userId: author.id });
    }
  };

  const confirmDelete = () =>
    Alert.alert('Delete comment', 'Remove this comment?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete && onDelete(comment.id) },
    ]);

  return (
    <View style={[styles.row, isReply && styles.reply]}>
      {isReply ? <View style={styles.threadLine} /> : null}
      <Avatar
        uri={author.avatar_url}
        name={author.name || ''}
        size={isReply ? wp(7.5) : wp(9)}
        onPress={openProfile}
      />
      <View style={styles.body}>
        <View style={styles.bubble}>
          <View style={styles.top}>
            <Text style={styles.author} numberOfLines={1}>{author.name}</Text>
            {isOwn ? (
              <TouchableOpacity onPress={confirmDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="trash-outline" size={wp(4) } color={colors.txtTertiary} />
              </TouchableOpacity>
            ) : null}
          </View>
          <Text style={styles.content}>{comment.content}</Text>
        </View>
        <View style={styles.footer}>
          <Text style={styles.time}>{timeAgo(comment.created_at)}</Text>
          <TouchableOpacity
            onPress={() => onReply && onReply(comment.parent_id || comment.id, author.name || 'user')}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Text style={styles.replyAction}>Reply</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default enhancer(CommentItem);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.9),
    gap: wp(2.5)
  },
  reply: {
    paddingLeft: wp(11)
  },
  threadLine: {
    position: 'absolute',
    left: wp(7.5),
    top: 0,
    bottom: hp(2),
    width: StyleSheet.hairlineWidth,
    backgroundColor: colors.border
  },
  body: {
    flex: 1
  },
  bubble: {
    backgroundColor: colors.surface,
    borderRadius: wp(3.5),
    borderTopLeftRadius: wp(1.2),
    paddingHorizontal: wp(3.5),
    paddingVertical: hp(1)
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: wp(2)
  },
  author: {
    flex: 1,
    fontWeight: Bold,
    fontSize: wp(3.5),
    color: colors.txtDark
  },
  content: {
    fontWeight: Regular,
    fontSize: wp(3.5),
    lineHeight: hp(2.4),
    color: colors.txtDark,
    marginTop: 3
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(4),
    paddingHorizontal: wp(1.5),
    marginTop: hp(0.6)
  },
  time: {
    fontWeight: Regular,
    fontSize: wp(2.9),
    color: colors.txtTertiary
  },
  replyAction: {
    fontWeight: SemiBold,
    fontSize: wp(3.1),
    color: colors.primary
  }
});
