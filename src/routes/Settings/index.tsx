import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Medium, Regular } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Header, Avatar } from '@components/common';
import { showMessage } from 'react-native-flash-message';
import * as AuthActions from '@store/Auth/actions';
import * as LoaderActions from '@store/Loader/actions';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...AuthActions, ...LoaderActions });

function Settings({ navigation, user, signOut, deleteAccount, showHUD, hideHUD }) {
  const onSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  const runDelete = async () => {
    showHUD('Deleting account');
    try {
      await deleteAccount();
    } catch (e) {
      showMessage({ message: 'Could not delete your account. Please try again.', type: 'danger' });
    } finally {
      hideHUD();
    }
  };

  // Two confirmations: deleting an account cannot be undone.
  const onDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This permanently deletes your profile, posts, comments, messages, friends and uploaded files. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Are you sure?', `The account @${(user && user.username) || ''} will be deleted for good.`, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete my account', style: 'destructive', onPress: runDelete },
            ]),
        },
      ],
    );
  };

  const sections = [
    {
      title: 'Account',
      items: [
        { icon: 'person-outline', label: 'Edit Profile', onPress: () => navigation.navigate('EditProfile') },
        { icon: 'people-outline', label: 'Friends', onPress: () => navigation.navigate('Friends') },
        { icon: 'ban-outline', label: 'Blocked Users', onPress: () => navigation.navigate('BlockedUsers') },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: 'help-circle-outline', label: 'Help & Support', onPress: () => navigation.navigate('Legal', { doc: 'help' }) },
        { icon: 'shield-outline', label: 'Privacy Policy', onPress: () => navigation.navigate('Legal', { doc: 'privacy' }) },
        { icon: 'document-text-outline', label: 'Terms of Service', onPress: () => navigation.navigate('Legal', { doc: 'terms' }) },
      ],
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header title="Settings" onBack={() => navigation.goBack()} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: hp(4) }}>
        <TouchableOpacity style={styles.profileCard} onPress={() => navigation.navigate('EditProfile')} activeOpacity={0.9}>
          <Avatar uri={user && user.avatar_url} name={user && user.name} size={wp(15)} borderColor={colors.primary} borderWidth={2.5} />
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user && user.name}</Text>
            <Text style={styles.profileUsername}>@{user && user.username}</Text>
            <View style={styles.editPill}>
              <Icon name="create-outline" size={wp(3.4)} color={colors.primary} />
              <Text style={styles.editLink}>Edit Profile</Text>
            </View>
          </View>
          <Icon name="chevron-forward" size={wp(4.5)} color={colors.txtTertiary} />
        </TouchableOpacity>

        {sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title.toUpperCase()}</Text>
            <View style={styles.card}>
              {section.items.map((item, i) => (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.rowItem, i < section.items.length - 1 && styles.rowBorder]}
                  onPress={item.onPress}
                  activeOpacity={0.7}
                >
                  <View style={styles.iconBox}>
                    <Icon name={item.icon} size={wp(5)} color={colors.primary} />
                  </View>
                  <Text style={styles.label}>{item.label}</Text>
                  <Icon name="chevron-forward" size={wp(4.5)} color={colors.txtTertiary} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <View style={styles.section}>
          <View style={styles.card}>
            <TouchableOpacity style={[styles.rowItem, styles.rowBorder]} onPress={onSignOut} activeOpacity={0.7}>
              <View style={styles.iconBoxDanger}>
                <Icon name="log-out-outline" size={wp(5)} color={colors.danger} />
              </View>
              <Text style={styles.labelDanger}>Sign Out</Text>
              <Icon name="chevron-forward" size={wp(4.5)} color={colors.danger} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.rowItem} onPress={onDeleteAccount} activeOpacity={0.7}>
              <View style={styles.iconBoxDanger}>
                <Icon name="trash-outline" size={wp(5)} color={colors.danger} />
              </View>
              <Text style={styles.labelDanger}>Delete Account</Text>
              <Icon name="chevron-forward" size={wp(4.5)} color={colors.danger} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.version}>Chatrix v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

export default enhancer(Settings);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: wp(4),
    padding: wp(4),
    borderRadius: wp(5),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: wp(4)
  },
  profileInfo: {
    flex: 1
  },
  profileName: {
    fontWeight: Bold,
    fontSize: wp(4.7),
    color: colors.txtDark
  },
  profileUsername: {
    fontWeight: Medium,
    fontSize: wp(3.3),
    color: colors.txtSecondary,
    marginTop: 2
  },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: wp(1.2),
    marginTop: hp(0.9),
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.5),
    borderRadius: wp(4),
    backgroundColor: colors.primarySoft
  },
  editLink: {
    fontWeight: SemiBold,
    fontSize: wp(3.2),
    color: colors.primary
  },
  section: {
    marginBottom: hp(1.8)
  },
  sectionTitle: {
    fontWeight: Bold,
    fontSize: wp(3),
    letterSpacing: 1.5,
    color: colors.txtTertiary,
    paddingHorizontal: wp(6),
    paddingBottom: hp(1)
  },
  card: {
    marginHorizontal: wp(4),
    borderRadius: wp(4.5),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden'
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(3.5),
    gap: wp(3.5)
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
  },
  iconBox: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(3),
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  iconBoxDanger: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(3),
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  label: {
    flex: 1,
    fontWeight: Medium,
    fontSize: wp(3.9),
    color: colors.txtDark
  },
  labelDanger: {
    flex: 1,
    fontWeight: SemiBold,
    fontSize: wp(3.9),
    color: colors.danger
  },
  version: {
    textAlign: 'center',
    fontWeight: Medium,
    fontSize: wp(3.2),
    color: colors.txtTertiary,
    paddingVertical: hp(3)
  }
});
