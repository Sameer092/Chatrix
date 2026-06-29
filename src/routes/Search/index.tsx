import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Regular } from '@fonts';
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
      activeOpacity={0.7}
      onPress={() => navigation.navigate('UserProfile', { userId: item.id })}
    >
      <Avatar uri={item.avatar_url} name={item.name} size={wp(13)} online={isUserOnline(item.is_online, item.last_seen)} />
      <View style={styles.userInfo}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.username}>@{item.username}</Text>
        {item.bio ? <Text style={styles.bio} numberOfLines={1}>{item.bio}</Text> : null}
      </View>
      <Icon name="chevron-forward" size={wp(4.5)} color={colors.txtTertiary} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Icon name="chevron-back" size={wp(6)} color={colors.txtDark} />
        </TouchableOpacity>
        <View style={styles.searchBar}>
          <Icon name="search-outline" size={wp(4.5)} color={colors.txtTertiary} />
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
            <TouchableOpacity onPress={() => setQuery('')}>
              <Icon name="close-circle" size={wp(4.5)} color={colors.txtTertiary} />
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
                <Icon name="people-outline" size={wp(12)} color={colors.txtSecondary} />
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
    gap: wp(2)
  },
  backBtn: {
    width: wp(8),
    alignItems: 'center',
    justifyContent: 'center'
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.input,
    borderRadius: wp(3.5),
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: wp(3.5),
    height: hp(6),
    gap: wp(2.5)
  },
  searchInput: {
    flex: 1,
    fontWeight: Regular,
    fontSize: wp(3.8),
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
    paddingBottom: hp(4)
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(5),
    paddingVertical: hp(1.5),
    gap: wp(3.5),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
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
    fontWeight: Regular,
    fontSize: wp(3.3),
    color: colors.txtSecondary,
    marginTop: 2
  },
  bio: {
    fontWeight: Regular,
    fontSize: wp(3),
    color: colors.txtTertiary,
    marginTop: 3
  },
  hint: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: wp(10),
    marginTop: hp(8),
    gap: hp(1.5)
  },
  hintText: {
    fontWeight: Regular,
    fontSize: wp(3.8),
    color: colors.txtSecondary,
    textAlign: 'center',
    lineHeight: hp(2.8)
  }
});
