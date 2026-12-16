import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { BrandMark } from '@/components/brand-mark';
import { Screen } from '@/components/screen';
import { Avatar, Button, Card, Chip, IconBadge, Row, Tag, type IconName } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { myHealth } from '@/data/health';
import {
  ApiError,
  changePinRemote,
  deleteAccountRemote,
  fetchConsents,
  fetchProfile,
  saveProfile,
  setConsentRemote,
  type ConsentScope,
} from '@/lib/api';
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

  const [pf, setPf] = useState({
    name: '',
    dateOfBirth: '',
    sex: '',
    bloodGroup: '',
    nhisNumber: '',
    allergies: '',
    heightCm: '',
    weightKg: '',
    emergencyName: '',
    emergencyRelation: '',
    emergencyPhone: '',
  });
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [age, setAge] = useState<number | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [pinForm, setPinForm] = useState({ current: '', next: '', confirm: '' });
  const [pinBusy, setPinBusy] = useState(false);
  const [pinMessage, setPinMessage] = useState<{ ok: boolean; text: string } | null>(null);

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
    fetchProfile()
      .then((result) => {
        if (!active || !result.profile) return;
        const p = result.profile;
        setPf({
          name: p.name ?? '',
          dateOfBirth: p.dateOfBirth ?? '',
          sex: p.sex ?? '',
          bloodGroup: p.bloodGroup ?? '',
          nhisNumber: p.nhisNumber ?? '',
          allergies: (p.allergies ?? []).join(', '),
          heightCm: p.heightCm != null ? String(p.heightCm) : '',
          weightKg: p.weightKg != null ? String(p.weightKg) : '',
          emergencyName: p.emergencyName ?? '',
          emergencyRelation: p.emergencyRelation ?? '',
          emergencyPhone: p.emergencyPhone ?? '',
        });
        setProfileLoaded(true);
        setAge(
          p.dateOfBirth
            ? Math.floor((Date.now() - new Date(p.dateOfBirth).getTime()) / (365.25 * 24 * 3600 * 1000))
            : null,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const onSaveProfile = async () => {
    if (profileSaving) return;
    setProfileSaving(true);
    setProfileError('');
    try {
      await saveProfile({
        name: pf.name || undefined,
        dateOfBirth: pf.dateOfBirth || null,
        sex: pf.sex || null,
        bloodGroup: pf.bloodGroup || null,
        nhisNumber: pf.nhisNumber || null,
        allergies: pf.allergies
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        heightCm: pf.heightCm ? Number(pf.heightCm) : null,
        weightKg: pf.weightKg ? Number(pf.weightKg) : null,
        emergencyName: pf.emergencyName || null,
        emergencyRelation: pf.emergencyRelation || null,
        emergencyPhone: pf.emergencyPhone || null,
      });
      setProfileSaved(true);
      setProfileError('');
      setAge(
        pf.dateOfBirth
          ? Math.floor((Date.now() - new Date(pf.dateOfBirth).getTime()) / (365.25 * 24 * 3600 * 1000))
          : null,
      );
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (error) {
      setProfileError(error instanceof ApiError ? error.message : 'Could not save — try again.');
    } finally {
      setProfileSaving(false);
    }
  };

  const onChangePin = async () => {
    if (pinBusy) return;
    setPinMessage(null);
    if (!/^\d{4,8}$/.test(pinForm.current) || !/^\d{4,8}$/.test(pinForm.next)) {
      setPinMessage({ ok: false, text: 'PINs must be 4 to 8 digits.' });
      return;
    }
    if (pinForm.next !== pinForm.confirm) {
      setPinMessage({ ok: false, text: 'New PINs do not match.' });
      return;
    }
    setPinBusy(true);
    try {
      await changePinRemote(pinForm.current, pinForm.next);
      setPinForm({ current: '', next: '', confirm: '' });
      setPinMessage({ ok: true, text: 'PIN changed. Other sessions were signed out.' });
    } catch (error) {
      setPinMessage({
        ok: false,
        text: error instanceof ApiError ? error.message : 'Could not change PIN.',
      });
    } finally {
      setPinBusy(false);
    }
  };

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
              {age != null && age >= 0 && age < 130 ? `${age} years • ` : ''}
              {pf.sex || myHealth.sex} • {pf.bloodGroup || myHealth.bloodGroup} •{' '}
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
        <Text style={styles.groupLabel}>Personal details</Text>
        <Card style={{ gap: 10 }}>
          <Text style={styles.fieldLabel}>Full name</Text>
          <TextInput
            style={styles.input}
            value={pf.name}
            onChangeText={(text) => setPf((p) => ({ ...p, name: text }))}
            placeholder="Your name"
            placeholderTextColor={colors.inkFaint}
            autoCapitalize="words"
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Date of birth</Text>
              <TextInput
                style={styles.input}
                value={pf.dateOfBirth}
                onChangeText={(text) => setPf((p) => ({ ...p, dateOfBirth: text }))}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.inkFaint}
                keyboardType="numbers-and-punctuation"
                maxLength={10}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Sex</Text>
              <View style={styles.chipRow}>
                {['female', 'male', 'other'].map((value) => (
                  <Chip
                    key={value}
                    label={value === 'other' ? 'Other' : value[0].toUpperCase() + value.slice(1)}
                    active={pf.sex === value}
                    onPress={() => setPf((p) => ({ ...p, sex: p.sex === value ? '' : value }))}
                  />
                ))}
              </View>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Blood group</Text>
              <View style={styles.chipRow}>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((value) => (
                  <Chip
                    key={value}
                    label={value}
                    active={pf.bloodGroup === value}
                    onPress={() => setPf((p) => ({ ...p, bloodGroup: p.bloodGroup === value ? '' : value }))}
                  />
                ))}
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>NHIS number</Text>
              <TextInput
                style={styles.input}
                value={pf.nhisNumber}
                onChangeText={(text) => setPf((p) => ({ ...p, nhisNumber: text }))}
                placeholder="Optional"
                placeholderTextColor={colors.inkFaint}
                autoCapitalize="characters"
                maxLength={20}
              />
            </View>
          </View>
          <Text style={styles.fieldLabel}>Allergies</Text>
          <TextInput
            style={styles.input}
            value={pf.allergies}
            onChangeText={(text) => setPf((p) => ({ ...p, allergies: text }))}
            placeholder="Comma separated, e.g. penicillin, peanuts"
            placeholderTextColor={colors.inkFaint}
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Height (cm)</Text>
              <TextInput
                style={styles.input}
                value={pf.heightCm}
                onChangeText={(text) => setPf((p) => ({ ...p, heightCm: text }))}
                placeholder="e.g. 170"
                placeholderTextColor={colors.inkFaint}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Weight (kg)</Text>
              <TextInput
                style={styles.input}
                value={pf.weightKg}
                onChangeText={(text) => setPf((p) => ({ ...p, weightKg: text }))}
                placeholder="e.g. 65"
                placeholderTextColor={colors.inkFaint}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          <Text style={styles.fieldLabel}>Emergency contact</Text>
          <TextInput
            style={styles.input}
            value={pf.emergencyName}
            onChangeText={(text) => setPf((p) => ({ ...p, emergencyName: text }))}
            placeholder="Contact name"
            placeholderTextColor={colors.inkFaint}
            autoCapitalize="words"
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <TextInput
                style={styles.input}
                value={pf.emergencyRelation}
                onChangeText={(text) => setPf((p) => ({ ...p, emergencyRelation: text }))}
                placeholder="Relation, e.g. Spouse"
                placeholderTextColor={colors.inkFaint}
              />
            </View>
            <View style={{ flex: 1 }}>
              <TextInput
                style={styles.input}
                value={pf.emergencyPhone}
                onChangeText={(text) => setPf((p) => ({ ...p, emergencyPhone: text }))}
                placeholder="Phone"
                placeholderTextColor={colors.inkFaint}
                keyboardType="phone-pad"
              />
            </View>
          </View>
          {profileError ? <Text style={styles.fieldError}>{profileError}</Text> : null}
          <Button
            label={profileSaving ? 'Saving…' : profileSaved ? 'Saved' : 'Save details'}
            icon={profileSaved ? 'checkmark' : 'save-outline'}
            variant="primary"
            size="sm"
            disabled={profileSaving || !profileLoaded}
            onPress={() => void onSaveProfile()}
          />
        </Card>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={styles.groupLabel}>Security</Text>
        <Card style={{ gap: 10 }}>
          <Text style={styles.fieldLabel}>Current PIN</Text>
          <TextInput
            style={styles.input}
            value={pinForm.current}
            onChangeText={(text) => setPinForm((p) => ({ ...p, current: text.replace(/\D/g, '').slice(0, 8) }))}
            placeholder="••••"
            placeholderTextColor={colors.inkFaint}
            secureTextEntry
            keyboardType="number-pad"
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>New PIN</Text>
              <TextInput
                style={styles.input}
                value={pinForm.next}
                onChangeText={(text) => setPinForm((p) => ({ ...p, next: text.replace(/\D/g, '').slice(0, 8) }))}
                placeholder="4–8 digits"
                placeholderTextColor={colors.inkFaint}
                secureTextEntry
                keyboardType="number-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Confirm new PIN</Text>
              <TextInput
                style={styles.input}
                value={pinForm.confirm}
                onChangeText={(text) => setPinForm((p) => ({ ...p, confirm: text.replace(/\D/g, '').slice(0, 8) }))}
                placeholder="Repeat PIN"
                placeholderTextColor={colors.inkFaint}
                secureTextEntry
                keyboardType="number-pad"
              />
            </View>
          </View>
          {pinMessage ? (
            <Text style={pinMessage.ok ? styles.pinOk : styles.fieldError}>{pinMessage.text}</Text>
          ) : null}
          <Button
            label={pinBusy ? 'Changing…' : 'Change PIN'}
            icon="lock-closed-outline"
            variant="soft"
            size="sm"
            disabled={pinBusy || !pinForm.current || !pinForm.next}
            onPress={() => void onChangePin()}
          />
        </Card>
      </View>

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
  fieldLabel: { fontSize: 11, fontWeight: '700', color: colors.inkSoft, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, paddingVertical: 4 },
  fieldError: { fontSize: 11, fontWeight: '600', color: colors.emergency },
  pinOk: { fontSize: 11, fontWeight: '600', color: colors.primary },
  privacy: { flex: 1, fontSize: 11, color: colors.inkSoft, lineHeight: 16.5 },
  backendCard: { gap: 5, paddingVertical: 12 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  backendTitle: { fontSize: 12, fontWeight: '700', color: colors.ink },
  backendBody: { fontSize: 10.5, color: colors.inkSoft, lineHeight: 15, paddingLeft: 16 },
  about: { alignItems: 'center', gap: 6, paddingVertical: 10 },
  aboutText: { fontSize: 10.5, color: colors.inkSoft, textAlign: 'center', lineHeight: 15 },
  aboutNote: { fontSize: 9.5, color: colors.inkFaint, textAlign: 'center', lineHeight: 14, paddingHorizontal: 12 },
});
