import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { EmptyState, ListLoader } from '@components/common';
import GroupItem from '@components/GroupItem';
import * as GroupActions from '@store/Groups/actions';
import { loadFailed } from '@utils/errors';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...GroupActions });

function Groups({ navigation, user, getUserGroups }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (user) getUserGroups(user.id).then(setGroups).catch(loadFailed).finally(() => setLoading(false));
    }, [user]),
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Groups</Text>
          <Text style={styles.subtitle}>Your communities & circles</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('CreateGroup')} activeOpacity={0.9} style={styles.createBtn}>
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.createGradient}
          >
            <Icon name="add" size={wp(4.8)} color={colors.white} />
            <Text style={styles.createText}>New Group</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
      <FlatList
        data={groups}
        keyExtractor={(g) => g.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          loading ? (
            <ListLoader />
          ) : (
            <EmptyState
              icon="people-outline"
              title="No groups yet"
              description="Create a group and start chatting with multiple friends at once"
              actionLabel="Create Group"
              onAction={() => navigation.navigate('CreateGroup')}
            />
          )
        }
        renderItem={({ item }) => (
          <GroupItem
            group={item}
            onPress={() => navigation.navigate('GroupChat', { groupId: item.id, groupName: item.name, avatar: item.avatar_url })}
          />
        )}
      />
    </SafeAreaView>
  );
}

export default enhancer(Groups);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(5),
    paddingTop: hp(1.4),
    paddingBottom: hp(2),
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontWeight: Bold,
    fontSize: wp(7.2),
    color: colors.txtDark,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontWeight: SemiBold,
    fontSize: wp(3.3),
    color: colors.txtSecondary,
    marginTop: hp(0.3),
  },
  createBtn: {
    borderRadius: wp(6),
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  createGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.1),
  },
  createText: {
    fontWeight: SemiBold,
    fontSize: wp(3.4),
    color: colors.white,
  },
  list: {
    paddingHorizontal: wp(5),
    paddingBottom: hp(12),
    gap: hp(1.6),
    flexGrow: 1,
  },
});
