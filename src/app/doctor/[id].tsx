import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Avatar, Button, Card, IconBadge, InlineNote, Row, SectionTitle, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { doctorById } from '@/data/care';

export default function DoctorDetail() {
  const params = useLocalSearchParams<{ id?: string }>();
  const doctor = doctorById(params.id);

  if (!doctor) {
    return (
      <Screen>
        <ScreenHeader title="Doctor" />
        <Text style={{ color: colors.inkSoft }}>This clinician could not be found.</Text>
      </Screen>
    );
  }

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title="Clinician profile" subtitle={doctor.specialty} />

      <LinearGradient
        colors={[doctor.color, `${doctor.color}CC`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <View style={styles.heroGlow} />
        <Row gap={13} style={{ alignItems: 'flex-start' }}>
          <Avatar name={doctor.name} color="rgba(255,255,255,0.22)" size={62} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.name}>{doctor.name}</Text>
            <Text style={styles.specialty}>{doctor.specialty}</Text>
            <Row gap={5}>
              <Ionicons name="star" size={12} color={colors.gold} />
              <Text style={styles.rating}>{doctor.rating.toFixed(1)}</Text>
              <Text style={styles.ratingMuted}>({doctor.reviews} reviews) • {doctor.years} years</Text>
            </Row>
          </View>
          <View style={styles.availability}>
            <View style={[styles.dot, { backgroundColor: doctor.onlineNow ? '#7BE3B8' : colors.gold }]} />
            <Text style={styles.availabilityText}>{doctor.availability}</Text>
          </View>
        </Row>

        <View style={styles.heroFooter}>
          <View>
            <Text style={styles.heroLabel}>Consultation fee</Text>
            <Text style={styles.heroFee}>GHS {doctor.fee}</Text>
          </View>
          <View style={styles.heroDivider} />
          <View>
            <Text style={styles.heroLabel}>Hospital</Text>
            <Text style={styles.heroValue} numberOfLines={1}>
              {doctor.hospitalName}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <Row gap={6} style={{ flexWrap: 'wrap' }}>
        <Tag label={doctor.credentials} background={colors.primarySoft} color={colors.primary} icon="ribbon-outline" />
        {doctor.languages.map((language) => (
          <Tag key={language} label={language} icon="language-outline" />
        ))}
      </Row>

      <View style={{ gap: 8 }}>
        <SectionTitle title="About" />
        <Text style={styles.body}>{doctor.about}</Text>
      </View>

      <View style={{ gap: 9 }}>
        <SectionTitle title="How this clinician works" />
        <Card style={{ gap: 11 }}>
          <Row gap={10}>
            <IconBadge name="videocam" color={colors.purple} background={colors.purpleSoft} size={36} iconSize={17} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Virtual consultations</Text>
              <Text style={styles.rowBody}>
                {doctor.mode === 'in-person' ? 'Not offered — in-person visits only' : 'Secure video, in-app notes and follow-ups'}
              </Text>
            </View>
            <Ionicons
              name={doctor.mode === 'in-person' ? 'close-circle-outline' : 'checkmark-circle'}
              size={18}
              color={doctor.mode === 'in-person' ? colors.inkFaint : colors.primary}
            />
          </Row>
          <View style={styles.divider} />
          <Row gap={10}>
            <IconBadge name="business" color={colors.blue} background={colors.blueSoft} size={36} iconSize={17} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>In-person at {doctor.hospitalName}</Text>
              <Text style={styles.rowBody}>{doctor.area}, {doctor.city} • Appointments requested through MEDILINK</Text>
            </View>
          </Row>
          <View style={styles.divider} />
          <Row gap={10}>
            <IconBadge name="card" color="#8A6317" background={colors.goldSoft} size={36} iconSize={17} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Payment</Text>
              <Text style={styles.rowBody}>Demo pricing in GHS. In production, NHIS, private insurance or mobile money.</Text>
            </View>
          </Row>
        </Card>
      </View>

      {doctor.mode !== 'in-person' ? (
        <Button
          label={doctor.onlineNow ? 'Start virtual consultation' : 'Request virtual consultation'}
          icon="videocam"
          size="lg"
          onPress={() => router.push(`/consult/${doctor.id}` as never)}
        />
      ) : null}
      {doctor.mode !== 'virtual' ? (
        <Button
          label="Book in-person visit"
          icon="calendar"
          variant={doctor.mode === 'in-person' ? 'primary' : 'ghost'}
          size="lg"
          onPress={() => router.push(`/book?kind=doctor&id=${doctor.id}` as never)}
        />
      ) : null}

      <InlineNote icon="information-circle-outline">
        Demo profile. Video in this prototype is simulated; a production build would connect to a licensed telemedicine
        service and record consent before the call.
      </InlineNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.lg,
    padding: 16,
    gap: 15,
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.14)',
    top: -60,
    right: -40,
  },
  name: { fontSize: 19, fontWeight: '800', color: colors.white, letterSpacing: -0.3 },
  specialty: { fontSize: 12, color: 'rgba(255,255,255,0.82)', fontWeight: '600' },
  rating: { fontSize: 11.5, fontWeight: '700', color: colors.white },
  ratingMuted: { fontSize: 10, color: 'rgba(255,255,255,0.7)' },
  availability: {
    alignItems: 'flex-end',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 11,
    paddingHorizontal: 9,
    paddingVertical: 6,
    maxWidth: 100,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  availabilityText: { fontSize: 9.5, fontWeight: '700', color: colors.white, textAlign: 'right' },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(0,0,0,0.14)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  heroLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.66)',
  },
  heroFee: { fontSize: 16, fontWeight: '800', color: colors.white },
  heroValue: { fontSize: 11.5, fontWeight: '600', color: colors.white, maxWidth: 210 },
  heroDivider: { width: 1, height: 26, backgroundColor: 'rgba(255,255,255,0.2)' },
  body: { fontSize: 12.5, lineHeight: 19, color: colors.inkSoft },
  rowTitle: { fontSize: 12.5, fontWeight: '700', color: colors.ink },
  rowBody: { fontSize: 10.5, color: colors.inkSoft, lineHeight: 15, marginTop: 1 },
  divider: { height: 1, backgroundColor: colors.line },
});
