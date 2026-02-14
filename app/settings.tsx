import { View, Text, Pressable, StyleSheet, Platform, Switch } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/contexts/ThemeContext';

export default function Settings() {
  const { theme, isDark, themeMode, setThemeMode } = useTheme();
  const insets = useSafeAreaInsets();

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const themeOptions: { label: string; value: 'light' | 'dark' | 'system' }[] = [
    { label: 'Light', value: 'light' },
    { label: 'Dark', value: 'dark' },
    { label: 'System', value: 'system' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8, borderBottomColor: theme.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={theme.tint} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text, fontFamily: 'Inter_600SemiBold' }]}>Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>APPEARANCE</Text>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.darkModeRow}>
              <View style={[styles.settingIcon, { backgroundColor: isDark ? '#5856D6' + '20' : '#5856D6' + '15' }]}>
                <Ionicons name={isDark ? "moon" : "sunny"} size={20} color="#5856D6" />
              </View>
              <Text style={[styles.settingLabel, { color: theme.text, fontFamily: 'Inter_500Medium' }]}>Dark Mode</Text>
              <Switch
                value={isDark}
                onValueChange={(value) => setThemeMode(value ? 'dark' : 'light')}
                trackColor={{ false: theme.surfaceSecondary, true: theme.tint }}
                thumbColor="#FFF"
              />
            </View>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            <Text style={[styles.themeLabel, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>
              Theme Preference
            </Text>
            <View style={styles.themeOptions}>
              {themeOptions.map(option => (
                <Pressable
                  key={option.value}
                  style={[
                    styles.themeOption,
                    {
                      backgroundColor: themeMode === option.value ? theme.tint : theme.inputBg,
                      borderColor: themeMode === option.value ? theme.tint : theme.border,
                    },
                  ]}
                  onPress={() => setThemeMode(option.value)}
                >
                  <Text style={[
                    styles.themeOptionText,
                    {
                      color: themeMode === option.value ? '#FFF' : theme.text,
                      fontFamily: themeMode === option.value ? 'Inter_600SemiBold' : 'Inter_400Regular',
                    },
                  ]}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>PRIVACY</Text>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Pressable
              style={({ pressed }) => [styles.settingRow, { opacity: pressed ? 0.7 : 1 }]}
              onPress={() => router.push('/blocked-users')}
            >
              <View style={[styles.settingIcon, { backgroundColor: theme.danger + '15' }]}>
                <Ionicons name="ban" size={20} color={theme.danger} />
              </View>
              <Text style={[styles.settingLabel, { color: theme.text, fontFamily: 'Inter_500Medium' }]}>Blocked Users</Text>
              <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary, fontFamily: 'Inter_500Medium' }]}>ABOUT</Text>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.aboutRow}>
              <Text style={[styles.aboutLabel, { color: theme.text, fontFamily: 'Inter_400Regular' }]}>Version</Text>
              <Text style={[styles.aboutValue, { color: theme.textSecondary, fontFamily: 'Inter_400Regular' }]}>1.0.0</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.aboutRow}>
              <Text style={[styles.aboutLabel, { color: theme.text, fontFamily: 'Inter_400Regular' }]}>Asobs Gram</Text>
              <Ionicons name="paper-plane" size={18} color={theme.tint} />
            </View>
          </View>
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
  content: { flex: 1, paddingTop: 16 },
  section: { marginBottom: 24, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 12, marginBottom: 8, letterSpacing: 0.5 },
  card: { borderRadius: 16, padding: 4, borderWidth: 1 },
  darkModeRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  settingIcon: {
    width: 36, height: 36, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  settingLabel: { flex: 1, fontSize: 15 },
  settingRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 12, paddingVertical: 12,
  },
  divider: { height: 1, marginHorizontal: 12 },
  themeLabel: { fontSize: 13, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 6 },
  themeOptions: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 12 },
  themeOption: {
    flex: 1, height: 38, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center', borderWidth: 1,
  },
  themeOptionText: { fontSize: 14 },
  aboutRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingVertical: 14,
  },
  aboutLabel: { fontSize: 15 },
  aboutValue: { fontSize: 14 },
});
