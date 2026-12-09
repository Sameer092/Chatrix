import React, { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { connect } from 'react-redux';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { showMessage } from 'react-native-flash-message';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Regular, Medium, SemiBold, ExtraBold } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Button, TextField } from '@components/common';
import * as AuthActions from '@store/Auth/actions';
import * as LoaderActions from '@store/Loader/actions';

const schema = Yup.object().shape({
  email: Yup.string().email('Enter a valid email').required('Required'),
});

const enhancer = connect(null, { ...AuthActions, ...LoaderActions });

function ForgotPassword({ navigation, forgotPassword, showHUD, hideHUD }) {
  const [sent, setSent] = useState(false);

  const submit = async (values) => {
    showHUD();
    try {
      await forgotPassword(values.email);
      setSent(true);
    } catch (e) {
      showMessage({ message: e.message || 'Could not send reset link', type: 'danger' });
    } finally {
      hideHUD();
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.glow} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
            <Icon name="chevron-back" size={wp(6)} color={colors.txtDark} />
          </TouchableOpacity>

          {sent ? (
            <View style={styles.success}>
              <View style={styles.successGlow}>
                <LinearGradient
                  colors={[colors.gradientStart, colors.gradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.successIcon}
                >
                  <Icon name="mail-open" size={wp(12)} color={colors.white} />
                </LinearGradient>
              </View>
              <Text style={styles.title}>Check Your Email</Text>
              <Text style={styles.subtitleCenter}>
                We've sent a password reset link. Check your inbox and follow the instructions.
              </Text>
              <Button label="Back to Login" onPress={() => navigation.goBack()} gradient buttonStyle={styles.action} />
            </View>
          ) : (
            <View>
              <View style={styles.iconGlow}>
                <LinearGradient
                  colors={[colors.gradientStart, colors.gradientEnd]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.heroIcon}
                >
                  <Icon name="lock-closed" size={wp(8)} color={colors.white} />
                </LinearGradient>
              </View>
              <Text style={styles.title}>Forgot Password?</Text>
              <Text style={styles.subtitle}>
                No worries! Enter your email and we'll send you reset instructions.
              </Text>
              <Formik initialValues={{ email: '' }} validationSchema={schema} onSubmit={submit}>
                {({ handleChange, handleSubmit, values, errors, touched }) => (
                  <View style={styles.form}>
                    <TextField
                      label="Email"
                      placeholder="your@email.com"
                      value={values.email}
                      onChangeText={handleChange('email')}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      icon="mail-outline"
                      error={touched.email && errors.email}
                    />
                    <Button label="Send Reset Link" onPress={handleSubmit} gradient buttonStyle={styles.action} />
                  </View>
                )}
              </Formik>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default enhancer(ForgotPassword);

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
    padding: wp(6)
  },
  back: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(5)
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
  subtitleCenter: {
    fontWeight: Regular,
    fontSize: wp(3.9),
    color: colors.txtSecondary,
    textAlign: 'center',
    lineHeight: hp(3.2),
    marginBottom: hp(4),
    paddingHorizontal: wp(4)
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
  success: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: hp(8)
  },
  successGlow: {
    borderRadius: wp(13),
    marginBottom: hp(4),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: wp(9),
    elevation: 16
  },
  successIcon: {
    width: wp(26),
    height: wp(26),
    borderRadius: wp(13),
    alignItems: 'center',
    justifyContent: 'center'
  }
});
