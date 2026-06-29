import React, { useEffect, useRef } from 'react';
import { View, ActivityIndicator, AppState, StyleSheet } from 'react-native';
import { connect } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import colors from '@colors';
import * as AuthActions from '@store/Auth/actions';
import * as UsersActions from '@store/Users/actions';
import * as NotificationsActions from '@store/Notifications/actions';
import * as CommonActions from '@store/Common/actions';
import { onAuthStateChange } from '@store/Auth/api';
import AuthStack from '@stacks/AuthStack';
import AppStack from '@stacks/AppStack';

let connectState = (state) => ({
  user: state.Auth.auth.get('user'),
  ready: state.Auth.auth.get('ready'),
});

let connectProps = { ...AuthActions, ...UsersActions, ...NotificationsActions, ...CommonActions };

let enhancer = connect(connectState, connectProps);

function Main({ user, ready, setUser, loadCurrentUser, getSession, updateOnlineStatus, getUnreadCount, setUnreadCount }) {
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const session = await getSession();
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

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    updateOnlineStatus(user.id, true);
    getUnreadCount(user.id).then(setUnreadCount).catch(() => {});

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
