import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { showMessage } from 'react-native-flash-message';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Regular } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Header, Avatar } from '@components/common';
import { uploadGroupAvatar } from '@library/storage';
import * as GroupActions from '@store/Groups/actions';
import * as FriendActions from '@store/Friends/actions';
import { showHUD, hideHUD } from '@store/Loader/actions';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...GroupActions, ...FriendActions, showHUD, hideHUD });

function CreateGroup({ navigation, user, createGroup, getFriends, showHUD, hideHUD }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avatarUri, setAvatarUri] = useState(null);
  const [friends, setFriends] = useState([]);
  const [selected, setSelected] = useState([]);

  useEffect(() => {
    if (user) getFriends(user.id).then(setFriends).catch(() => {});
  }, [user]);

  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled) setAvatarUri(result.assets[0].uri);
  };

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const canCreate = name.trim().length > 0 && selected.length >= 1;

  const onCreate = async () => {
    if (!canCreate) return;
    showHUD('Creating group');
    try {
      let avatarUrl;
      if (avatarUri) avatarUrl = await uploadGroupAvatar(`group_${Date.now()}`, avatarUri);
      await createGroup({
        name: name.trim(),
        description: description.trim() || undefined,
        avatarUrl,
        memberIds: selected,
        createdBy: user.id,
      });
      hideHUD();
      navigation.goBack();
    } catch (e) {
      hideHUD();
      showMessage({ message: 'Failed to create group', type: 'danger' });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header
        title="New Group"
        onBack={() => navigation.goBack()}
        right={
          <TouchableOpacity onPress={onCreate} disabled={!canCreate}>
            <Text style={[styles.create, !canCreate && styles.createDisabled]}>Create</Text>
          </TouchableOpacity>
        }
      />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.avatarSection}>
          <TouchableOpacity onPress={pickAvatar} activeOpacity={0.8} style={styles.avatarWrap}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatar} contentFit="cover" />
            ) : (
              <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.avatar}>
                <Icon name="camera" size={wp(8)} color={colors.white} />
              </LinearGradient>
            )}
            <View style={styles.avatarBadge}>
              <Icon name="camera" size={wp(4)} color={colors.white} />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <TextInput
            style={styles.nameInput}
            placeholder="Group Name"
            placeholderTextColor={colors.placeholder}
            value={name}
            onChangeText={setName}
            maxLength={50}
          />
          <TextInput
            style={styles.descInput}
            placeholder="Group description (optional)"
            placeholderTextColor={colors.placeholder}
            value={description}
            onChangeText={setDescription}
            multiline
            maxLength={200}
          />
        </View>

        <Text style={styles.sectionLabel}>ADD MEMBERS ({selected.length} selected)</Text>
        <View style={styles.card}>
          {friends.length === 0 ? (
            <Text style={styles.empty}>Add friends first to create a group with them</Text>
          ) : (
            friends.map((friendship) => {
              const friend = friendship.friend;
              if (!friend) return null;
              const isSelected = selected.includes(friend.id);
              return (
                <TouchableOpacity key={friend.id} style={styles.friendRow} onPress={() => toggle(friend.id)} activeOpacity={0.7}>
                  <Avatar uri={friend.avatar_url} name={friend.name} size={wp(11)} />
                  <View style={styles.friendInfo}>
                    <Text style={styles.friendName}>{friend.name}</Text>
                    <Text style={styles.friendUsername}>@{friend.username}</Text>
                  </View>
                  <View style={[styles.checkbox, isSelected && styles.checkboxOn]}>
                    {isSelected ? <Icon name="checkmark" size={wp(4)} color={colors.white} /> : null}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default enhancer(CreateGroup);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  create: {
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.primary,
  },
  createDisabled: {
    opacity: 0.4,
  },
  content: {
    paddingBottom: hp(4),
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: hp(3),
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: wp(24),
    height: wp(24),
    borderRadius: wp(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: wp(7),
    height: wp(7),
    borderRadius: wp(3.5),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: wp(4),
    marginHorizontal: wp(5),
    marginBottom: hp(2),
    paddingHorizontal: wp(4),
  },
  nameInput: {
    fontWeight: SemiBold,
    fontSize: wp(4.4),
    color: colors.txtDark,
    paddingVertical: hp(1.8),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  descInput: {
    fontWeight: Regular,
    fontSize: wp(3.6),
    color: colors.txtDark,
    paddingVertical: hp(1.6),
    minHeight: hp(7),
    textAlignVertical: 'top',
  },
  sectionLabel: {
    fontWeight: SemiBold,
    fontSize: wp(3),
    letterSpacing: 0.8,
    color: colors.txtSecondary,
    paddingHorizontal: wp(5),
    marginBottom: hp(1),
  },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: hp(1.6),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
    gap: wp(3.5),
  },
  friendInfo: {
    flex: 1,
  },
  friendName: {
    fontWeight: SemiBold,
    fontSize: wp(4),
    color: colors.txtDark,
  },
  friendUsername: {
    fontWeight: Regular,
    fontSize: wp(3.2),
    color: colors.txtSecondary,
    marginTop: 2,
  },
  checkbox: {
    width: wp(6.5),
    height: wp(6.5),
    borderRadius: wp(3.25),
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  empty: {
    fontWeight: Regular,
    fontSize: wp(3.6),
    color: colors.txtSecondary,
    textAlign: 'center',
    paddingVertical: hp(3),
  },
});
