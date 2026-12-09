import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Medium, Regular } from '@fonts';
import { wp, hp, isUserOnline } from '@utils/utilities';
import { Avatar, EmptyState } from '@components/common';
import * as UserActions from '@store/Users/actions';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...UserActions });

function Search({ navigation, searchUsers }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      setSearched(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(() => {
      searchUsers(term)
        .then((data) => {
          setResults(data || []);
          setSearched(true);
        })
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  const renderUser = ({ item }) => (
    <TouchableOpacity
      style={styles.userRow}
      activeOpacity={0.8}
      onPress={() => navigation.navigate('UserProfile', { userId: item.id })}
    >
      <Avatar uri={item.avatar_url} name={item.name} size={wp(13)} online={isUserOnline(item.is_online, item.last_seen)} />
      <View style={styles.userInfo}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.username}>@{item.username}</Text>
        {item.bio ? <Text style={styles.bio} numberOfLines={1}>{item.bio}</Text> : null}
      </View>
      <View style={styles.chevronCircle}>
        <Icon name="chevron-forward" size={wp(4)} color={colors.txtTertiary} />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.85}>
          <Icon name="chevron-back" size={wp(5.6)} color={colors.txtDark} />
        </TouchableOpacity>
        <View style={styles.searchBar}>
          <Icon name="search" size={wp(4.6)} color={colors.txtTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or username..."
            placeholderTextColor={colors.placeholder}
            value={query}
            onChangeText={setQuery}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
              <Icon name="close-circle" size={wp(4.8)} color={colors.txtTertiary} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={renderUser}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            searched ? (
              <EmptyState icon="search-outline" title="No users found" description={`No results for "${query.trim()}"`} />
            ) : (
              <View style={styles.hint}>
                <View style={styles.hintIconCircle}>
                  <Icon name="people-outline" size={wp(10)} color={colors.primary} />
                </View>
                <Text style={styles.hintTitle}>Find your people</Text>
                <Text style={styles.hintText}>Search for people by their name or username</Text>
              </View>
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

export default enhancer(Search);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    gap: wp(2.5)
  },
  backBtn: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.input,
    borderRadius: wp(6),
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: wp(4),
    height: hp(6.2),
    gap: wp(2.5)
  },
  searchInput: {
    flex: 1,
    fontWeight: Regular,
    fontSize: wp(3.9),
    color: colors.txtDark,
    paddingVertical: 0
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  list: {
    flexGrow: 1,
    paddingHorizontal: wp(4),
    paddingTop: hp(1),
    paddingBottom: hp(4)
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(3.5),
    paddingVertical: hp(1.4),
    marginBottom: hp(1.2),
    gap: wp(3.5),
    backgroundColor: colors.surface,
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: colors.border
  },
  userInfo: {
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
  bio: {
    fontWeight: Regular,
    fontSize: wp(3),
    color: colors.txtTertiary,
    marginTop: 3
  },
  chevronCircle: {
    width: wp(8),
    height: wp(8),
    borderRadius: wp(4),
    backgroundColor: colors.input,
    alignItems: 'center',
    justifyContent: 'center'
  },
  hint: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: wp(10),
    marginTop: hp(8),
    gap: hp(1.5)
  },
  hintIconCircle: {
    width: wp(22),
    height: wp(22),
    borderRadius: wp(11),
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(1)
  },
  hintTitle: {
    fontWeight: Bold,
    fontSize: wp(4.6),
    color: colors.txtDark
  },
  hintText: {
    fontWeight: Regular,
    fontSize: wp(3.7),
    color: colors.txtSecondary,
    textAlign: 'center',
    lineHeight: hp(2.8)
  }
});
