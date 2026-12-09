import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Regular } from '@fonts';
import { wp, hp } from '@utils/utilities';
import CommentItem from '@components/CommentItem';
import * as PostActions from '@store/Posts/actions';
import * as NotifActions from '@store/Notifications/actions';

const Composer = React.memo(function Composer({ onSend, replyName, onCancelReply, posting, bottomInset }) {
  const [text, setText] = useState('');
  const submit = () => {
    const value = text.trim();
    if (!value) return;
    setText('');
    onSend(value);
  };
  return (
    <View style={[styles.composerWrap, { paddingBottom: Math.max(bottomInset, hp(1.2)) }]}>
      {replyName ? (
        <View style={styles.replyBar}>
          <View style={styles.replyAccent} />
          <Text style={styles.replyBarText} numberOfLines={1}>
            Replying to <Text style={styles.replyBarName}>{replyName}</Text>
          </Text>
          <TouchableOpacity onPress={onCancelReply} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Icon name="close" size={wp(4.5)} color={colors.txtSecondary} />
          </TouchableOpacity>
        </View>
      ) : null}
      <View style={styles.composer}>
        <TextInput
          style={styles.composerInput}
          value={text}
          onChangeText={setText}
          placeholder="Add a comment..."
          placeholderTextColor={colors.placeholder}
          multiline
          returnKeyType="send"
          blurOnSubmit
          onSubmitEditing={submit}
        />
        <TouchableOpacity onPress={submit} disabled={posting || !text.trim()}>
          <View style={[styles.sendBtn, (posting || !text.trim()) && styles.sendBtnDisabled]}>
            <Icon name="send" size={wp(4.2)} color={colors.white} />
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
});

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...PostActions, ...NotifActions });

function CommentsSheet({ visible, post, onClose, onCountChange, user, getComments, addComment, deleteComment, createNotification }) {
  const insets = useSafeAreaInsets();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [reply, setReply] = useState(null);
  const [expanded, setExpanded] = useState({});

  const postId = post && post.id;

  const refresh = useCallback(() => {
    if (!postId) return;
    getComments(postId).then((c) => {
      setComments(c);
      if (onCountChange) onCountChange(c.length);
    });
  }, [postId]);

  useEffect(() => {
    if (visible && postId) {
      setLoading(true);
      getComments(postId)
        .then((c) => {
          setComments(c);
          if (onCountChange) onCountChange(c.length);
        })
        .finally(() => setLoading(false));
    }
    if (!visible) {
      setReply(null);
      setExpanded({});
    }
  }, [visible, postId]);

  const submitComment = async (content) => {
    if (!user) return;
    const parentId = reply ? reply.parentId : null;
    setPosting(true);
    try {
      await addComment(postId, user.id, content, parentId);
      if (post && post.user_id !== user.id) {
        createNotification({ userId: post.user_id, actorId: user.id, type: 'comment', entityId: postId, entityType: 'post' });
      }
      if (parentId) setExpanded((prev) => ({ ...prev, [parentId]: true }));
      setReply(null);
      refresh();
    } finally {
      setPosting(false);
    }
  };

  const removeComment = async (commentId) => {
    await deleteComment(commentId);
    refresh();
  };

  const tops = comments.filter((c) => !c.parent_id);
  const repliesOf = {};
  comments.forEach((c) => {
    if (c.parent_id) {
      if (!repliesOf[c.parent_id]) repliesOf[c.parent_id] = [];
      repliesOf[c.parent_id].push(c);
    }
  });

  const toggleReplies = (id) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const renderTop = ({ item }) => {
    const replies = repliesOf[item.id] || [];
    const open = expanded[item.id];
    return (
      <View>
        <CommentItem comment={item} onReply={(parentId, name) => setReply({ parentId, name })} onDelete={removeComment} />
        {replies.length > 0 ? (
          <TouchableOpacity style={styles.repliesToggle} onPress={() => toggleReplies(item.id)} activeOpacity={0.7}>
            <View style={styles.repliesLine} />
            <Text style={styles.repliesToggleText}>
              {open ? 'Hide replies' : `View ${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`}
            </Text>
            <Icon name={open ? 'chevron-up' : 'chevron-down'} size={wp(3.4)} color={colors.primary} />
          </TouchableOpacity>
        ) : null}
        {open
          ? replies.map((r) => (
              <CommentItem
                key={r.id}
                comment={r}
                isReply
                onReply={(parentId, name) => setReply({ parentId, name })}
                onDelete={removeComment}
              />
            ))
          : null}
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetWrap}
        >
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.head}>
              <Text style={styles.title}>Comments</Text>
              <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Icon name="close" size={wp(5.5)} color={colors.txtSecondary} />
              </TouchableOpacity>
            </View>

            {loading ? (
              <ActivityIndicator color={colors.primary} style={{ marginTop: hp(4) }} />
            ) : (
              <FlatList
                data={tops}
                keyExtractor={(item) => item.id}
                renderItem={renderTop}
                ListEmptyComponent={
                  <View style={styles.empty}>
                    <Icon name="chatbubble-ellipses-outline" size={wp(12)} color={colors.txtTertiary} />
                    <Text style={styles.emptyTitle}>No comments yet</Text>
                    <Text style={styles.emptyText}>Be the first to comment</Text>
                  </View>
                }
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              />
            )}

            <Composer
              onSend={submitComment}
              replyName={reply && reply.name}
              onCancelReply={() => setReply(null)}
              posting={posting}
              bottomInset={insets.bottom}
            />
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export default enhancer(CommentsSheet);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  sheetWrap: {
    maxHeight: '88%',
  },
  sheet: {
    height: hp(78),
    backgroundColor: colors.background,
    borderTopLeftRadius: wp(6),
    borderTopRightRadius: wp(6),
    overflow: 'hidden',
  },
  handle: {
    alignSelf: 'center',
    width: wp(11),
    height: hp(0.55),
    borderRadius: wp(1),
    backgroundColor: colors.border,
    marginTop: hp(1.2),
    marginBottom: hp(0.6),
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(5),
    paddingVertical: hp(1.2),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  title: {
    fontWeight: Bold,
    fontSize: wp(4.4),
    color: colors.txtDark,
  },
  list: {
    flexGrow: 1,
    paddingVertical: hp(1),
  },
  repliesToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    paddingLeft: wp(16),
    paddingBottom: hp(1.2),
    marginTop: -hp(0.4),
  },
  repliesLine: {
    width: wp(6),
    height: 1,
    backgroundColor: colors.border,
  },
  repliesToggleText: {
    fontWeight: SemiBold,
    fontSize: wp(3.2),
    color: colors.primary,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(8),
    gap: hp(0.8),
  },
  emptyTitle: {
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.txtDark,
    marginTop: hp(0.5),
  },
  emptyText: {
    fontWeight: Regular,
    fontSize: wp(3.4),
    color: colors.txtSecondary,
  },
  composerWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2.5),
    paddingHorizontal: wp(4),
    paddingTop: hp(1),
  },
  replyAccent: {
    width: 3,
    height: hp(3),
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  replyBarText: {
    flex: 1,
    fontWeight: Regular,
    fontSize: wp(3.3),
    color: colors.txtSecondary,
  },
  replyBarName: {
    fontWeight: Bold,
    color: colors.primary,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    gap: wp(2.5),
  },
  composerInput: {
    flex: 1,
    backgroundColor: colors.input,
    borderRadius: wp(5),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    fontWeight: Regular,
    fontSize: wp(3.7),
    color: colors.txtDark,
    maxHeight: hp(14),
  },
  sendBtn: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});
