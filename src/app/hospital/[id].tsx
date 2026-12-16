import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Avatar, Button, Card, IconBadge, InlineNote, Row, SectionTitle, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { doctors, hospitalById } from '@/data/care';

export default function HospitalDetail() {
  const params = useLocalSearchParams<{ id?: string }>();
  const hospital = hospitalById(params.id);
  const [notice, setNotice] = useState('');

  if (!hospital) {
    return (
      <Screen>
        <ScreenHeader title="Hospital" />
        <Text style={{ color: colors.inkSoft }}>This hospital could not be found.</Text>
      </Screen>
    );
  }

  const hospitalDoctors = doctors.filter((doctor) => doctor.hospitalId === hospital.id);

  const call = () => {
    setNotice('Demo contact — calling is disabled in this prototype. Emergency numbers are live in the Emergency hub.');
    setTimeout(() => setNotice(''), 5000);
  };

  const directions = () => {
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hospital.name}, ${hospital.city}`)}`,
    ).catch(() => setNotice('Could not open maps on this device.'));
  };

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title={hospital.name} subtitle={`${hospital.type} • ${hospital.city}`} />

      <View style={[styles.hero, { backgroundColor: `${hospital.color}12` }]}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={[styles.heroIcon, { backgroundColor: hospital.color }]}>
            <Ionicons name="business" size={26} color={colors.white} />
          </View>
          <View style={styles.openPill}>
            <View style={[styles.openDot, { backgroundColor: hospital.is24h ? colors.primaryMid : colors.gold }]} />
            <Text style={styles.openText}>{hospital.open}</Text>
          </View>
        </Row>
        <Text style={styles.heroTitle}>{hospital.name}</Text>
        <Text style={styles.heroAddress}>{hospital.address}</Text>
        <Row gap={12} style={{ marginTop: 2 }}>
          <Row gap={4}>
            <Ionicons name="star" size={13} color={colors.gold} />
            <Text style={styles.heroStat}>{hospital.rating.toFixed(1)}</Text>
            <Text style={styles.heroStatMuted}>({hospital.reviews})</Text>
          </Row>
          <Row gap={4}>
            <Ionicons name="navigate-outline" size={12} color={colors.inkSoft} />
            <Text style={styles.heroStatMuted}>{hospital.distanceKm} km away</Text>
          </Row>
          <Row gap={4}>
            <Ionicons name="hourglass-outline" size={12} color={colors.inkSoft} />
            <Text style={styles.heroStatMuted}>~{hospital.waitMins} min wait</Text>
          </Row>
        </Row>
        <Row gap={6} style={{ flexWrap: 'wrap', marginTop: 2 }}>
          {hospital.insurance.map((item) => (
            <Tag key={item} label={item} background={colors.white} color={colors.inkSoft} icon="card-outline" />
          ))}
        </Row>
      </View>

      <View style={styles.actionRow}>
        <Button label="Book appointment" icon="calendar" onPress={() => router.push(`/book?kind=hospital&id=${hospital.id}` as never)} style={{ flex: 1 }} />
        <Pressable
          onPress={directions}
          style={({ pressed }) => [styles.actionIconButton, pressed && { opacity: 0.7 }]}>
          <Ionicons name="navigate" size={19} color={colors.primary} />
        </Pressable>
        <Pressable
          onPress={call}
          style={({ pressed }) => [styles.actionIconButton, pressed && { opacity: 0.7 }]}>
          <Ionicons name="call" size={19} color={colors.primary} />
        </Pressable>
      </View>

      {notice ? <InlineNote icon="information-circle-outline" tone="warn">{notice}</InlineNote> : null}

      <View style={{ gap: 8 }}>
        <SectionTitle title="About" />
        <Text style={styles.body}>{hospital.about}</Text>
      </View>

      <View style={{ gap: 9 }}>
        <SectionTitle title="Services" subtitle="Available at this facility" />
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {hospital.services.map((service) => (
            <Tag key={service} label={service} background={colors.primarySoft} color={colors.primary} icon="checkmark" />
          ))}
        </Row>
      </View>

      <View style={{ gap: 9 }}>
        <SectionTitle title="Departments & clinics" />
        <Card style={{ padding: 5 }}>
          {hospital.departments.map((department, index) => (
            <View key={department} style={[styles.departmentRow, index > 0 && styles.departmentDivider]}>
              <IconBadge name="chevron-forward-circle" color={hospital.color} background={colors.surfaceMuted} size={30} iconSize={16} />
              <Text style={styles.departmentText}>{department}</Text>
            </View>
          ))}
        </Card>
      </View>

      {hospitalDoctors.length > 0 ? (
        <View style={{ gap: 9 }}>
          <SectionTitle title="Doctors here" actionLabel="See all" onAction={() => router.push('/care?tab=doctors' as never)} />
          {hospitalDoctors.map((doctor) => (
            <Card
              key={doctor.id}
              style={styles.doctorCard}
              onPress={() => router.push(`/doctor/${doctor.id}` as never)}>
              <Avatar name={doctor.name} color={doctor.color} size={44} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.doctorName}>{doctor.name}</Text>
                <Text style={styles.doctorMeta}>
                  {doctor.specialty} • {doctor.years} yrs
                </Text>
                <Text style={styles.doctorMeta}>{doctor.languages.join(' / ')}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <Text style={styles.doctorFee}>GHS {doctor.fee}</Text>
                <Text style={styles.doctorFeeLabel}>{doctor.availability}</Text>
              </View>
            </Card>
          ))}
        </View>
      ) : null}

      <View style={{ gap: 9 }}>
        <SectionTitle title="Contact" />
        <Card style={{ gap: 10 }}>
          <Row gap={10}>
            <IconBadge name="call" color={colors.primary} background={colors.primarySoft} size={36} iconSize={17} />
            <View style={{ flex: 1 }}>
              <Text style={styles.contactLabel}>Phone (demo)</Text>
              <Text style={styles.contactValue}>{hospital.phone}</Text>
            </View>
            <Pressable onPress={call} hitSlop={8}>
              <Text style={styles.contactAction}>Call</Text>
            </Pressable>
          </Row>
          <View style={styles.contactDivider} />
          <Row gap={10}>
            <IconBadge name="location" color={colors.blue} background={colors.blueSoft} size={36} iconSize={17} />
            <View style={{ flex: 1 }}>
              <Text style={styles.contactLabel}>Address</Text>
              <Text style={styles.contactValue}>{hospital.address}</Text>
            </View>
          </Row>
        </Card>
        <InlineNote icon="shield-checkmark-outline">
          Facilities, services and fees shown are sample data for this prototype. Confirm availability and NHIS coverage
          directly with the facility.
        </InlineNote>
      </View>

      <Button
        label="Request an appointment"
        icon="calendar"
        size="lg"
        onPress={() => router.push(`/book?kind=hospital&id=${hospital.id}` as never)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.lg, padding: 16, gap: 5 },
  heroIcon: {
    width: 54,
    height: 54,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.white,
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  openDot: { width: 6, height: 6, borderRadius: 3 },
  openText: { fontSize: 10, fontWeight: '700', color: colors.inkSoft },
  heroTitle: { fontSize: 20, fontWeight: '800', color: colors.ink, marginTop: 5, letterSpacing: -0.3 },
  heroAddress: { fontSize: 11.5, color: colors.inkSoft },
  heroStat: { fontSize: 12, fontWeight: '700', color: colors.ink },
  heroStatMuted: { fontSize: 10.5, color: colors.inkSoft },
  actionRow: { flexDirection: 'row', gap: 8 },
  actionIconButton: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { fontSize: 12.5, lineHeight: 19, color: colors.inkSoft },
  departmentRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 9, paddingVertical: 8 },
  departmentDivider: { borderTopWidth: 1, borderTopColor: colors.line },
  departmentText: { fontSize: 12.5, fontWeight: '600', color: colors.ink },
  doctorCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  doctorName: { fontSize: 12.5, fontWeight: '800', color: colors.ink },
  doctorMeta: { fontSize: 10.5, color: colors.inkSoft },
  doctorFee: { fontSize: 12, fontWeight: '800', color: colors.primary },
  doctorFeeLabel: { fontSize: 9, color: colors.inkFaint },
  contactLabel: { fontSize: 9.5, color: colors.inkFaint, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  contactValue: { fontSize: 12.5, fontWeight: '600', color: colors.ink },
  contactAction: { fontSize: 11.5, fontWeight: '700', color: colors.primary },
  contactDivider: { height: 1, backgroundColor: colors.line },
});
