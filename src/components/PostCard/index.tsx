import React from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Medium, Regular } from '@fonts';
import { wp, hp, timeAgo, isUserOnline } from '@utils/utilities';
import { Avatar } from '@components/common';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, {});

function PostCard({ post, onLike, onDelete, user }) {
  const navigation = useNavigation();
  const author = post.author || {};
  const images = post.image_urls || [];
  const isOwn = author.id === (user && user.id) || post.user_id === (user && user.id);

  const openDetail = () => navigation.navigate('PostDetail', { postId: post.id });

  const openProfile = () => {
    if (!isOwn && author.id) navigation.navigate('UserProfile', { userId: author.id });
  };

  const openImage = (index) =>
    navigation.navigate('ImageViewer', { uri: images[index], uris: images, index });

  const openShare = () => navigation.navigate('SharePost', { post });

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
        { text: 'Report', onPress: () => Alert.alert('Reported', 'Thanks, we will review this post.') },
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
            <Text style={styles.authorName}>{author.name}</Text>
            <Text style={styles.username}>@{author.username} · {timeAgo(post.created_at)}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={openMenu}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Icon name="ellipsis-horizontal" size={wp(5)} color={colors.txtSecondary} />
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
                <TouchableOpacity key={idx} activeOpacity={0.9} onPress={() => openImage(idx)}>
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
        <TouchableOpacity style={styles.action} onPress={onLike}>
          <Icon
            name={post.is_liked ? 'heart' : 'heart-outline'}
            size={wp(5.5)}
            color={post.is_liked ? colors.danger : colors.txtSecondary}
          />
          <Text style={[styles.actionText, post.is_liked && { color: colors.danger }]}>
            {post.likes_count}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.action} onPress={openDetail}>
          <Icon name="chatbubble-outline" size={wp(5.5)} color={colors.txtSecondary} />
          <Text style={styles.actionText}>{post.comments_count}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.action} onPress={openShare}>
          <Icon name="share-social-outline" size={wp(5.5)} color={colors.txtSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default enhancer(PostCard);

const styles = StyleSheet.create({
  card: {
    marginHorizontal: wp(4),
    marginBottom: hp(1.5),
    borderRadius: wp(5),
    backgroundColor: colors.card,
    overflow: 'hidden'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: wp(4),
    paddingBottom: hp(1.4)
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
    color: colors.txtDark
  },
  username: {
    fontWeight: Regular,
    fontSize: wp(3.1),
    color: colors.txtSecondary,
    marginTop: 2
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
    marginBottom: hp(0.5)
  },
  single: {
    width: '100%',
    height: hp(30)
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2
  },
  gridImage: {
    width: (wp(100) - wp(8) - 2) / 2,
    height: hp(20)
  },
  gridWide: {
    width: '100%',
    height: hp(25)
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.4),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: wp(6)
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5)
  },
  actionText: {
    fontWeight: Medium,
    fontSize: wp(3.4),
    color: colors.txtSecondary
  }
});
