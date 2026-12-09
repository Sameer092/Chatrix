import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Medium, Regular } from '@fonts';
import { wp, hp, isUserOnline } from '@utils/utilities';
import { showMessage } from 'react-native-flash-message';
import { Avatar, Button, Header, ListLoader } from '@components/common';
import { promptReportReason, confirmBlock } from '@utils/moderation';
import * as UserActions from '@store/Users/actions';
import * as PostActions from '@store/Posts/actions';
import * as FriendActions from '@store/Friends/actions';
import * as ChatActions from '@store/Chat/actions';
import { loadFailed } from '@utils/errors';

const GAP = wp(1);
const IMAGE_SIZE = (wp(100) - wp(8) - GAP * 2) / 3;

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
  isBlocked,
  blockUser,
  unblockUser,
  reportContent,
}) {
  const { userId } = route.params;
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [friendCount, setFriendCount] = useState(0);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);

  const loadStatus = () => {
    if (!user) return;
    checkFriendship(user.id, userId).then(setStatus).catch(() => {});
  };

  useFocusEffect(
    useCallback(() => {
      getProfile(userId).then(setProfile).catch(loadFailed);
      getUserPosts(userId).then(setPosts).catch(() => {});
      getFriendCount(userId).then(setFriendCount).catch(() => {});
      loadStatus();
      isBlocked(userId).then(setBlocked).catch(() => {});
    }, [userId, user]),
  );

  const onAdd = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await sendFriendRequest(user.id, userId);
      loadStatus();
    } catch (e) {
      showMessage({ message: 'Could not send the friend request', type: 'danger' });
    }
    setBusy(false);
  };

  const onBlock = () =>
    confirmBlock(profile && profile.name, async () => {
      try {
        await blockUser(user.id, userId);
        showMessage({ message: 'User blocked', type: 'success' });
        navigation.goBack();
      } catch (e) {
        showMessage({ message: 'Could not block this user', type: 'danger' });
      }
    });

  const onUnblock = async () => {
    try {
      await unblockUser(user.id, userId);
      setBlocked(false);
      showMessage({ message: 'User unblocked', type: 'success' });
    } catch (e) {
      showMessage({ message: 'Could not unblock this user', type: 'danger' });
    }
  };

  const onReport = () =>
    promptReportReason('Report user', async (reason) => {
      try {
        await reportContent(user.id, 'user', userId, reason);
        showMessage({ message: 'Thanks, we will review this account', type: 'success' });
      } catch (e) {
        showMessage({ message: 'Could not send the report', type: 'danger' });
      }
    });

  const openMenu = () => {
    Alert.alert((profile && profile.name) || 'Options', undefined, [
      { text: 'Report user', onPress: onReport },
      blocked
        ? { text: 'Unblock user', onPress: onUnblock }
        : { text: 'Block user', style: 'destructive', onPress: onBlock },
      { text: 'Cancel', style: 'cancel' },
    ]);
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
          } catch (e) {
            showMessage({ message: 'Could not remove this friend', type: 'danger' });
          }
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

  if (!profile) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Header title="Profile" onBack={() => navigation.goBack()} />
        <ListLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: hp(4) }}>
        <View style={styles.coverContainer}>
          {profile && profile.cover_url ? (
            <Image source={{ uri: profile.cover_url }} style={styles.cover} contentFit="cover" />
          ) : (
            <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cover} />
          )}
          <LinearGradient colors={['transparent', colors.background]} style={styles.coverFade} pointerEvents="none" />
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.85}>
            <Icon name="chevron-back" size={wp(6)} color={colors.white} />
          </TouchableOpacity>
          {user && user.id !== userId ? (
            <TouchableOpacity style={[styles.backBtn, styles.menuBtn]} onPress={openMenu} activeOpacity={0.85}>
              <Icon name="ellipsis-horizontal" size={wp(5.5)} color={colors.white} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.profileSection}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarRing}>
              <Avatar
                uri={profile && profile.avatar_url}
                name={profile && profile.name}
                size={wp(24)}
                online={profile ? isUserOnline(profile.is_online, profile.last_seen) : undefined}
                borderColor={colors.background}
                borderWidth={4}
              />
            </View>
          </View>

          <Text style={styles.name}>{profile && profile.name}</Text>
          <Text style={styles.username}>@{profile && profile.username}</Text>
          {profile && profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{posts.length}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{friendCount}</Text>
              <Text style={styles.statLabel}>Friends</Text>
            </View>
          </View>

          <View style={styles.actions}>
            <View style={styles.actionItem}>{renderFriendButton()}</View>
            <View style={styles.actionItem}>
              <Button label="Message" variant="secondary" onPress={onMessage} loading={chatBusy} buttonStyle={styles.fullBtn} />
            </View>
          </View>
        </View>

        <View style={styles.gridContainer}>
          <Text style={styles.sectionLabel}>POSTS</Text>
          <View style={styles.grid}>
            {posts.map((post) => (
              <TouchableOpacity
                key={post.id}
                style={styles.gridItem}
                activeOpacity={0.85}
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
                    <Icon name="copy" size={wp(3.2)} color={colors.white} />
                  </View>
                ) : null}
              </TouchableOpacity>
            ))}
          </View>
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
    height: hp(26),
    position: 'relative'
  },
  cover: {
    width: '100%',
    height: '100%'
  },
  coverFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: hp(10)
  },
  backBtn: {
    position: 'absolute',
    top: hp(1.5),
    left: wp(4),
    backgroundColor: 'rgba(11,15,20,0.45)',
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)'
  },
  menuBtn: {
    left: undefined,
    right: wp(4)
  },
  profileSection: {
    marginTop: -hp(7),
    paddingHorizontal: wp(5)
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end'
  },
  avatarRing: {
    padding: 3,
    borderRadius: wp(15),
    backgroundColor: colors.primary
  },
  name: {
    fontWeight: Bold,
    fontSize: wp(6),
    color: colors.txtDark,
    marginTop: hp(1.8)
  },
  username: {
    fontWeight: Medium,
    fontSize: wp(3.6),
    color: colors.primary,
    marginTop: 2
  },
  bio: {
    fontWeight: Regular,
    fontSize: wp(3.7),
    color: colors.txtSecondary,
    lineHeight: hp(2.7),
    marginTop: hp(1.4)
  },
  statsRow: {
    flexDirection: 'row',
    gap: wp(3),
    marginTop: hp(2.2)
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: hp(1.8),
    alignItems: 'center'
  },
  statValue: {
    fontWeight: Bold,
    fontSize: wp(5.6),
    color: colors.txtDark
  },
  statLabel: {
    fontWeight: Medium,
    fontSize: wp(3.1),
    color: colors.txtSecondary,
    marginTop: 3
  },
  actions: {
    flexDirection: 'row',
    gap: wp(3),
    marginTop: hp(2)
  },
  actionItem: {
    flex: 1
  },
  fullBtn: {
    width: '100%',
    height: hp(5.8),
    borderRadius: wp(6)
  },
  gridContainer: {
    marginTop: hp(3),
    paddingHorizontal: wp(4)
  },
  sectionLabel: {
    fontWeight: Bold,
    fontSize: wp(3),
    letterSpacing: 1.5,
    color: colors.txtTertiary,
    marginBottom: hp(1.5),
    marginLeft: wp(1)
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP
  },
  gridItem: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    borderRadius: wp(3),
    overflow: 'hidden',
    position: 'relative'
  },
  gridImage: {
    width: '100%',
    height: '100%'
  },
  textPost: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: wp(2)
  },
  textPostContent: {
    fontWeight: Medium,
    fontSize: wp(3),
    color: colors.txtSecondary,
    textAlign: 'center',
    lineHeight: hp(2)
  },
  multiBadge: {
    position: 'absolute',
    top: wp(2),
    right: wp(2),
    width: wp(6),
    height: wp(6),
    borderRadius: wp(3),
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center'
  }
});
