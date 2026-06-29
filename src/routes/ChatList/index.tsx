import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { ExtraBold } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { EmptyState } from '@components/common';
import ConversationItem from '@components/ConversationItem';
import * as ChatActions from '@store/Chat/actions';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...ChatActions });

function ChatList({ navigation, user, getConversations }) {
  const [conversations, setConversations] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    if (!user) return;
    getConversations(user.id)
      .then(setConversations)
      .catch(() => {});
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
      .catch(() => {})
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
        <Text style={styles.title}>Messages</Text>
        <TouchableOpacity style={styles.searchBtn} onPress={() => navigation.navigate('Search')}>
          <Icon name="search-outline" size={wp(6.5)} color={colors.txtDark} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ConversationItem conversation={item} onPress={() => onPress(item)} />}
        ListEmptyComponent={
          <EmptyState
            icon="chatbubbles-outline"
            title="No conversations yet"
            description="Start a conversation by finding a friend in Search"
            actionLabel="Find Friends"
            onAction={() => navigation.navigate('Search')}
          />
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
    paddingBottom: hp(1.5),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
  },
  title: {
    fontWeight: ExtraBold,
    fontSize: wp(7),
    color: colors.txtDark
  },
  searchBtn: {
    padding: wp(1)
  },
  list: {
    flexGrow: 1,
    paddingBottom: hp(10)
  }
});
