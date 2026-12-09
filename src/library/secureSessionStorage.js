import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage adapter for the Supabase session. The session (access + refresh
// token) goes into the device keychain/keystore instead of plain AsyncStorage.
// SecureStore values are size-limited, so the session is split into chunks.
const CHUNK_SIZE = 1800;

const countKey = (key) => `${key}.count`;
const chunkKey = (key, i) => `${key}.${i}`;

async function clearChunks(key) {
  const count = parseInt((await SecureStore.getItemAsync(countKey(key))) || '0', 10);
  await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.deleteItemAsync(chunkKey(key, i))));
  await SecureStore.deleteItemAsync(countKey(key));
}

async function setItem(key, value) {
  await clearChunks(key);
  const count = Math.ceil(value.length / CHUNK_SIZE);
  await Promise.all(
    Array.from({ length: count }, (_, i) =>
      SecureStore.setItemAsync(chunkKey(key, i), value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)),
    ),
  );
  await SecureStore.setItemAsync(countKey(key), String(count));
}

async function getItem(key) {
  const count = parseInt((await SecureStore.getItemAsync(countKey(key))) || '0', 10);
  if (count > 0) {
    const parts = await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(chunkKey(key, i))));
    return parts.some((p) => p == null) ? null : parts.join('');
  }

  // Sessions saved by earlier versions live in AsyncStorage: move them over once.
  const legacy = await AsyncStorage.getItem(key);
  if (legacy != null) {
    await setItem(key, legacy);
    await AsyncStorage.removeItem(key);
  }
  return legacy;
}

async function removeItem(key) {
  await clearChunks(key);
  await AsyncStorage.removeItem(key);
}

export default { getItem, setItem, removeItem };
