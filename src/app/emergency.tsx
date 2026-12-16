import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Avatar, Button, Card, IconBadge, InlineNote, Row, SectionTitle, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { emergencyContacts, hospitals } from '@/data/care';
import { myHealth } from '@/data/health';
import { useApp } from '@/store/app-store';

const firstAid = [
  { id: 'first-aid-bleeding', label: 'Severe bleeding', icon: 'water' as const },
  { id: 'first-aid-choking', label: 'Choking', icon: 'alert-circle' as const },
  { id: 'first-aid-burns', label: 'Burns', icon: 'flame' as const },
];

export default function EmergencyScreen() {
  const { self } = useApp();
  const [notice, setNotice] = useState('');
  const emergencyHospitals = hospitals.filter((hospital) => hospital.is24h).slice(0, 3);

  const dial = (number: string) => {
    Linking.openURL(`tel:${number}`).catch(() => setNotice(`Could not open the dialer. Number: ${number}`));
  };

  const directions = (name: string, city: string) => {
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${city}`)}`,
    ).catch(() => setNotice('Could not open maps on this device.'));
  };

  const shareCard = async () => {
    const message = [
      `MEDILINK emergency card (demo)`,
      `Name: ${myHealth.name}`,
      `Blood group: ${myHealth.bloodGroup}`,
      `Allergies: ${myHealth.allergies.join(', ')}`,
      `Conditions: ${myHealth.conditions.join(', ')}`,
      `Emergency contact: ${myHealth.emergencyContact.name} ${myHealth.emergencyContact.phone}`,
    ].join('\n');
    if (Platform.OS === 'web') {
      const clipboard = (
        globalThis as unknown as {
          navigator?: { clipboard?: { writeText: (text: string) => Promise<void> } };
        }
      ).navigator?.clipboard;
      if (clipboard) {
        await clipboard.writeText(message).catch(() => {});
        setNotice('Emergency card copied to clipboard');
        setTimeout(() => setNotice(''), 2600);
        return;
      }
    }
    try {
      await Share.share({ message });
    } catch {
      setNotice('Could not open the share sheet on this device.');
    }
  };

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title="Emergency help" subtitle="Ghana emergency services" close />

      <LinearGradient
        colors={['#8E2C20', '#C2402F', '#D95A45']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <View style={styles.heroGlow} />
        <Row gap={7}>
          <View style={styles.liveDot} />
          <Text style={styles.heroEyebrow}>24/7 national emergency line</Text>
        </Row>
        <Text style={styles.heroTitle}>Call 112 now</Text>
        <Text style={styles.heroBody}>
          Free on every network in Ghana. Police, ambulance and fire dispatch from one number.
        </Text>
        <View style={styles.heroButtons}>
          <Pressable
            onPress={() => dial('112')}
            style={({ pressed }) => [styles.call112, pressed && { opacity: 0.88 }]}>
            <Ionicons name="call" size={20} color={colors.emergencyDark} />
            <Text style={styles.call112Text}>Call 112</Text>
          </Pressable>
          <Pressable
            onPress={() => dial('193')}
            style={({ pressed }) => [styles.callAmbulance, pressed && { opacity: 0.88 }]}>
            <Ionicons name="medical" size={18} color={colors.white} />
            <Text style={styles.callAmbulanceText}>Ambulance 193</Text>
          </Pressable>
        </View>
      </LinearGradient>

      {notice ? <InlineNote icon="information-circle-outline" tone="warn">{notice}</InlineNote> : null}

      <View style={{ gap: 9 }}>
        <SectionTitle title="Emergency numbers" subtitle="Tap to dial" />
        <View style={styles.numberGrid}>
          {emergencyContacts.map((contact) => (
            <Pressable
              key={contact.id}
              onPress={() => dial(contact.number)}
              style={({ pressed }) => [styles.numberCard, pressed && { opacity: 0.85 }]}>
              <Row style={{ justifyContent: 'space-between' }}>
                <IconBadge name={contact.icon} color={colors.emergency} background={colors.emergencySoft} size={34} iconSize={16} />
                <Text style={styles.number}>{contact.number}</Text>
              </Row>
              <Text style={styles.numberLabel}>{contact.label}</Text>
              <Text style={styles.numberNote}>{contact.note}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ gap: 9 }}>
        <SectionTitle title="Nearest emergency care" subtitle="Open 24 hours • directions" />
        {emergencyHospitals.map((hospital) => (
          <Card key={hospital.id} style={styles.hospitalCard}>
            <View style={[styles.hospitalIcon, { backgroundColor: `${hospital.color}14` }]}>
              <Ionicons name="business" size={19} color={hospital.color} />
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={styles.hospitalName} numberOfLines={1}>
                {hospital.name}
              </Text>
              <Text style={styles.hospitalMeta}>
                {hospital.area}, {hospital.city} • ~{hospital.waitMins} min wait
              </Text>
              <Tag label="Emergency department" background={colors.emergencySoft} color={colors.emergency} icon="medical" />
            </View>
            <Pressable
              onPress={() => directions(hospital.name, hospital.city)}
              style={({ pressed }) => [styles.directionsButton, pressed && { opacity: 0.7 }]}>
              <Ionicons name="navigate" size={17} color={colors.primary} />
            </Pressable>
          </Card>
        ))}
      </View>

      <View style={{ gap: 9 }}>
        <SectionTitle title="My emergency card" subtitle="Show this to responders" />
        <Card style={styles.card}>
          <Row gap={11}>
            <Avatar name={self.name} color={colors.primary} size={46} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={styles.cardName}>{self.name}</Text>
              <Text style={styles.cardMeta}>
                {myHealth.age} years • {myHealth.bloodGroup} • {myHealth.sex}
              </Text>
              <Text style={styles.cardMeta}>NHIS {myHealth.nhis}</Text>
            </View>
            <View style={styles.bloodBadge}>
              <Text style={styles.bloodBadgeText}>{myHealth.bloodGroup}</Text>
            </View>
          </Row>
          <View style={styles.divider} />
          <Row gap={10} style={{ alignItems: 'flex-start' }}>
            <IconBadge name="warning" color={colors.emergency} background={colors.emergencySoft} size={30} iconSize={15} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardLabel}>Allergies</Text>
              <Text style={styles.cardValue}>{myHealth.allergies.join(', ')}</Text>
            </View>
          </Row>
          <Row gap={10} style={{ alignItems: 'flex-start' }}>
            <IconBadge name="heart" color={colors.blue} background={colors.blueSoft} size={30} iconSize={15} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardLabel}>Conditions</Text>
              <Text style={styles.cardValue}>{myHealth.conditions.join(', ')}</Text>
            </View>
          </Row>
          <Row gap={10} style={{ alignItems: 'flex-start' }}>
            <IconBadge name="call" color={colors.primary} background={colors.primarySoft} size={30} iconSize={15} />
            <View style={{ flex: 1 }}>
              <Text style={styles.cardLabel}>Emergency contact</Text>
              <Text style={styles.cardValue}>
                {myHealth.emergencyContact.name} • {myHealth.emergencyContact.phone}
              </Text>
            </View>
          </Row>
          <Button label="Share emergency card" icon="share-social" size="sm" variant="soft" onPress={shareCard} />
        </Card>
      </View>

      <View style={{ gap: 9 }}>
        <SectionTitle title="First aid right now" />
        <View style={styles.firstAidRow}>
          {firstAid.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => router.push(`/article/${item.id}` as never)}
              style={({ pressed }) => [styles.firstAidTile, pressed && { opacity: 0.85 }]}>
              <IconBadge name={item.icon} color={colors.emergency} background={colors.emergencySoft} size={34} iconSize={16} />
              <Text style={styles.firstAidLabel} numberOfLines={2}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <InlineNote icon="shield-checkmark-outline">
        112, 193, 191 and 192 are real Ghanaian emergency numbers and will dial your phone. Hospital lines and patient
        details in this prototype are sample data.
      </InlineNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.lg, padding: 17, gap: 7, overflow: 'hidden' },
  heroGlow: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255,255,255,0.12)',
    right: -50,
    top: -60,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFD9A8' },
  heroEyebrow: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.78)',
  },
  heroTitle: { fontSize: 27, fontWeight: '900', color: colors.white, letterSpacing: -0.5, marginTop: 2 },
  heroBody: { fontSize: 11.5, color: 'rgba(255,255,255,0.85)', lineHeight: 17 },
  heroButtons: { flexDirection: 'row', gap: 8, marginTop: 6 },
  call112: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  call112Text: { fontSize: 14.5, fontWeight: '800', color: colors.emergencyDark },
  callAmbulance: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  callAmbulanceText: { fontSize: 12.5, fontWeight: '700', color: colors.white },
  numberGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  numberCard: {
    width: '48.6%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 11,
    gap: 4,
  },
  number: { fontSize: 19, fontWeight: '900', color: colors.emergency },
  numberLabel: { fontSize: 11, fontWeight: '700', color: colors.ink },
  numberNote: { fontSize: 9, color: colors.inkFaint },
  hospitalCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  hospitalIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  hospitalName: { fontSize: 12, fontWeight: '800', color: colors.ink },
  hospitalMeta: { fontSize: 9.5, color: colors.inkSoft, marginBottom: 3 },
  directionsButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { gap: 10 },
  cardName: { fontSize: 14, fontWeight: '800', color: colors.ink },
  cardMeta: { fontSize: 10, color: colors.inkSoft },
  bloodBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.emergencySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloodBadgeText: { fontSize: 13, fontWeight: '900', color: colors.emergency },
  divider: { height: 1, backgroundColor: colors.line },
  cardLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  cardValue: { fontSize: 11.5, fontWeight: '600', color: colors.ink, marginTop: 1 },
  firstAidRow: { flexDirection: 'row', gap: 8 },
  firstAidTile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 10,
    gap: 7,
  },
  firstAidLabel: { fontSize: 10.5, fontWeight: '700', color: colors.ink, lineHeight: 14 },
});
