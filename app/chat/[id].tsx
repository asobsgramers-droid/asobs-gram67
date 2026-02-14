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
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';

function MessageBubble({ message, isOwn, theme }: { message: Message; isOwn: boolean; theme: any }) {
  const time = new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={[styles.bubbleRow, isOwn ? styles.bubbleRowRight : styles.bubbleRowLeft]}>
      <View style={[
        styles.bubble,
        {
          backgroundColor: isOwn ? theme.messageBubbleOut : theme.messageBubbleIn,
          borderColor: isOwn ? 'transparent' : theme.border,
          borderWidth: isOwn ? 0 : 1,
        },
      ]}>
        {message.type === 'image' && message.mediaUri ? (
          <Image source={{ uri: message.mediaUri }} style={styles.mediaImage} contentFit="cover" />
        ) : null}
        {message.type === 'video' && message.mediaUri ? (
          <View style={styles.videoPlaceholder}>
            <Ionicons name="play-circle" size={40} color="#FFF" />
            <Text style={[styles.videoLabel, { fontFamily: 'Inter_400Regular' }]}>Video</Text>
          </View>
        ) : null}
        {message.type === 'voice' ? (
          <View style={styles.voiceContainer}>
            <Ionicons name="mic" size={20} color={isOwn ? theme.tint : theme.textSecondary} />
            <View style={[styles.voiceBar, { backgroundColor: isOwn ? theme.tint + '40' : theme.textTertiary + '40' }]}>
              <View style={[styles.voiceBarFill, { backgroundColor: isOwn ? theme.tint : theme.textSecondary, width: '60%' }]} />
            </View>
            <Text style={[styles.voiceDuration, { color: isOwn ? theme.tint : theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
              {message.duration ? `${Math.floor(message.duration / 60)}:${String(message.duration % 60).padStart(2, '0')}` : '0:03'}
            </Text>
          </View>
        ) : null}
        {message.type === 'text' ? (
          <Text style={[styles.messageText, { color: theme.text, fontFamily: 'Inter_400Regular' }]}>
            {message.text}
          </Text>
        ) : null}
        <Text style={[styles.timeText, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>
          {time}
          {isOwn ? ' ' : ''}
          {isOwn ? <Ionicons name="checkmark-done" size={14} color={theme.tint} /> : null}
        </Text>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const { user } = useAuth();
  const { chats, getMessages, sendMessage, isBlocked, blockUser, unblockUser, getContact, deleteChat } = useData();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [showActions, setShowActions] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const inputRef = useRef<TextInput>(null);
  const flatListRef = useRef<FlatList>(null);

  const chat = chats.find(c => c.id === id);
  const reversedMessages = [...messages].reverse();

  const otherParticipantId = chat?.type === 'direct'
    ? (chat.participants?.find(p => p.userId !== user?.id)?.userId || '')
    : '';
  const otherContact = otherParticipantId ? getContact(otherParticipantId) : undefined;
  const chatName = chat?.type === 'direct' ? (otherContact?.name || chat?.name || '') : (chat?.name || '');
  const blocked = otherParticipantId ? isBlocked(otherParticipantId) : false;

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
    if (!text.trim() || !id) return;
    const msgText = text.trim();
    setText('');
    await sendMessage(id, { senderId: user?.id || '', text: msgText, type: 'text' });
    const msgs = await getMessages(id);
    setMessages(msgs);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    inputRef.current?.focus();
  }, [text, id, user, sendMessage, getMessages]);

  const handleSendVoice = useCallback(async () => {
    if (!id) return;
    await sendMessage(id, {
      senderId: user?.id || '',
      text: 'Voice message',
      type: 'voice',
      duration: Math.floor(Math.random() * 10) + 3,
    });
    const msgs = await getMessages(id);
    setMessages(msgs);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [id, user, sendMessage, getMessages]);

  const handlePickImage = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photo library');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const msgType = asset.type === 'video' ? 'video' : 'image';
      await sendMessage(id!, {
        senderId: user?.id || '',
        text: msgType === 'video' ? 'Video' : 'Photo',
        type: msgType as 'image' | 'video',
        mediaUri: asset.uri,
      });
      const msgs = await getMessages(id!);
      setMessages(msgs);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setShowActions(false);
  }, [id, user, sendMessage, getMessages]);

  const handleCamera = useCallback(async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your camera');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      await sendMessage(id!, {
        senderId: user?.id || '',
        text: 'Photo',
        type: 'image',
        mediaUri: result.assets[0].uri,
      });
      const msgs = await getMessages(id!);
      setMessages(msgs);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setShowActions(false);
  }, [id, user, sendMessage, getMessages]);

  const renderMessage = useCallback(({ item }: { item: Message }) => {
    return <MessageBubble message={item} isOwn={item.senderId === user?.id} theme={theme} />;
  }, [user, theme]);

  if (!chat) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={[{ color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>Chat not found</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: theme.background }]} behavior="padding" keyboardVerticalOffset={0}>
      <View style={[styles.chatHeader, { backgroundColor: theme.surface, borderBottomColor: theme.border, paddingTop: insets.top + webTopInset }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={theme.tint} />
        </Pressable>
        <View style={styles.chatHeaderInfo}>
          <Text style={[styles.chatHeaderName, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]} numberOfLines={1}>
            {chatName}
          </Text>
          <Text style={[styles.chatHeaderStatus, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>
            {chat.participants?.length || 0} members
          </Text>
        </View>
        <View style={styles.chatHeaderActions}>
          {chat.type === 'direct' && otherParticipantId ? (
            <Pressable
              onPress={() => {
                if (blocked) { unblockUser(otherParticipantId); }
                else { blockUser(otherParticipantId); }
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              }}
              hitSlop={10}
            >
              <Ionicons name={blocked ? "ban" : "ban-outline"} size={22} color={blocked ? theme.danger : theme.textSecondary} />
            </Pressable>
          ) : null}
          {chat.type === 'group' && chat.inviteCode ? (
            <Pressable hitSlop={10} onPress={() => {
              Alert.alert('Invite Code', chat.inviteCode, [{ text: 'OK' }]);
            }}>
              <Ionicons name="link-outline" size={22} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={reversedMessages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        inverted
        contentContainerStyle={styles.messagesList}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Ionicons name="chatbubble-ellipses-outline" size={40} color={theme.textTertiary} />
            <Text style={[styles.emptyChatText, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>
              Start the conversation
            </Text>
          </View>
        }
        scrollEnabled={reversedMessages.length > 0}
      />

      {blocked ? (
        <View style={[styles.blockedBar, { backgroundColor: theme.danger + '15', borderTopColor: theme.border }]}>
          <Ionicons name="ban" size={18} color={theme.danger} />
          <Text style={[styles.blockedText, { color: theme.danger, fontFamily: 'Inter_500Medium' }]}>
            This user is blocked
          </Text>
          <Pressable onPress={() => { unblockUser(otherParticipantId); }}>
            <Text style={[styles.unblockText, { color: theme.tint, fontFamily: 'Inter_600SemiBold' }]}>Unblock</Text>
          </Pressable>
        </View>
      ) : (
        <View style={[styles.inputBar, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: insets.bottom || (Platform.OS === 'web' ? 34 : 8) }]}>
          {showActions ? (
            <View style={[styles.actionsRow, { borderBottomColor: theme.border }]}>
              <Pressable style={[styles.actionBtn, { backgroundColor: theme.tint + '15' }]} onPress={handleCamera}>
                <Ionicons name="camera" size={22} color={theme.tint} />
              </Pressable>
              <Pressable style={[styles.actionBtn, { backgroundColor: theme.accent + '15' }]} onPress={handlePickImage}>
                <Ionicons name="image" size={22} color={theme.accent} />
              </Pressable>
              <Pressable style={[styles.actionBtn, { backgroundColor: theme.success + '15' }]} onPress={handleSendVoice}>
                <Ionicons name="mic" size={22} color={theme.success} />
              </Pressable>
            </View>
          ) : null}
          <View style={styles.inputRow}>
            <Pressable onPress={() => setShowActions(!showActions)} hitSlop={10}>
              <Ionicons name={showActions ? "close" : "add-circle-outline"} size={26} color={theme.tint} />
            </Pressable>
            <View style={[styles.textInputContainer, { backgroundColor: theme.inputBg }]}>
              <TextInput
                ref={inputRef}
                style={[styles.textInput, { color: theme.text, fontFamily: 'Inter_400Regular' }]}
                placeholder="Message..."
                placeholderTextColor={theme.textTertiary}
                value={text}
                onChangeText={setText}
                multiline
                maxLength={4000}
              />
            </View>
            {text.trim() ? (
              <Pressable onPress={handleSend} hitSlop={10}>
                <Ionicons name="send" size={24} color={theme.tint} />
              </Pressable>
            ) : (
              <Pressable onPress={handleSendVoice} hitSlop={10}>
                <Ionicons name="mic-outline" size={26} color={theme.textSecondary} />
              </Pressable>
            )}
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  chatHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 12, paddingBottom: 10,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  chatHeaderInfo: { flex: 1 },
  chatHeaderName: { fontSize: 17 },
  chatHeaderStatus: { fontSize: 12 },
  chatHeaderActions: { flexDirection: 'row', gap: 16 },
  messagesList: { paddingHorizontal: 12, paddingVertical: 8 },
  bubbleRow: { marginVertical: 2 },
  bubbleRowRight: { alignItems: 'flex-end' },
  bubbleRowLeft: { alignItems: 'flex-start' },
  bubble: {
    maxWidth: '80%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8,
    minWidth: 60,
  },
  messageText: { fontSize: 15, lineHeight: 20 },
  timeText: { fontSize: 11, marginTop: 4, textAlign: 'right' },
  mediaImage: { width: 220, height: 160, borderRadius: 12, marginBottom: 4 },
  videoPlaceholder: {
    width: 220, height: 160, borderRadius: 12, backgroundColor: '#00000060',
    justifyContent: 'center', alignItems: 'center', marginBottom: 4,
  },
  videoLabel: { color: '#FFF', fontSize: 12, marginTop: 4 },
  voiceContainer: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 160,
  },
  voiceBar: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  voiceBarFill: { height: '100%', borderRadius: 2 },
  voiceDuration: { fontSize: 12 },
  emptyChat: {
    alignItems: 'center', justifyContent: 'center', paddingTop: 40, gap: 8,
    transform: [{ scaleY: -1 }],
  },
  emptyChatText: { fontSize: 15 },
  inputBar: {
    borderTopWidth: 1, paddingTop: 8,
  },
  actionsRow: {
    flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingBottom: 10,
    borderBottomWidth: 1,
    marginBottom: 8,
  },
  actionBtn: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
  },
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    paddingHorizontal: 12,
  },
  textInputContainer: {
    flex: 1, borderRadius: 20, paddingHorizontal: 14,
    minHeight: 40, maxHeight: 100, justifyContent: 'center',
  },
  textInput: { fontSize: 15, paddingVertical: 8 },
  blockedBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 14, borderTopWidth: 1,
  },
  blockedText: { fontSize: 14 },
  unblockText: { fontSize: 14 },
});
