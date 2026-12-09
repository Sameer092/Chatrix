import { showMessage } from 'react-native-flash-message';

let lastLoadError = 0;

// For background data loads. Screens reload on every focus, so the message is
// throttled to avoid stacking banners while the device is offline.
export function loadFailed() {
  const now = Date.now();
  if (now - lastLoadError < 5000) return;
  lastLoadError = now;
  showMessage({ message: 'Could not load. Check your connection and try again.', type: 'danger' });
}

// For something the user just did: returns a handler that shows `message`.
export function actionFailed(message) {
  return () => showMessage({ message, type: 'danger' });
}
