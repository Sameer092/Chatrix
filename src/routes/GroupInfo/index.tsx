import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Modal, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { connect } from 'react-redux';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { showMessage } from 'react-native-flash-message';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Regular } from '@fonts';
import { wp, hp, isUserOnline } from '@utils/utilities';
import { Header, Avatar, Button, ListLoader } from '@components/common';
import { uploadGroupAvatar } from '@library/storage';
import * as GroupActions from '@store/Groups/actions';
import * as FriendActions from '@store/Friends/actions';
import { createNotification } from '@store/Notifications/actions';
import { showHUD, hideHUD } from '@store/Loader/actions';
import { actionFailed, loadFailed } from '@utils/errors';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...GroupActions, ...FriendActions, createNotification, showHUD, hideHUD });

function GroupInfo({ navigation, route, user, getGroup, getGroupMembers, updateGroup, addMember, removeMember, leaveGroup, getFriends, createNotification, showHUD, hideHUD }) {
  const { groupId } = route.params;
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avatarUri, setAvatarUri] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [friends, setFriends] = useState([]);
  const [selectedAdd, setSelectedAdd] = useState([]);

  const load = useCallback(() => {
    if (!user) return;
    getGroup(groupId, user.id).then((g) => {
      setGroup(g);
      setName(g.name);
      setDescription(g.description || '');
    }).catch(loadFailed);
    getGroupMembers(groupId).then(setMembers).catch(() => {});
  }, [user, groupId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const isAdmin = group && group.my_role === 'admin';

  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled) setAvatarUri(result.assets[0].uri);
  };

  const onSave = async () => {
    showHUD('Saving');
    try {
      const updates = { name: name.trim(), description: description.trim() || null };
      if (avatarUri) updates.avatar_url = await uploadGroupAvatar(groupId, avatarUri);
      await updateGroup(groupId, updates);
      hideHUD();
      setEditing(false);
      setAvatarUri(null);
      load();
    } catch (e) {
      hideHUD();
      showMessage({ message: 'Could not update the group', type: 'danger' });
    }
  };

  const onRemove = (p) => {
    Alert.alert('Remove member', `Remove ${p.name} from the group?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeMember(groupId, p.id).then(load).catch(actionFailed('Could not remove this member')) },
    ]);
  };

  const onLeave = () => {
    Alert.alert('Leave Group', `Leave "${group && group.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => leaveGroup(groupId, user.id).then(() => navigation.navigate('Main')).catch(actionFailed('Could not leave the group')) },
    ]);
  };

  const openAdd = () => {
    setSelectedAdd([]);
    setShowAdd(true);
    getFriends(user.id).then(setFriends).catch(() => {});
  };

  const toggleAdd = (id) => {
    setSelectedAdd((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const onAddMembers = async () => {
    if (!selectedAdd.length) return;
    showHUD('Adding');
    try {
      for (const uid of selectedAdd) {
        await addMember(groupId, uid);
        await createNotification({ userId: uid, actorId: user.id, type: 'group_invite', entityId: groupId, entityType: 'group' });
      }
      hideHUD();
      setShowAdd(false);
      setSelectedAdd([]);
      load();
    } catch (e) {
      hideHUD();
      showMessage({ message: 'Could not add members', type: 'danger' });
    }
  };

  const memberIds = new Set(members.map((m) => m.profile && m.profile.id));
  const addable = friends.map((f) => f.friend).filter((p) => p && !memberIds.has(p.id));

  if (!group) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Header title="Group Info" onBack={() => navigation.goBack()} />
        <ListLoader />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header
        title="Group Info"
        onBack={() => navigation.goBack()}
        right={
          isAdmin ? (
            <TouchableOpacity onPress={() => (editing ? onSave() : setEditing(true))}>
              <Text style={styles.action}>{editing ? 'Save' : 'Edit'}</Text>
            </TouchableOpacity>
          ) : null
        }
      />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.topSection}>
          <TouchableOpacity disabled={!editing} onPress={pickAvatar} activeOpacity={0.85} style={styles.avatarWrap}>
            {avatarUri || (group && group.avatar_url) ? (
              <Image source={{ uri: avatarUri || (group && group.avatar_url) }} style={styles.avatar} contentFit="cover" />
            ) : (
              <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatar}>
                <Text style={styles.avatarLetter}>{group && group.name ? group.name[0].toUpperCase() : 'G'}</Text>
              </LinearGradient>
            )}
            {editing ? (
              <View style={styles.avatarBadge}>
                <Icon name="camera" size={wp(3.6)} color={colors.white} />
              </View>
            ) : null}
          </TouchableOpacity>
          {editing ? (
            <TextInput
              style={styles.nameInput}
              value={name}
              onChangeText={setName}
              placeholder="Group name"
              placeholderTextColor={colors.placeholder}
              maxLength={50}
            />
          ) : (
            <Text style={styles.groupName}>{group && group.name}</Text>
          )}
          <View style={styles.memberCountPill}>
            <Icon name="people" size={wp(3.4)} color={colors.primaryLight} />
            <Text style={styles.memberCount}>{(group && group.member_count) || members.length} members</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>DESCRIPTION</Text>
        <View style={styles.card}>
          {editing ? (
            <TextInput
              style={styles.descInput}
              value={description}
              onChangeText={setDescription}
              placeholder="Add a group description..."
              placeholderTextColor={colors.placeholder}
              multiline
              maxLength={200}
            />
          ) : (
            <Text style={[styles.descText, !(group && group.description) && styles.descMuted]}>
              {(group && group.description) || 'No description'}
            </Text>
          )}
        </View>

        <View style={styles.membersHeader}>
          <Text style={styles.sectionLabelInline}>MEMBERS ({members.length})</Text>
          {isAdmin ? (
            <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
              <Icon name="person-add" size={wp(4)} color={colors.primary} />
              <Text style={styles.addBtnText}>Add</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <View style={styles.card}>
          {members.map((member) => {
            const p = member.profile;
            if (!p) return null;
            const isSelf = p.id === user.id;
            return (
              <View key={member.id} style={styles.memberRow}>
                <Avatar
                  uri={p.avatar_url}
                  name={p.name}
                  size={wp(11)}
                  online={isUserOnline(p.is_online, p.last_seen)}
                  onPress={!isSelf ? () => navigation.navigate('UserProfile', { userId: p.id }) : undefined}
                />
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{p.name}{isSelf ? ' (You)' : ''}</Text>
                  <Text style={styles.memberUsername}>@{p.username}</Text>
                </View>
                {member.role === 'admin' ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>Admin</Text>
                  </View>
                ) : null}
                {isAdmin && !isSelf && member.role !== 'admin' ? (
                  <TouchableOpacity onPress={() => onRemove(p)} style={styles.removeBtn}>
                    <Icon name="remove-circle-outline" size={wp(5.5)} color={colors.danger} />
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={styles.leaveSection}>
          <Button label="Leave Group" onPress={onLeave} variant="outline" />
        </View>
      </ScrollView>

      <Modal visible={showAdd} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowAdd(false)}>
        <SafeAreaView style={styles.safe} edges={['top']}>
          <Header
            title="Add Members"
            onBack={() => setShowAdd(false)}
            right={
              <TouchableOpacity onPress={onAddMembers} disabled={!selectedAdd.length}>
                <Text style={[styles.action, !selectedAdd.length && styles.actionDisabled]}>
                  {selectedAdd.length ? `Add (${selectedAdd.length})` : 'Add'}
                </Text>
              </TouchableOpacity>
            }
          />
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            {addable.length === 0 ? (
              <Text style={styles.emptyAdd}>All your friends are already in this group.</Text>
            ) : (
              <View style={[styles.card, { marginTop: hp(2) }]}>
                {addable.map((p) => {
                  const checked = selectedAdd.includes(p.id);
                  return (
                    <TouchableOpacity key={p.id} style={styles.memberRow} onPress={() => toggleAdd(p.id)} activeOpacity={0.7}>
                      <Avatar uri={p.avatar_url} name={p.name} size={wp(11)} online={isUserOnline(p.is_online, p.last_seen)} />
                      <View style={styles.memberInfo}>
                        <Text style={styles.memberName}>{p.name}</Text>
                        <Text style={styles.memberUsername}>@{p.username}</Text>
                      </View>
                      <View style={[styles.checkbox, checked && styles.checkboxOn]}>
                        {checked ? <Icon name="checkmark" size={wp(4)} color={colors.white} /> : null}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

export default enhancer(GroupInfo);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  action: {
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.primary,
  },
  actionDisabled: {
    opacity: 0.4,
  },
  content: {
    paddingBottom: hp(4),
  },
  topSection: {
    alignItems: 'center',
    paddingVertical: hp(3),
  },
  avatarWrap: {
    position: 'relative',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 8,
  },
  avatar: {
    width: wp(28),
    height: wp(28),
    borderRadius: wp(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontWeight: Bold,
    fontSize: wp(11),
    color: colors.white,
  },
  avatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: wp(8),
    height: wp(8),
    borderRadius: wp(4),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.background,
  },
  groupName: {
    fontWeight: Bold,
    fontSize: wp(6),
    color: colors.txtDark,
    marginTop: hp(1.8),
    letterSpacing: -0.3,
  },
  nameInput: {
    fontWeight: SemiBold,
    fontSize: wp(4.6),
    color: colors.txtDark,
    backgroundColor: colors.input,
    borderRadius: wp(3),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    marginTop: hp(1.6),
    minWidth: wp(55),
    textAlign: 'center',
  },
  memberCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.4),
    marginTop: hp(1),
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: wp(5),
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  memberCount: {
    fontWeight: SemiBold,
    fontSize: wp(3.3),
    color: colors.primaryLight,
  },
  sectionLabel: {
    fontWeight: SemiBold,
    fontSize: wp(3),
    letterSpacing: 0.8,
    color: colors.txtSecondary,
    paddingHorizontal: wp(5),
    marginBottom: hp(1),
  },
  sectionLabelInline: {
    fontWeight: SemiBold,
    fontSize: wp(3),
    letterSpacing: 0.8,
    color: colors.txtSecondary,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: wp(4.5),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    marginHorizontal: wp(5),
    marginBottom: hp(2),
    paddingHorizontal: wp(4),
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 2,
  },
  descInput: {
    fontWeight: Regular,
    fontSize: wp(3.6),
    color: colors.txtDark,
    paddingVertical: hp(1.6),
    minHeight: hp(7),
    textAlignVertical: 'top',
  },
  descText: {
    fontWeight: Regular,
    fontSize: wp(3.6),
    color: colors.txtDark,
    paddingVertical: hp(1.6),
    lineHeight: hp(2.6),
  },
  descMuted: {
    color: colors.txtSecondary,
  },
  membersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(5),
    marginBottom: hp(1),
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.2),
  },
  addBtnText: {
    fontWeight: SemiBold,
    fontSize: wp(3.4),
    color: colors.primary,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: hp(1.4),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
    gap: wp(3.5),
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontWeight: SemiBold,
    fontSize: wp(4),
    color: colors.txtDark,
  },
  memberUsername: {
    fontWeight: Regular,
    fontSize: wp(3.2),
    color: colors.txtSecondary,
    marginTop: 2,
  },
  badge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: wp(2.4),
    paddingVertical: hp(0.4),
    borderRadius: wp(2.2),
    borderWidth: 1,
    borderColor: colors.primary,
  },
  badgeText: {
    fontWeight: SemiBold,
    fontSize: wp(2.7),
    color: colors.primaryLight,
    letterSpacing: 0.3,
  },
  removeBtn: {
    marginLeft: wp(2),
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
  leaveSection: {
    paddingHorizontal: wp(5),
    marginTop: hp(2),
  },
  emptyAdd: {
    fontWeight: Regular,
    fontSize: wp(3.6),
    color: colors.txtSecondary,
    textAlign: 'center',
    padding: wp(8),
    lineHeight: hp(2.6),
  },
});
