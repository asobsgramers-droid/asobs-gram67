import { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import * as Haptics from 'expo-haptics';

export default function Verify() {
  const { theme } = useTheme();
  const { signUp } = useAuth();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    name: string; username: string; email: string; phone: string; password: string;
  }>();

  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [timer, setTimer] = useState(30);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (timer > 0) {
      const t = setTimeout(() => setTimer(timer - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [timer]);

  const handleCodeChange = (text: string, index: number) => {
    const newCode = [...code];
    newCode[index] = text;
    setCode(newCode);
    if (text && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const fullCode = code.join('');
    if (fullCode.length < 6) {
      setError('Please enter the full verification code');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await signUp({
        name: params.name || '',
        username: params.username || '',
        email: params.email || '',
        phone: params.phone || '',
        password: params.password || '',
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)');
    } catch (e: any) {
      setError(e.message || 'Verification failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top + webTopInset + 20 }]}>
      <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
        <Ionicons name="arrow-back" size={24} color={theme.tint} />
      </Pressable>

      <View style={styles.header}>
        <View style={[styles.iconCircle, { backgroundColor: theme.tint + '15' }]}>
          <Ionicons name="shield-checkmark" size={36} color={theme.tint} />
        </View>
        <Text style={[styles.title, { color: theme.text, fontFamily: 'Inter_700Bold' }]}>
          Verification
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
          Enter any 6-digit code to verify
        </Text>
        <Text style={[styles.emailText, { color: theme.text, fontFamily: 'Inter_500Medium' }]}>
          {params.email}
        </Text>
      </View>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: theme.danger + '15' }]}>
          <Text style={[styles.errorText, { color: theme.danger, fontFamily: 'Inter_500Medium' }]}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.codeContainer}>
        {code.map((digit, index) => (
          <TextInput
            key={index}
            ref={(ref) => { inputRefs.current[index] = ref; }}
            style={[
              styles.codeInput,
              {
                backgroundColor: theme.inputBg,
                borderColor: digit ? theme.tint : theme.border,
                color: theme.text,
                fontFamily: 'Inter_600SemiBold',
              },
            ]}
            value={digit}
            onChangeText={(text) => handleCodeChange(text.slice(-1), index)}
            onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
            keyboardType="number-pad"
            maxLength={1}
            selectTextOnFocus
          />
        ))}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.verifyBtn,
          { backgroundColor: theme.tint, opacity: pressed || loading ? 0.85 : 1 },
        ]}
        onPress={handleVerify}
        disabled={loading}
      >
        <Text style={[styles.verifyText, { fontFamily: 'Inter_600SemiBold' }]}>
          {loading ? 'Verifying...' : 'Verify & Create Account'}
        </Text>
      </Pressable>

      <View style={styles.resend}>
        {timer > 0 ? (
          <Text style={[styles.timerText, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
            Resend code in {timer}s
          </Text>
        ) : (
          <Pressable onPress={() => { setTimer(30); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
            <Text style={[styles.resendText, { color: theme.tint, fontFamily: 'Inter_600SemiBold' }]}>
              Resend Code
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24 },
  backBtn: { marginBottom: 16 },
  header: { alignItems: 'center', marginBottom: 32, gap: 6 },
  iconCircle: {
    width: 72, height: 72, borderRadius: 36,
    justifyContent: 'center', alignItems: 'center', marginBottom: 8,
  },
  title: { fontSize: 26 },
  subtitle: { fontSize: 14 },
  emailText: { fontSize: 14, marginTop: 4 },
  errorBox: {
    padding: 12, borderRadius: 12, marginBottom: 16, alignItems: 'center',
  },
  errorText: { fontSize: 13 },
  codeContainer: {
    flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 32,
  },
  codeInput: {
    width: 48, height: 56, borderRadius: 12, borderWidth: 2,
    fontSize: 22, textAlign: 'center',
  },
  verifyBtn: {
    height: 52, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  verifyText: { color: '#FFF', fontSize: 16 },
  resend: { alignItems: 'center', marginTop: 24 },
  timerText: { fontSize: 14 },
  resendText: { fontSize: 14 },
});
