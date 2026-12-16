import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand-mark';
import { Button, Chip, InlineNote } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import { ApiError } from '@/lib/api';
import { useApp } from '@/store/app-store';

type Mode = 'login' | 'register';

const roles: { key: string; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'patient', label: 'Patient', icon: 'person' },
  { key: 'doctor', label: 'Doctor', icon: 'medkit' },
  { key: 'nurse', label: 'Nurse', icon: 'medkit-outline' },
  { key: 'hospital', label: 'Hospital', icon: 'business' },
  { key: 'pharmacy', label: 'Pharmacy', icon: 'medical' },
  { key: 'laboratory', label: 'Laboratory', icon: 'flask' },
];

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  secure = false,
  keyboardType = 'default',
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  icon: keyof typeof Ionicons.glyphMap;
  secure?: boolean;
  keyboardType?: 'default' | 'phone-pad' | 'number-pad';
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.input}>
        <Ionicons name={icon} size={17} color={colors.inkFaint} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.inkFaint}
          secureTextEntry={secure}
          keyboardType={keyboardType}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.inputText}
        />
      </View>
    </View>
  );
}

export function AuthScreen() {
  const { signIn, signUp, demoSignIn } = useApp();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState('patient');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const switchMode = (next: Mode) => {
    setMode(next);
    setError('');
    setNotice('');
  };

  const submit = async () => {
    if (busy) return;
    setError('');
    setNotice('');
    if (!phone.trim() || !pin.trim()) {
      setError('Enter your phone number and PIN.');
      return;
    }
    if (mode === 'register' && name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(phone.trim(), pin.trim());
      } else {
        await signUp({ name: name.trim(), phone: phone.trim(), pin: pin.trim(), role });
        setNotice('Account created — provider roles require verification by MEDILINK.');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const tryDemo = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await demoSignIn();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Demo sign-in failed. Is the API running?');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.goldGlow} />
      <View style={styles.mintGlow} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}>
            <BrandMark light />
            <View style={{ marginTop: 30, gap: 6 }}>
              <Text style={styles.title}>
                {mode === 'login' ? 'Welcome back' : 'Join MEDILINK'}
              </Text>
              <Text style={styles.subtitle}>
                {mode === 'login'
                  ? 'Sign in with your phone number and PIN.'
                  : 'Create your account to manage health for you and your family.'}
              </Text>
            </View>

            <View style={styles.tabs}>
              <Pressable
                onPress={() => switchMode('login')}
                style={[styles.tab, mode === 'login' && styles.tabActive]}>
                <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>Sign in</Text>
              </Pressable>
              <Pressable
                onPress={() => switchMode('register')}
                style={[styles.tab, mode === 'register' && styles.tabActive]}>
                <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>Create account</Text>
              </Pressable>
            </View>

            <View style={{ gap: spacing.md }}>
              {mode === 'register' ? (
                <Field
                  label="Full name"
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Akosua Mensah"
                  icon="person-outline"
                />
              ) : null}
              <Field
                label="Phone number"
                value={phone}
                onChangeText={setPhone}
                placeholder="024 000 0000"
                icon="call-outline"
                keyboardType="phone-pad"
              />
              <Field
                label="PIN"
                value={pin}
                onChangeText={setPin}
                placeholder={mode === 'register' ? 'Choose a 4–8 digit PIN' : 'Your PIN'}
                icon="keypad-outline"
                secure
                keyboardType="number-pad"
              />

              {mode === 'register' ? (
                <View style={{ gap: 8 }}>
                  <Text style={styles.fieldLabel}>I am joining as</Text>
                  <View style={styles.roleWrap}>
                    {roles.map((item) => (
                      <Chip
                        key={item.key}
                        label={item.label}
                        icon={item.icon}
                        active={role === item.key}
                        onPress={() => setRole(item.key)}
                      />
                    ))}
                  </View>
                  <InlineNote icon="shield-checkmark-outline" tone="neutral">
                    Doctors, nurses, hospitals, pharmacies and laboratories are verified by MEDILINK
                    administrators before they can offer services.
                  </InlineNote>
                </View>
              ) : null}

              {error ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={15} color={colors.emergency} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}
              {notice ? (
                <View style={styles.noticeBox}>
                  <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
                  <Text style={styles.noticeText}>{notice}</Text>
                </View>
              ) : null}

              <Button
                label={busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
                icon={mode === 'login' ? 'log-in' : 'person-add'}
                variant="gold"
                size="lg"
                disabled={busy}
                onPress={submit}
              />
            </View>

            <View style={styles.demoBlock}>
              <View style={styles.dividerLine} />
              <Text style={styles.demoText}>Just exploring? Try the demo account</Text>
              <Button
                label="Continue with demo"
                icon="flask-outline"
                variant="soft"
                disabled={busy}
                onPress={tryDemo}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primaryDark, overflow: 'hidden' },
  goldGlow: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(231,175,47,0.16)',
    right: -80,
    top: -70,
  },
  mintGlow: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(18,138,99,0.45)',
    left: -90,
    bottom: -80,
  },
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 24, paddingTop: 14, paddingBottom: 26, gap: 18 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5, color: colors.white },
  subtitle: { fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.7)' },
  tabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radius.pill,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    height: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: { backgroundColor: colors.white },
  tabText: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.75)' },
  tabTextActive: { color: colors.primaryDark },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.65)',
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    height: 50,
  },
  inputText: { flex: 1, fontSize: 14.5, color: colors.ink, paddingVertical: 0 },
  roleWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.emergencySoft,
    borderRadius: radius.sm,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  errorText: { flex: 1, fontSize: 11.5, fontWeight: '600', color: colors.emergencyDark },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  noticeText: { flex: 1, fontSize: 11.5, fontWeight: '600', color: colors.primary },
  demoBlock: { gap: 10, marginTop: 6 },
  dividerLine: { height: 1, backgroundColor: 'rgba(255,255,255,0.18)' },
  demoText: {
    fontSize: 11,
    textAlign: 'center',
    color: 'rgba(255,255,255,0.6)',
  },
});
