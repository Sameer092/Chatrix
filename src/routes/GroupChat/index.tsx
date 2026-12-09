import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { connect } from 'react-redux';
import Icon from '@expo/vector-icons/Ionicons';
import colors from '@colors';
import { Bold, SemiBold, Regular } from '@fonts';
import { wp, hp } from '@utils/utilities';
import { Avatar, ListLoader } from '@components/common';
import { encodeReply, decodeReply, decodeSharedPost, messageSnippet } from '@utils/messageContent';
import { supabase } from '@library/supabase';
import { subscribeToGroupMessages } from '@store/Groups/api';
import MessageBubble from '@components/MessageBubble';
import MessageInput from '@components/MessageInput';
import * as GroupActions from '@store/Groups/actions';
import { actionFailed, loadFailed } from '@utils/errors';

let connectState = (state) => ({ user: state.Auth.auth.get('user') });
let enhancer = connect(connectState, { ...GroupActions });

function GroupChat({ navigation, route, user, getGroupMessages, sendGroupMessage, deleteGroupMessage, editGroupMessage, leaveGroup }) {
  const { groupId, groupName, avatar } = route.params;
  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [replyingTo, setReplyingTo] = useState(null);
  const [loading, setLoading] = useState(true);

  const mergeMessages = (incoming) => {
    setMessages((prev) => {
      const map = new Map();
      prev.forEach((m) => map.set(m.id, m));
      incoming.forEach((m) => map.set(m.id, m));
      return Array.from(map.values()).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    });
  };

  useEffect(() => {
    getGroupMessages(groupId, 0).then((m) => {
      mergeMessages(m);
      setHasMore(m.length === 30);
    }).catch(loadFailed).finally(() => setLoading(false));
    const channel = subscribeToGroupMessages(groupId, (msg) => mergeMessages([msg]));
    return () => supabase.removeChannel(channel);
  }, [groupId]);

  const loadMore = () => {
    if (!hasMore) return;
    const next = page + 1;
    getGroupMessages(groupId, next).then((m) => {
      if (m.length) mergeMessages(m);
      setHasMore(m.length === 30);
      setPage(next);
    }).catch(() => {});
  };

  const inverted = [...messages].reverse();

  const send = (content, type = 'text', fileData) => {
    const finalContent = type === 'text' && replyingTo && content ? encodeReply(content, replyingTo.sender, replyingTo.snippet) : content;
    sendGroupMessage({
      groupId,
      senderId: user.id,
      content: finalContent,
      messageType: type,
      fileUrl: fileData && fileData.url,
      fileName: fileData && fileData.name,
      fileSize: fileData && fileData.size,
      duration: fileData && fileData.duration,
    }).then((msg) => { if (msg) mergeMessages([msg]); }).catch(actionFailed('Message not sent'));
    setReplyingTo(null);
  };

  const onDelete = (id) => {
    Alert.alert('Delete message', 'Delete this message?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteGroupMessage(id).then(() => {
          setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, is_deleted: true, content: null } : m)));
        }).catch(actionFailed('Could not delete the message')),
      },
    ]);
  };

  const onEdit = (message) => {
    Alert.prompt('Edit message', undefined, (text) => {
      const next = (text || '').trim();
      if (!next) return;
      editGroupMessage(message.id, next).then(() => {
        setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, content: next } : m)));
      }).catch(actionFailed('Could not edit the message'));
    }, 'plain-text', message.content || '');
  };

  const onLongPress = (message) => {
    if (message.is_deleted) return;
    const isMine = message.sender_id === user.id;
    const isPlainText = message.message_type === 'text' && !decodeSharedPost(message.content) && !decodeReply(message.content);
    const options = [
      {
        text: 'Reply',
        onPress: () => setReplyingTo({
          sender: isMine ? 'yourself' : (message.sender && message.sender.name) || 'user',
          snippet: messageSnippet(message),
        }),
      },
    ];
    if (isMine && isPlainText) options.push({ text: 'Edit', onPress: () => onEdit(message) });
    if (isMine) options.push({ text: 'Delete', style: 'destructive', onPress: () => onDelete(message.id) });
    options.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Message', undefined, options);
  };

  const onMenu = () => {
    Alert.alert(groupName, undefined, [
      { text: 'Group Info', onPress: () => navigation.navigate('GroupInfo', { groupId }) },
      {
        text: 'Leave Group',
        style: 'destructive',
        onPress: () => Alert.alert('Leave Group', `Leave "${groupName}"? You will stop receiving messages.`, [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Leave',
            style: 'destructive',
            onPress: () => leaveGroup(groupId, user.id).then(() => navigation.goBack()).catch(actionFailed('Could not leave the group')),
          },
        ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const renderItem = useCallback(({ item, index }) => {
    const isMe = item.sender_id === user.id;
    const older = inverted[index + 1];
    const showAvatar = !isMe && (!older || older.sender_id !== item.sender_id);
    return (
      <MessageBubble
        message={item}
        isMe={isMe}
        showAvatar={showAvatar}
        showSenderName={!isMe}
        onLongPress={() => onLongPress(item)}
      />
    );
  }, [user, inverted]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
          <Icon name="chevron-back" size={wp(6.5)} color={colors.txtDark} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.headerProfile} onPress={() => navigation.navigate('GroupInfo', { groupId })} activeOpacity={0.8}>
          <View style={styles.headerAvatarRing}>
            <Avatar uri={avatar} name={groupName} size={wp(9)} />
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.headerName} numberOfLines={1}>{groupName}</Text>
            <View style={styles.headerSubRow}>
              <Icon name="information-circle-outline" size={wp(3.2)} color={colors.txtSecondary} />
              <Text style={styles.headerSub}>Tap for group info</Text>
            </View>
          </View>
        </TouchableOpacity>
        <TouchableOpacity onPress={onMenu} style={styles.menuBtn} activeOpacity={0.7}>
          <Icon name="ellipsis-vertical" size={wp(5.2)} color={colors.txtDark} />
        </TouchableOpacity>
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={hp(11)} style={{ flex: 1 }}>
        {loading && !messages.length ? (
          <ListLoader />
        ) : (
          <FlatList
            data={inverted}
            inverted
            keyExtractor={(m) => m.id}
            renderItem={renderItem}
            onEndReached={loadMore}
            onEndReachedThreshold={0.2}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />
        )}
        {replyingTo ? (
          <View style={styles.replyBar}>
            <View style={styles.replyAccent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.replyTitle}>Replying to {replyingTo.sender}</Text>
              <Text style={styles.replySnippet} numberOfLines={1}>{replyingTo.snippet}</Text>
            </View>
            <TouchableOpacity onPress={() => setReplyingTo(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="close" size={wp(5)} color={colors.txtSecondary} />
            </TouchableOpacity>
          </View>
        ) : null}
        <MessageInput onSend={send} conversationId={groupId} userId={user && user.id} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default enhancer(GroupChat);

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(2),
    paddingVertical: hp(1.2),
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: wp(2),
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  backBtn: {
    padding: wp(1),
  },
  headerProfile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2.5),
  },
  headerAvatarRing: {
    borderRadius: wp(9),
    borderWidth: 2,
    borderColor: colors.primarySoft,
    padding: 1.5,
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontWeight: Bold,
    fontSize: wp(4.2),
    color: colors.txtDark,
  },
  headerSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1),
    marginTop: 1,
  },
  headerSub: {
    fontWeight: Regular,
    fontSize: wp(2.9),
    color: colors.txtSecondary,
  },
  menuBtn: {
    padding: wp(1.5),
    borderRadius: wp(5),
    backgroundColor: colors.input,
  },
  list: {
    paddingHorizontal: wp(4),
    paddingTop: hp(2),
    flexGrow: 1,
  },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: wp(3),
    marginBottom: hp(0.6),
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    backgroundColor: colors.input,
    borderRadius: wp(3),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: wp(2.5),
  },
  replyAccent: {
    width: wp(1),
    alignSelf: 'stretch',
    backgroundColor: colors.primary,
    borderRadius: wp(0.5),
  },
  replyTitle: {
    fontWeight: SemiBold,
    fontSize: wp(3.3),
    color: colors.primary,
  },
  replySnippet: {
    fontWeight: Regular,
    fontSize: wp(3.1),
    color: colors.txtSecondary,
    marginTop: 1,
  },
});
