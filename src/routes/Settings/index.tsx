import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Medium, Regular } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Header, Avatar } from '@components/common';
import * as AuthActions from '@store/Auth/actions';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...AuthActions });

function Settings({ navigation, user, signOut }) {
  const onSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  const sections = [
    {
      title: 'Account',
      items: [
        { icon: 'person-outline', label: 'Edit Profile', onPress: () => navigation.navigate('EditProfile') },
        { icon: 'people-outline', label: 'Friends', onPress: () => navigation.navigate('Friends') },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: 'help-circle-outline', label: 'Help & Support', onPress: () => {} },
        { icon: 'shield-outline', label: 'Privacy Policy', onPress: () => {} },
        { icon: 'document-text-outline', label: 'Terms of Service', onPress: () => {} },
      ],
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header title="Settings" onBack={() => navigation.goBack()} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: hp(4) }}>
        <TouchableOpacity style={styles.profileCard} onPress={() => navigation.navigate('EditProfile')}>
          <Avatar uri={user && user.avatar_url} name={user && user.name} size={wp(15)} />
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user && user.name}</Text>
            <Text style={styles.profileUsername}>@{user && user.username}</Text>
            <Text style={styles.editLink}>Edit Profile</Text>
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
            <TouchableOpacity style={styles.rowItem} onPress={onSignOut} activeOpacity={0.7}>
              <View style={styles.iconBoxDanger}>
                <Icon name="log-out-outline" size={wp(5)} color={colors.danger} />
              </View>
              <Text style={styles.labelDanger}>Sign Out</Text>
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
    borderRadius: wp(4.5),
    backgroundColor: colors.surface,
    gap: wp(4)
  },
  profileInfo: {
    flex: 1
  },
  profileName: {
    fontWeight: Bold,
    fontSize: wp(4.5),
    color: colors.txtDark
  },
  profileUsername: {
    fontWeight: Regular,
    fontSize: wp(3.3),
    color: colors.txtSecondary,
    marginTop: 2
  },
  editLink: {
    fontWeight: SemiBold,
    fontSize: wp(3.3),
    color: colors.primary,
    marginTop: hp(0.7)
  },
  section: {
    marginBottom: hp(1.5)
  },
  sectionTitle: {
    fontWeight: Bold,
    fontSize: wp(3),
    letterSpacing: 1,
    color: colors.txtSecondary,
    paddingHorizontal: wp(6),
    paddingBottom: hp(1)
  },
  card: {
    marginHorizontal: wp(4),
    borderRadius: wp(4),
    backgroundColor: colors.surface,
    overflow: 'hidden'
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    gap: wp(3.5)
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
  },
  iconBox: {
    width: wp(9.5),
    height: wp(9.5),
    borderRadius: wp(2.8),
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  iconBoxDanger: {
    width: wp(9.5),
    height: wp(9.5),
    borderRadius: wp(2.8),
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
    fontWeight: Regular,
    fontSize: wp(3.2),
    color: colors.txtSecondary,
    paddingVertical: hp(3)
  }
});
