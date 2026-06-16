import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StatusBar,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/auth.store';
import { messagesApi } from '@/api/messages.api';
import type { Message } from '@/types';
import { F } from '@/theme/typography';
import { useNotificationStore } from '@/store/notification.store';

const POLL_INTERVAL_MS = 5000;

function formatTime(dateStr: string | Date) {
  try {
    const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ChatDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();

  const params = route.params || {};
  const orderId: number | undefined = params.orderId;
  const name: string = params.name || params.sellerName || 'Seller';
  const listingTitle: string = params.listingTitle || 'Product Details';
  const type: 'buy' | 'sell' = params.type || 'buy';

  const user = useAuthStore((s) => s.user);
  const listRef = useRef<FlatList>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMessages = useCallback(
    async (silent = false) => {
      if (!orderId) return;
      if (!silent) setLoading(true);
      try {
        const res = await messagesApi.getMessages(orderId);
        if (res.data) {
          setMessages(res.data);
          setError(null);
          // Refresh unread count as some messages were marked as read
          useNotificationStore.getState().fetchUnreadCount();
        }
      } catch {
        if (!silent) setError('Failed to load messages. Please try again.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [orderId]
  );

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      setError('No conversation found. Please start a chat from a listing.');
      return;
    }
    fetchMessages();
    const pollId = setInterval(() => fetchMessages(true), POLL_INTERVAL_MS);
    return () => clearInterval(pollId);
  }, [fetchMessages, orderId]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 100);
    }
  }, [messages]);

  const sendMessage = async () => {
    const text = inputText.trim();
    if (!text || !orderId || sending) return;

    setSending(true);
    setInputText('');
    try {
      const res = await messagesApi.sendMessage(orderId, text);
      if (res.data) {
        setMessages((prev) => [...prev, res.data!]);
        setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
      }
    } catch {
      setInputText(text); // restore on failure
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isMe = String(item.senderId) === String(user?.userId);
    return (
      <View style={[styles.msgRow, isMe ? styles.msgRowRight : styles.msgRowLeft]}>
        <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
          <Text style={[styles.bubbleText, isMe ? styles.bubbleTextMe : styles.bubbleTextOther]}>
            {item.content}
          </Text>
          <Text style={[styles.bubbleTime, isMe ? styles.bubbleTimeMe : styles.bubbleTimeOther]}>
            {formatTime(item.createdAt)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3124" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#1A3124" />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <View style={styles.headerAvatar}>
            <Ionicons name="person" size={20} color="#4D8D40" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerName} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.headerListing} numberOfLines={1}>
              {listingTitle}
            </Text>
          </View>
        </View>

        <View
          style={[styles.typeBadge, type === 'buy' ? styles.typeBadgeBuy : styles.typeBadgeSell]}>
          <Ionicons
            name={type === 'buy' ? 'bag-outline' : 'pricetag-outline'}
            size={12}
            color={type === 'buy' ? '#3B82F6' : '#4D8D40'}
          />
          <Text
            style={[
              styles.typeBadgeText,
              type === 'buy' ? styles.typeBadgeTextBuy : styles.typeBadgeTextSell,
            ]}>
            {type === 'buy' ? 'Buying' : 'Selling'}
          </Text>
        </View>
      </View>

      {/* Listing chip */}
      <View style={styles.listingChip}>
        <Ionicons name="cube-outline" size={14} color="#4D8D40" />
        <Text style={styles.listingChipText} numberOfLines={1}>
          {listingTitle}
        </Text>
      </View>

      {/* Messages */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#4D8D40" />
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <Ionicons name="alert-circle-outline" size={48} color="#1A3124" />
            <Text style={styles.errorText}>{error}</Text>
            {orderId && (
              <TouchableOpacity style={styles.retryBtn} onPress={() => fetchMessages()}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={[styles.msgList, messages.length === 0 && styles.msgListEmpty]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <Ionicons name="chatbubbles-outline" size={48} color="#4D8D40" />
                <Text style={styles.emptyChatText}>Send a message to start the conversation</Text>
              </View>
            }
            renderItem={renderMessage}
          />
        )}

        {/* Input Bar */}
        <View style={[styles.inputBar, { paddingBottom: insets.bottom + 8 }]}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type a message..."
            placeholderTextColor="#4D8D40"
            multiline
            maxLength={500}
            editable={!!orderId && !error}
          />
          <TouchableOpacity
            style={[styles.sendBtn, inputText.trim() && !sending ? styles.sendBtnActive : null]}
            onPress={sendMessage}
            disabled={!inputText.trim() || sending || !orderId}>
            {sending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={18} color={inputText.trim() ? '#fff' : '#4D8D40'} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
    gap: 10,
  },
  backBtn: { padding: 4 },
  headerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F8EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarText: { fontFamily: F.extraBold, fontSize: 18, color: '#4D8D40' },
  headerName: { fontFamily: F.extraBold, fontSize: 15, color: '#1A3124' },
  headerListing: { fontFamily: F.medium, fontSize: 11, color: '#1A3124' },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  typeBadgeBuy: { backgroundColor: '#EFF6FF' },
  typeBadgeSell: { backgroundColor: '#F5F8EC' },
  typeBadgeText: { fontFamily: F.extraBold, fontSize: 11 },
  typeBadgeTextBuy: { color: '#3B82F6' },
  typeBadgeTextSell: { color: '#4D8D40' },

  listingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F5F8EC',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  listingChipText: { fontFamily: F.semiBold, flex: 1, fontSize: 13, color: '#1A3124' },

  msgList: { padding: 16, paddingBottom: 20 },
  msgListEmpty: { flex: 1 },
  msgRow: { marginBottom: 12, maxWidth: '80%' },
  msgRowRight: { alignSelf: 'flex-end' },
  msgRowLeft: { alignSelf: 'flex-start' },

  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleMe: { backgroundColor: '#4D8D40', borderBottomRightRadius: 4 },
  bubbleOther: {
    backgroundColor: '#F5F8EC',
    borderBottomLeftRadius: 4,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  bubbleText: { fontFamily: F.regular, fontSize: 14, lineHeight: 20 },
  bubbleTextMe: { color: '#fff' },
  bubbleTextOther: { color: '#1A3124' },
  bubbleTime: { fontFamily: F.regular, fontSize: 10, marginTop: 4 },
  bubbleTimeMe: { color: 'rgba(229, 237, 196, 0.75)', textAlign: 'right' },
  bubbleTimeOther: { color: '#4D8D40' },

  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F8EC',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#4D8D40',
    gap: 6,
  },
  input: {
    flex: 1,
    fontFamily: F.regular,
    backgroundColor: '#F5F8EC',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1A3124',
    maxHeight: 100,
    borderWidth: 1,
    borderColor: '#4D8D40',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4D8D40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnActive: { backgroundColor: '#4D8D40' },

  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  errorText: {
    fontFamily: F.regular,
    fontSize: 14,
    color: '#1A3124',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 22,
  },
  retryBtn: {
    marginTop: 16,
    backgroundColor: '#4D8D40',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: { fontFamily: F.bold, color: '#fff', fontSize: 14 },

  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyChatText: {
    fontFamily: F.regular,
    marginTop: 12,
    fontSize: 14,
    color: '#4D8D40',
    textAlign: 'center',
  },
});
