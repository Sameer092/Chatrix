import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Regular } from '@fonts';
import { wp, hp, isUserOnline } from '@utils/utilities';
import { Avatar, Button } from '@components/common';
import * as UserActions from '@store/Users/actions';
import * as PostActions from '@store/Posts/actions';
import * as FriendActions from '@store/Friends/actions';
import * as ChatActions from '@store/Chat/actions';

const GAP = 2;
const IMAGE_SIZE = (wp(100) - GAP * 2) / 3;

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, {
  ...UserActions,
  ...PostActions,
  ...FriendActions,
  ...ChatActions,
});

function UserProfile({
  navigation,
  route,
  user,
  getProfile,
  getUserPosts,
  getFriendCount,
  checkFriendship,
  sendFriendRequest,
  acceptFriendRequest,
  unfriend,
  getOrCreateConversation,
}) {
  const { userId } = route.params;
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [friendCount, setFriendCount] = useState(0);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);

  const loadStatus = () => {
    if (!user) return;
    checkFriendship(user.id, userId).then(setStatus).catch(() => {});
  };

  useFocusEffect(
    useCallback(() => {
      getProfile(userId).then(setProfile).catch(() => {});
      getUserPosts(userId).then(setPosts).catch(() => {});
      getFriendCount(userId).then(setFriendCount).catch(() => {});
      loadStatus();
    }, [userId, user]),
  );

  const onAdd = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await sendFriendRequest(user.id, userId);
      loadStatus();
    } catch (e) {}
    setBusy(false);
  };

  const onAccept = async () => {
    if (!status || !status.requestId) return;
    setBusy(true);
    try {
      await acceptFriendRequest(status.requestId);
      loadStatus();
      getFriendCount(userId).then(setFriendCount).catch(() => {});
    } catch (e) {}
    setBusy(false);
  };

  const onUnfriend = () => {
    if (!user) return;
    Alert.alert('Unfriend', `Remove ${(profile && profile.name) || 'this user'} from friends?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await unfriend(user.id, userId);
            loadStatus();
            getFriendCount(userId).then(setFriendCount).catch(() => {});
          } catch (e) {}
          setBusy(false);
        },
      },
    ]);
  };

  const onMessage = async () => {
    setChatBusy(true);
    try {
      const conversationId = await getOrCreateConversation(userId);
      navigation.navigate('Chat', {
        conversationId,
        userId,
        username: (profile && profile.username) || '',
        avatar: profile && profile.avatar_url,
      });
    } catch (e) {}
    setChatBusy(false);
  };

  const renderFriendButton = () => {
    if (!status) return <Button label="Add Friend" gradient onPress={onAdd} loading={busy} buttonStyle={styles.fullBtn} />;
    if (status.isFriend) return <Button label="Friends" variant="secondary" onPress={onUnfriend} buttonStyle={styles.fullBtn} />;
    if (status.requestReceived) return <Button label="Accept" gradient onPress={onAccept} loading={busy} buttonStyle={styles.fullBtn} />;
    if (status.requestSent) return <Button label="Requested" variant="outline" onPress={() => {}} buttonStyle={styles.fullBtn} />;
    return <Button label="Add Friend" gradient onPress={onAdd} loading={busy} buttonStyle={styles.fullBtn} />;
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: hp(4) }}>
        <View style={styles.coverContainer}>
          {profile && profile.cover_url ? (
            <Image source={{ uri: profile.cover_url }} style={styles.cover} contentFit="cover" />
          ) : (
            <LinearGradient colors={[colors.surface, colors.input]} style={styles.cover} />
          )}
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Icon name="chevron-back" size={wp(6)} color={colors.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.profileSection}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarWrapper}>
              <Avatar
                uri={profile && profile.avatar_url}
                name={profile && profile.name}
                size={wp(21)}
                online={profile ? isUserOnline(profile.is_online, profile.last_seen) : undefined}
                borderColor={colors.primary}
                borderWidth={3}
              />
            </View>
          </View>

          <Text style={styles.name}>{profile && profile.name}</Text>
          <Text style={styles.username}>@{profile && profile.username}</Text>
          {profile && profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}

          <View style={styles.actions}>
            <View style={styles.actionItem}>{renderFriendButton()}</View>
            <View style={styles.actionItem}>
              <Button label="Message" variant="secondary" onPress={onMessage} loading={chatBusy} buttonStyle={styles.fullBtn} />
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{posts.length}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{friendCount}</Text>
              <Text style={styles.statLabel}>Friends</Text>
            </View>
          </View>
        </View>

        <View style={styles.grid}>
          {posts.map((post) => (
            <TouchableOpacity
              key={post.id}
              style={styles.gridItem}
              onPress={() => navigation.navigate('PostDetail', { postId: post.id })}
            >
              {post.image_urls && post.image_urls.length > 0 ? (
                <Image source={{ uri: post.image_urls[0] }} style={styles.gridImage} contentFit="cover" cachePolicy="memory-disk" />
              ) : (
                <View style={[styles.gridImage, styles.textPost]}>
                  <Text style={styles.textPostContent} numberOfLines={5}>{post.content}</Text>
                </View>
              )}
              {post.image_urls && post.image_urls.length > 1 ? (
                <View style={styles.multiBadge}>
                  <Icon name="copy" size={wp(3.5)} color={colors.white} />
                </View>
              ) : null}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default enhancer(UserProfile);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  coverContainer: {
    height: hp(24),
    position: 'relative'
  },
  cover: {
    width: '100%',
    height: '100%'
  },
  backBtn: {
    position: 'absolute',
    top: hp(1.5),
    left: wp(4),
    backgroundColor: colors.overlay,
    width: wp(9.5),
    height: wp(9.5),
    borderRadius: wp(4.75),
    alignItems: 'center',
    justifyContent: 'center'
  },
  profileSection: {
    marginTop: -hp(3),
    borderTopLeftRadius: wp(6),
    borderTopRightRadius: wp(6),
    backgroundColor: colors.surface,
    paddingHorizontal: wp(5),
    paddingBottom: hp(0.5)
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: -hp(5.5)
  },
  avatarWrapper: {
    padding: 3,
    backgroundColor: colors.background,
    borderRadius: wp(12)
  },
  name: {
    fontWeight: Bold,
    fontSize: wp(5.6),
    color: colors.txtDark,
    marginTop: hp(1.5)
  },
  username: {
    fontWeight: Regular,
    fontSize: wp(3.5),
    color: colors.txtSecondary,
    marginTop: 2,
    marginBottom: hp(1)
  },
  bio: {
    fontWeight: Regular,
    fontSize: wp(3.6),
    color: colors.txtDark,
    lineHeight: hp(2.6),
    marginBottom: hp(1.5)
  },
  actions: {
    flexDirection: 'row',
    gap: wp(3),
    marginTop: hp(1.5)
  },
  actionItem: {
    flex: 1
  },
  fullBtn: {
    width: '100%',
    height: hp(5.5),
    borderRadius: wp(6)
  },
  statsRow: {
    flexDirection: 'row',
    paddingVertical: hp(2),
    marginTop: hp(2),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border
  },
  stat: {
    flex: 1,
    alignItems: 'center'
  },
  statValue: {
    fontWeight: Bold,
    fontSize: wp(5.5),
    color: colors.txtDark
  },
  statLabel: {
    fontWeight: Regular,
    fontSize: wp(3),
    color: colors.txtSecondary,
    marginTop: 2
  },
  statDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginVertical: hp(0.5)
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    marginTop: GAP
  },
  gridItem: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    position: 'relative'
  },
  gridImage: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE
  },
  textPost: {
    backgroundColor: colors.input,
    alignItems: 'center',
    justifyContent: 'center',
    padding: wp(2)
  },
  textPostContent: {
    fontWeight: Regular,
    fontSize: wp(3),
    color: colors.txtDark,
    textAlign: 'center',
    lineHeight: hp(2)
  },
  multiBadge: {
    position: 'absolute',
    top: wp(1.5),
    right: wp(1.5)
  }
});
