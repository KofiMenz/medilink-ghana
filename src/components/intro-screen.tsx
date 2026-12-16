import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand-mark';
import { Button, type IconName } from '@/components/ui';
import { colors, radius } from '@/constants/theme';

const features: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'people',
    title: 'Family Health Circle',
    body: 'Share visits, results and medicines with people you trust.',
  },
  {
    icon: 'calendar',
    title: 'Care that fits your day',
    body: 'Request hospital, lab and virtual consultations in seconds.',
  },
  {
    icon: 'alarm',
    title: 'Medicines on time',
    body: 'One shared reminder schedule for the whole family.',
  },
];

export function IntroScreen({ onDone }: { onDone: () => void }) {
  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.goldGlow} />
      <View style={styles.mintGlow} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <BrandMark light />
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Your digital health companion</Text>
          <Text style={styles.title}>Your family&apos;s health, in one place.</Text>
          <Text style={styles.body}>
            Hospitals, pharmacies and everyday care for your circle — built for Ghana.
          </Text>
        </View>

        <View style={styles.features}>
          {features.map((feature) => (
            <View key={feature.title} style={styles.feature}>
              <View style={styles.featureIcon}>
                <Ionicons name={feature.icon} size={19} color={colors.gold} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureBody}>{feature.body}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Button label="Get started" icon="arrow-forward" variant="gold" size="lg" onPress={onDone} />
          <Text style={styles.footnote}>
            Demo prototype • MindsEYE Cr8tive Ltd, Accra{'\n'}Sample data only — emergency numbers are real.
          </Text>
        </View>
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
  safe: { flex: 1, paddingHorizontal: 24 },
  header: { paddingTop: 18 },
  hero: { marginTop: 44, gap: 10 },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.gold,
  },
  title: { fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.8, color: colors.white },
  body: { fontSize: 13.5, lineHeight: 20, color: 'rgba(255,255,255,0.72)' },
  features: { marginTop: 28, gap: 9 },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: radius.lg,
    padding: 12,
  },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(231,175,47,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: { fontSize: 13.5, fontWeight: '800', color: colors.white },
  featureBody: { fontSize: 11, lineHeight: 15.5, color: 'rgba(255,255,255,0.66)' },
  footer: { marginTop: 'auto', gap: 11, paddingBottom: 6 },
  footnote: {
    fontSize: 10,
    lineHeight: 14,
    textAlign: 'center',
    color: 'rgba(255,255,255,0.55)',
  },
});
