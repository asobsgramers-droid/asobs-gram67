import { View, Text, Pressable, StyleSheet, Platform, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';

export default function ProfileScreen() {
  const { theme, isDark } = useTheme();
  const { user, signOut } = useAuth();
  const insets = useSafeAreaInsets();

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const handleSignOut = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    signOut();
    router.replace('/(auth)/sign-in');
  };

  const menuItems = [
    { icon: 'person-outline' as const, label: 'Edit Profile', route: '/edit-profile', color: theme.tint },
    { icon: 'settings-outline' as const, label: 'Settings', route: '/settings', color: theme.textSecondary },
    { icon: 'ban-outline' as const, label: 'Blocked Users', route: '/blocked-users', color: theme.danger },
    { icon: 'link-outline' as const, label: 'Join via Invite', route: '/join-invite', color: theme.accent },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={{
        paddingTop: insets.top + webTopInset + 16,
        paddingBottom: insets.bottom + 100,
      }}
    >
      <View style={styles.profileHeader}>
        <Pressable
          onPress={() => router.push('/edit-profile')}
          style={({ pressed }) => [
            styles.avatarContainer,
            { opacity: pressed ? 0.8 : 1 },
          ]}
        >
          {user?.avatar ? (
            <Image source={{ uri: user.avatar }} style={styles.avatarImage} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: theme.tint }]}>
              <Text style={styles.avatarInitial}>
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
          )}
          <View style={[styles.editBadge, { backgroundColor: theme.tint }]}>
            <Ionicons name="camera" size={14} color="#FFF" />
          </View>
        </Pressable>

        <Text style={[styles.userName, { color: theme.text, fontFamily: 'Inter_700Bold' }]}>
          {user?.name || 'User'}
        </Text>
        <Text style={[styles.userHandle, { color: theme.tint, fontFamily: 'Inter_500Medium' }]}>
          @{user?.username || 'username'}
        </Text>
        {user?.bio ? (
          <Text style={[styles.userBio, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
            {user.bio}
          </Text>
        ) : null}
      </View>

      <View style={[styles.infoCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.infoRow}>
          <Ionicons name="mail-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.infoText, { color: theme.text, fontFamily: 'Inter_400Regular' }]}>{user?.email || 'N/A'}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: theme.border }]} />
        <View style={styles.infoRow}>
          <Ionicons name="call-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.infoText, { color: theme.text, fontFamily: 'Inter_400Regular' }]}>{user?.phone || 'N/A'}</Text>
        </View>
      </View>

      <View style={[styles.menuCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {menuItems.map((item, index) => (
          <View key={item.label}>
            <Pressable
              style={({ pressed }) => [styles.menuItem, { opacity: pressed ? 0.7 : 1 }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push(item.route as any);
              }}
            >
              <View style={[styles.menuIcon, { backgroundColor: item.color + '15' }]}>
                <Ionicons name={item.icon} size={20} color={item.color} />
              </View>
              <Text style={[styles.menuLabel, { color: theme.text, fontFamily: 'Inter_500Medium' }]}>
                {item.label}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
            </Pressable>
            {index < menuItems.length - 1 ? (
              <View style={[styles.divider, { backgroundColor: theme.border, marginLeft: 56 }]} />
            ) : null}
          </View>
        ))}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.signOutBtn,
          { backgroundColor: theme.danger + '10', borderColor: theme.danger + '30', opacity: pressed ? 0.7 : 1 },
        ]}
        onPress={handleSignOut}
      >
        <Ionicons name="log-out-outline" size={20} color={theme.danger} />
        <Text style={[styles.signOutText, { color: theme.danger, fontFamily: 'Inter_600SemiBold' }]}>
          Sign Out
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileHeader: { alignItems: 'center', paddingHorizontal: 24, paddingBottom: 24 },
  avatarContainer: { marginBottom: 12 },
  avatarImage: { width: 90, height: 90, borderRadius: 45 },
  avatarPlaceholder: {
    width: 90, height: 90, borderRadius: 45,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarInitial: { color: '#FFF', fontSize: 36, fontFamily: 'Inter_700Bold' },
  editBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 30, height: 30, borderRadius: 15,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#FFF',
  },
  userName: { fontSize: 22 },
  userHandle: { fontSize: 15, marginTop: 2 },
  userBio: { fontSize: 14, marginTop: 6, textAlign: 'center' },
  infoCard: {
    marginHorizontal: 16, borderRadius: 16, padding: 4,
    borderWidth: 1, marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
  },
  infoText: { fontSize: 15, flex: 1 },
  divider: { height: 1 },
  menuCard: {
    marginHorizontal: 16, borderRadius: 16, padding: 4,
    borderWidth: 1, marginBottom: 16,
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 12, paddingVertical: 12,
  },
  menuIcon: {
    width: 36, height: 36, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  menuLabel: { flex: 1, fontSize: 15 },
  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginHorizontal: 16, height: 50, borderRadius: 14,
    borderWidth: 1,
  },
  signOutText: { fontSize: 15 },
});
