import { useState, useMemo } from 'react';
import {
  View, Text, FlatList, Pressable, StyleSheet, TextInput, Platform, Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useData, Chat } from '@/contexts/DataContext';
import * as Haptics from 'expo-haptics';

function ChatItem({ chat, theme, userId }: { chat: Chat; theme: any; userId: string }) {
  const { getContact } = useData();

  const displayName = chat.type === 'direct'
    ? (getContact(chat.participants.find(p => p !== userId) || '')?.name || chat.name)
    : chat.name;

  const initial = displayName.charAt(0).toUpperCase();
  const lastMsg = chat.lastMessage;
  const time = lastMsg
    ? new Date(lastMsg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  const msgPreview = lastMsg
    ? lastMsg.type === 'voice' ? 'Voice message' 
    : lastMsg.type === 'image' ? 'Photo'
    : lastMsg.type === 'video' ? 'Video'
    : lastMsg.text
    : 'No messages yet';

  const avatarColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
  const colorIndex = displayName.length % avatarColors.length;

  return (
    <Pressable
      style={({ pressed }) => [styles.chatItem, { opacity: pressed ? 0.7 : 1 }]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (chat.type === 'channel') {
          router.push({ pathname: '/channel/[id]', params: { id: chat.id } });
        } else {
          router.push({ pathname: '/chat/[id]', params: { id: chat.id } });
        }
      }}
    >
      <View style={[styles.avatar, { backgroundColor: avatarColors[colorIndex] }]}>
        {chat.type === 'group' ? (
          <Ionicons name="people" size={22} color="#FFF" />
        ) : chat.type === 'channel' ? (
          <Ionicons name="megaphone" size={22} color="#FFF" />
        ) : (
          <Text style={styles.avatarText}>{initial}</Text>
        )}
      </View>
      <View style={styles.chatInfo}>
        <View style={styles.chatTop}>
          <Text style={[styles.chatName, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={[styles.chatTime, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>{time}</Text>
        </View>
        <View style={styles.chatBottom}>
          <Text style={[styles.chatPreview, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]} numberOfLines={1}>
            {lastMsg?.senderId === userId ? 'You: ' : ''}{msgPreview}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function ChatsScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { chats, contacts, createDirectChat } = useData();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [showContacts, setShowContacts] = useState(false);

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const directAndGroupChats = useMemo(() =>
    chats
      .filter(c => (c.type === 'direct' || c.type === 'group') && c.participants.includes(user?.id || ''))
      .filter(c => {
        if (!search) return true;
        return c.name.toLowerCase().includes(search.toLowerCase());
      })
      .sort((a, b) => {
        const aTime = a.lastMessage?.timestamp || a.createdAt;
        const bTime = b.lastMessage?.timestamp || b.createdAt;
        return bTime - aTime;
      }),
    [chats, search, user]
  );

  const handleNewChat = async (contactId: string) => {
    const chatId = await createDirectChat(contactId);
    setShowContacts(false);
    if (chatId) {
      router.push({ pathname: '/chat/[id]', params: { id: chatId } });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.background }]}>
        <Text style={[styles.headerTitle, { color: theme.text, fontFamily: 'Inter_700Bold' }]}>Chats</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={() => router.push('/create-group')} hitSlop={10}>
            <Ionicons name="people-outline" size={24} color={theme.tint} />
          </Pressable>
          <Pressable onPress={() => setShowContacts(!showContacts)} hitSlop={10}>
            <Ionicons name="create-outline" size={24} color={theme.tint} />
          </Pressable>
        </View>
      </View>

      <View style={[styles.searchContainer, { backgroundColor: theme.inputBg, marginHorizontal: 16 }]}>
        <Ionicons name="search" size={18} color={theme.textTertiary} />
        <TextInput
          style={[styles.searchInput, { color: theme.text, fontFamily: 'Inter_400Regular' }]}
          placeholder="Search chats..."
          placeholderTextColor={theme.textTertiary}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={theme.textTertiary} />
          </Pressable>
        ) : null}
      </View>

      {showContacts ? (
        <View style={[styles.contactsPanel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.contactsTitle, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]}>Start a chat</Text>
          {contacts.map(contact => (
            <Pressable
              key={contact.id}
              style={({ pressed }) => [styles.contactItem, { opacity: pressed ? 0.7 : 1 }]}
              onPress={() => handleNewChat(contact.id)}
            >
              <View style={[styles.contactAvatar, { backgroundColor: theme.tint }]}>
                <Text style={styles.contactAvatarText}>{contact.name.charAt(0)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.contactName, { color: theme.text, fontFamily: 'Inter_500Medium' }]}>{contact.name}</Text>
                <Text style={[styles.contactUsername, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>@{contact.username}</Text>
              </View>
              {contact.isOnline ? <View style={[styles.onlineDot, { backgroundColor: theme.online }]} /> : null}
            </Pressable>
          ))}
        </View>
      ) : null}

      <FlatList
        data={directAndGroupChats}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ChatItem chat={item} theme={theme} userId={user?.id || ''} />}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubbles-outline" size={48} color={theme.textTertiary} />
            <Text style={[styles.emptyText, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>
              No chats yet
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>
              Tap the compose icon to start a conversation
            </Text>
          </View>
        }
        scrollEnabled={directAndGroupChats.length > 0}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 8,
  },
  headerTitle: { fontSize: 28 },
  headerActions: { flexDirection: 'row', gap: 16 },
  searchContainer: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 12, height: 40, borderRadius: 12, marginBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 15, height: '100%' },
  chatItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 12,
  },
  avatar: {
    width: 52, height: 52, borderRadius: 26,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { color: '#FFF', fontSize: 20, fontFamily: 'Inter_600SemiBold' },
  chatInfo: { flex: 1 },
  chatTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  chatName: { fontSize: 16, flex: 1, marginRight: 8 },
  chatTime: { fontSize: 12 },
  chatBottom: { flexDirection: 'row', alignItems: 'center' },
  chatPreview: { fontSize: 14, flex: 1 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8, paddingHorizontal: 40 },
  emptyText: { fontSize: 17 },
  emptySubtext: { fontSize: 14, textAlign: 'center' },
  contactsPanel: {
    marginHorizontal: 16, borderRadius: 16, padding: 12,
    marginBottom: 8, borderWidth: 1,
  },
  contactsTitle: { fontSize: 15, marginBottom: 8 },
  contactItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 10,
  },
  contactAvatar: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
  },
  contactAvatarText: { color: '#FFF', fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  contactName: { fontSize: 15 },
  contactUsername: { fontSize: 13 },
  onlineDot: { width: 10, height: 10, borderRadius: 5 },
});
