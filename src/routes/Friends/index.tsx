import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Medium, Regular } from '@fonts';
import { wp, hp, isUserOnline } from '@utils/utilities';
import { Header, Avatar, EmptyState } from '@components/common';
import * as FriendActions from '@store/Friends/actions';
import * as NotificationActions from '@store/Notifications/actions';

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

  const load = useCallback(() => {
    if (!user) return;
    getFriends(user.id).then(setFriends).catch(() => {});
    getFriendRequests(user.id).then(setRequests).catch(() => {});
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
        activeOpacity={0.7}
        onPress={() => navigation.navigate('UserProfile', { userId: friend.id })}
      >
        <Avatar uri={friend.avatar_url} name={friend.name} size={wp(13)} online={isUserOnline(friend.is_online, friend.last_seen)} />
        <View style={styles.info}>
          <Text style={styles.name}>{friend.name}</Text>
          <Text style={styles.username}>@{friend.username}</Text>
        </View>
        <TouchableOpacity onPress={() => onUnfriend(friend)} style={styles.iconBtn}>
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
        <TouchableOpacity style={styles.acceptBtn} onPress={() => onAccept(item)}>
          <Icon name="checkmark" size={wp(4.6)} color={colors.white} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.rejectBtn} onPress={() => onReject(item.id)}>
          <Icon name="close" size={wp(4.6)} color={colors.txtSecondary} />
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
          <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabActive]} onPress={() => setTab(t)}>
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
            <EmptyState
              icon="people-outline"
              title="No friends yet"
              description="Search for people you know and send them a friend request"
              actionLabel="Find Friends"
              onAction={() => navigation.navigate('Search')}
            />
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
            <EmptyState
              icon="mail-open-outline"
              title="No pending requests"
              description="When someone sends you a friend request, it will appear here"
            />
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
    margin: wp(4),
    padding: wp(1),
    borderRadius: wp(3),
    backgroundColor: colors.surface
  },
  tab: {
    flex: 1,
    paddingVertical: hp(1.1),
    alignItems: 'center',
    borderRadius: wp(2.5)
  },
  tabActive: {
    backgroundColor: colors.primarySoft
  },
  tabText: {
    fontWeight: Medium,
    fontSize: wp(3.5),
    color: colors.txtSecondary
  },
  tabTextActive: {
    fontWeight: Bold,
    color: colors.primary
  },
  list: {
    flexGrow: 1,
    paddingBottom: hp(4)
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(5),
    paddingVertical: hp(1.6),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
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
    fontWeight: Regular,
    fontSize: wp(3.3),
    color: colors.txtSecondary,
    marginTop: 2
  },
  iconBtn: {
    padding: wp(1.5)
  },
  actions: {
    flexDirection: 'row',
    gap: wp(2.5)
  },
  acceptBtn: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(4.5),
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center'
  },
  rejectBtn: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(4.5),
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
