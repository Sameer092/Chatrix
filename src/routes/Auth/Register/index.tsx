import React from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import { Formik } from 'formik';
import * as Yup from 'yup';
import { showMessage } from 'react-native-flash-message';
import colors from '@colors';
import { Bold, Regular } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Button, TextField } from '@components/common';
import { checkUsername } from '@store/Auth/api';
import * as AuthActions from '@store/Auth/actions';
import * as LoaderActions from '@store/Loader/actions';

const schema = Yup.object().shape({
  name: Yup.string().min(2, 'Min 2 characters').max(50, 'Too long').required('Required'),
  username: Yup.string()
    .min(3, 'Min 3 characters')
    .max(30, 'Too long')
    .matches(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers and underscores')
    .required('Required'),
  email: Yup.string().email('Enter a valid email').required('Required'),
  password: Yup.string().min(8, 'Min 8 characters').required('Required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password')], "Passwords don't match")
    .required('Required'),
});

const enhancer = connect(null, { ...AuthActions, ...LoaderActions });

function Register({ navigation, signUp, loadCurrentUser, showHUD, hideHUD }) {
  const submit = async (values) => {
    showHUD();
    try {
      const available = await checkUsername(values.username);
      if (!available) {
        hideHUD();
        showMessage({ message: 'This username is already taken', type: 'danger' });
        return;
      }
      const data = await signUp({
        email: values.email,
        password: values.password,
        username: values.username.toLowerCase(),
        name: values.name,
      });
      if (data?.session) {
        await loadCurrentUser();
      } else {
        showMessage({ message: 'Account created. Please sign in.', type: 'success' });
        navigation.navigate('Login');
      }
    } catch (e) {
      const message = e.message?.includes('already registered')
        ? 'This email is already registered'
        : e.message || 'Could not create account';
      showMessage({ message, type: 'danger' });
    } finally {
      hideHUD();
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={styles.brand}>Create Account</Text>
          <Text style={styles.subtitle}>Join Chatrix and start connecting</Text>

          <Formik
            initialValues={{ name: '', username: '', email: '', password: '', confirmPassword: '' }}
            validationSchema={schema}
            onSubmit={submit}
          >
            {({ handleChange, handleSubmit, values, errors, touched }) => (
              <View style={styles.form}>
                <TextField
                  label="Full Name"
                  placeholder="John Doe"
                  value={values.name}
                  onChangeText={handleChange('name')}
                  icon="person-outline"
                  error={touched.name && errors.name}
                />
                <TextField
                  label="Username"
                  placeholder="john_doe"
                  value={values.username}
                  onChangeText={handleChange('username')}
                  autoCapitalize="none"
                  icon="at-outline"
                  error={touched.username && errors.username}
                />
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
                <TextField
                  label="Password"
                  placeholder="Enter your password"
                  value={values.password}
                  onChangeText={handleChange('password')}
                  password
                  icon="lock-closed-outline"
                  error={touched.password && errors.password}
                />
                <TextField
                  label="Confirm Password"
                  placeholder="Re-enter your password"
                  value={values.confirmPassword}
                  onChangeText={handleChange('confirmPassword')}
                  password
                  icon="lock-closed-outline"
                  error={touched.confirmPassword && errors.confirmPassword}
                />
                <Button label="Create Account" onPress={handleSubmit} buttonStyle={styles.submit} />
              </View>
            )}
          </Formik>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.link}> Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default enhancer(Register);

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
    padding: wp(6),
    justifyContent: 'center'
  },
  brand: {
    fontWeight: Bold,
    fontSize: wp(8),
    color: colors.txtDark,
    marginBottom: hp(0.5)
  },
  subtitle: {
    fontWeight: Regular,
    fontSize: wp(3.8),
    color: colors.txtSecondary,
    marginBottom: hp(4)
  },
  form: {
    marginBottom: hp(2)
  },
  submit: {
    marginTop: hp(1)
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: hp(3)
  },
  footerText: {
    fontWeight: Regular,
    fontSize: wp(3.8),
    color: colors.txtSecondary
  },
  link: {
    fontWeight: Bold,
    fontSize: wp(3.8),
    color: colors.primary
  }
});
