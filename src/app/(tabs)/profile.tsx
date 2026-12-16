import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { BrandMark } from '@/components/brand-mark';
import { Screen } from '@/components/screen';
import { Avatar, Button, Card, IconBadge, Row, Tag, type IconName } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { myHealth } from '@/data/health';
import { deleteAccountRemote, fetchConsents, setConsentRemote, type ConsentScope } from '@/lib/api';
import { exportAndShareData } from '@/lib/data-rights';
import { useApp } from '@/store/app-store';

type MenuItem = {
  icon: IconName;
  label: string;
  sub: string;
  href: string;
  tone?: 'green' | 'blue' | 'gold' | 'red' | 'purple';
};

const healthItems: MenuItem[] = [
  {
    icon: 'folder-open',
    label: 'Health records',
    sub: 'Visits, results and immunisations',
    href: '/records',
    tone: 'blue',
  },
  {
    icon: 'calendar',
    label: 'Appointments',
    sub: 'Upcoming and past visits',
    href: '/appointments',
    tone: 'green',
  },
  {
    icon: 'alarm',
    label: 'Medication reminders',
    sub: 'Shared family medicine schedule',
    href: '/reminders',
    tone: 'gold',
  },
  {
    icon: 'flask',
    label: 'Laboratory',
    sub: 'Book tests and track results',
    href: '/lab',
    tone: 'purple',
  },
  {
    icon: 'medical',
    label: 'Prescriptions',
    sub: 'Digital prescriptions and pharmacy orders',
    href: '/prescriptions',
    tone: 'gold',
  },
  {
    icon: 'card',
    label: 'Payments',
    sub: 'Payment history and checkout',
    href: '/payments',
    tone: 'blue',
  },
  {
    icon: 'call',
    label: 'Emergency card',
    sub: 'Numbers, blood group and contacts',
    href: '/emergency',
    tone: 'red',
  },
];

const familyItems: MenuItem[] = [
  {
    icon: 'medkit',
    label: 'Provider dashboard',
    sub: 'Verification, professional profile and partner tools',
    href: '/provider',
    tone: 'blue',
  },
  {
    icon: 'people',
    label: 'Family Health Circle',
    sub: 'Members, permissions and care activity',
    href: '/family',
    tone: 'green',
  },
  {
    icon: 'briefcase',
    label: 'For hospitals & pharmacies',
    sub: 'Partnership and subscription plans',
    href: '/partners',
    tone: 'purple',
  },
];

export default function ProfileScreen() {
  const { self, data, resetDemo, backend, apiUrl, retryBackend, auth, signOut } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState('');
  const [consents, setConsents] = useState<Record<ConsentScope, boolean> | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dataBusy, setDataBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetchConsents()
      .then((result) => {
        if (!active) return;
        setConsents(
          Object.fromEntries(result.consents.map((consent) => [consent.scope, consent.granted])) as Record<
            ConsentScope,
            boolean
          >,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const onExport = async () => {
    if (dataBusy) return;
    setDataBusy(true);
    try {
      await exportAndShareData();
    } catch {
      setNotice('Export failed — the API may be unreachable.');
      setTimeout(() => setNotice(''), 3500);
    } finally {
      setDataBusy(false);
    }
  };

  const onDeleteAccount = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setNotice('Tap again to permanently delete your account and data.');
      setTimeout(() => {
        setConfirmDelete(false);
        setNotice('');
      }, 5000);
      return;
    }
    if (dataBusy) return;
    setDataBusy(true);
    try {
      await deleteAccountRemote();
      await signOut();
    } catch {
      setNotice('Deletion failed — the API may be unreachable.');
      setConfirmDelete(false);
      setDataBusy(false);
      setTimeout(() => setNotice(''), 3500);
    }
  };

  const toggleConsent = (scope: ConsentScope, granted: boolean) => {
    setConsents((current) => (current ? { ...current, [scope]: granted } : current));
    setConsentRemote(scope, granted).catch(() => {
      setConsents((current) => (current ? { ...current, [scope]: !granted } : current));
    });
  };

  const upcoming = data.appointments.filter(
    (appointment) =>
      (appointment.status === 'confirmed' || appointment.status === 'requested') &&
      appointment.date >= new Date().toISOString().slice(0, 10),
  ).length;
  const activeReminders = data.reminders.filter((reminder) => reminder.active).length;

  const onReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetDemo();
    setConfirmReset(false);
    setNotice('Demo data has been reset');
    setTimeout(() => setNotice(''), 2600);
  };

  const toneMap = {
    green: { color: colors.primary, bg: colors.primarySoft },
    blue: { color: colors.blue, bg: colors.blueSoft },
    gold: { color: '#8A6317', bg: colors.goldSoft },
    red: { color: colors.emergency, bg: colors.emergencySoft },
    purple: { color: colors.purple, bg: colors.purpleSoft },
  };

  const renderItem = (item: MenuItem) => {
    const tone = toneMap[item.tone ?? 'green'];
    return (
      <Pressable
        key={item.href + item.label}
        onPress={() => router.push(item.href as never)}
        style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: colors.surfaceMuted }]}>
        <IconBadge name={item.icon} color={tone.color} background={tone.bg} size={38} iconSize={18} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={styles.menuLabel}>{item.label}</Text>
          <Text style={styles.menuSub}>{item.sub}</Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
      </Pressable>
    );
  };

  return (
    <Screen contentStyle={{ gap: 18 }}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>Me</Text>
          <Text style={styles.title}>Your health profile</Text>
        </View>
        <View style={styles.shield}>
          <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
        </View>
      </View>

      <Card style={styles.profileCard}>
        <Row gap={13}>
          <Avatar name={self.name} color={colors.primary} size={56} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.name}>{self.name}</Text>
            <Text style={styles.profileMeta}>
              {myHealth.age} years • {myHealth.sex} • {myHealth.bloodGroup} •{' '}
              {auth.user?.role ?? 'patient'}
              {auth.user?.status === 'pending' ? ' (pending verification)' : ''}
            </Text>
            <Row gap={6} style={{ marginTop: 2, flexWrap: 'wrap' }}>
              <Tag label="NHIS active" background={colors.primarySoft} color={colors.primary} icon="checkmark-circle" />
              <Tag label="Accra" icon="location-outline" />
            </Row>
          </View>
        </Row>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{upcoming}</Text>
            <Text style={styles.statLabel}>Upcoming</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{activeReminders}</Text>
            <Text style={styles.statLabel}>Reminders</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{data.members.length}</Text>
            <Text style={styles.statLabel}>Circle</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.backendCard}>
        <Row gap={8}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor:
                  backend === 'online' ? colors.primary : backend === 'connecting' ? colors.gold : colors.emergency,
              },
            ]}
          />
          <Text style={styles.backendTitle}>
            {backend === 'online'
              ? 'Backend connected'
              : backend === 'connecting'
                ? 'Connecting to backend'
                : 'Offline demo mode'}
          </Text>
          <View style={{ flex: 1 }} />
          {backend === 'offline' ? (
            <Button label="Retry" icon="refresh" size="sm" variant="soft" full={false} onPress={retryBackend} />
          ) : null}
        </Row>
        <Text style={styles.backendBody}>
          {backend === 'online'
            ? `Synced with the local MEDILINK API • ${apiUrl.replace(/^https?:\/\//, '')}`
            : backend === 'connecting'
              ? 'Signing in to the demo account on your local API.'
              : 'API unreachable — changes stay on this device until it reconnects.'}
        </Text>
      </Card>

      {notice ? (
        <View style={styles.notice}>
          <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <Text style={styles.groupLabel}>Your health</Text>
        <Card style={styles.menuCard}>{healthItems.map(renderItem)}</Card>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={styles.groupLabel}>Family & partners</Text>
        <Card style={styles.menuCard}>{familyItems.map(renderItem)}</Card>
      </View>

      <Pressable onPress={() => router.push('/partners')} style={({ pressed }) => pressed && { opacity: 0.9 }}>
        <View style={styles.partnerCard}>
          <View style={styles.partnerGlow} />
          <Row gap={7}>
            <Ionicons name="business" size={15} color={colors.gold} />
            <Text style={styles.partnerEyebrow}>For facilities</Text>
          </Row>
          <Text style={styles.partnerTitle}>Put your hospital on MEDILINK</Text>
          <Text style={styles.partnerBody}>
            Appointment requests, pharmacy listings and telemedicine tools for Ghanaian facilities.
          </Text>
          <Row gap={5}>
            <Text style={styles.partnerLink}>View partner plans</Text>
            <Ionicons name="arrow-forward" size={13} color={colors.gold} />
          </Row>
        </View>
      </Pressable>

      <View style={{ gap: 8 }}>
        <Text style={styles.groupLabel}>Privacy & consent</Text>
        <Card style={{ gap: 4 }}>
          {(
            [
              ['health_records_share', 'Share my health records with verified providers I book'],
              ['family_circle', 'Share circle updates with my Family Health Circle'],
              ['service_messages', 'Service messages about appointments, results and refills'],
            ] as [ConsentScope, string][]
          ).map(([scope, label]) => (
            <View key={scope} style={styles.consentRow}>
              <Text style={styles.consentLabel}>{label}</Text>
              <Switch
                value={consents?.[scope] ?? false}
                onValueChange={(value) => toggleConsent(scope, value)}
                trackColor={{ false: colors.line, true: colors.primaryMid }}
                thumbColor={colors.white}
              />
            </View>
          ))}
          <Text style={styles.consentNote}>
            Consent choices are recorded against your account for compliance with the Data
            Protection Act, 2012 (Act 843).
          </Text>
        </Card>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={styles.groupLabel}>Your data</Text>
        <Card style={{ gap: 10 }}>
          <Text style={styles.privacy}>
            Under the Data Protection Act, 2012 (Act 843) you can export everything MEDILINK
            holds about you, or delete your account permanently.
          </Text>
          <Button
            label={dataBusy ? 'Working…' : 'Export my data (JSON)'}
            icon="download-outline"
            variant="soft"
            size="sm"
            disabled={dataBusy}
            onPress={onExport}
          />
          <Button
            label={confirmDelete ? 'Tap again to permanently delete' : 'Delete my account'}
            icon="trash-outline"
            variant={confirmDelete ? 'danger' : 'ghost'}
            size="sm"
            disabled={dataBusy}
            onPress={onDeleteAccount}
          />
        </Card>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={styles.groupLabel}>Demo & privacy</Text>
        <Card style={{ gap: 11 }}>
          <Row gap={8} style={{ alignItems: 'flex-start' }}>
            <Ionicons name="information-circle-outline" size={16} color={colors.inkSoft} style={{ marginTop: 1 }} />
            <Text style={styles.privacy}>
              This is a prototype. All records, names and facilities shown are sample data. Changes sync to the local
              MEDILINK API on your network and are cached on this device. No real patient information is stored.
            </Text>
          </Row>
          <Button
            label={confirmReset ? 'Tap again to reset everything' : 'Reset demo data'}
            icon={confirmReset ? 'warning' : 'refresh'}
            variant={confirmReset ? 'danger' : 'soft'}
            size="sm"
            onPress={onReset}
          />
          <Button
            label="Replay the intro"
            icon="play-circle-outline"
            variant="ghost"
            size="sm"
            onPress={() => router.push('/intro' as never)}
          />
          <Button
            label="Sign out"
            icon="log-out-outline"
            variant="danger"
            size="sm"
            onPress={() => void signOut()}
          />
        </Card>
      </View>

      <View style={styles.about}>
        <BrandMark />
        <Text style={styles.aboutText}>
          Your digital health companion • Prototype v1.0{'\n'}MindsEYE Cr8tive Ltd, Accra
        </Text>
        <Text style={styles.aboutNote}>
          Emergency numbers (112, 193, 191, 192) are real. Clinical content is educational and must be reviewed before
          public release.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', paddingTop: 8 },
  eyebrow: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  title: { fontSize: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  shield: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCard: { gap: 15 },
  name: { fontSize: 17, fontWeight: '800', color: colors.ink },
  profileMeta: { fontSize: 11.5, color: colors.inkSoft },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingVertical: 10,
  },
  stat: { flex: 1, alignItems: 'center', gap: 1 },
  statValue: { fontSize: 17, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 9.5, color: colors.inkSoft, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  statDivider: { width: 1, height: 24, backgroundColor: colors.line },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  noticeText: { fontSize: 11.5, fontWeight: '600', color: colors.primary },
  groupLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.inkFaint,
    marginLeft: 2,
  },
  menuCard: { padding: 4 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderRadius: radius.md,
  },
  menuLabel: { fontSize: 13, fontWeight: '700', color: colors.ink },
  menuSub: { fontSize: 10.5, color: colors.inkSoft },
  partnerCard: {
    backgroundColor: colors.primaryDark,
    borderRadius: radius.lg,
    padding: 16,
    gap: 6,
    overflow: 'hidden',
  },
  partnerGlow: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(231,175,47,0.18)',
    right: -40,
    top: -50,
  },
  partnerEyebrow: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.gold,
  },
  partnerTitle: { fontSize: 15.5, fontWeight: '800', color: colors.white },
  partnerBody: { fontSize: 11, color: 'rgba(255,255,255,0.72)', lineHeight: 16 },
  partnerLink: { fontSize: 11.5, fontWeight: '700', color: colors.gold, marginTop: 2 },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 8,
  },
  consentLabel: { flex: 1, fontSize: 12.5, color: colors.ink, lineHeight: 17 },
  consentNote: { fontSize: 10.5, color: colors.inkFaint, lineHeight: 15, marginTop: 6 },
  privacy: { flex: 1, fontSize: 11, color: colors.inkSoft, lineHeight: 16.5 },
  backendCard: { gap: 5, paddingVertical: 12 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  backendTitle: { fontSize: 12, fontWeight: '700', color: colors.ink },
  backendBody: { fontSize: 10.5, color: colors.inkSoft, lineHeight: 15, paddingLeft: 16 },
  about: { alignItems: 'center', gap: 6, paddingVertical: 10 },
  aboutText: { fontSize: 10.5, color: colors.inkSoft, textAlign: 'center', lineHeight: 15 },
  aboutNote: { fontSize: 9.5, color: colors.inkFaint, textAlign: 'center', lineHeight: 14, paddingHorizontal: 12 },
});
