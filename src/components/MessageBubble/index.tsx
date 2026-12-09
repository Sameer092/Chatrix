import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Linking, ActivityIndicator, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import Icon from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Audio } from 'expo-av';
import { useNavigation } from '@react-navigation/native';
import { showMessage } from 'react-native-flash-message';
import colors from '@colors';
import { Bold, SemiBold, Regular } from '@fonts';
import { wp, hp, formatTime, formatDuration, formatFileSize } from '@utils/utilities';
import { decodeSharedPost, decodeReply } from '@utils/messageContent';
import { Avatar } from '@components/common';
import { resolveMessageFileUrl } from '@library/storage';

// Chat files are private: resolve the stored URL into a signed one before showing it.
function useMessageFileUrl(fileUrl) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let active = true;
    setUrl(null);
    if (!fileUrl) return undefined;
    resolveMessageFileUrl(fileUrl)
      .then((resolved) => {
        if (active) setUrl(resolved);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [fileUrl]);
  return url;
}

function VoicePlayer({ uri, duration, isMe }) {
  const soundRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    return () => {
      if (soundRef.current) soundRef.current.unloadAsync();
    };
  }, []);

  const onStatus = (status) => {
    if (!status.isLoaded) return;
    if (status.durationMillis) setProgress(status.positionMillis / status.durationMillis);
    if (status.didJustFinish) {
      setIsPlaying(false);
      setProgress(0);
      if (soundRef.current) soundRef.current.setStatusAsync({ shouldPlay: false, positionMillis: 0 }).catch(() => {});
    }
  };

  const togglePlay = async () => {
    try {
      if (!soundRef.current) {
        setLoading(true);
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
        const playable = await resolveMessageFileUrl(uri);
        const { sound } = await Audio.Sound.createAsync({ uri: playable }, { shouldPlay: true }, onStatus);
        soundRef.current = sound;
        setLoading(false);
        setIsPlaying(true);
        return;
      }
      const status = await soundRef.current.getStatusAsync();
      if (status.isLoaded && status.isPlaying) {
        await soundRef.current.pauseAsync();
        setIsPlaying(false);
      } else {
        await soundRef.current.playAsync();
        setIsPlaying(true);
      }
    } catch {
      setLoading(false);
      showMessage({ message: 'Could not play this voice note', type: 'danger' });
    }
  };

  const tint = isMe ? 'rgba(255,255,255,0.6)' : colors.primary;
  const activeTint = isMe ? colors.white : colors.primary;

  return (
    <TouchableOpacity style={styles.voiceNote} onPress={togglePlay} activeOpacity={0.8}>
      {loading ? (
        <ActivityIndicator size="small" color={activeTint} style={{ width: wp(9) }} />
      ) : (
        <Icon name={isPlaying ? 'pause-circle' : 'play-circle'} size={wp(9)} color={activeTint} />
      )}
      <View style={styles.voiceInfo}>
        <View style={styles.waveform}>
          {Array.from({ length: 20 }).map((_, i) => {
            const filled = i / 20 <= progress;
            return (
              <View
                key={i}
                style={[styles.waveBar, { height: 5 + ((i * 7) % 16), backgroundColor: filled ? activeTint : tint }]}
              />
            );
          })}
        </View>
        <Text style={[styles.voiceDuration, { color: isMe ? 'rgba(255,255,255,0.7)' : colors.txtSecondary }]}>
          {duration ? formatDuration(duration) : '0:00'}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

function MessageBubble({ message, isMe, showAvatar, showSenderName, onLongPress }) {
  const navigation = useNavigation();
  const imageUrl = useMessageFileUrl(message.message_type === 'image' && !message.is_deleted ? message.file_url : null);

  if (message.is_deleted) {
    return (
      <View style={[styles.row, isMe ? styles.alignRight : styles.alignLeft]}>
        {showAvatar && !isMe ? (
          <Avatar uri={message.sender && message.sender.avatar_url} name={(message.sender && message.sender.name) || ''} size={wp(7)} />
        ) : null}
        <View style={styles.deletedBubble}>
          <Icon name="ban-outline" size={wp(3.6)} color={colors.txtTertiary} style={{ marginRight: wp(1.5) }} />
          <Text style={styles.deletedText}>Message deleted</Text>
        </View>
      </View>
    );
  }

  const openFile = async () => {
    if (!message.file_url) return;
    try {
      const url = await resolveMessageFileUrl(message.file_url);
      // Only ever hand ordinary web links to the system; a message could carry any URL scheme.
      if (!url || !/^https:\/\//i.test(url)) {
        showMessage({ message: 'This file link is not valid', type: 'warning' });
        return;
      }
      const can = await Linking.canOpenURL(url);
      if (can) await Linking.openURL(url);
      else showMessage({ message: 'No app available to open this file', type: 'warning' });
    } catch {
      showMessage({ message: 'Could not open this file', type: 'danger' });
    }
  };

  const openImage = () => {
    if (imageUrl) navigation.navigate('ImageViewer', { uri: imageUrl });
  };

  const shared = message.message_type === 'text' ? decodeSharedPost(message.content) : null;
  const reply = message.message_type === 'text' && !shared ? decodeReply(message.content) : null;

  const renderSharedPost = () => {
    if (!shared) return null;
    const imgs = shared.images && shared.images.length ? shared.images : shared.image ? [shared.image] : [];
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('PostDetail', { postId: shared.id })}
        style={styles.sharedCard}
      >
        <View style={styles.sharedHeader}>
          <Avatar uri={shared.authorAvatar} name={shared.authorName} size={wp(6.5)} />
          <View style={{ flex: 1 }}>
            <Text style={styles.sharedAuthor} numberOfLines={1}>{shared.authorName}</Text>
            <Text style={styles.sharedUsername} numberOfLines={1}>@{shared.authorUsername}</Text>
          </View>
        </View>
        {imgs.length === 1 ? (
          <Image source={{ uri: imgs[0] }} style={styles.sharedImage} contentFit="cover" cachePolicy="memory-disk" />
        ) : imgs.length > 1 ? (
          <View style={styles.sharedGrid}>
            {imgs.slice(0, 4).map((uri, i) => (
              <Image key={i} source={{ uri }} style={styles.sharedGridImg} contentFit="cover" cachePolicy="memory-disk" />
            ))}
          </View>
        ) : null}
        {shared.content ? (
          <Text style={styles.sharedText} numberOfLines={3}>{shared.content}</Text>
        ) : null}
        <View style={styles.sharedFooter}>
          <Icon name="open-outline" size={wp(3.4)} color={colors.primary} />
          <Text style={styles.sharedFooterText}>View post</Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderContent = () => {
    if (shared) return renderSharedPost();
    switch (message.message_type) {
      case 'image':
        return (
          <TouchableOpacity activeOpacity={0.9} onPress={openImage}>
            <Image
              source={{ uri: imageUrl || undefined }}
              style={styles.imageContent}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          </TouchableOpacity>
        );
      case 'voice':
        return <VoicePlayer uri={message.file_url || ''} duration={message.duration} isMe={isMe} />;
      case 'file':
        return (
          <TouchableOpacity style={styles.fileContent} onPress={openFile} activeOpacity={0.8}>
            <View style={[styles.fileIcon, { backgroundColor: isMe ? 'rgba(255,255,255,0.2)' : colors.surface }]}>
              <Icon name="document-text-outline" size={wp(6)} color={isMe ? colors.white : colors.primary} />
            </View>
            <View style={styles.fileInfo}>
              <Text style={[styles.fileName, { color: colors.white }]} numberOfLines={1}>{message.file_name}</Text>
              <Text style={[styles.fileSize, { color: isMe ? 'rgba(255,255,255,0.7)' : colors.txtSecondary }]}>
                {message.file_size ? formatFileSize(message.file_size) : 'Tap to open'}
              </Text>
            </View>
            <Icon name="download-outline" size={wp(5)} color={isMe ? colors.white : colors.primary} />
          </TouchableOpacity>
        );
      default:
        if (reply) {
          return (
            <View>
              <View
                style={[
                  styles.replyQuote,
                  {
                    backgroundColor: isMe ? 'rgba(255,255,255,0.18)' : colors.input,
                    borderLeftColor: isMe ? colors.white : colors.primary,
                  },
                ]}
              >
                <Text style={[styles.replyQuoteSender, { color: isMe ? colors.white : colors.primary }]} numberOfLines={1}>
                  {reply.toSender}
                </Text>
                <Text style={[styles.replyQuoteText, { color: isMe ? 'rgba(255,255,255,0.85)' : colors.txtSecondary }]} numberOfLines={1}>
                  {reply.snippet}
                </Text>
              </View>
              <Text style={styles.textContent}>{reply.text}</Text>
            </View>
          );
        }
        return <Text style={styles.textContent}>{message.content}</Text>;
    }
  };

  const isImage = message.message_type === 'image' || !!shared;

  return (
    <View style={[styles.row, isMe ? styles.alignRight : styles.alignLeft]}>
      {!isMe && showAvatar ? (
        <Avatar uri={message.sender && message.sender.avatar_url} name={(message.sender && message.sender.name) || ''} size={wp(7)} />
      ) : !isMe ? (
        <View style={{ width: wp(7) }} />
      ) : null}

      <View style={[styles.bubbleContainer, isMe ? styles.bubbleAlignRight : styles.bubbleAlignLeft]}>
        <TouchableOpacity activeOpacity={onLongPress ? 0.85 : 1} onLongPress={onLongPress} delayLongPress={250} disabled={!onLongPress}>
          {isMe ? (
            <LinearGradient
              colors={[colors.gradientStart, colors.gradientEnd]}
              style={[styles.bubble, styles.bubbleMe, isImage && styles.bubbleImage]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {renderContent()}
            </LinearGradient>
          ) : (
            <View style={[styles.bubble, styles.bubbleOther, isImage && styles.bubbleImage]}>
              {showSenderName && message.sender && message.sender.name ? (
                <Text style={styles.senderName}>{message.sender.name}</Text>
              ) : null}
              {renderContent()}
            </View>
          )}
        </TouchableOpacity>
        <Text style={[styles.timestamp, { textAlign: isMe ? 'right' : 'left' }]}>{formatTime(message.created_at)}</Text>
      </View>
    </View>
  );
}

export default MessageBubble;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginVertical: hp(0.4)
  },
  alignLeft: {
    justifyContent: 'flex-start',
    alignSelf: 'flex-start',
    maxWidth: '85%'
  },
  alignRight: {
    justifyContent: 'flex-end',
    alignSelf: 'flex-end',
    maxWidth: '85%'
  },
  bubbleContainer: {
    marginHorizontal: wp(2),
    maxWidth: '100%'
  },
  bubbleAlignLeft: {
    alignItems: 'flex-start'
  },
  bubbleAlignRight: {
    alignItems: 'flex-end'
  },
  bubble: {
    borderRadius: wp(5),
    paddingHorizontal: wp(3.5),
    paddingVertical: wp(2.6),
    maxWidth: wp(75)
  },
  bubbleImage: {
    padding: wp(1.2)
  },
  bubbleMe: {
    borderBottomRightRadius: wp(1.5),
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 2
  },
  bubbleOther: {
    borderBottomLeftRadius: wp(1.5),
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border
  },
  textContent: {
    fontWeight: Regular,
    fontSize: wp(3.9),
    lineHeight: hp(2.9),
    color: colors.txtDark
  },
  replyQuote: {
    borderLeftWidth: 3,
    borderRadius: wp(2),
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.6),
    marginBottom: hp(0.8)
  },
  replyQuoteSender: {
    fontWeight: Bold,
    fontSize: wp(3)
  },
  replyQuoteText: {
    fontWeight: Regular,
    fontSize: wp(3),
    marginTop: 1
  },
  senderName: {
    fontWeight: Bold,
    fontSize: wp(3),
    color: colors.primary,
    marginBottom: hp(0.5)
  },
  timestamp: {
    fontWeight: Regular,
    fontSize: wp(2.7),
    marginTop: hp(0.5),
    marginHorizontal: wp(1),
    color: colors.txtTertiary
  },
  sharedCard: {
    width: wp(62),
    borderRadius: wp(4),
    overflow: 'hidden',
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border
  },
  sharedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    padding: wp(2.5)
  },
  sharedAuthor: {
    fontWeight: Bold,
    fontSize: wp(3.2),
    color: colors.txtDark
  },
  sharedUsername: {
    fontWeight: Regular,
    fontSize: wp(2.8),
    color: colors.txtSecondary,
    marginTop: 1
  },
  sharedImage: {
    width: '100%',
    height: hp(18)
  },
  sharedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2
  },
  sharedGridImg: {
    width: wp(29.6),
    height: hp(11)
  },
  sharedText: {
    fontWeight: Regular,
    fontSize: wp(3.2),
    lineHeight: hp(2.3),
    color: colors.txtDark,
    padding: wp(2.5)
  },
  sharedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.2),
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(1),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border
  },
  sharedFooterText: {
    fontWeight: SemiBold,
    fontSize: wp(3),
    color: colors.primary
  },
  deletedBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: wp(2),
    paddingHorizontal: wp(3.5),
    paddingVertical: hp(1.1),
    borderRadius: wp(5),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface
  },
  deletedText: {
    fontWeight: Regular,
    fontSize: wp(3.2),
    color: colors.txtTertiary,
    fontStyle: 'italic'
  },
  imageContent: {
    width: wp(58),
    height: wp(58),
    borderRadius: wp(4)
  },
  voiceNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2.5),
    width: wp(50)
  },
  voiceInfo: {
    flex: 1
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: hp(3)
  },
  waveBar: {
    width: 3,
    borderRadius: 2
  },
  voiceDuration: {
    fontWeight: Regular,
    fontSize: wp(2.8),
    marginTop: hp(0.5)
  },
  fileContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2.5),
    width: wp(55)
  },
  fileIcon: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(3),
    alignItems: 'center',
    justifyContent: 'center'
  },
  fileInfo: {
    flex: 1
  },
  fileName: {
    fontWeight: SemiBold,
    fontSize: wp(3.2)
  },
  fileSize: {
    fontWeight: Regular,
    fontSize: wp(2.8),
    marginTop: 2
  }
});
