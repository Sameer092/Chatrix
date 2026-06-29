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
import { Bold, Regular } from '@fonts';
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
      <Animated.View style={[styles.content, animatedStyle]}>
        <View style={styles.logo}>
          <Icon name="chatbubbles" size={wp(12)} color={colors.white} />
        </View>
        <Text style={styles.name}>Chatrix</Text>
        <Text style={styles.tagline}>Connect. Chat. Share.</Text>
      </Animated.View>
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
  content: {
    alignItems: 'center'
  },
  logo: {
    width: wp(24),
    height: wp(24),
    borderRadius: wp(7),
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: hp(3)
  },
  name: {
    fontWeight: Bold,
    fontSize: wp(10),
    color: colors.txtDark,
    marginBottom: hp(1)
  },
  tagline: {
    fontWeight: Regular,
    fontSize: wp(4),
    color: colors.txtSecondary
  }
});
