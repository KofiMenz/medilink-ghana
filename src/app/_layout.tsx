import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { IntroScreen } from '@/components/intro-screen';
import { colors } from '@/constants/theme';
import { AppProvider } from '@/store/app-store';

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

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <LaunchGate>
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
          </Stack>
        </LaunchGate>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  boot: { flex: 1, backgroundColor: colors.primaryDark },
});
