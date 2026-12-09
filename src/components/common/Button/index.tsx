import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import colors from '@colors';
import { SemiBold } from '@fonts';
import { wp, hp } from '@utils/utilities';

function Button({ label, onPress, loading, disabled, variant = 'primary', gradient, buttonStyle, labelStyle }) {
  const isOutline = variant === 'outline';
  const isSecondary = variant === 'secondary';
  const isDanger = variant === 'danger';
  const textColor = isOutline ? colors.primary : colors.white;

  const content = loading ? (
    <ActivityIndicator color={textColor} />
  ) : (
    <Text style={[styles.label, { color: textColor }, labelStyle]}>{label}</Text>
  );

  if (gradient && variant === 'primary') {
    return (
      <TouchableOpacity activeOpacity={0.9} disabled={disabled || loading} onPress={onPress} style={[(disabled || loading) && styles.disabled, buttonStyle]}>
        <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.button}>
          {content}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.button,
        isOutline && styles.outline,
        isSecondary && styles.secondary,
        isDanger && styles.danger,
        !isOutline && !isSecondary && !isDanger && styles.primary,
        (disabled || loading) && styles.disabled,
        buttonStyle,
      ]}
    >
      {content}
    </TouchableOpacity>
  );
}

export default Button;

const styles = StyleSheet.create({
  button: {
    height: hp(6.5),
    borderRadius: wp(4),
    paddingHorizontal: wp(8),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.surface,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  outline: {
    backgroundColor: colors.transparent,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontWeight: SemiBold,
    fontSize: wp(4),
  },
});
