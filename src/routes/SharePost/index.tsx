import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import { showMessage } from 'react-native-flash-message';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Medium, Regular, ExtraBold } from '@fonts';
import { wp, hp, isUserOnline } from '@utils/utilities';
import { encodeSharedPost } from '@utils/messageContent';
import { Header, Avatar } from '@components/common';
import { supabase } from '@library/supabase';
import { showHUD, hideHUD } from '@store/Loader/actions';
import { getFriends } from '@store/Friends/actions';
import { getOrCreateConversation, sendMessage } from '@store/Chat/actions';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { getFriends, getOrCreateConversation, sendMessage, showHUD, hideHUD });

function SharePost({ navigation, route, user, getFriends, getOrCreateConversation, sendMessage, showHUD, hideHUD }) {
  const post = route.params && route.params.post;
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [friends, setFriends] = useState([]);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (user) getFriends(user.id).then(setFriends).catch(() => {});
  }, [user]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 400);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (debounced.length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    supabase
      .rpc('search_users', { query: debounced, page_limit: 20, page_offset: 0 })
      .then(({ data }) => setResults(data || []))
      .catch(() => setResults([]))
      .finally(() => setSearching(false));
  }, [debounced]);

  const friendProfiles = friends.map((f) => f.friend).filter(Boolean);
  const searching2 = debounced.length >= 2;
  const list = searching2 ? results : friendProfiles;

  const isSelected = (id) => selected.some((u) => u.id === id);
  const toggle = (person) =>
    setSelected((prev) =>
      prev.some((u) => u.id === person.id) ? prev.filter((u) => u.id !== person.id) : [...prev, person],
    );

  const send = async () => {
    if (!user || sending || selected.length === 0) return;
    setSending(true);
    showHUD();
    try {
      const payload = encodeSharedPost(post);
      for (const person of selected) {
        const conversationId = await getOrCreateConversation(person.id);
        await sendMessage({ conversationId, senderId: user.id, content: payload, messageType: 'text' });
      }
      const n = selected.length;
      showMessage({ message: `Post shared with ${n} ${n === 1 ? 'person' : 'people'}.`, type: 'success' });
      navigation.goBack();
    } catch (e) {
      showMessage({ message: 'Could not share the post. Please try again.', type: 'danger' });
    } finally {
      setSending(false);
      hideHUD();
    }
  };

  const canSend = selected.length > 0 && !sending;

  const renderUser = useCallback(
    ({ item }) => {
      const checked = isSelected(item.id);
      return (
        <TouchableOpacity style={styles.userRow} onPress={() => toggle(item)} activeOpacity={0.7}>
          <Avatar
            uri={item.avatar_url}
            name={item.name}
            size={wp(11.5)}
            online={isUserOnline(item.is_online, item.last_seen)}
          />
          <View style={styles.userInfo}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.username}>@{item.username}</Text>
          </View>
          <View style={[styles.checkbox, checked && styles.checkboxOn]}>
            {checked ? <Icon name="checkmark" size={wp(4)} color={colors.white} /> : null}
          </View>
        </TouchableOpacity>
      );
    },
    [selected],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header
        title="Share Post"
        onBack={navigation.goBack}
        right={
          <TouchableOpacity onPress={send} disabled={!canSend}>
            <Text style={[styles.send, !canSend && styles.sendDisabled]}>
              {sending ? 'Sending' : `Send${selected.length ? ` (${selected.length})` : ''}`}
            </Text>
          </TouchableOpacity>
        }
      />

      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Icon name="search-outline" size={wp(4.5)} color={colors.txtSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search people by username"
            placeholderTextColor={colors.placeholder}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 ? (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Icon name="close-circle" size={wp(4.5)} color={colors.txtSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {selected.length > 0 ? (
        <View style={styles.chips}>
          {selected.map((u) => (
            <TouchableOpacity key={u.id} style={styles.chip} onPress={() => toggle(u)}>
              <Text style={styles.chipText}>{u.username}</Text>
              <Icon name="close" size={wp(3.4)} color={colors.primary} />
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      <Text style={styles.sectionLabel}>{searching2 ? 'SEARCH RESULTS' : 'FRIENDS'}</Text>

      {searching && searching2 ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: hp(3) }} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(item) => item.id}
          renderItem={renderUser}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {searching2 ? 'No users found.' : 'No friends yet — search for someone by username above.'}
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

export default enhancer(SharePost);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  send: {
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.primary
  },
  sendDisabled: {
    opacity: 0.4
  },
  searchWrap: {
    paddingHorizontal: wp(5),
    paddingTop: hp(2)
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2.5),
    backgroundColor: colors.input,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: wp(4),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.4)
  },
  searchInput: {
    flex: 1,
    fontWeight: Regular,
    fontSize: wp(3.8),
    color: colors.txtDark,
    padding: 0
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(2),
    paddingHorizontal: wp(5),
    paddingTop: hp(1.6)
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
    backgroundColor: colors.primarySoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.primary,
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.7),
    borderRadius: wp(4)
  },
  chipText: {
    fontWeight: SemiBold,
    fontSize: wp(3.2),
    color: colors.primary
  },
  sectionLabel: {
    fontWeight: ExtraBold,
    fontSize: wp(3),
    letterSpacing: 1,
    color: colors.txtSecondary,
    paddingHorizontal: wp(5),
    marginTop: hp(2.2),
    marginBottom: hp(0.8)
  },
  list: {
    paddingBottom: hp(5),
    paddingTop: hp(0.5)
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: wp(4),
    paddingHorizontal: wp(3.5),
    paddingVertical: hp(1.2),
    marginBottom: hp(1),
    gap: wp(3.5),
    backgroundColor: colors.card,
    borderRadius: wp(4),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border
  },
  userInfo: {
    flex: 1
  },
  name: {
    fontWeight: SemiBold,
    fontSize: wp(4),
    color: colors.txtDark
  },
  username: {
    fontWeight: Regular,
    fontSize: wp(3.3),
    color: colors.txtSecondary,
    marginTop: 2
  },
  checkbox: {
    width: wp(6.5),
    height: wp(6.5),
    borderRadius: wp(3.25),
    borderWidth: 2,
    borderColor: colors.txtSecondary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  checkboxOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  empty: {
    fontWeight: Regular,
    fontSize: wp(3.6),
    color: colors.txtSecondary,
    textAlign: 'center',
    marginTop: hp(4),
    paddingHorizontal: wp(10),
    lineHeight: hp(2.6)
  }
});
