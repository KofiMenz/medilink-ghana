import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Button, Card, IconBadge, InlineNote, Row, SectionTitle, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { pharmacyById } from '@/data/care';

export default function PharmacyDetail() {
  const params = useLocalSearchParams<{ id?: string }>();
  const pharmacy = pharmacyById(params.id);
  const [notice, setNotice] = useState('');

  if (!pharmacy) {
    return (
      <Screen>
        <ScreenHeader title="Pharmacy" />
        <Text style={{ color: colors.inkSoft }}>This pharmacy could not be found.</Text>
      </Screen>
    );
  }

  const directions = () => {
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${pharmacy.name}, ${pharmacy.area}, ${pharmacy.city}`)}`,
    ).catch(() => setNotice('Could not open maps on this device.'));
  };

  const call = () => {
    setNotice('Demo pharmacy line — calling is disabled in this prototype.');
    setTimeout(() => setNotice(''), 4000);
  };

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title={pharmacy.name} subtitle={`${pharmacy.area} • ${pharmacy.city}`} />

      <View style={[styles.hero, { backgroundColor: `${pharmacy.color}12` }]}>
        <View style={[styles.heroIcon, { backgroundColor: pharmacy.color }]}>
          <Ionicons name="storefront" size={28} color={colors.white} />
        </View>
        <Text style={styles.name}>{pharmacy.name}</Text>
        <Text style={styles.address}>
          {pharmacy.area}, {pharmacy.city} • {pharmacy.open}
        </Text>
        <Row gap={10}>
          <Row gap={4}>
            <Ionicons name="star" size={12} color={colors.gold} />
            <Text style={styles.rating}>{pharmacy.rating.toFixed(1)}</Text>
            <Text style={styles.ratingMuted}>({pharmacy.reviews} reviews)</Text>
          </Row>
          {pharmacy.is24h ? <Tag label="24 hours" background={colors.primarySoft} color={colors.primary} icon="time" /> : null}
          {pharmacy.delivery ? <Tag label="Delivery" background={colors.blueSoft} color={colors.blue} icon="bicycle" /> : null}
          {pharmacy.nhis ? <Tag label="NHIS" background={colors.primarySoft} color={colors.primary} /> : null}
        </Row>
      </View>

      <View style={styles.actionRow}>
        <Button label="Directions" icon="navigate" onPress={directions} style={{ flex: 1 }} variant="soft" />
        <Button label="Call pharmacy" icon="call" onPress={call} style={{ flex: 1 }} />
      </View>

      {notice ? <InlineNote icon="information-circle-outline" tone="warn">{notice}</InlineNote> : null}

      <Text style={styles.body}>{pharmacy.about}</Text>

      <View style={{ gap: 9 }}>
        <SectionTitle title="Services" />
        <Card style={{ padding: 5 }}>
          {pharmacy.services.map((service, index) => (
            <View key={service} style={[styles.serviceRow, index > 0 && styles.divider]}>
              <IconBadge name="checkmark-circle" size={30} iconSize={16} />
              <Text style={styles.serviceText}>{service}</Text>
            </View>
          ))}
        </Card>
      </View>

      <View style={{ gap: 9 }}>
        <SectionTitle title="Prescription refills" subtitle="How it works in the full product" />
        <Card style={{ gap: 9 }}>
          <Row gap={9} style={{ alignItems: 'flex-start' }}>
            <IconBadge name="document-text" color={colors.blue} background={colors.blueSoft} size={34} iconSize={16} />
            <Text style={styles.step}>
              1. Share your prescription or select a medicine from your reminders.
            </Text>
          </Row>
          <Row gap={9} style={{ alignItems: 'flex-start' }}>
            <IconBadge name="storefront" color={colors.teal} background={colors.tealSoft} size={34} iconSize={16} />
            <Text style={styles.step}>
              2. The pharmacy confirms stock, NHIS coverage and the price.
            </Text>
          </Row>
          <Row gap={9} style={{ alignItems: 'flex-start' }}>
            <IconBadge name="bicycle" color={colors.orange} background={colors.orangeSoft} size={34} iconSize={16} />
            <Text style={styles.step}>
              3. Pick up, or request delivery where the pharmacy offers it.
            </Text>
          </Row>
          <InlineNote icon="construct-outline">
            Refill requests and payments are part of the pharmacy partnership module. This prototype shows the directory.
          </InlineNote>
        </Card>
      </View>

      <Button
        label="View medication reminders"
        icon="alarm"
        variant="ghost"
        onPress={() => router.push('/reminders')}
      />
      <InlineNote icon="shield-checkmark-outline">
        Pharmacy details, stock and prices are sample data. Confirm directly with the pharmacy.
      </InlineNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.lg, padding: 16, gap: 7 },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 19, fontWeight: '800', color: colors.ink, marginTop: 4 },
  address: { fontSize: 11.5, color: colors.inkSoft },
  rating: { fontSize: 11.5, fontWeight: '700', color: colors.ink },
  ratingMuted: { fontSize: 10, color: colors.inkFaint },
  actionRow: { flexDirection: 'row', gap: 8 },
  body: { fontSize: 12.5, lineHeight: 19, color: colors.inkSoft },
  serviceRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 9, paddingVertical: 8 },
  serviceText: { fontSize: 12.5, fontWeight: '600', color: colors.ink },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  step: { flex: 1, fontSize: 11.5, color: colors.inkSoft, lineHeight: 17, marginTop: 3 },
});
