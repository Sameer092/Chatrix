import React, { useState, useCallback, useRef } from 'react';
import { View, Text, FlatList, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Regular, ExtraBold } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { EmptyState, ListLoader } from '@components/common';
import PostCard from '@components/PostCard';
import * as PostActions from '@store/Posts/actions';
import { FEED_PAGE_SIZE } from '@store/Posts/api';
import { loadFailed } from '@utils/errors';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...PostActions });

function Feed({ navigation, user, getFeed, likePost, unlikePost, deletePost }) {
  const [posts, setPosts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const [loadingMore, setLoadingMore] = useState(false);
  const page = useRef(0);
  const hasMore = useRef(true);
  const busy = useRef(false);

  // Refreshes the newest page without throwing away older pages already scrolled to.
  const load = useCallback(() => {
    getFeed(0)
      .then((fresh) => {
        if (fresh.length < FEED_PAGE_SIZE) hasMore.current = false;
        setPosts((prev) => {
          if (!fresh.length) return [];
          const freshIds = new Set(fresh.map((p) => p.id));
          const oldestFresh = fresh[fresh.length - 1].created_at;
          // Anything newer than the fresh page's oldest post but missing from it was deleted.
          const older = prev.filter((p) => !freshIds.has(p.id) && p.created_at < oldestFresh);
          return [...fresh, ...older];
        });
      })
      .catch(loadFailed)
      .finally(() => setLoading(false));
  }, [getFeed]);

  const loadMore = () => {
    if (busy.current || !hasMore.current || !posts.length) return;
    busy.current = true;
    setLoadingMore(true);
    const next = page.current + 1;
    getFeed(next)
      .then((batch) => {
        page.current = next;
        if (batch.length < FEED_PAGE_SIZE) hasMore.current = false;
        setPosts((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...batch.filter((p) => !seen.has(p.id))];
        });
      })
      .catch(loadFailed)
      .finally(() => {
        busy.current = false;
        setLoadingMore(false);
      });
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    getFeed(0)
      .then((fresh) => {
        page.current = 0;
        hasMore.current = fresh.length === FEED_PAGE_SIZE;
        setPosts(fresh);
      })
      .catch(loadFailed)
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
        <View style={styles.headerLeft}>
          <Text style={styles.title}>Chatrix</Text>
          <Text style={styles.subtitle}>Latest from your world</Text>
        </View>
        <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('CreatePost')}>
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.postBtn}
          >
            <Icon name="add" size={wp(5)} color={colors.white} />
            <Text style={styles.postBtnText}>New Post</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={loadingMore ? <ListLoader style={styles.footerLoader} /> : null}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onLike={() => toggleLike(item)}
            onDelete={removePost}
            onBlock={(blockedId) => setPosts((prev) => prev.filter((p) => p.user_id !== blockedId))}
          />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          loading ? (
            <ListLoader />
          ) : (
            <EmptyState
              icon="newspaper-outline"
              title="No posts yet"
              description="Be the first to share something with the world"
              actionLabel="Create Post"
              onAction={() => navigation.navigate('CreatePost')}
            />
          )
        }
      />
    </SafeAreaView>
  );
}

export default enhancer(Feed);

const styles = StyleSheet.create({
  footerLoader: {
    flex: 0,
    paddingVertical: hp(3),
  },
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
    paddingBottom: hp(1.6)
  },
  headerLeft: {
    flex: 1
  },
  title: {
    fontWeight: ExtraBold,
    fontSize: wp(7),
    color: colors.txtDark,
    letterSpacing: -0.6
  },
  subtitle: {
    fontWeight: Regular,
    fontSize: wp(3.3),
    color: colors.txtSecondary,
    marginTop: hp(0.2)
  },
  postBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.1),
    borderRadius: wp(6),
    gap: wp(1.5),
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4
  },
  postBtnText: {
    fontWeight: Bold,
    fontSize: wp(3.6),
    color: colors.white
  },
  list: {
    paddingTop: hp(1.5),
    paddingBottom: hp(12),
    flexGrow: 1
  }
});
