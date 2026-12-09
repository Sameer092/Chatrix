import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { ExtraBold, Medium } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { EmptyState, ListLoader } from '@components/common';
import ConversationItem from '@components/ConversationItem';
import * as ChatActions from '@store/Chat/actions';
import { loadFailed } from '@utils/errors';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...ChatActions });

function ChatList({ navigation, user, getConversations }) {
  const [conversations, setConversations] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!user) return;
    getConversations(user.id)
      .then(setConversations)
      .catch(loadFailed)
      .finally(() => setLoading(false));
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = () => {
    setRefreshing(true);
    if (!user) {
      setRefreshing(false);
      return;
    }
    getConversations(user.id)
      .then(setConversations)
      .catch(loadFailed)
      .finally(() => setRefreshing(false));
  };

  const onPress = (conv) => {
    const other = conv.other_member;
    if (!other) return;
    navigation.navigate('Chat', {
      conversationId: conv.id,
      userId: other.id,
      username: other.username,
      avatar: other.avatar_url,
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Messages</Text>
          <Text style={styles.subtitle}>Your conversations</Text>
        </View>
        <TouchableOpacity style={styles.searchBtn} onPress={() => navigation.navigate('Search')} activeOpacity={0.7}>
          <Icon name="search" size={wp(5.5)} color={colors.txtDark} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ConversationItem conversation={item} onPress={() => onPress(item)} />}
        ListEmptyComponent={
          loading ? (
            <ListLoader />
          ) : (
            <EmptyState
              icon="chatbubbles-outline"
              title="No conversations yet"
              description="Start a conversation by finding a friend in Search"
              actionLabel="Find Friends"
              onAction={() => navigation.navigate('Search')}
            />
          )
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

export default enhancer(ChatList);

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
    paddingBottom: hp(2)
  },
  title: {
    fontWeight: ExtraBold,
    fontSize: wp(8),
    letterSpacing: -0.5,
    color: colors.txtDark
  },
  subtitle: {
    fontWeight: Medium,
    fontSize: wp(3.3),
    color: colors.txtTertiary,
    marginTop: hp(0.3)
  },
  searchBtn: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border
  },
  list: {
    flexGrow: 1,
    paddingTop: hp(0.5),
    paddingBottom: hp(10)
  }
});
