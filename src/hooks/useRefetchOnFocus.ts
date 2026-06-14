import { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Runs `fn` every time the screen regains focus. Tab screens stay mounted, so
 * `refetchOnMount` never re-fires on tab switches — this hook ensures lists and
 * counts refresh whenever the user navigates (back) to a screen.
 */
export function useRefetchOnFocus(fn: () => void) {
  useFocusEffect(
    useCallback(() => {
      fn();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );
}
