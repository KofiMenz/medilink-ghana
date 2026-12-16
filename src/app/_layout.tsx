import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthScreen } from '@/components/auth-screen';
import { IntroScreen } from '@/components/intro-screen';
import { colors } from '@/constants/theme';
import { AppProvider, useApp } from '@/store/app-store';

const INTRO_KEY = 'medilink.introSeen.v1';

function LaunchGate({ children }: { children: React.ReactNode }) {
  const [introSeen, setIntroSeen] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(INTRO_KEY)
      .then((value) => {
        if (active) setIntroSeen(value === '1');
      })
      .catch(() => {
        if (active) setIntroSeen(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (introSeen === null) return <View style={styles.boot} />;
  if (!introSeen) {
    return (
      <IntroScreen
        onDone={() => {
          setIntroSeen(true);
          AsyncStorage.setItem(INTRO_KEY, '1').catch(() => {});
        }}
      />
    );
  }
  return <>{children}</>;
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { auth } = useApp();
  if (auth.status === 'loading') return <View style={styles.boot} />;
  if (auth.status === 'signedOut') return <AuthScreen />;
  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <LaunchGate>
          <AuthGate>
            <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              animation: 'slide_from_right',
            }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="intro" options={{ animation: 'fade' }} />
            <Stack.Screen name="book" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="emergency" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="family/add" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="reminders" />
            <Stack.Screen name="records" />
            <Stack.Screen name="appointments" />
            <Stack.Screen name="maternal" />
            <Stack.Screen name="partners" />
            <Stack.Screen name="provider" />
            <Stack.Screen name="lab" />
            <Stack.Screen name="prescriptions" />
            <Stack.Screen name="payments" />
          </Stack>
          </AuthGate>
        </LaunchGate>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  boot: { flex: 1, backgroundColor: colors.primaryDark },
});
