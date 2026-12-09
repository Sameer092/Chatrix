import 'react-native-url-polyfill/auto';
import { AppState } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import secureSessionStorage from '@library/secureSessionStorage';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '@config/constant';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: secureSessionStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

supabase.auth.startAutoRefresh();

export const removeChannel = (channel) => {
  if (channel) supabase.removeChannel(channel);
};
