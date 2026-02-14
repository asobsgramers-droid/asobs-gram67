import { View, Text, FlatList, Pressable, StyleSheet, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useData } from '@/contexts/DataContext';
import * as Haptics from 'expo-haptics';

export default function BlockedUsers() {
  const { theme } = useTheme();
  const { blockedUsers, contacts, unblockUser } = useData();
  const insets = useSafeAreaInsets();

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const blockedContacts = contacts.filter(c => blockedUsers.includes(c.id));

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={theme.tint} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]}>Blocked Users</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={blockedContacts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        renderItem={({ item }) => (
          <View style={[styles.userItem, { borderBottomColor: theme.border }]}>
            <View style={[styles.avatar, { backgroundColor: theme.danger + '20' }]}>
              <Text style={[styles.avatarText, { color: theme.danger }]}>{item.name.charAt(0)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.userName, { color: theme.text, fontFamily: 'Inter_500Medium' }]}>{item.name}</Text>
              <Text style={[styles.userHandle, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>@{item.username}</Text>
            </View>
            <Pressable
              style={[styles.unblockBtn, { borderColor: theme.tint }]}
              onPress={() => {
                unblockUser(item.id);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}
            >
              <Text style={[styles.unblockText, { color: theme.tint, fontFamily: 'Inter_500Medium' }]}>Unblock</Text>
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="shield-checkmark-outline" size={48} color={theme.textTertiary} />
            <Text style={[styles.emptyTitle, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>
              No blocked users
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>
              Users you block will appear here
            </Text>
          </View>
        }
        scrollEnabled={blockedContacts.length > 0}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18 },
  userItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1,
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 18, fontFamily: 'Inter_600SemiBold' },
  userName: { fontSize: 15 },
  userHandle: { fontSize: 13 },
  unblockBtn: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, borderWidth: 1,
  },
  unblockText: { fontSize: 13 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
  emptyTitle: { fontSize: 17 },
  emptySubtext: { fontSize: 14 },
});
