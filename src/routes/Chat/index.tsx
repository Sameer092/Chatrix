import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import { showMessage } from 'react-native-flash-message';
import colors from '@colors';
import { Bold, SemiBold } from '@fonts';
import { wp, hp, presenceText, isUserOnline } from '@utils/utilities';
import { encodeReply, decodeReply, decodeSharedPost, messageSnippet } from '@utils/messageContent';
import { Avatar, ListLoader } from '@components/common';
import MessageBubble from '@components/MessageBubble';
import MessageInput from '@components/MessageInput';
import TypingIndicator from '@components/TypingIndicator';
import { supabase, removeChannel } from '@library/supabase';
import { subscribeToMessages, subscribeToTyping, broadcastTyping } from '@store/Chat/api';
import * as ChatActions from '@store/Chat/actions';
import * as UserActions from '@store/Users/actions';
import { loadFailed } from '@utils/errors';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...ChatActions, ...UserActions });

const PAGE_SIZE = 30;

function Chat({
  navigation,
  route,
  user,
  getMessages,
  sendMessage,
  markMessagesRead,
  deleteMessage,
  editMessage,
  getProfile,
}) {
  const { conversationId, userId: otherUserId, username, avatar } = route.params;

  const [fetched, setFetched] = useState([]);
  const [local, setLocal] = useState([]);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(true);
  const [otherProfile, setOtherProfile] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [editText, setEditText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [typing, setTyping] = useState(false);
  const [loading, setLoading] = useState(true);

  const mergedById = new Map();
  for (const m of fetched) mergedById.set(m.id, m);
  for (const m of local) mergedById.set(m.id, m);
  const messages = Array.from(mergedById.values());
  const invertedData = [...messages].reverse();

  const presenceOnline = otherProfile
    ? isUserOnline(otherProfile.is_online, otherProfile.last_seen)
    : false;
  const presence = otherProfile
    ? presenceText(otherProfile.is_online, otherProfile.last_seen)
    : '';

  useEffect(() => {
    getMessages(conversationId, 0)
      .then((m) => {
        setFetched(m);
        setHasNext(m.length === PAGE_SIZE);
      })
      .catch(loadFailed)
      .finally(() => setLoading(false));
  }, [conversationId]);

  useEffect(() => {
    let active = true;
    const fetchProfile = () => {
      if (!otherUserId) return;
      getProfile(otherUserId)
        .then((p) => {
          if (active) setOtherProfile(p);
        })
        .catch(() => {});
    };
    fetchProfile();
    const interval = setInterval(fetchProfile, 20000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [otherUserId]);

  useEffect(() => {
    if (!user || !user.id) return;
    markMessagesRead(conversationId, user.id);

    const channel = subscribeToMessages(conversationId, (msg) => {
      setLocal((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      if (msg.sender_id !== user.id) markMessagesRead(conversationId, user.id);
    });

    const typingChannel = subscribeToTyping(conversationId, user.id, {
      onTypingStart: () => setTyping(true),
      onTypingStop: () => setTyping(false),
    });

    return () => {
      removeChannel(channel);
      removeChannel(typingChannel);
    };
  }, [conversationId, user && user.id]);

  const loadMore = () => {
    if (!hasNext) return;
    const next = page + 1;
    getMessages(conversationId, next)
      .then((older) => {
        if (older.length) setFetched((prev) => [...older, ...prev]);
        setPage(next);
        setHasNext(older.length === PAGE_SIZE);
      })
      .catch(() => {});
  };

  const handleSend = (content, type, fileData) => {
    if (!user || !user.id) return;
    const finalContent =
      type === 'text' && replyingTo && content
        ? encodeReply(content, replyingTo.sender, replyingTo.snippet)
        : content;
    sendMessage({
      conversationId,
      senderId: user.id,
      content: finalContent,
      messageType: type,
      fileUrl: fileData && fileData.url,
      fileName: fileData && fileData.name,
      fileSize: fileData && fileData.size,
      duration: fileData && fileData.duration,
    })
      .then((msg) => {
        if (msg) setLocal((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      })
      .catch((e) => showMessage({ message: 'Could not send', description: e.message, type: 'danger' }));
    setReplyingTo(null);
  };

  const doDelete = (id) => {
    deleteMessage(id)
      .then(() => {
        setLocal((prev) => {
          const exists = prev.some((m) => m.id === id);
          const updated = prev.map((m) => (m.id === id ? { ...m, is_deleted: true, content: null } : m));
          return exists ? updated : [...prev, { id, is_deleted: true, content: null }];
        });
        setFetched((prev) => prev.map((m) => (m.id === id ? { ...m, is_deleted: true, content: null } : m)));
      })
      .catch(() => showMessage({ message: 'Could not delete the message', type: 'danger' }));
  };

  const saveEdit = () => {
    if (!editingMsg || !editText.trim()) return;
    const id = editingMsg.id;
    const content = editText.trim();
    setSavingEdit(true);
    editMessage(id, content)
      .then(() => {
        setLocal((prev) => {
          const exists = prev.some((m) => m.id === id);
          const updated = prev.map((m) => (m.id === id ? { ...m, content } : m));
          return exists ? updated : [...prev, { ...editingMsg, content }];
        });
        setFetched((prev) => prev.map((m) => (m.id === id ? { ...m, content } : m)));
        setEditingMsg(null);
      })
      .catch(() => showMessage({ message: 'Could not edit the message', type: 'danger' }))
      .finally(() => setSavingEdit(false));
  };

  const handleLongPress = (message) => {
    if (message.is_deleted) return;
    const isMine = message.sender_id === (user && user.id);
    const isPlainText =
      message.message_type === 'text' && !decodeSharedPost(message.content) && !decodeReply(message.content);

    const options = [
      {
        text: 'Reply',
        onPress: () =>
          setReplyingTo({
            sender: isMine ? 'yourself' : (message.sender && message.sender.name) || 'user',
            snippet: messageSnippet(message),
          }),
      },
    ];
    if (isMine && isPlainText) {
      options.push({
        text: 'Edit',
        onPress: () => {
          setEditText(message.content || '');
          setEditingMsg(message);
        },
      });
    }
    if (isMine) {
      options.push({
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Delete message', 'Delete this message?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => doDelete(message.id) },
          ]),
      });
    }
    options.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Message', undefined, options);
  };

  const handleCall = () => {
    Alert.alert('Calls coming soon', 'Voice & video calling is not available in this build yet.');
  };

  const handleMenu = () => {
    Alert.alert(username, undefined, [
      { text: 'View Profile', onPress: () => navigation.navigate('UserProfile', { userId: otherUserId }) },
      {
        text: 'Clear chat',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Clear chat', 'Delete all messages in this conversation for you?', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Clear',
              style: 'destructive',
              onPress: () => {
                setLocal([]);
                setFetched([]);
              },
            },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const renderMessage = useCallback(
    ({ item, index }) => {
      const isMe = item.sender_id === (user && user.id);
      const older = invertedData[index + 1];
      const showAvatar = !isMe && (!older || older.sender_id !== item.sender_id);
      return <MessageBubble message={item} isMe={isMe} showAvatar={showAvatar} onLongPress={() => handleLongPress(item)} />;
    },
    [invertedData, user]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
            <Icon name="chevron-back" size={wp(6.5)} color={colors.txtDark} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerProfile}
            onPress={() => navigation.navigate('UserProfile', { userId: otherUserId })}
            activeOpacity={0.7}
          >
            <Avatar uri={(otherProfile && otherProfile.avatar_url) || avatar} name={username} size={wp(10)} online={presenceOnline} />
            <View style={styles.headerInfo}>
              <Text style={styles.headerName} numberOfLines={1}>{username}</Text>
              <View style={styles.presenceRow}>
                {presenceOnline ? <View style={styles.presenceDot} /> : null}
                <Text style={[styles.headerStatus, { color: presenceOnline ? colors.online : colors.txtSecondary }]} numberOfLines={1}>
                  {presence}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={handleCall} activeOpacity={0.7}>
            <Icon name="call-outline" size={wp(5.2)} color={colors.txtDark} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={handleMenu} activeOpacity={0.7}>
            <Icon name="ellipsis-vertical" size={wp(5.2)} color={colors.txtDark} />
          </TouchableOpacity>
        </View>

        {loading && !messages.length ? (
          <ListLoader />
        ) : (
          <FlatList
            data={invertedData}
            inverted
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            onEndReached={loadMore}
            onEndReachedThreshold={0.2}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
          />
        )}

        {typing ? <TypingIndicator /> : null}

        {replyingTo ? (
          <View style={styles.replyBar}>
            <View style={styles.replyBarAccent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.replyBarTitle}>Replying to {replyingTo.sender}</Text>
              <Text style={styles.replyBarSnippet} numberOfLines={1}>{replyingTo.snippet}</Text>
            </View>
            <TouchableOpacity onPress={() => setReplyingTo(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="close" size={wp(5)} color={colors.txtSecondary} />
            </TouchableOpacity>
          </View>
        ) : null}

        <MessageInput
          onSend={handleSend}
          onTypingChange={(isTyping) => {
            if (user && user.id) broadcastTyping(conversationId, user.id, isTyping);
          }}
          conversationId={conversationId}
          userId={user && user.id}
        />

        <Modal visible={!!editingMsg} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditingMsg(null)}>
          <View style={styles.editContainer}>
            <View style={styles.editHeader}>
              <TouchableOpacity onPress={() => setEditingMsg(null)}>
                <Text style={styles.editCancel}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.editTitle}>Edit Message</Text>
              <TouchableOpacity onPress={saveEdit} disabled={savingEdit}>
                <Text style={[styles.editSave, { opacity: savingEdit ? 0.5 : 1 }]}>{savingEdit ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.editInput}
              value={editText}
              onChangeText={setEditText}
              multiline
              autoFocus
              maxLength={1000}
              placeholderTextColor={colors.placeholder}
            />
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default enhancer(Chat);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(1.2),
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: wp(1.5)
  },
  backBtn: {
    width: wp(9),
    height: wp(9),
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerProfile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2.5)
  },
  headerInfo: {
    flex: 1
  },
  headerName: {
    fontWeight: Bold,
    fontSize: wp(4.2),
    color: colors.txtDark
  },
  presenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.2),
    marginTop: 2
  },
  presenceDot: {
    width: wp(1.8),
    height: wp(1.8),
    borderRadius: wp(0.9),
    backgroundColor: colors.online
  },
  headerStatus: {
    fontWeight: SemiBold,
    fontSize: wp(3)
  },
  headerBtn: {
    width: wp(9.5),
    height: wp(9.5),
    borderRadius: wp(4.75),
    alignItems: 'center',
    justifyContent: 'center'
  },
  messagesList: {
    paddingHorizontal: wp(3.5),
    paddingTop: hp(2)
  },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: wp(3),
    marginBottom: hp(0.5),
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    backgroundColor: colors.surface,
    borderRadius: wp(3.5),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: wp(2.5)
  },
  replyBarAccent: {
    width: 3,
    alignSelf: 'stretch',
    backgroundColor: colors.primary,
    borderRadius: 2
  },
  replyBarTitle: {
    fontWeight: Bold,
    fontSize: wp(3.3),
    color: colors.primary
  },
  replyBarSnippet: {
    fontSize: wp(3),
    color: colors.txtSecondary,
    marginTop: 1
  },
  editContainer: {
    flex: 1,
    backgroundColor: colors.background
  },
  editHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border
  },
  editCancel: {
    fontSize: wp(4),
    color: colors.txtSecondary
  },
  editTitle: {
    fontWeight: Bold,
    fontSize: wp(4.2),
    color: colors.txtDark
  },
  editSave: {
    fontWeight: Bold,
    fontSize: wp(4),
    color: colors.primary
  },
  editInput: {
    fontSize: wp(4.2),
    color: colors.txtDark,
    padding: wp(5),
    minHeight: hp(15),
    textAlignVertical: 'top'
  }
});
