import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { connect } from 'react-redux';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { showMessage } from 'react-native-flash-message';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Regular, ExtraBold } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Button, TextField } from '@components/common';
import * as AuthActions from '@store/Auth/actions';
import * as LoaderActions from '@store/Loader/actions';
import { getSessionEmail } from '@store/Auth/api';

const schema = Yup.object().shape({
  password: Yup.string().min(8, 'Min 8 characters').required('Required'),
  confirm: Yup.string()
    .oneOf([Yup.ref('password')], 'Passwords do not match')
    .required('Required'),
});

const enhancer = connect(null, { ...AuthActions, ...LoaderActions });

// Shown after the user opens a password-recovery link; the recovery session is already active.
function ResetPassword({ onDone, updatePassword, showHUD, hideHUD }) {
  const [email, setEmail] = useState('');

  useEffect(() => {
    getSessionEmail().then(setEmail).catch(() => {});
  }, []);

  const submit = async (values) => {
    showHUD();
    try {
      await updatePassword(values.password);
      showMessage({ message: 'Password updated', type: 'success' });
      onDone();
    } catch (e) {
      showMessage({ message: e.message || 'Could not update password', type: 'danger' });
    } finally {
      hideHUD();
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.glow} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.iconGlow}>
            <LinearGradient
              colors={[colors.gradientStart, colors.gradientEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroIcon}
            >
              <Icon name="key" size={wp(8)} color={colors.white} />
            </LinearGradient>
          </View>
          <Text style={styles.title}>Set New Password</Text>
          <Text style={styles.subtitle}>
            {email ? `Choose a new password for ${email}.` : 'Choose a new password for your account.'}
          </Text>
          <Formik initialValues={{ password: '', confirm: '' }} validationSchema={schema} onSubmit={submit}>
            {({ handleChange, handleSubmit, values, errors, touched }) => (
              <View style={styles.form}>
                <TextField
                  label="New Password"
                  placeholder="Enter new password"
                  value={values.password}
                  onChangeText={handleChange('password')}
                  password
                  icon="lock-closed-outline"
                  error={touched.password && errors.password}
                />
                <TextField
                  label="Confirm Password"
                  placeholder="Re-enter new password"
                  value={values.confirm}
                  onChangeText={handleChange('confirm')}
                  password
                  icon="lock-closed-outline"
                  error={touched.confirm && errors.confirm}
                />
                <Button label="Update Password" onPress={handleSubmit} gradient buttonStyle={styles.action} />
              </View>
            )}
          </Formik>
          <Button label="Cancel" onPress={onDone} variant="outline" buttonStyle={styles.action} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default enhancer(ResetPassword);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  glow: {
    position: 'absolute',
    top: -hp(8),
    right: -wp(20),
    width: wp(78),
    height: wp(78),
    borderRadius: wp(39),
    backgroundColor: colors.primary,
    opacity: 0.1
  },
  flex: {
    flex: 1
  },
  scroll: {
    flexGrow: 1,
    padding: wp(6),
    paddingTop: hp(8)
  },
  iconGlow: {
    borderRadius: wp(6),
    alignSelf: 'flex-start',
    marginBottom: hp(3),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: wp(7),
    elevation: 16
  },
  heroIcon: {
    width: wp(18),
    height: wp(18),
    borderRadius: wp(6),
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontWeight: ExtraBold,
    fontSize: wp(7.5),
    color: colors.txtDark,
    letterSpacing: 0.3,
    marginBottom: hp(1.5)
  },
  subtitle: {
    fontWeight: Regular,
    fontSize: wp(3.9),
    color: colors.txtSecondary,
    lineHeight: hp(3.2),
    marginBottom: hp(4)
  },
  form: {
    backgroundColor: colors.card,
    borderRadius: wp(5),
    borderWidth: 1,
    borderColor: colors.border,
    padding: wp(5.5),
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: hp(1) },
    shadowOpacity: 0.25,
    shadowRadius: wp(5),
    elevation: 6
  },
  action: {
    marginTop: hp(1)
  },
});
