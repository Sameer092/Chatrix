import React from 'react';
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
      <View style={styles.glow} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
            <Icon name="chevron-back" size={wp(6)} color={colors.txtDark} />
          </TouchableOpacity>

          <View style={styles.hero}>
            <View style={styles.logoGlow}>
              <LinearGradient
                colors={[colors.gradientStart, colors.gradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logo}
              >
                <Icon name="person-add" size={wp(8)} color={colors.white} />
              </LinearGradient>
            </View>
            <Text style={styles.brand}>Create Account</Text>
            <Text style={styles.subtitle}>Join Chatrix and start connecting</Text>
          </View>

          <Formik
            initialValues={{ name: '', username: '', email: '', password: '', confirmPassword: '' }}
            validationSchema={schema}
            onSubmit={submit}
          >
            {({ handleChange, handleSubmit, values, errors, touched }) => (
              <View style={styles.card}>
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
                <Button label="Create Account" onPress={handleSubmit} gradient buttonStyle={styles.submit} />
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
  glow: {
    position: 'absolute',
    top: -hp(8),
    left: -wp(22),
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
    justifyContent: 'center'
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
    marginBottom: hp(2)
  },
  hero: {
    alignItems: 'center',
    marginBottom: hp(3.5)
  },
  logoGlow: {
    borderRadius: wp(6),
    marginBottom: hp(2.5),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: wp(7),
    elevation: 16
  },
  logo: {
    width: wp(18),
    height: wp(18),
    borderRadius: wp(6),
    alignItems: 'center',
    justifyContent: 'center'
  },
  brand: {
    fontWeight: ExtraBold,
    fontSize: wp(8),
    color: colors.txtDark,
    textAlign: 'center',
    letterSpacing: 0.3
  },
  subtitle: {
    fontWeight: Regular,
    fontSize: wp(3.9),
    color: colors.txtSecondary,
    textAlign: 'center',
    marginTop: hp(0.8)
  },
  card: {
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
  submit: {
    marginTop: hp(1)
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: hp(4)
  },
  footerText: {
    fontWeight: Regular,
    fontSize: wp(3.9),
    color: colors.txtSecondary
  },
  link: {
    fontWeight: Bold,
    fontSize: wp(3.9),
    color: colors.primary
  }
});
