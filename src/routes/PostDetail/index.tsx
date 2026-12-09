import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Modal,
  Alert,
  Share,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import { Image } from 'expo-image';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Medium, Regular, ExtraBold } from '@fonts';
import { wp, hp, timeAgo } from '@utils/utilities';
import { Header, Avatar, ListLoader } from '@components/common';
import CommentItem from '@components/CommentItem';
import * as PostActions from '@store/Posts/actions';
import * as NotifActions from '@store/Notifications/actions';

function Carousel({ images }) {
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState(0);

  if (images.length === 1) {
    return <Image source={{ uri: images[0] }} style={styles.singleImage} contentFit="cover" cachePolicy="memory-disk" />;
  }

  return (
    <View style={styles.carousel} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <ScrollView
          horizontal
          pagingEnabled
          disableIntervalMomentum
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {images.map((uri, i) => (
            <Image
              key={i}
              source={{ uri }}
              style={[styles.carouselImage, { width }]}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ))}
        </ScrollView>
      ) : null}
      <View style={styles.counter}>
        <Text style={styles.counterText}>{index + 1}/{images.length}</Text>
      </View>
      <View style={styles.dots}>
        {images.map((_, i) => (
          <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const Composer = React.memo(function Composer({ onSend, replyName, onCancelReply, posting }) {
  const [text, setText] = useState('');
  const insets = useSafeAreaInsets();
  const submit = () => {
    const value = text.trim();
    if (!value) return;
    setText('');
    onSend(value);
  };
  return (
    <View style={[styles.composerWrap, { paddingBottom: Math.max(insets.bottom, hp(1.2)) }]}>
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

function PostDetail({
  navigation,
  route,
  user,
  getPost,
  getComments,
  checkPostLiked,
  likePost,
  unlikePost,
  addComment,
  deleteComment,
  updatePost,
  deletePost,
  createNotification,
}) {
  const { postId } = route.params;
  const [post, setPost] = useState(null);
  const [missing, setMissing] = useState(false);
  const [comments, setComments] = useState([]);
  const [liked, setLiked] = useState(false);
  const [posting, setPosting] = useState(false);
  const [reply, setReply] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState('');
  const [expanded, setExpanded] = useState({});
  const carouselKey = useRef(0);

  const load = useCallback(() => {
    getPost(postId).then((p) => {
      if (!p) setMissing(true);
      else setPost(p);
    }).catch(() => setMissing(true));
    getComments(postId).then(setComments);
    if (user) checkPostLiked(postId, user.id).then(setLiked);
  }, [postId, user]);

  useFocusEffect(load);

  const toggleLike = async () => {
    if (!user || !post) return;
    const next = !liked;
    setLiked(next);
    setPost({ ...post, likes_count: post.likes_count + (next ? 1 : -1) });
    try {
      if (next) {
        await likePost(postId, user.id);
        if (post.user_id !== user.id) {
          createNotification({ userId: post.user_id, actorId: user.id, type: 'like', entityId: postId, entityType: 'post' });
        }
      } else {
        await unlikePost(postId, user.id);
      }
    } catch (e) {
      setLiked(!next);
    }
  };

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
      getComments(postId).then(setComments);
      getPost(postId).then((p) => p && setPost(p));
    } finally {
      setPosting(false);
    }
  };

  const removeComment = async (commentId) => {
    await deleteComment(commentId);
    getComments(postId).then(setComments);
    getPost(postId).then((p) => p && setPost(p));
  };

  const shareExternal = () => {
    Share.share({ message: post && post.content ? post.content : 'Check out this post on Chatrix' });
  };

  const openMenu = () => {
    const own = post && user && post.user_id === user.id;
    if (own) {
      Alert.alert('Post options', undefined, [
        { text: 'Edit post', onPress: () => { setEditText(post.content || ''); setEditing(true); } },
        { text: 'Share to friends', onPress: () => navigation.navigate('SharePost', { post }) },
        {
          text: 'Delete post',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Delete Post', 'This cannot be undone.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: async () => { await deletePost(postId); navigation.goBack(); } },
            ]),
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } else {
      Alert.alert('Post options', undefined, [
        { text: 'Share to friends', onPress: () => navigation.navigate('SharePost', { post }) },
        { text: 'Share via...', onPress: shareExternal },
        { text: 'Report', onPress: () => Alert.alert('Reported', 'Thanks, we will review this post.') },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const saveEdit = async () => {
    await updatePost(postId, { content: editText.trim() });
    setEditing(false);
    getPost(postId).then((p) => p && setPost(p));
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

  if (missing) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Header title="Post" onBack={() => navigation.goBack()} />
        <View style={styles.missing}>
          <Icon name="alert-circle-outline" size={wp(14)} color={colors.txtSecondary} />
          <Text style={styles.missingTitle}>Post unavailable</Text>
          <Text style={styles.missingText}>This post may have been deleted by its author.</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!post) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Header title="Post" onBack={() => navigation.goBack()} />
        <ListLoader />
      </SafeAreaView>
    );
  }

  const author = post.author || {};

  const renderHeader = () => (
    <View style={styles.postCard}>
      <TouchableOpacity
        style={styles.authorRow}
        onPress={() => author.id && author.id !== (user && user.id) && navigation.navigate('UserProfile', { userId: author.id })}
      >
        <Avatar uri={author.avatar_url} name={author.name || ''} size={wp(11)} />
        <View style={styles.authorInfo}>
          <Text style={styles.authorName}>{author.name}</Text>
          <Text style={styles.username}>@{author.username}{post ? ` · ${timeAgo(post.created_at)}` : ''}</Text>
        </View>
      </TouchableOpacity>

      {post && post.content ? <Text style={styles.content}>{post.content}</Text> : null}

      {post && post.image_urls && post.image_urls.length > 0 ? <Carousel key={carouselKey.current} images={post.image_urls} /> : null}

      <View style={styles.metaRow}>
        <TouchableOpacity style={[styles.metaItem, liked && styles.metaItemLiked]} onPress={toggleLike} activeOpacity={0.7}>
          <Icon name={liked ? 'heart' : 'heart-outline'} size={wp(5)} color={liked ? colors.danger : colors.txtSecondary} />
          <Text style={[styles.metaText, liked && { color: colors.danger }]}>{post ? post.likes_count : 0}</Text>
        </TouchableOpacity>
        <View style={styles.metaItem}>
          <Icon name="chatbubble-outline" size={wp(4.6)} color={colors.primary} />
          <Text style={styles.metaText}>{post ? post.comments_count : 0}</Text>
        </View>
      </View>

      <View style={styles.commentsHeadingRow}>
        <Text style={styles.commentsHeading}>Comments</Text>
        <View style={styles.commentsBadge}>
          <Text style={styles.commentsBadgeText}>{post ? post.comments_count : 0}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Header
          title="Post"
          onBack={() => navigation.goBack()}
          right={
            <TouchableOpacity onPress={openMenu}>
              <Icon name="ellipsis-horizontal" size={wp(5.5)} color={colors.txtDark} />
            </TouchableOpacity>
          }
        />
        <FlatList
          data={tops}
          keyExtractor={(item) => item.id}
          renderItem={renderTop}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={<Text style={styles.empty}>No comments yet. Be the first!</Text>}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
        <Composer onSend={submitComment} replyName={reply && reply.name} onCancelReply={() => setReply(null)} posting={posting} />
      </KeyboardAvoidingView>

      <Modal visible={editing} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditing(false)}>
        <View style={styles.editSheet}>
          <Header
            title="Edit Post"
            onBack={() => setEditing(false)}
            right={
              <TouchableOpacity onPress={saveEdit}>
                <Text style={styles.saveText}>Save</Text>
              </TouchableOpacity>
            }
          />
          <TextInput
            style={styles.editInput}
            value={editText}
            onChangeText={setEditText}
            placeholder="What's on your mind?"
            placeholderTextColor={colors.placeholder}
            multiline
            autoFocus
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default enhancer(PostDetail);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  list: {
    paddingBottom: hp(2),
  },
  postCard: {
    backgroundColor: colors.card,
    margin: wp(4),
    marginBottom: hp(1),
    padding: wp(4),
    borderRadius: wp(4.5),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  authorInfo: {
    marginLeft: wp(3),
    flex: 1,
  },
  authorName: {
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.txtDark,
    letterSpacing: -0.2,
  },
  username: {
    fontWeight: Regular,
    fontSize: wp(3),
    color: colors.txtSecondary,
    marginTop: 2,
  },
  content: {
    fontWeight: Regular,
    fontSize: wp(4),
    lineHeight: hp(3),
    color: colors.txtDark,
    marginTop: hp(1.6),
  },
  singleImage: {
    width: '100%',
    height: hp(34),
    borderRadius: wp(3.5),
    marginTop: hp(1.6),
  },
  carousel: {
    marginTop: hp(1.6),
    borderRadius: wp(3.5),
    overflow: 'hidden',
  },
  carouselImage: {
    height: hp(36),
  },
  counter: {
    position: 'absolute',
    top: hp(1.2),
    right: wp(3),
    backgroundColor: colors.overlay,
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.3),
    borderRadius: wp(3),
  },
  counterText: {
    color: colors.white,
    fontSize: wp(2.8),
    fontWeight: Bold,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: wp(1.5),
    marginTop: hp(1),
  },
  dot: {
    width: wp(1.6),
    height: wp(1.6),
    borderRadius: wp(0.8),
    backgroundColor: colors.dark500,
  },
  dotActive: {
    backgroundColor: colors.primary,
    width: wp(4.5),
  },
  metaRow: {
    flexDirection: 'row',
    gap: wp(3),
    paddingTop: hp(1.6),
    marginTop: hp(1.6),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.8),
    paddingHorizontal: wp(3.5),
    paddingVertical: hp(0.9),
    borderRadius: wp(5),
    backgroundColor: colors.surface,
  },
  metaItemLiked: {
    backgroundColor: colors.dangerSoft,
  },
  metaText: {
    fontWeight: SemiBold,
    fontSize: wp(3.6),
    color: colors.txtSecondary,
  },
  commentsHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginTop: hp(2.4),
  },
  commentsHeading: {
    fontWeight: ExtraBold,
    fontSize: wp(4.4),
    color: colors.txtDark,
    letterSpacing: -0.3,
  },
  commentsBadge: {
    minWidth: wp(6),
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.2),
    borderRadius: wp(3),
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentsBadgeText: {
    fontWeight: Bold,
    fontSize: wp(3),
    color: colors.primary,
  },
  empty: {
    textAlign: 'center',
    fontWeight: Regular,
    fontSize: wp(3.5),
    color: colors.txtSecondary,
    marginTop: hp(3),
    paddingHorizontal: wp(8),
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
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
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
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: wp(10),
    gap: hp(1),
  },
  missingTitle: {
    fontWeight: Bold,
    fontSize: wp(5),
    color: colors.txtDark,
    marginTop: hp(1),
  },
  missingText: {
    fontWeight: Regular,
    fontSize: wp(3.6),
    color: colors.txtSecondary,
    textAlign: 'center',
  },
  editSheet: {
    flex: 1,
    backgroundColor: colors.background,
  },
  saveText: {
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.primary,
  },
  editInput: {
    fontWeight: Regular,
    fontSize: wp(4.4),
    color: colors.txtDark,
    padding: wp(5),
    textAlignVertical: 'top',
    minHeight: hp(18),
  },
});
