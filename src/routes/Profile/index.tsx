import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Medium, Regular } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Avatar, ListLoader } from '@components/common';
import * as PostActions from '@store/Posts/actions';
import * as FriendActions from '@store/Friends/actions';
import { loadFailed } from '@utils/errors';

const GAP = wp(1);
const IMAGE_SIZE = (wp(100) - wp(8) - GAP * 2) / 3;

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...PostActions, ...FriendActions });

function Profile({ navigation, user, getUserPosts, getFriendCount }) {
  const [posts, setPosts] = useState([]);
  const [friendCount, setFriendCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      getUserPosts(user.id).then(setPosts).catch(loadFailed).finally(() => setLoading(false));
      getFriendCount(user.id).then(setFriendCount).catch(() => {});
    }, [user]),
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: hp(12) }}>
        <View style={styles.coverContainer}>
          {user && user.cover_url ? (
            <Image source={{ uri: user.cover_url }} style={styles.cover} contentFit="cover" />
          ) : (
            <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cover} />
          )}
          <LinearGradient colors={['transparent', colors.background]} style={styles.coverFade} pointerEvents="none" />
          <TouchableOpacity style={styles.settingsBtn} onPress={() => navigation.navigate('Settings')} activeOpacity={0.85}>
            <Icon name="settings-outline" size={wp(5.2)} color={colors.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.profileSection}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarRing}>
              <Avatar uri={user && user.avatar_url} name={user && user.name} size={wp(24)} borderColor={colors.background} borderWidth={4} />
            </View>
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.editBtn} onPress={() => navigation.navigate('EditProfile')} activeOpacity={0.85}>
                <Icon name="create-outline" size={wp(4.2)} color={colors.txtDark} />
                <Text style={styles.editBtnText}>Edit Profile</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.friendsBtn} onPress={() => navigation.navigate('Friends')} activeOpacity={0.85}>
                <Icon name="people-outline" size={wp(4.8)} color={colors.txtDark} />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.name}>{user && user.name}</Text>
          <Text style={styles.username}>@{user && user.username}</Text>
          {user && user.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{posts.length}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            <TouchableOpacity style={styles.statCard} activeOpacity={0.85} onPress={() => navigation.navigate('Friends')}>
              <Text style={styles.statValue}>{friendCount}</Text>
              <Text style={styles.statLabel}>Friends</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.gridContainer}>
          <Text style={styles.sectionLabel}>POSTS</Text>
          {loading && posts.length === 0 ? (
            <ListLoader />
          ) : posts.length === 0 ? (
            <View style={styles.emptyPosts}>
              <View style={styles.emptyIconCircle}>
                <Icon name="grid-outline" size={wp(8)} color={colors.txtTertiary} />
              </View>
              <Text style={styles.emptyPostsText}>No posts yet</Text>
            </View>
          ) : (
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
                      <Text style={styles.textPostContent} numberOfLines={4}>{post.content}</Text>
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
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default enhancer(Profile);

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
  coverFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: hp(10)
  },
  settingsBtn: {
    position: 'absolute',
    top: hp(1.5),
    right: wp(4),
    backgroundColor: 'rgba(11,15,20,0.45)',
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)'
  },
  profileSection: {
    marginTop: -hp(7),
    paddingHorizontal: wp(5),
    paddingBottom: hp(0.5)
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between'
  },
  avatarRing: {
    padding: 3,
    borderRadius: wp(15),
    backgroundColor: colors.primary
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2.5),
    paddingBottom: hp(0.8)
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.8),
    paddingHorizontal: wp(4.5),
    height: hp(5),
    borderRadius: wp(6),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  editBtnText: {
    fontWeight: SemiBold,
    fontSize: wp(3.5),
    color: colors.txtDark
  },
  friendsBtn: {
    width: hp(5),
    height: hp(5),
    borderRadius: wp(6),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center'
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
  },
  emptyPosts: {
    alignItems: 'center',
    paddingVertical: hp(6),
    gap: hp(1.8)
  },
  emptyIconCircle: {
    width: wp(18),
    height: wp(18),
    borderRadius: wp(9),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyPostsText: {
    fontWeight: Medium,
    fontSize: wp(3.8),
    color: colors.txtSecondary
  }
});
