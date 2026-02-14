import { useState, useMemo } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, TextInput, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useData, Chat } from '@/contexts/DataContext';
import * as Haptics from 'expo-haptics';

function ChannelItem({ channel, theme }: { channel: Chat; theme: any }) {
  const memberCount = channel.participants.length;
  const initial = channel.name.charAt(0).toUpperCase();
  const channelColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'];
  const colorIndex = channel.name.length % channelColors.length;

  return (
    <Pressable
      style={({ pressed }) => [styles.channelItem, { opacity: pressed ? 0.7 : 1 }]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push({ pathname: '/channel/[id]', params: { id: channel.id } });
      }}
    >
      <View style={[styles.avatar, { backgroundColor: channelColors[colorIndex] }]}>
        <Ionicons name="megaphone" size={22} color="#FFF" />
      </View>
      <View style={styles.channelInfo}>
        <Text style={[styles.channelName, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]} numberOfLines={1}>
          {channel.name}
        </Text>
        <Text style={[styles.channelMembers, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
          {memberCount} {memberCount === 1 ? 'subscriber' : 'subscribers'}
        </Text>
      </View>
    </Pressable>
  );
}

export default function ChannelsScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { chats, joinByInvite } = useData();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showJoin, setShowJoin] = useState(false);

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const channels = useMemo(() =>
    chats
      .filter(c => c.type === 'channel' && c.participants.includes(user?.id || ''))
      .filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => b.createdAt - a.createdAt),
    [chats, search, user]
  );

  const handleJoin = async () => {
    if (!inviteCode.trim()) return;
    const chatId = await joinByInvite(inviteCode.trim());
    if (chatId) {
      setShowJoin(false);
      setInviteCode('');
      router.push({ pathname: '/channel/[id]', params: { id: chatId } });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, backgroundColor: theme.background }]}>
        <Text style={[styles.headerTitle, { color: theme.text, fontFamily: 'Inter_700Bold' }]}>Channels</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={() => setShowJoin(!showJoin)} hitSlop={10}>
            <Ionicons name="link-outline" size={24} color={theme.tint} />
          </Pressable>
          <Pressable onPress={() => router.push('/create-channel')} hitSlop={10}>
            <Ionicons name="add-circle-outline" size={24} color={theme.tint} />
          </Pressable>
        </View>
      </View>

      <View style={[styles.searchContainer, { backgroundColor: theme.inputBg, marginHorizontal: 16 }]}>
        <Ionicons name="search" size={18} color={theme.textTertiary} />
        <TextInput
          style={[styles.searchInput, { color: theme.text, fontFamily: 'Inter_400Regular' }]}
          placeholder="Search channels..."
          placeholderTextColor={theme.textTertiary}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {showJoin ? (
        <View style={[styles.joinPanel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.joinTitle, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]}>Join with invite code</Text>
          <View style={styles.joinRow}>
            <TextInput
              style={[styles.joinInput, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border, fontFamily: 'Inter_400Regular' }]}
              placeholder="Enter invite code"
              placeholderTextColor={theme.textTertiary}
              value={inviteCode}
              onChangeText={setInviteCode}
              autoCapitalize="none"
            />
            <Pressable
              style={[styles.joinBtn, { backgroundColor: theme.tint }]}
              onPress={handleJoin}
            >
              <Ionicons name="enter-outline" size={20} color="#FFF" />
            </Pressable>
          </View>
        </View>
      ) : null}

      <FlatList
        data={channels}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ChannelItem channel={item} theme={theme} />}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="megaphone-outline" size={48} color={theme.textTertiary} />
            <Text style={[styles.emptyText, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>
              No channels yet
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>
              Create a channel or join one with an invite link
            </Text>
          </View>
        }
        scrollEnabled={channels.length > 0}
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
  channelItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 12,
  },
  avatar: {
    width: 52, height: 52, borderRadius: 26,
    justifyContent: 'center', alignItems: 'center',
  },
  channelInfo: { flex: 1 },
  channelName: { fontSize: 16, marginBottom: 2 },
  channelMembers: { fontSize: 13 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8, paddingHorizontal: 40 },
  emptyText: { fontSize: 17 },
  emptySubtext: { fontSize: 14, textAlign: 'center' },
  joinPanel: {
    marginHorizontal: 16, borderRadius: 16, padding: 12,
    marginBottom: 8, borderWidth: 1,
  },
  joinTitle: { fontSize: 15, marginBottom: 8 },
  joinRow: { flexDirection: 'row', gap: 8 },
  joinInput: {
    flex: 1, height: 44, borderRadius: 12, paddingHorizontal: 12,
    fontSize: 14, borderWidth: 1,
  },
  joinBtn: {
    width: 44, height: 44, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
  },
});
