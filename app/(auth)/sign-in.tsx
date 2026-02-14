import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Platform, Alert } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import * as Haptics from 'expo-haptics';

export default function SignIn() {
  const { theme, isDark } = useTheme();
  const { signIn } = useAuth();
  const insets = useSafeAreaInsets();
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async () => {
    if (!emailOrPhone.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await signIn({ emailOrPhone: emailOrPhone.trim(), password });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)');
    } catch (e: any) {
      setError(e.message || 'Sign in failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={{
        paddingTop: insets.top + webTopInset + 40,
        paddingBottom: insets.bottom + 40,
        paddingHorizontal: 24,
        flexGrow: 1,
      }}
      bottomOffset={20}
    >
      <View style={styles.header}>
        <View style={[styles.iconCircle, { backgroundColor: theme.tint + '15' }]}>
          <Ionicons name="paper-plane" size={40} color={theme.tint} />
        </View>
        <Text style={[styles.title, { color: theme.text, fontFamily: 'Inter_700Bold' }]}>
          Asobs Gram
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
          Sign in to your account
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
            placeholder="Email, phone, or username"
            placeholderTextColor={theme.textTertiary}
            value={emailOrPhone}
            onChangeText={setEmailOrPhone}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>

        <View style={[styles.inputContainer, { backgroundColor: theme.inputBg, borderColor: theme.border }]}>
          <Ionicons name="lock-closed-outline" size={20} color={theme.textTertiary} />
          <TextInput
            style={[styles.input, { color: theme.text, fontFamily: 'Inter_400Regular' }]}
            placeholder="Password"
            placeholderTextColor={theme.textTertiary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
          />
          <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={10}>
            <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color={theme.textTertiary} />
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.signInBtn,
            { backgroundColor: theme.tint, opacity: pressed || loading ? 0.85 : 1 },
          ]}
          onPress={handleSignIn}
          disabled={loading}
        >
          <Text style={[styles.signInText, { fontFamily: 'Inter_600SemiBold' }]}>
            {loading ? 'Signing in...' : 'Sign In'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
          Don't have an account?
        </Text>
        <Pressable onPress={() => router.push('/(auth)/sign-up')}>
          <Text style={[styles.linkText, { color: theme.tint, fontFamily: 'Inter_600SemiBold' }]}>Sign Up</Text>
        </Pressable>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { alignItems: 'center', marginBottom: 32, gap: 8 },
  iconCircle: {
    width: 80, height: 80, borderRadius: 40,
    justifyContent: 'center', alignItems: 'center', marginBottom: 8,
  },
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
  signInBtn: {
    height: 52, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center', marginTop: 8,
  },
  signInText: { color: '#FFF', fontSize: 16 },
  footer: {
    flexDirection: 'row', justifyContent: 'center', gap: 6,
    marginTop: 'auto', paddingTop: 32,
  },
  footerText: { fontSize: 14 },
  linkText: { fontSize: 14 },
});
