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
import * as AuthActions from '@store/Auth/actions';
import * as LoaderActions from '@store/Loader/actions';

const schema = Yup.object().shape({
  email: Yup.string().email('Enter a valid email').required('Required'),
  password: Yup.string().min(6, 'Min 6 characters').required('Required'),
});

const enhancer = connect(null, { ...AuthActions, ...LoaderActions });

function Login({ navigation, signIn, showHUD, hideHUD }) {
  const submit = async (values) => {
    showHUD();
    try {
      await signIn(values);
    } catch (e) {
      showMessage({ message: e.message || 'Invalid email or password', type: 'danger' });
    } finally {
      hideHUD();
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.glow} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <View style={styles.logoGlow}>
              <LinearGradient
                colors={[colors.gradientStart, colors.gradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logo}
              >
                <Icon name="chatbubbles" size={wp(9)} color={colors.white} />
              </LinearGradient>
            </View>
            <Text style={styles.brand}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in to continue to Chatrix</Text>
          </View>

          <Formik initialValues={{ email: '', password: '' }} validationSchema={schema} onSubmit={submit}>
            {({ handleChange, handleSubmit, values, errors, touched }) => (
              <View style={styles.card}>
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
                <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')} style={styles.forgot}>
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </TouchableOpacity>
                <Button label="Sign In" onPress={handleSubmit} gradient />
              </View>
            )}
          </Formik>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Don't have an account?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.link}> Sign Up</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default enhancer(Login);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  glow: {
    position: 'absolute',
    top: -hp(10),
    right: -wp(20),
    width: wp(80),
    height: wp(80),
    borderRadius: wp(40),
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
  hero: {
    alignItems: 'center',
    marginBottom: hp(4)
  },
  logoGlow: {
    borderRadius: wp(7),
    marginBottom: hp(3),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: wp(7),
    elevation: 16
  },
  logo: {
    width: wp(20),
    height: wp(20),
    borderRadius: wp(7),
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
  forgot: {
    alignSelf: 'flex-end',
    marginBottom: hp(2.5)
  },
  forgotText: {
    fontWeight: SemiBold,
    fontSize: wp(3.6),
    color: colors.primary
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
