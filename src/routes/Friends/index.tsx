import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Medium, Regular } from '@fonts';
import { wp, hp, isUserOnline } from '@utils/utilities';
import { Header, Avatar, EmptyState, ListLoader } from '@components/common';
import * as FriendActions from '@store/Friends/actions';
import * as NotificationActions from '@store/Notifications/actions';
import { loadFailed } from '@utils/errors';

const TABS = ['friends', 'requests'];

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...FriendActions, ...NotificationActions });

function Friends({
  navigation,
  user,
  getFriends,
  getFriendRequests,
  acceptFriendRequest,
  rejectFriendRequest,
  unfriend,
  createNotification,
}) {
  const [tab, setTab] = useState('friends');
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!user) return;
    Promise.all([
      getFriends(user.id).then(setFriends).catch(loadFailed),
      getFriendRequests(user.id).then(setRequests).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [user]);

  useFocusEffect(load);

  const pendingReceived = requests.filter((r) => r.receiver_id === user.id && r.status === 'pending');

  const onAccept = async (item) => {
    await acceptFriendRequest(item.id);
    await createNotification({ userId: item.sender_id, actorId: user.id, type: 'friend_accepted' });
    load();
  };

  const onReject = async (id) => {
    await rejectFriendRequest(id);
    load();
  };

  const onUnfriend = (friend) => {
    Alert.alert('Unfriend', `Remove ${friend.name} from friends?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await unfriend(user.id, friend.id);
          load();
        },
      },
    ]);
  };

  const renderFriend = ({ item }) => {
    const friend = item.friend;
    if (!friend) return null;
    return (
      <TouchableOpacity
        style={styles.row}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('UserProfile', { userId: friend.id })}
      >
        <Avatar uri={friend.avatar_url} name={friend.name} size={wp(13)} online={isUserOnline(friend.is_online, friend.last_seen)} />
        <View style={styles.info}>
          <Text style={styles.name}>{friend.name}</Text>
          <Text style={styles.username}>@{friend.username}</Text>
        </View>
        <TouchableOpacity onPress={() => onUnfriend(friend)} style={styles.iconBtn} hitSlop={8}>
          <Icon name="person-remove-outline" size={wp(5)} color={colors.txtSecondary} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const renderRequest = ({ item }) => (
    <View style={styles.row}>
      <Avatar uri={item.sender && item.sender.avatar_url} name={item.sender && item.sender.name} size={wp(13)} />
      <View style={styles.info}>
        <Text style={styles.name}>{item.sender && item.sender.name}</Text>
        <Text style={styles.username}>@{item.sender && item.sender.username}</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.acceptBtn} onPress={() => onAccept(item)} activeOpacity={0.85}>
          <Icon name="checkmark" size={wp(4.8)} color={colors.white} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.rejectBtn} onPress={() => onReject(item.id)} activeOpacity={0.85}>
          <Icon name="close" size={wp(4.8)} color={colors.txtSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header
        title="Friends"
        onBack={() => navigation.goBack()}
        right={
          <TouchableOpacity onPress={() => navigation.navigate('Search')}>
            <Icon name="person-add-outline" size={wp(6)} color={colors.primary} />
          </TouchableOpacity>
        }
      />

      <View style={styles.tabs}>
        {TABS.map((t) => (
          <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabActive]} onPress={() => setTab(t)} activeOpacity={0.85}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'friends' ? `Friends (${friends.length})` : `Requests (${pendingReceived.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'friends' ? (
        <FlatList
          data={friends}
          keyExtractor={(item) => item.id}
          renderItem={renderFriend}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            loading ? (
              <ListLoader />
            ) : (
              <EmptyState
                icon="people-outline"
                title="No friends yet"
                description="Search for people you know and send them a friend request"
                actionLabel="Find Friends"
                onAction={() => navigation.navigate('Search')}
              />
            )
          }
        />
      ) : (
        <FlatList
          data={pendingReceived}
          keyExtractor={(item) => item.id}
          renderItem={renderRequest}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            loading ? (
              <ListLoader />
            ) : (
              <EmptyState
                icon="mail-open-outline"
                title="No pending requests"
                description="When someone sends you a friend request, it will appear here"
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

export default enhancer(Friends);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  tabs: {
    flexDirection: 'row',
    marginHorizontal: wp(4),
    marginVertical: hp(1.5),
    padding: wp(1.2),
    borderRadius: wp(6),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  tab: {
    flex: 1,
    paddingVertical: hp(1.3),
    alignItems: 'center',
    borderRadius: wp(5)
  },
  tabActive: {
    backgroundColor: colors.primarySoft
  },
  tabText: {
    fontWeight: Medium,
    fontSize: wp(3.6),
    color: colors.txtSecondary
  },
  tabTextActive: {
    fontWeight: Bold,
    color: colors.primary
  },
  list: {
    flexGrow: 1,
    paddingHorizontal: wp(4),
    paddingBottom: hp(4)
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(3.5),
    paddingVertical: hp(1.4),
    marginBottom: hp(1.2),
    backgroundColor: colors.surface,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    gap: wp(3.5)
  },
  info: {
    flex: 1
  },
  name: {
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.txtDark
  },
  username: {
    fontWeight: Medium,
    fontSize: wp(3.3),
    color: colors.primary,
    marginTop: 2
  },
  iconBtn: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(4.5),
    backgroundColor: colors.input,
    alignItems: 'center',
    justifyContent: 'center'
  },
  actions: {
    flexDirection: 'row',
    gap: wp(2.5)
  },
  acceptBtn: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  rejectBtn: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
