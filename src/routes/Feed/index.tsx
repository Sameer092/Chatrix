import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { EmptyState } from '@components/common';
import PostCard from '@components/PostCard';
import * as PostActions from '@store/Posts/actions';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...PostActions });

function Feed({ navigation, user, getFeed, likePost, unlikePost, deletePost }) {
  const [posts, setPosts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    getFeed(0).then(setPosts).catch(() => {});
  }, [getFeed]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    getFeed(0)
      .then(setPosts)
      .catch(() => {})
      .finally(() => setRefreshing(false));
  };

  const toggleLike = (post) => {
    if (!user) return;
    const liked = post.is_liked;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? { ...p, is_liked: !liked, likes_count: liked ? p.likes_count - 1 : p.likes_count + 1 }
          : p,
      ),
    );
    const request = liked ? unlikePost(post.id, user.id) : likePost(post.id, user.id);
    request.catch(() => load());
  };

  const removePost = (postId) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    deletePost(postId).catch(() => load());
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Chatrix</Text>
        <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('CreatePost')}>
          <LinearGradient
            colors={[colors.primary, '#FF6584']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.postBtn}
          >
            <Icon name="add" size={wp(5)} color={colors.white} />
            <Text style={styles.postBtnText}>Post</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PostCard post={item} onLike={() => toggleLike(item)} onDelete={removePost} />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="newspaper-outline"
            title="No posts yet"
            description="Be the first to share something with the world"
            actionLabel="Create Post"
            onAction={() => navigation.navigate('CreatePost')}
          />
        }
      />
    </SafeAreaView>
  );
}

export default enhancer(Feed);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(5),
    paddingTop: hp(1),
    paddingBottom: hp(1.4),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
  },
  title: {
    fontWeight: Bold,
    fontSize: wp(7),
    color: colors.txtDark,
    letterSpacing: -0.5
  },
  postBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.9),
    borderRadius: wp(6),
    gap: wp(1.5)
  },
  postBtnText: {
    fontWeight: SemiBold,
    fontSize: wp(3.6),
    color: colors.white
  },
  list: {
    paddingTop: hp(1.5),
    paddingBottom: hp(12),
    flexGrow: 1
  }
});
