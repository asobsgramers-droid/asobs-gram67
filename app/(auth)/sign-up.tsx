import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import * as Haptics from 'expo-haptics';

export default function SignUp() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleNext = () => {
    if (!name.trim() || !username.trim() || !email.trim() || !phone.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }
    if (username.includes(' ')) {
      setError('Username cannot contain spaces');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: '/(auth)/verify',
      params: { name, username, email, phone, password },
    });
  };

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={{
        paddingTop: insets.top + webTopInset + 20,
        paddingBottom: insets.bottom + 40,
        paddingHorizontal: 24,
        flexGrow: 1,
      }}
      bottomOffset={20}
    >
      <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
        <Ionicons name="arrow-back" size={24} color={theme.tint} />
      </Pressable>

      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text, fontFamily: 'Inter_700Bold' }]}>Create Account</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
          Fill in your details to get started
        </Text>
      </View>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: theme.danger + '15' }]}>
          <Ionicons name="alert-circle" size={18} color={theme.danger} />
          <Text style={[styles.errorText, { color: theme.danger, fontFamily: 'Inter_500Medium' }]}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.form}>
        <View style={[styles.inputContainer, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
          <Ionicons name="person-outline" size={20} color={theme.textTertiary} />
          <TextInput
            style={[styles.input, { color: theme.text, fontFamily: 'Inter_400Regular' }]}
            placeholder="Full Name"
            placeholderTextColor={theme.textTertiary}
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={[styles.inputContainer, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
          <Ionicons name="at" size={20} color={theme.textTertiary} />
          <TextInput
            style={[styles.input, { color: theme.text, fontFamily: 'Inter_400Regular' }]}
            placeholder="Username"
            placeholderTextColor={theme.textTertiary}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />
        </View>

        <View style={[styles.inputContainer, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
          <Ionicons name="mail-outline" size={20} color={theme.textTertiary} />
          <TextInput
            style={[styles.input, { color: theme.text, fontFamily: 'Inter_400Regular' }]}
            placeholder="Email"
            placeholderTextColor={theme.textTertiary}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>

        <View style={[styles.inputContainer, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
          <Ionicons name="call-outline" size={20} color={theme.textTertiary} />
          <TextInput
            style={[styles.input, { color: theme.text, fontFamily: 'Inter_400Regular' }]}
            placeholder="Phone Number"
            placeholderTextColor={theme.textTertiary}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
        </View>

        <View style={[styles.inputContainer, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
          <Ionicons name="lock-closed-outline" size={20} color={theme.textTertiary} />
          <TextInput
            style={[styles.input, { color: theme.text, fontFamily: 'Inter_400Regular' }]}
            placeholder="Password (min 6 characters)"
            placeholderTextColor={theme.textTertiary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.nextBtn,
            { backgroundColor: theme.tint, opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={handleNext}
        >
          <Text style={[styles.nextText, { fontFamily: 'Inter_600SemiBold' }]}>Continue</Text>
          <Ionicons name="arrow-forward" size={20} color="#FFF" />
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
          Already have an account?
        </Text>
        <Pressable onPress={() => router.back()}>
          <Text style={[styles.linkText, { color: theme.tint, fontFamily: 'Inter_600SemiBold' }]}>Sign In</Text>
        </Pressable>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  backBtn: { marginBottom: 16 },
  header: { marginBottom: 24, gap: 4 },
  title: { fontSize: 28 },
  subtitle: { fontSize: 15 },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: 12, borderRadius: 12, marginBottom: 16,
  },
  errorText: { fontSize: 13, flex: 1 },
  form: { gap: 14 },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 14, height: 52, borderRadius: 14,
    borderWidth: 1,
  },
  input: { flex: 1, fontSize: 15, height: '100%' },
  nextBtn: {
    height: 52, borderRadius: 14,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 8, marginTop: 8,
  },
  nextText: { color: '#FFF', fontSize: 16 },
  footer: {
    flexDirection: 'row', justifyContent: 'center', gap: 6,
    marginTop: 'auto', paddingTop: 32,
  },
  footerText: { fontSize: 14 },
  linkText: { fontSize: 14 },
});
