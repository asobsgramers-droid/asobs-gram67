import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Platform, Alert } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';

export default function EditProfile() {
  const { theme } = useTheme();
  const { user, updateProfile } = useAuth();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatar, setAvatar] = useState(user?.avatar || null);
  const [saving, setSaving] = useState(false);

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const handlePickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photo library');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setAvatar(result.assets[0].uri);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleSave = async () => {
    if (!name.trim() || !username.trim()) {
      Alert.alert('Error', 'Name and username are required');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ name: name.trim(), username: username.trim(), bio: bio.trim(), avatar });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.dismiss();
    } catch {
      Alert.alert('Error', 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.dismiss()} hitSlop={10}>
          <Ionicons name="close" size={24} color={theme.tint} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]}>Edit Profile</Text>
        <Pressable onPress={handleSave} disabled={saving} hitSlop={10}>
          <Ionicons name="checkmark" size={26} color={theme.tint} />
        </Pressable>
      </View>

      <KeyboardAwareScrollViewCompat
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: insets.bottom + 40 }}
        bottomOffset={20}
      >
        <Pressable onPress={handlePickAvatar} style={styles.avatarSection}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatarImage} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: theme.tint }]}>
              <Text style={styles.avatarInitial}>{name.charAt(0).toUpperCase() || 'U'}</Text>
            </View>
          )}
          <View style={[styles.cameraBadge, { backgroundColor: theme.tint }]}>
            <Ionicons name="camera" size={16} color="#FFF" />
          </View>
          <Text style={[styles.changePhotoText, { color: theme.tint, fontFamily: 'Inter_500Medium' }]}>
            Change Profile Photo
          </Text>
        </Pressable>

        <View style={styles.formSection}>
          <Text style={[styles.label, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>NAME</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border, fontFamily: 'Inter_400Regular' }]}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={theme.textTertiary}
          />
        </View>

        <View style={styles.formSection}>
          <Text style={[styles.label, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>USERNAME</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border, fontFamily: 'Inter_400Regular' }]}
            value={username}
            onChangeText={setUsername}
            placeholder="Username"
            placeholderTextColor={theme.textTertiary}
            autoCapitalize="none"
          />
        </View>

        <View style={styles.formSection}>
          <Text style={[styles.label, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>BIO</Text>
          <TextInput
            style={[styles.input, styles.bioInput, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border, fontFamily: 'Inter_400Regular' }]}
            value={bio}
            onChangeText={setBio}
            placeholder="Tell something about yourself"
            placeholderTextColor={theme.textTertiary}
            multiline
            maxLength={150}
          />
          <Text style={[styles.charCount, { color: theme.textTertiary, fontFamily: 'Inter_400Regular' }]}>
            {bio.length}/150
          </Text>
        </View>
      </KeyboardAwareScrollViewCompat>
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
  avatarSection: { alignItems: 'center', marginBottom: 32 },
  avatarImage: { width: 100, height: 100, borderRadius: 50 },
  avatarPlaceholder: {
    width: 100, height: 100, borderRadius: 50,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarInitial: { color: '#FFF', fontSize: 40, fontFamily: 'Inter_700Bold' },
  cameraBadge: {
    position: 'absolute', top: 70, right: '35%',
    width: 34, height: 34, borderRadius: 17,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#FFF',
  },
  changePhotoText: { fontSize: 14, marginTop: 12 },
  formSection: { marginBottom: 20 },
  label: { fontSize: 12, marginBottom: 8, letterSpacing: 0.5 },
  input: {
    height: 48, borderRadius: 12, paddingHorizontal: 14,
    fontSize: 15, borderWidth: 1,
  },
  bioInput: { height: 90, paddingTop: 12, textAlignVertical: 'top' },
  charCount: { fontSize: 12, textAlign: 'right', marginTop: 4 },
});
