import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Platform, Alert } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useData } from '@/contexts/DataContext';
import * as Haptics from 'expo-haptics';

export default function JoinInvite() {
  const { theme } = useTheme();
  const { joinByInvite } = useData();
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const handleJoin = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setError('');
    const chatId = await joinByInvite(code.trim());
    setLoading(false);
    if (chatId) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.dismiss();
      router.push({ pathname: '/channel/[id]', params: { id: chatId } });
    } else {
      setError('Invalid invite code. Please check and try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.dismiss()} hitSlop={10}>
          <Ionicons name="close" size={24} color={theme.tint} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]}>Join via Invite</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        <View style={[styles.iconCircle, { backgroundColor: theme.tint + '15' }]}>
          <Ionicons name="link" size={40} color={theme.tint} />
        </View>

        <Text style={[styles.title, { color: theme.text, fontFamily: 'Inter_700Bold' }]}>
          Enter Invite Code
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
          Paste the invite code to join a group or channel
        </Text>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: theme.danger + '15' }]}>
            <Text style={[styles.errorText, { color: theme.danger, fontFamily: 'Inter_500Medium' }]}>{error}</Text>
          </View>
        ) : null}

        <TextInput
          style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border, fontFamily: 'Inter_400Regular' }]}
          placeholder="e.g. abc12def"
          placeholderTextColor={theme.textTertiary}
          value={code}
          onChangeText={setCode}
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Pressable
          style={({ pressed }) => [
            styles.joinBtn,
            { backgroundColor: theme.tint, opacity: pressed || loading || !code.trim() ? 0.7 : 1 },
          ]}
          onPress={handleJoin}
          disabled={loading || !code.trim()}
        >
          <Text style={[styles.joinText, { fontFamily: 'Inter_600SemiBold' }]}>
            {loading ? 'Joining...' : 'Join'}
          </Text>
        </Pressable>
      </View>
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
  content: { paddingHorizontal: 24, paddingTop: 40, alignItems: 'center' },
  iconCircle: {
    width: 80, height: 80, borderRadius: 40,
    justifyContent: 'center', alignItems: 'center', marginBottom: 20,
  },
  title: { fontSize: 22, marginBottom: 6 },
  subtitle: { fontSize: 14, textAlign: 'center', marginBottom: 24 },
  errorBox: {
    padding: 12, borderRadius: 12, marginBottom: 16, width: '100%', alignItems: 'center',
  },
  errorText: { fontSize: 13 },
  input: {
    width: '100%', height: 52, borderRadius: 14, paddingHorizontal: 16,
    fontSize: 16, borderWidth: 1, textAlign: 'center', letterSpacing: 2,
  },
  joinBtn: {
    width: '100%', height: 52, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center', marginTop: 16,
  },
  joinText: { color: '#FFF', fontSize: 16 },
});
