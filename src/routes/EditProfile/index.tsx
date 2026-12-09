import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import { Formik } from 'formik';
import * as Yup from 'yup';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '@expo/vector-icons/Ionicons';
import { showMessage } from 'react-native-flash-message';
import colors from '@colors';
import { Bold, SemiBold, Medium } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { TextField, Avatar } from '@components/common';
import { uploadAvatar, uploadCover } from '@library/storage';
import * as UserActions from '@store/Users/actions';
import * as AuthActions from '@store/Auth/actions';
import * as LoaderActions from '@store/Loader/actions';

const schema = Yup.object().shape({
  name: Yup.string().trim().min(2, 'Too short').required('Name is required'),
  username: Yup.string().trim().min(3, 'Too short').required('Username is required'),
  bio: Yup.string().max(160, 'Bio is too long'),
});

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...UserActions, ...AuthActions, ...LoaderActions });

function EditProfile({ navigation, user, updateProfile, updateUser, showHUD, hideHUD }) {
  const [avatarUri, setAvatarUri] = useState(null);
  const [coverUri, setCoverUri] = useState(null);

  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled) setAvatarUri(result.assets[0].uri);
  };

  const pickCover = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [16, 9],
    });
    if (!result.canceled) setCoverUri(result.assets[0].uri);
  };

  const submit = async (values) => {
    if (!user) return;
    try {
      showHUD('Saving...');
      const updates = {
        name: values.name.trim(),
        username: values.username.trim().toLowerCase(),
        bio: values.bio,
      };
      if (avatarUri) updates.avatar_url = await uploadAvatar(user.id, avatarUri);
      if (coverUri) updates.cover_url = await uploadCover(user.id, coverUri);
      const updated = await updateProfile(user.id, updates);
      updateUser(updated);
      hideHUD();
      navigation.goBack();
    } catch (e) {
      hideHUD();
      showMessage({ message: 'Error', description: e.message || 'Failed to update profile', type: 'danger' });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Formik
        initialValues={{
          name: (user && user.name) || '',
          username: (user && user.username) || '',
          bio: (user && user.bio) || '',
        }}
        validationSchema={schema}
        onSubmit={submit}
      >
        {({ handleChange, handleSubmit, values, errors, touched }) => (
          <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={styles.header}>
              <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}>
                <Text style={styles.cancel}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={handleSubmit} style={styles.saveBtn}>
                <Text style={styles.save}>Save</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: hp(4) }}>
              <TouchableOpacity activeOpacity={0.9} onPress={pickCover} style={styles.coverContainer}>
                {coverUri ? (
                  <Image source={{ uri: coverUri }} style={styles.cover} contentFit="cover" />
                ) : user && user.cover_url ? (
                  <Image source={{ uri: user.cover_url }} style={styles.cover} contentFit="cover" />
                ) : (
                  <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cover} />
                )}
                <View style={styles.coverOverlay}>
                  <View style={styles.coverPill}>
                    <Icon name="camera" size={wp(4.6)} color={colors.white} />
                    <Text style={styles.coverOverlayText}>Change Cover</Text>
                  </View>
                </View>
              </TouchableOpacity>

              <View style={styles.avatarSection}>
                <TouchableOpacity activeOpacity={0.9} onPress={pickAvatar} style={styles.avatarContainer}>
                  <View style={styles.avatarRing}>
                    <Avatar uri={avatarUri || (user && user.avatar_url)} name={user && user.name} size={wp(24)} borderColor={colors.background} borderWidth={4} />
                  </View>
                  <View style={styles.avatarBadge}>
                    <Icon name="camera" size={wp(3.6)} color={colors.white} />
                  </View>
                </TouchableOpacity>
              </View>

              <View style={styles.fields}>
                <Text style={styles.sectionLabel}>PROFILE INFO</Text>
                <TextField
                  label="Name"
                  value={values.name}
                  onChangeText={handleChange('name')}
                  placeholder="Your name"
                  error={touched.name && errors.name}
                />
                <TextField
                  label="Username"
                  value={values.username}
                  onChangeText={handleChange('username')}
                  placeholder="username"
                  autoCapitalize="none"
                  error={touched.username && errors.username}
                />
                <TextField
                  label="Bio"
                  value={values.bio}
                  onChangeText={handleChange('bio')}
                  placeholder="Write something about yourself..."
                  multiline
                  error={touched.bio && errors.bio}
                />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        )}
      </Formik>
    </SafeAreaView>
  );
}

export default enhancer(EditProfile);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  flex: {
    flex: 1
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(5),
    paddingVertical: hp(1.4),
    backgroundColor: colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
  },
  cancel: {
    fontWeight: Medium,
    fontSize: wp(4),
    color: colors.txtSecondary
  },
  headerTitle: {
    fontWeight: Bold,
    fontSize: wp(4.6),
    color: colors.txtDark
  },
  saveBtn: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.7),
    borderRadius: wp(5),
    backgroundColor: colors.primarySoft
  },
  save: {
    fontWeight: Bold,
    fontSize: wp(3.8),
    color: colors.primary
  },
  coverContainer: {
    height: hp(22),
    position: 'relative'
  },
  cover: {
    width: '100%',
    height: '100%'
  },
  coverOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  coverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1),
    borderRadius: wp(6),
    backgroundColor: 'rgba(11,15,20,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)'
  },
  coverOverlayText: {
    fontWeight: SemiBold,
    fontSize: wp(3.6),
    color: colors.white
  },
  avatarSection: {
    alignItems: 'center',
    marginTop: -hp(6),
    marginBottom: hp(2)
  },
  avatarContainer: {
    position: 'relative'
  },
  avatarRing: {
    padding: 3,
    borderRadius: wp(15),
    backgroundColor: colors.primary
  },
  avatarBadge: {
    position: 'absolute',
    bottom: wp(1),
    right: wp(1),
    width: wp(8),
    height: wp(8),
    borderRadius: wp(4),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.background
  },
  fields: {
    paddingHorizontal: wp(5),
    paddingTop: hp(1)
  },
  sectionLabel: {
    fontWeight: Bold,
    fontSize: wp(3),
    letterSpacing: 1.5,
    color: colors.txtTertiary,
    marginBottom: hp(1.5)
  }
});
