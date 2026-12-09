import React, { useEffect, useRef, useState } from 'react';
import { View, ActivityIndicator, AppState, StyleSheet } from 'react-native';
import { connect } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { showMessage } from 'react-native-flash-message';
import colors from '@colors';
import * as AuthActions from '@store/Auth/actions';
import * as UsersActions from '@store/Users/actions';
import * as NotificationsActions from '@store/Notifications/actions';
import * as CommonActions from '@store/Common/actions';
import { onAuthStateChange, recoverSessionFromUrl, isRecoveryPending, clearRecoveryPending } from '@store/Auth/api';
import AuthStack from '@stacks/AuthStack';
import AppStack from '@stacks/AppStack';
import ResetPassword from '@routes/Auth/ResetPassword';

let connectState = (state) => ({
  user: state.Auth.auth.get('user'),
  ready: state.Auth.auth.get('ready'),
});

let connectProps = { ...AuthActions, ...UsersActions, ...NotificationsActions, ...CommonActions };

let enhancer = connect(connectState, connectProps);

function Main({ user, ready, setUser, loadCurrentUser, getSession, updateOnlineStatus, getUnreadCount, setUnreadCount, registerForPush, updatePushToken }) {
  const appState = useRef(AppState.currentState);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const session = await getSession();
        if (!mounted) return;
        // Resume an unfinished password reset if the app was reloaded or killed mid-flow.
        if (session && (await isRecoveryPending())) setRecovering(true);
        if (!mounted) return;
        if (session) await loadCurrentUser();
        else setUser(null);
      } catch (e) {
        if (mounted) setUser(null);
      }
    })();

    const { data } = onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT') setUser(null);
      else if (session) setTimeout(() => { if (mounted) loadCurrentUser(); }, 0);
    });

    const handleUrl = async (url) => {
      try {
        const recovered = await recoverSessionFromUrl(url);
        if (mounted && recovered) setRecovering(true);
      } catch (e) {
        showMessage({ message: e.message || 'Reset link is invalid or has expired', type: 'danger' });
      }
    };
    Linking.getInitialURL().then(handleUrl);
    const linkSub = Linking.addEventListener('url', ({ url }) => handleUrl(url));

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
      linkSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    updateOnlineStatus(user.id, true);
    getUnreadCount(user.id).then(setUnreadCount).catch(() => {});

    // Push is optional: no token on simulators, without permission, or without an EAS project id.
    registerForPush()
      .then((token) => (token ? updatePushToken(user.id, token) : null))
      .catch(() => {});

    const interval = setInterval(() => {
      if (AppState.currentState === 'active') updateOnlineStatus(user.id, true);
    }, 45000);

    const sub = AppState.addEventListener('change', (next) => {
      if (appState.current.match(/inactive|background/) && next === 'active') updateOnlineStatus(user.id, true);
      else if (next.match(/inactive|background/)) updateOnlineStatus(user.id, false);
      appState.current = next;
    });

    return () => {
      updateOnlineStatus(user.id, false);
      clearInterval(interval);
      sub.remove();
    };
  }, [user && user.id]);

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (recovering) {
    return (
      <ResetPassword
        onDone={() => {
          clearRecoveryPending();
          setRecovering(false);
        }}
      />
    );
  }

  return <NavigationContainer>{user ? <AppStack /> : <AuthStack />}</NavigationContainer>;
}

export default enhancer(Main);

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
