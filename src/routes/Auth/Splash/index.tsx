import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, Regular, Medium, ExtraBold } from '@fonts';
import { wp, hp } from '@utils/utilities';

function Splash() {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 600 });
    scale.value = withSpring(1, { damping: 12, stiffness: 100 });
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <LinearGradient colors={[colors.background, colors.surface]} style={styles.container}>
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <Animated.View style={[styles.content, animatedStyle]}>
        <View style={styles.logoGlow}>
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logo}
          >
            <Icon name="chatbubbles" size={wp(12)} color={colors.white} />
          </LinearGradient>
        </View>

        <Text style={styles.name}>Chatrix</Text>
        <View style={styles.taglineRow}>
          <View style={styles.taglineDot} />
          <Text style={styles.tagline}>Connect. Chat. Share.</Text>
          <View style={styles.taglineDot} />
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Made for meaningful conversations</Text>
      </View>
    </LinearGradient>
  );
}

export default Splash;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  glowTop: {
    position: 'absolute',
    top: -hp(12),
    right: -wp(20),
    width: wp(70),
    height: wp(70),
    borderRadius: wp(35),
    backgroundColor: colors.primary,
    opacity: 0.12
  },
  glowBottom: {
    position: 'absolute',
    bottom: -hp(8),
    left: -wp(24),
    width: wp(64),
    height: wp(64),
    borderRadius: wp(32),
    backgroundColor: colors.primaryLight,
    opacity: 0.08
  },
  content: {
    alignItems: 'center'
  },
  logoGlow: {
    borderRadius: wp(9),
    marginBottom: hp(4),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: wp(8),
    elevation: 20
  },
  logo: {
    width: wp(26),
    height: wp(26),
    borderRadius: wp(9),
    alignItems: 'center',
    justifyContent: 'center'
  },
  name: {
    fontWeight: ExtraBold,
    fontSize: wp(11),
    color: colors.txtDark,
    letterSpacing: 0.5,
    marginBottom: hp(1.5)
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  taglineDot: {
    width: wp(1.2),
    height: wp(1.2),
    borderRadius: wp(0.6),
    backgroundColor: colors.primary,
    marginHorizontal: wp(2.5)
  },
  tagline: {
    fontWeight: Medium,
    fontSize: wp(4),
    color: colors.txtSecondary,
    letterSpacing: 0.3
  },
  footer: {
    position: 'absolute',
    bottom: hp(6)
  },
  footerText: {
    fontWeight: Regular,
    fontSize: wp(3.2),
    color: colors.txtTertiary
  }
});
