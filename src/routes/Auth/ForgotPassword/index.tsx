import React, { useState } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { showMessage } from 'react-native-flash-message';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Regular } from '@fonts';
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
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
            <Icon name="chevron-back" size={wp(6)} color={colors.txtDark} />
          </TouchableOpacity>

          {sent ? (
            <View style={styles.success}>
              <View style={styles.successIcon}>
                <Icon name="mail-open" size={wp(12)} color={colors.primary} />
              </View>
              <Text style={styles.title}>Check Your Email</Text>
              <Text style={styles.subtitle}>
                We've sent a password reset link. Check your inbox and follow the instructions.
              </Text>
              <Button label="Back to Login" onPress={() => navigation.goBack()} buttonStyle={styles.action} />
            </View>
          ) : (
            <View>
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
                    <Button label="Send Reset Link" onPress={handleSubmit} buttonStyle={styles.action} />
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
  flex: {
    flex: 1
  },
  scroll: {
    flexGrow: 1,
    padding: wp(6)
  },
  back: {
    marginBottom: hp(4)
  },
  title: {
    fontWeight: Bold,
    fontSize: wp(7),
    color: colors.txtDark,
    marginBottom: hp(1.5)
  },
  subtitle: {
    fontWeight: Regular,
    fontSize: wp(3.8),
    color: colors.txtSecondary,
    lineHeight: hp(3),
    marginBottom: hp(4)
  },
  form: {
    marginTop: hp(1)
  },
  action: {
    marginTop: hp(1)
  },
  success: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  successIcon: {
    width: wp(24),
    height: wp(24),
    borderRadius: wp(12),
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(3)
  }
});
