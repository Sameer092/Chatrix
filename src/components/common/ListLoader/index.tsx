import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import colors from '@colors';
import { hp } from '@utils/utilities';

// Inline spinner shown while a screen's data is loading for the first time.
function ListLoader({ style }) {
  return (
    <View style={[styles.wrap, style]}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

export default ListLoader;

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(12),
  },
});
