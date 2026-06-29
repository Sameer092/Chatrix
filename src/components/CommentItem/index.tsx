import React from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Regular } from '@fonts';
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
      <Avatar
        uri={author.avatar_url}
        name={author.name || ''}
        size={isReply ? wp(7.5) : wp(9)}
        onPress={openProfile}
      />
      <View style={styles.body}>
        <View style={styles.top}>
          <Text style={styles.author}>{author.name}</Text>
          <Text style={styles.time}>{timeAgo(comment.created_at)}</Text>
        </View>
        <Text style={styles.content}>{comment.content}</Text>
        <TouchableOpacity
          onPress={() => onReply && onReply(comment.parent_id || comment.id, author.name || 'user')}
        >
          <Text style={styles.replyAction}>Reply</Text>
        </TouchableOpacity>
      </View>
      {isOwn ? (
        <TouchableOpacity onPress={confirmDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Icon name="trash-outline" size={wp(4.2)} color={colors.txtSecondary} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default enhancer(CommentItem);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.4),
    backgroundColor: colors.card,
    gap: wp(3)
  },
  reply: {
    paddingLeft: wp(12)
  },
  body: {
    flex: 1
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2)
  },
  author: {
    fontWeight: Bold,
    fontSize: wp(3.5),
    color: colors.txtDark
  },
  time: {
    fontWeight: Regular,
    fontSize: wp(2.9),
    color: colors.txtSecondary
  },
  content: {
    fontWeight: Regular,
    fontSize: wp(3.5),
    lineHeight: hp(2.4),
    color: colors.txtDark,
    marginTop: 3
  },
  replyAction: {
    fontWeight: SemiBold,
    fontSize: wp(3.1),
    color: colors.primary,
    marginTop: hp(0.8)
  }
});
