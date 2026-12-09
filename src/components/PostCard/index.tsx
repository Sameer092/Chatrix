import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Medium, Regular, ExtraBold } from '@fonts';
import { wp, hp, timeAgo, isUserOnline } from '@utils/utilities';
import { Avatar } from '@components/common';
import { showMessage } from 'react-native-flash-message';
import CommentsSheet from '@components/CommentsSheet';
import * as UserActions from '@store/Users/actions';
import { promptReportReason, confirmBlock } from '@utils/moderation';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...UserActions });

function PostCard({ post, onLike, onDelete, onBlock, user, reportContent, blockUser }) {
  const navigation = useNavigation();
  const author = post.author || {};
  const images = post.image_urls || [];
  const isOwn = author.id === (user && user.id) || post.user_id === (user && user.id);
  const [showComments, setShowComments] = useState(false);
  const [commentCount, setCommentCount] = useState(post.comments_count || 0);

  const openDetail = () => navigation.navigate('PostDetail', { postId: post.id });

  const openProfile = () => {
    if (!isOwn && author.id) navigation.navigate('UserProfile', { userId: author.id });
  };

  const openImage = (index) =>
    navigation.navigate('ImageViewer', { uri: images[index], uris: images, index });

  const openShare = () => navigation.navigate('SharePost', { post });

  const reportPost = () =>
    promptReportReason('Report post', async (reason) => {
      try {
        await reportContent(user.id, 'post', post.id, reason);
        showMessage({ message: 'Thanks, we will review this post', type: 'success' });
      } catch (e) {
        showMessage({ message: 'Could not send the report', type: 'danger' });
      }
    });

  const blockAuthor = () =>
    confirmBlock(author.name, async () => {
      try {
        await blockUser(user.id, post.user_id);
        showMessage({ message: 'User blocked', type: 'success' });
        if (onBlock) onBlock(post.user_id);
      } catch (e) {
        showMessage({ message: 'Could not block this user', type: 'danger' });
      }
    });

  const openMenu = () => {
    if (isOwn) {
      Alert.alert('Post options', undefined, [
        { text: 'Share to friends', onPress: openShare },
        {
          text: 'Delete Post',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Delete Post', 'This cannot be undone. Delete this post?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => onDelete && onDelete(post.id) },
            ]),
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } else {
      Alert.alert('Post options', undefined, [
        { text: 'Share to friends', onPress: openShare },
        {
          text: 'Report or block',
          onPress: () =>
            Alert.alert('Report or block', undefined, [
              { text: 'Report post', onPress: reportPost },
              { text: 'Block user', style: 'destructive', onPress: blockAuthor },
              { text: 'Cancel', style: 'cancel' },
            ]),
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.authorRow} onPress={openProfile} activeOpacity={0.7}>
          <Avatar
            uri={author.avatar_url}
            name={author.name || ''}
            size={wp(11)}
            online={isUserOnline(author.is_online, author.last_seen)}
          />
          <View style={styles.authorInfo}>
            <Text style={styles.authorName} numberOfLines={1}>{author.name}</Text>
            <View style={styles.metaLine}>
              <Text style={styles.username} numberOfLines={1}>@{author.username}</Text>
              <View style={styles.metaDot} />
              <Text style={styles.time}>{timeAgo(post.created_at)}</Text>
            </View>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={openMenu}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Icon name="ellipsis-horizontal" size={wp(4.6)} color={colors.txtSecondary} />
        </TouchableOpacity>
      </View>

      {post.content ? (
        <TouchableOpacity activeOpacity={0.7} onPress={openDetail}>
          <Text style={styles.content}>{post.content}</Text>
        </TouchableOpacity>
      ) : null}

      {images.length > 0 ? (
        <View style={styles.images}>
          {images.length === 1 ? (
            <TouchableOpacity activeOpacity={0.9} onPress={() => openImage(0)}>
              <Image
                source={{ uri: images[0] }}
                style={styles.single}
                contentFit="cover"
                transition={200}
                cachePolicy="memory-disk"
              />
            </TouchableOpacity>
          ) : (
            <View style={styles.grid}>
              {images.slice(0, 4).map((uri, idx) => (
                <TouchableOpacity
                  key={idx}
                  activeOpacity={0.9}
                  onPress={() => openImage(idx)}
                  style={[styles.gridCell, images.length === 3 && idx === 0 && styles.gridWideCell]}
                >
                  <Image
                    source={{ uri }}
                    style={[styles.gridImage, images.length === 3 && idx === 0 && styles.gridWide]}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      ) : null}

      <View style={styles.actions}>
        <TouchableOpacity style={[styles.action, post.is_liked && styles.actionLiked]} onPress={onLike} activeOpacity={0.7}>
          <Icon
            name={post.is_liked ? 'heart' : 'heart-outline'}
            size={wp(5)}
            color={post.is_liked ? colors.danger : colors.txtSecondary}
          />
          <Text style={[styles.actionText, post.is_liked && { color: colors.danger }]}>
            {post.likes_count}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.action} onPress={() => setShowComments(true)} activeOpacity={0.7}>
          <Icon name="chatbubble-outline" size={wp(5)} color={colors.txtSecondary} />
          <Text style={styles.actionText}>{commentCount}</Text>
        </TouchableOpacity>

        <View style={styles.actionSpacer} />

        <TouchableOpacity style={styles.shareBtn} onPress={openShare} activeOpacity={0.7}>
          <Icon name="share-social-outline" size={wp(4.6)} color={colors.txtSecondary} />
        </TouchableOpacity>
      </View>

      <CommentsSheet
        visible={showComments}
        post={post}
        onClose={() => setShowComments(false)}
        onCountChange={setCommentCount}
      />
    </View>
  );
}

export default enhancer(PostCard);

const styles = StyleSheet.create({
  card: {
    marginHorizontal: wp(4),
    marginBottom: hp(1.8),
    borderRadius: wp(4.5),
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(4),
    paddingTop: wp(4),
    paddingBottom: hp(1.2)
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1
  },
  authorInfo: {
    marginLeft: wp(3),
    flex: 1
  },
  authorName: {
    fontWeight: Bold,
    fontSize: wp(3.9),
    color: colors.txtDark,
    letterSpacing: -0.2
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2
  },
  username: {
    fontWeight: Regular,
    fontSize: wp(3.1),
    color: colors.txtSecondary,
    flexShrink: 1
  },
  metaDot: {
    width: wp(0.9),
    height: wp(0.9),
    borderRadius: wp(0.45),
    backgroundColor: colors.txtTertiary,
    marginHorizontal: wp(1.8)
  },
  time: {
    fontWeight: Regular,
    fontSize: wp(3.1),
    color: colors.txtTertiary
  },
  menuBtn: {
    width: wp(8.5),
    height: wp(8.5),
    borderRadius: wp(4.25),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface
  },
  content: {
    fontWeight: Regular,
    fontSize: wp(3.9),
    lineHeight: hp(2.8),
    color: colors.txtDark,
    paddingHorizontal: wp(4),
    paddingBottom: hp(1.4)
  },
  images: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(1.6)
  },
  single: {
    width: '100%',
    height: hp(32),
    borderRadius: wp(3.5)
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(1),
    borderRadius: wp(3.5),
    overflow: 'hidden'
  },
  gridCell: {
    width: '49%',
    borderRadius: wp(2),
    overflow: 'hidden'
  },
  gridWideCell: {
    width: '100%'
  },
  gridImage: {
    width: '100%',
    height: hp(20)
  },
  gridWide: {
    width: '100%',
    height: hp(25)
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: wp(2)
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.8),
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.9),
    borderRadius: wp(5)
  },
  actionLiked: {
    backgroundColor: colors.dangerSoft
  },
  actionSpacer: {
    flex: 1
  },
  shareBtn: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(4.5),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface
  },
  actionText: {
    fontWeight: SemiBold,
    fontSize: wp(3.4),
    color: colors.txtSecondary
  }
});
