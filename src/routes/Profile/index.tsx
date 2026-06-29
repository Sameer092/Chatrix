import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Regular } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Avatar } from '@components/common';
import * as PostActions from '@store/Posts/actions';
import * as FriendActions from '@store/Friends/actions';

const GAP = 2;
const IMAGE_SIZE = (wp(100) - GAP * 2) / 3;

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...PostActions, ...FriendActions });

function Profile({ navigation, user, getUserPosts, getFriendCount }) {
  const [posts, setPosts] = useState([]);
  const [friendCount, setFriendCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      getUserPosts(user.id).then(setPosts).catch(() => {});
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
            <LinearGradient colors={[colors.surface, colors.input]} style={styles.cover} />
          )}
          <TouchableOpacity style={styles.settingsBtn} onPress={() => navigation.navigate('Settings')}>
            <Icon name="settings-outline" size={wp(5.5)} color={colors.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.profileSection}>
          <View style={styles.avatarRow}>
            <View style={styles.avatarWrapper}>
              <Avatar uri={user && user.avatar_url} name={user && user.name} size={wp(22)} borderColor={colors.primary} borderWidth={3} />
            </View>
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.editBtn} onPress={() => navigation.navigate('EditProfile')}>
                <Text style={styles.editBtnText}>Edit Profile</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.friendsBtn} onPress={() => navigation.navigate('Friends')}>
                <Icon name="people-outline" size={wp(4.8)} color={colors.txtDark} />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.name}>{user && user.name}</Text>
          <Text style={styles.username}>@{user && user.username}</Text>
          {user && user.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{posts.length}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            <View style={styles.statDivider} />
            <TouchableOpacity style={styles.stat} onPress={() => navigation.navigate('Friends')}>
              <Text style={styles.statValue}>{friendCount}</Text>
              <Text style={styles.statLabel}>Friends</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.gridContainer}>
          {posts.length === 0 ? (
            <View style={styles.emptyPosts}>
              <Icon name="grid-outline" size={wp(10)} color={colors.txtSecondary} />
              <Text style={styles.emptyPostsText}>No posts yet</Text>
            </View>
          ) : (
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
                      <Text style={styles.textPostContent} numberOfLines={4}>{post.content}</Text>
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
    height: hp(22),
    position: 'relative'
  },
  cover: {
    width: '100%',
    height: '100%'
  },
  settingsBtn: {
    position: 'absolute',
    top: hp(1.5),
    right: wp(4),
    backgroundColor: colors.overlay,
    width: wp(9.5),
    height: wp(9.5),
    borderRadius: wp(4.75),
    alignItems: 'center',
    justifyContent: 'center'
  },
  profileSection: {
    marginTop: -hp(2.5),
    borderTopLeftRadius: wp(6),
    borderTopRightRadius: wp(6),
    backgroundColor: colors.surface,
    paddingHorizontal: wp(5),
    paddingBottom: hp(0.5)
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: -hp(5.5)
  },
  avatarWrapper: {
    padding: 3,
    backgroundColor: colors.background,
    borderRadius: wp(12)
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2.5),
    paddingBottom: hp(0.5)
  },
  editBtn: {
    paddingHorizontal: wp(5),
    paddingVertical: hp(1),
    borderRadius: wp(5),
    borderWidth: 1.5,
    borderColor: colors.border
  },
  editBtnText: {
    fontWeight: SemiBold,
    fontSize: wp(3.5),
    color: colors.txtDark
  },
  friendsBtn: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(4.5),
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center'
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
  statsRow: {
    flexDirection: 'row',
    paddingVertical: hp(2),
    marginTop: hp(1),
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
  gridContainer: {
    marginTop: GAP
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP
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
  },
  emptyPosts: {
    alignItems: 'center',
    paddingVertical: hp(6),
    gap: hp(1.5)
  },
  emptyPostsText: {
    fontWeight: Regular,
    fontSize: wp(3.8),
    color: colors.txtSecondary
  }
});
