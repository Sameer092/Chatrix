import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Audio } from 'expo-av';
import Icon from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import colors from '@colors';
import { Bold, Regular, SemiBold, Medium } from '@fonts';
import { wp, hp, formatDuration } from '@utils/utilities';

function VoiceRecorder({ onSend, onCancel }) {
  const [recording, setRecording] = useState(null);
  const [duration, setDuration] = useState(0);
  const timerRef = useRef();
  const pulseScale = useSharedValue(1);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    startRecording();
    return () => {
      clearInterval(timerRef.current);
      if (recording) recording.stopAndUnloadAsync().catch(() => {});
      Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true }).catch(() => {});
    };
  }, []);

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        onCancel();
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording: rec } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      setRecording(rec);
      setDuration(0);
      timerRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
      pulseScale.value = withRepeat(
        withSequence(withTiming(1.2, { duration: 500 }), withTiming(1, { duration: 500 })),
        -1
      );
    } catch (err) {
      onCancel();
    }
  };

  const stopAndSend = async () => {
    if (!recording) return;
    clearInterval(timerRef.current);
    try {
      await recording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      const uri = recording.getURI();
      if (uri) onSend(uri, duration);
    } catch {
      onCancel();
    }
  };

  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulseScale.value }] }));

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, hp(1.6)) }]}>
      <TouchableOpacity onPress={onCancel} style={styles.cancelBtn} activeOpacity={0.7}>
        <Icon name="trash-outline" size={wp(5.6)} color={colors.danger} />
      </TouchableOpacity>

      <View style={styles.center}>
        <Animated.View style={[styles.pulse, pulseStyle]}>
          <View style={styles.recordDot} />
        </Animated.View>
        <Text style={styles.duration}>{formatDuration(duration)}</Text>
        <Text style={styles.label}>Recording</Text>
      </View>

      <TouchableOpacity onPress={stopAndSend} activeOpacity={0.85}>
        <LinearGradient
          colors={[colors.gradientStart, colors.gradientEnd]}
          style={styles.sendBtn}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Icon name="send" size={wp(5)} color={colors.white} />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

export default VoiceRecorder;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(6),
    paddingTop: hp(2),
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border
  },
  cancelBtn: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSoft
  },
  center: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3)
  },
  pulse: {},
  recordDot: {
    width: wp(3.5),
    height: wp(3.5),
    borderRadius: wp(1.75),
    backgroundColor: colors.danger
  },
  duration: {
    fontWeight: Bold,
    fontSize: wp(5),
    color: colors.txtDark,
    letterSpacing: 1,
    minWidth: wp(16)
  },
  label: {
    fontWeight: Medium,
    fontSize: wp(3.2),
    color: colors.txtSecondary
  },
  sendBtn: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5
  }
});
