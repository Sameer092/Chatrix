import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@library/supabase';
import { deleteAllUserFiles } from '@library/storage';

export async function signIn({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signUp({ email, password, username, name }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username, name } },
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  await clearRecoveryPending();
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function getCurrentUser() {
  const { data: auth } = await supabase.auth.getUser();
  const authUser = auth?.user;
  if (!authUser) return null;

  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  return data || null;
}

export async function forgotPassword(email) {
  // Remember that this device asked for a reset; recovery links are only honoured after that.
  await AsyncStorage.setItem(RESET_REQUESTED_KEY, String(Date.now()));
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    // chatrix://reset-password in a build, exp://<host>/--/reset-password in Expo Go.
    redirectTo: Linking.createURL('reset-password'),
  });
  if (error) throw error;
}

const RECOVERY_PENDING_KEY = 'chatrix.passwordRecoveryPending';
const RESET_REQUESTED_KEY = 'chatrix.passwordResetRequestedAt';
const RESET_WINDOW_MS = 60 * 60 * 1000; // reset links expire after an hour

export async function isRecoveryPending() {
  return (await AsyncStorage.getItem(RECOVERY_PENDING_KEY)) === '1';
}

export function clearRecoveryPending() {
  return AsyncStorage.removeItem(RECOVERY_PENDING_KEY);
}

function parseAuthParams(url) {
  const params = {};
  url.split(/[?#]/).slice(1).forEach((part) => {
    part.split('&').forEach((pair) => {
      const [key, value = ''] = pair.split('=');
      if (key) params[decodeURIComponent(key)] = decodeURIComponent(value.replace(/\+/g, ' '));
    });
  });
  return params;
}

// Returns true when the link was a password-recovery link and a session was established.
export async function recoverSessionFromUrl(url) {
  if (!url) return false;
  const params = parseAuthParams(url);
  const isRecovery = params.type === 'recovery' || url.includes('reset-password');
  if (!isRecovery) return false;
  if (params.error_description || params.error) {
    throw new Error(params.error_description || params.error);
  }
  if (!params.access_token || !params.refresh_token) return false;

  // A link carrying tokens would otherwise sign this device into whatever account
  // the tokens belong to. Only accept it if a reset was requested here recently.
  const requestedAt = parseInt((await AsyncStorage.getItem(RESET_REQUESTED_KEY)) || '0', 10);
  if (!requestedAt || Date.now() - requestedAt > RESET_WINDOW_MS) {
    throw new Error('Open the reset link on the device where you requested it, within an hour.');
  }
  await AsyncStorage.removeItem(RESET_REQUESTED_KEY);
  const { error } = await supabase.auth.setSession({
    access_token: params.access_token,
    refresh_token: params.refresh_token,
  });
  if (error) throw error;
  await AsyncStorage.setItem(RECOVERY_PENDING_KEY, '1');
  return true;
}

// Permanently deletes the signed-in user's files, account and all their data.
export async function deleteAccount(userId) {
  await deleteAllUserFiles(userId);
  const { error } = await supabase.rpc('delete_own_account');
  if (error) throw error;
  await clearRecoveryPending();
  // The account no longer exists, so only the local session needs clearing.
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
}

export async function getSessionEmail() {
  const { data } = await supabase.auth.getSession();
  return (data.session && data.session.user && data.session.user.email) || '';
}

export async function updatePassword(password) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function checkUsername(username) {
  const { data } = await supabase
    .from('profiles')
    .select('id')
    .eq('username', username.toLowerCase())
    .maybeSingle();
  return !data;
}

export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange(callback);
}
