import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Platform, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useData } from '@/contexts/DataContext';
import * as Haptics from 'expo-haptics';

export default function CreateGroup() {
  const { theme } = useTheme();
  const { contacts, createGroup } = useData();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selected, setSelected] = useState<string[]>([]);

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const toggleContact = (id: string) => {
    if (selected.includes(id)) {
      setSelected(selected.filter(s => s !== id));
    } else {
      setSelected([...selected, id]);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleCreate = async () => {
    if (!name.trim()) return;
    const chatId = await createGroup(name.trim(), selected, description.trim());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.dismiss();
    if (chatId) {
      router.push({ pathname: '/chat/[id]', params: { id: chatId } });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.dismiss()} hitSlop={10}>
          <Ionicons name="close" size={24} color={theme.tint} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]}>New Group</Text>
        <Pressable
          onPress={handleCreate}
          disabled={!name.trim()}
          hitSlop={10}
        >
          <Ionicons name="checkmark" size={26} color={name.trim() ? theme.tint : theme.textTertiary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>GROUP NAME</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border, fontFamily: 'Inter_400Regular' }]}
            placeholder="Enter group name"
            placeholderTextColor={theme.textTertiary}
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>DESCRIPTION (OPTIONAL)</Text>
          <TextInput
            style={[styles.input, styles.descInput, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border, fontFamily: 'Inter_400Regular' }]}
            placeholder="What is this group about?"
            placeholderTextColor={theme.textTertiary}
            value={description}
            onChangeText={setDescription}
            multiline
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>
            ADD MEMBERS ({selected.length} selected)
          </Text>
          {contacts.map(contact => {
            const isSelected = selected.includes(contact.id);
            return (
              <Pressable
                key={contact.id}
                style={({ pressed }) => [styles.contactItem, { opacity: pressed ? 0.7 : 1 }]}
                onPress={() => toggleContact(contact.id)}
              >
                <View style={[styles.contactAvatar, { backgroundColor: isSelected ? theme.tint : theme.surfaceSecondary }]}>
                  {isSelected ? (
                    <Ionicons name="checkmark" size={18} color="#FFF" />
                  ) : (
                    <Text style={[styles.contactInitial, { color: isSelected ? '#FFF' : theme.text }]}>
                      {contact.name.charAt(0)}
                    </Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.contactName, { color: theme.text, fontFamily: 'Inter_500Medium' }]}>{contact.name}</Text>
                  <Text style={[styles.contactUsername, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>@{contact.username}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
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
  section: { paddingHorizontal: 16, paddingTop: 20 },
  sectionLabel: { fontSize: 12, marginBottom: 8, letterSpacing: 0.5 },
  input: {
    height: 48, borderRadius: 12, paddingHorizontal: 14,
    fontSize: 15, borderWidth: 1,
  },
  descInput: { height: 80, paddingTop: 12, textAlignVertical: 'top' },
  contactItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10,
  },
  contactAvatar: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
  },
  contactInitial: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  contactName: { fontSize: 15 },
  contactUsername: { fontSize: 13 },
});
