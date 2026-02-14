import { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, Text, FlatList, TextInput, Pressable, StyleSheet, Platform, Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useData, Message } from '@/contexts/DataContext';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';

function ChannelMessage({ message, theme }: { message: Message; theme: any }) {
  const time = new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={styles.channelMsg}>
      <View style={[styles.channelBubble, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.channelMsgText, { color: theme.text, fontFamily: 'Inter_400Regular' }]}>
          {message.text}
        </Text>
        <Text style={[styles.channelMsgTime, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>
          {time}
        </Text>
      </View>
    </View>
  );
}

export default function ChannelScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const { user } = useAuth();
  const { chats, getMessages, sendMessage, leaveChat } = useData();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const inputRef = useRef<TextInput>(null);

  const chat = chats.find(c => c.id === id);
  const reversedMessages = [...messages].reverse();
  const isAdmin = chat?.participants?.some(p => p.userId === user?.id && p.role === 'admin') || false;

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    const load = async () => {
      const msgs = await getMessages(id);
      if (mounted) setMessages(msgs);
    };
    load();
    const interval = setInterval(load, 3000);
    return () => { mounted = false; clearInterval(interval); };
  }, [id, getMessages]);

  const handleSend = useCallback(async () => {
    if (!text.trim() || !id || !isAdmin) return;
    const msgText = text.trim();
    setText('');
    await sendMessage(id, { senderId: user?.id || '', text: msgText, type: 'text' });
    const msgs = await getMessages(id);
    setMessages(msgs);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    inputRef.current?.focus();
  }, [text, id, user, sendMessage, isAdmin, getMessages]);

  const handleShareInvite = async () => {
    if (!chat?.inviteCode) return;
    try {
      await Clipboard.setStringAsync(chat.inviteCode);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Copied', `Invite code "${chat.inviteCode}" copied to clipboard`);
    } catch {
      Alert.alert('Invite Code', chat.inviteCode);
    }
  };

  if (!chat) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={[{ color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>Channel not found</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: theme.background }]} behavior="padding" keyboardVerticalOffset={0}>
      <View style={[styles.header, { backgroundColor: theme.surface, borderBottomColor: theme.border, paddingTop: insets.top + webTopInset }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={theme.tint} />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={[styles.headerName, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]} numberOfLines={1}>
            {chat.name}
          </Text>
          <Text style={[styles.headerSubs, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>
            {chat.participants?.length || 0} {(chat.participants?.length || 0) === 1 ? 'subscriber' : 'subscribers'}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable onPress={handleShareInvite} hitSlop={10}>
            <Ionicons name="share-outline" size={22} color={theme.textSecondary} />
          </Pressable>
        </View>
      </View>

      {chat.description ? (
        <View style={[styles.descriptionBar, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
          <Text style={[styles.descriptionText, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
            {chat.description}
          </Text>
        </View>
      ) : null}

      <FlatList
        data={reversedMessages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ChannelMessage message={item} theme={theme} />}
        inverted
        contentContainerStyle={styles.messagesList}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.emptyChannel}>
            <Ionicons name="megaphone-outline" size={40} color={theme.textTertiary} />
            <Text style={[styles.emptyText, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>
              {isAdmin ? 'Post your first message' : 'No posts yet'}
            </Text>
          </View>
        }
        scrollEnabled={reversedMessages.length > 0}
      />

      {isAdmin ? (
        <View style={[styles.inputBar, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: insets.bottom || (Platform.OS === 'web' ? 34 : 8) }]}>
          <View style={styles.inputRow}>
            <View style={[styles.textInputContainer, { backgroundColor: theme.inputBg }]}>
              <TextInput
                ref={inputRef}
                style={[styles.textInput, { color: theme.text, fontFamily: 'Inter_400Regular' }]}
                placeholder="Broadcast message..."
                placeholderTextColor={theme.textTertiary}
                value={text}
                onChangeText={setText}
                multiline
              />
            </View>
            <Pressable onPress={handleSend} hitSlop={10} disabled={!text.trim()}>
              <Ionicons name="send" size={24} color={text.trim() ? theme.tint : theme.textTertiary} />
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={[styles.readOnlyBar, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: insets.bottom || (Platform.OS === 'web' ? 34 : 8) }]}>
          <Ionicons name="lock-closed-outline" size={16} color={theme.textTertiary} />
          <Text style={[styles.readOnlyText, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>
            Only admins can post
          </Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 12, paddingBottom: 10,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerInfo: { flex: 1 },
  headerName: { fontSize: 17 },
  headerSubs: { fontSize: 12 },
  headerActions: { flexDirection: 'row', gap: 16 },
  descriptionBar: {
    paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1,
  },
  descriptionText: { fontSize: 13 },
  messagesList: { paddingHorizontal: 12, paddingVertical: 8 },
  channelMsg: { marginVertical: 4 },
  channelBubble: {
    borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10,
    borderWidth: 1,
  },
  channelMsgText: { fontSize: 15, lineHeight: 20 },
  channelMsgTime: { fontSize: 11, marginTop: 4, textAlign: 'right' },
  emptyChannel: {
    alignItems: 'center', justifyContent: 'center', paddingTop: 40, gap: 8,
    transform: [{ scaleY: -1 }],
  },
  emptyText: { fontSize: 15 },
  inputBar: { borderTopWidth: 1, paddingTop: 8 },
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 12,
  },
  textInputContainer: {
    flex: 1, borderRadius: 20, paddingHorizontal: 14,
    minHeight: 40, maxHeight: 100, justifyContent: 'center',
  },
  textInput: { fontSize: 15, paddingVertical: 8 },
  readOnlyBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingTop: 14, borderTopWidth: 1,
  },
  readOnlyText: { fontSize: 14 },
});
