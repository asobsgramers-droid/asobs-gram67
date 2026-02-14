import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useData } from '@/contexts/DataContext';
import * as Haptics from 'expo-haptics';

export default function CreateChannel() {
  const { theme } = useTheme();
  const { createChannel } = useData();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const handleCreate = async () => {
    if (!name.trim()) return;
    const chatId = await createChannel(name.trim(), description.trim());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.dismiss();
    if (chatId) {
      router.push({ pathname: '/channel/[id]', params: { id: chatId } });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.dismiss()} hitSlop={10}>
          <Ionicons name="close" size={24} color={theme.tint} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]}>New Channel</Text>
        <Pressable onPress={handleCreate} disabled={!name.trim()} hitSlop={10}>
          <Ionicons name="checkmark" size={26} color={name.trim() ? theme.tint : theme.textTertiary} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <View style={[styles.iconPreview, { backgroundColor: theme.tint + '15' }]}>
          <Ionicons name="megaphone" size={40} color={theme.tint} />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>CHANNEL NAME</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border, fontFamily: 'Inter_400Regular' }]}
            placeholder="Enter channel name"
            placeholderTextColor={theme.textTertiary}
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>DESCRIPTION (OPTIONAL)</Text>
          <TextInput
            style={[styles.input, styles.descInput, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border, fontFamily: 'Inter_400Regular' }]}
            placeholder="What is this channel about?"
            placeholderTextColor={theme.textTertiary}
            value={description}
            onChangeText={setDescription}
            multiline
          />
        </View>

        <View style={[styles.infoBox, { backgroundColor: theme.tint + '10' }]}>
          <Ionicons name="information-circle" size={20} color={theme.tint} />
          <Text style={[styles.infoText, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
            Channels are broadcast-only. Only admins can post messages. An invite code will be generated automatically.
          </Text>
        </View>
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
  content: { paddingHorizontal: 16, paddingTop: 24 },
  iconPreview: {
    width: 80, height: 80, borderRadius: 40,
    justifyContent: 'center', alignItems: 'center',
    alignSelf: 'center', marginBottom: 24,
  },
  section: { marginBottom: 20 },
  sectionLabel: { fontSize: 12, marginBottom: 8, letterSpacing: 0.5 },
  input: {
    height: 48, borderRadius: 12, paddingHorizontal: 14,
    fontSize: 15, borderWidth: 1,
  },
  descInput: { height: 80, paddingTop: 12, textAlignVertical: 'top' },
  infoBox: {
    flexDirection: 'row', gap: 10, padding: 14, borderRadius: 12,
    alignItems: 'flex-start',
  },
  infoText: { fontSize: 13, flex: 1, lineHeight: 18 },
});
