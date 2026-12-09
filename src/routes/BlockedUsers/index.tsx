import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import { showMessage } from 'react-native-flash-message';
import colors from '@colors';
import { Bold, Regular, SemiBold } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Header, Avatar, EmptyState, ListLoader } from '@components/common';
import * as UserActions from '@store/Users/actions';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...UserActions });

function BlockedUsers({ navigation, user, getBlockedUsers, unblockUser }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      getBlockedUsers()
        .then(setItems)
        .catch(() => showMessage({ message: 'Could not load blocked users', type: 'danger' }))
        .finally(() => setLoading(false));
    }, []),
  );

  const onUnblock = async (blockedId) => {
    try {
      await unblockUser(user.id, blockedId);
      setItems((prev) => prev.filter((row) => row.blocked_id !== blockedId));
    } catch (e) {
      showMessage({ message: 'Could not unblock this user', type: 'danger' });
    }
  };

  const renderItem = ({ item }) => {
    const profile = item.profile || {};
    return (
      <View style={styles.row}>
        <Avatar uri={profile.avatar_url} name={profile.name} size={wp(12)} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>{profile.name || 'User'}</Text>
          {profile.username ? <Text style={styles.username} numberOfLines={1}>@{profile.username}</Text> : null}
        </View>
        <TouchableOpacity style={styles.unblockBtn} onPress={() => onUnblock(item.blocked_id)} activeOpacity={0.8}>
          <Text style={styles.unblockText}>Unblock</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header title="Blocked Users" onBack={() => navigation.goBack()} />
      <FlatList
        data={items}
        keyExtractor={(item) => item.blocked_id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          loading ? (
            <ListLoader />
          ) : (
            <EmptyState
              icon="shield-checkmark-outline"
              title="No blocked users"
              description="People you block will appear here"
            />
          )
        }
      />
    </SafeAreaView>
  );
}

export default enhancer(BlockedUsers);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  list: {
    flexGrow: 1,
    padding: wp(4),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border,
    padding: wp(3.5),
    marginBottom: hp(1.2),
  },
  info: {
    flex: 1,
    marginHorizontal: wp(3),
  },
  name: {
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.txtDark,
  },
  username: {
    fontWeight: Regular,
    fontSize: wp(3.4),
    color: colors.txtSecondary,
    marginTop: 2,
  },
  unblockBtn: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(1),
    borderRadius: wp(5),
    borderWidth: 1,
    borderColor: colors.primary,
  },
  unblockText: {
    fontWeight: SemiBold,
    fontSize: wp(3.5),
    color: colors.primary,
  },
});
