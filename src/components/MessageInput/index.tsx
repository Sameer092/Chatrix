import React, { useState, useRef, useCallback } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { showMessage } from 'react-native-flash-message';
import colors from '@colors';
import { Regular } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { uploadMessageFile } from '@library/storage';
import VoiceRecorder from '@components/VoiceRecorder';

function MessageInput({ onSend, onTypingChange, conversationId, userId }) {
  const [text, setText] = useState('');
  const [showVoice, setShowVoice] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const typingTimeout = useRef();
  const insets = useSafeAreaInsets();

  const handleTextChange = (value) => {
    setText(value);
    if (value.length > 0) {
      onTypingChange(true);
      clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => onTypingChange(false), 3000);
    } else {
      onTypingChange(false);
    }
  };

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSend(trimmed, 'text');
    setText('');
    onTypingChange(false);
    clearTimeout(typingTimeout.current);
  }, [text, onSend, onTypingChange]);

  const handlePickImage = async () => {
    if (!userId) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setIsUploading(true);
      try {
        const { url, name, size } = await uploadMessageFile(userId, conversationId, result.assets[0].uri, 'image');
        onSend(undefined, 'image', { url, name, size });
      } catch {
        showMessage({ message: 'Failed to send image', type: 'danger' });
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handlePickDocument = async () => {
    if (!userId) return;
    const result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setIsUploading(true);
      try {
        const { url, name, size } = await uploadMessageFile(userId, conversationId, asset.uri, 'file', asset.name);
        onSend(undefined, 'file', { url, name, size });
      } catch {
        showMessage({ message: 'Failed to send file', type: 'danger' });
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleVoiceSend = async (uri, duration) => {
    if (!userId) return;
    setIsUploading(true);
    try {
      const { url, name, size } = await uploadMessageFile(userId, conversationId, uri, 'voice');
      onSend(undefined, 'voice', { url, name, size, duration });
    } catch {
      showMessage({ message: 'Failed to send voice note', type: 'danger' });
    } finally {
      setIsUploading(false);
      setShowVoice(false);
    }
  };

  if (showVoice) {
    return <VoiceRecorder onSend={handleVoiceSend} onCancel={() => setShowVoice(false)} />;
  }

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, hp(1.4)) }]}>
      <View style={styles.inputContainer}>
        <TouchableOpacity onPress={handlePickImage} style={styles.actionBtn} activeOpacity={0.7}>
          <Icon name="image-outline" size={wp(5.6)} color={colors.txtSecondary} />
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          placeholder={isUploading ? 'Uploading...' : 'Message'}
          placeholderTextColor={colors.placeholder}
          value={text}
          onChangeText={handleTextChange}
          multiline
          maxLength={1000}
          editable={!isUploading}
          returnKeyType="send"
          blurOnSubmit
          onSubmitEditing={handleSend}
        />
        <TouchableOpacity onPress={handlePickDocument} style={styles.actionBtn} activeOpacity={0.7}>
          <Icon name="attach-outline" size={wp(5.6)} color={colors.txtSecondary} />
        </TouchableOpacity>
      </View>

      {text.trim().length > 0 ? (
        <TouchableOpacity onPress={handleSend} activeOpacity={0.85}>
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            style={styles.sendBtn}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Icon name="send" size={wp(5)} color={colors.white} />
          </LinearGradient>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity onPress={() => setShowVoice(true)} activeOpacity={0.85}>
          <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            style={styles.sendBtn}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Icon name="mic" size={wp(5)} color={colors.white} />
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default MessageInput;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: wp(3),
    paddingTop: hp(1.2),
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: wp(2.5)
  },
  inputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.input,
    borderRadius: wp(7),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.5),
    maxHeight: hp(15)
  },
  actionBtn: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(4.5),
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-end',
    marginBottom: hp(0.2)
  },
  input: {
    flex: 1,
    fontWeight: Regular,
    fontSize: wp(3.9),
    color: colors.txtDark,
    paddingVertical: hp(0.8),
    paddingHorizontal: wp(1),
    maxHeight: hp(12)
  },
  sendBtn: {
    width: wp(11.5),
    height: wp(11.5),
    borderRadius: wp(5.75),
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-end',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5
  }
});
