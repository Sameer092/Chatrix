import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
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
import { Bold, Regular } from '@fonts';
import { wp, hp, formatDuration } from '@utils/utilities';

function VoiceRecorder({ onSend, onCancel }) {
  const [recording, setRecording] = useState(null);
  const [duration, setDuration] = useState(0);
  const timerRef = useRef();
  const pulseScale = useSharedValue(1);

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
    <View style={styles.container}>
      <TouchableOpacity onPress={onCancel} style={styles.cancelBtn}>
        <Icon name="trash-outline" size={wp(6)} color={colors.danger} />
      </TouchableOpacity>

      <View style={styles.center}>
        <Animated.View style={[styles.pulse, pulseStyle]}>
          <LinearGradient colors={[colors.danger, '#FF6584']} style={styles.recordDot}>
            <Icon name="mic" size={wp(5)} color={colors.white} />
          </LinearGradient>
        </Animated.View>
        <Text style={styles.duration}>{formatDuration(duration)}</Text>
        <Text style={styles.label}>Recording...</Text>
      </View>

      <TouchableOpacity onPress={stopAndSend}>
        <LinearGradient colors={[colors.primary, colors.primaryLight]} style={styles.sendBtn}>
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
    paddingHorizontal: wp(5),
    paddingVertical: hp(2),
    paddingBottom: hp(4),
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border
  },
  cancelBtn: {
    padding: wp(2)
  },
  center: {
    alignItems: 'center',
    gap: hp(1)
  },
  pulse: {
    marginBottom: hp(0.5)
  },
  recordDot: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    alignItems: 'center',
    justifyContent: 'center'
  },
  duration: {
    fontWeight: Bold,
    fontSize: wp(5),
    color: colors.txtDark,
    letterSpacing: 1
  },
  label: {
    fontWeight: Regular,
    fontSize: wp(3),
    color: colors.txtSecondary
  },
  sendBtn: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    alignItems: 'center',
    justifyContent: 'center'
  }
});
