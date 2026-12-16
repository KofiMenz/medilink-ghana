import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Avatar, Button, Card, Chip, IconBadge, InlineNote, Row, SectionTitle, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { immunisations, labResults, myHealth, visits, vitals } from '@/data/health';
import { timeAgo } from '@/lib/date';
import { memberById, useApp, type HealthReading } from '@/store/app-store';

type RecordTab = 'Overview' | 'Vitals' | 'Visits' | 'Lab results' | 'Vaccines';

const recordTabs: RecordTab[] = ['Overview', 'Vitals', 'Visits', 'Lab results', 'Vaccines'];

const readingMeta: Record<HealthReading['type'], { label: string; icon: keyof typeof Ionicons.glyphMap; unit: string }> = {
  bp: { label: 'Blood pressure', icon: 'heart', unit: 'mmHg' },
  weight: { label: 'Weight', icon: 'barbell', unit: 'kg' },
  glucose: { label: 'Blood glucose', icon: 'water', unit: 'mmol/L' },
  temperature: { label: 'Temperature', icon: 'thermometer', unit: '°C' },
  heart_rate: { label: 'Heart rate', icon: 'pulse', unit: 'bpm' },
  spo2: { label: 'Oxygen saturation', icon: 'fitness', unit: '%' },
};

const readingTypes = Object.keys(readingMeta) as HealthReading['type'][];

const vitalTone = {
  green: { color: colors.primary, bg: colors.primarySoft },
  blue: { color: colors.blue, bg: colors.blueSoft },
  orange: { color: colors.orange, bg: colors.orangeSoft },
  purple: { color: colors.purple, bg: colors.purpleSoft },
} as const;

export default function RecordsScreen() {
  const { data, addReading, deleteReading } = useApp();
  const [tab, setTab] = useState<RecordTab>('Overview');
  const [notice, setNotice] = useState('');

  const [readingMember, setReadingMember] = useState(data.members[0]?.id ?? 'self');
  const [readingType, setReadingType] = useState<HealthReading['type']>('bp');
  const [readingValue, setReadingValue] = useState('');
  const [readingValue2, setReadingValue2] = useState('');
  const [readingNote, setReadingNote] = useState('');
  const [readingError, setReadingError] = useState('');

  const sortedReadings = useMemo(
    () => [...data.readings].sort((a, b) => b.measuredAt.localeCompare(a.measuredAt)),
    [data.readings],
  );

  const submitReading = () => {
    const value = Number(readingValue);
    if (!Number.isFinite(value) || value <= 0) {
      setReadingError('Enter a valid reading');
      return;
    }
    let value2: number | undefined;
    if (readingType === 'bp') {
      value2 = Number(readingValue2);
      if (!Number.isFinite(value2) || value2 <= 0) {
        setReadingError('Enter the diastolic (bottom) number too');
        return;
      }
      if (value2 >= value) {
        setReadingError('Diastolic must be lower than systolic');
        return;
      }
    }
    setReadingError('');
    addReading({
      memberId: readingMember,
      type: readingType,
      value,
      ...(value2 === undefined ? {} : { value2 }),
      ...(readingNote.trim() ? { note: readingNote.trim() } : {}),
    });
    setReadingValue('');
    setReadingValue2('');
    setReadingNote('');
  };

  const authorised = data.members.filter((member) => member.permissions.updates);

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader
        title="Health records"
        subtitle="Personal health record"
        right={
          <Pressable
            hitSlop={6}
            onPress={() => {
              setNotice('Record sharing is controlled in the Family Circle permissions.');
              setTimeout(() => setNotice(''), 3500);
            }}
            style={({ pressed }) => [styles.shareButton, pressed && { opacity: 0.7 }]}>
            <Ionicons name="share-social-outline" size={18} color={colors.primary} />
          </Pressable>
        }
      />

      <LinearGradient
        colors={['#0A5C43', '#0B6E4F', '#128A63']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.idCard}>
        <View style={styles.idGlow} />
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Row gap={11}>
            <Avatar name={myHealth.name} color={colors.gold} size={48} ring />
            <View style={{ gap: 2 }}>
              <Text style={styles.idName}>{myHealth.name}</Text>
              <Text style={styles.idMeta}>DOB {myHealth.dateOfBirth} • {myHealth.sex}</Text>
              <Text style={styles.idMeta}>NHIS {myHealth.nhis}</Text>
            </View>
          </Row>
          <View style={styles.qrBox}>
            <Ionicons name="qr-code" size={26} color={colors.primaryDark} />
          </View>
        </Row>
        <View style={styles.idFooter}>
          <View>
            <Text style={styles.idLabel}>Blood group</Text>
            <Text style={styles.idValue}>{myHealth.bloodGroup}</Text>
          </View>
          <View style={styles.idDivider} />
          <View>
            <Text style={styles.idLabel}>Allergies</Text>
            <Text style={styles.idValue}>{myHealth.allergies.join(', ')}</Text>
          </View>
          <View style={styles.idDivider} />
          <View>
            <Text style={styles.idLabel}>Height / weight</Text>
            <Text style={styles.idValue}>
              {myHealth.height} • {myHealth.weight}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 7, paddingRight: 18 }}>
        {recordTabs.map((item) => (
          <Chip key={item} label={item} active={tab === item} onPress={() => setTab(item)} />
        ))}
      </ScrollView>

      {notice ? <InlineNote icon="lock-closed-outline" tone="warn">{notice}</InlineNote> : null}

      {tab === 'Overview' ? (
        <View style={{ gap: 16 }}>
          <View style={{ gap: 9 }}>
            <SectionTitle title="Clinical summary" subtitle="Reviewed by your care team" />
            <Card style={{ gap: 11 }}>
              <Row gap={10} style={{ alignItems: 'flex-start' }}>
                <IconBadge name="warning" color={colors.emergency} background={colors.emergencySoft} size={36} iconSize={17} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.summaryLabel}>Allergies</Text>
                  <Text style={styles.summaryValue}>Penicillin — rash and swelling</Text>
                </View>
              </Row>
              <View style={styles.divider} />
              <Row gap={10} style={{ alignItems: 'flex-start' }}>
                <IconBadge name="heart" color={colors.blue} background={colors.blueSoft} size={36} iconSize={17} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.summaryLabel}>Conditions</Text>
                  <Text style={styles.summaryValue}>Mild hypertension (on treatment)</Text>
                </View>
              </Row>
              <View style={styles.divider} />
              <Row gap={10} style={{ alignItems: 'flex-start' }}>
                <IconBadge name="call" color={colors.primary} background={colors.primarySoft} size={36} iconSize={17} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.summaryLabel}>Emergency contact</Text>
                  <Text style={styles.summaryValue}>
                    {myHealth.emergencyContact.name} ({myHealth.emergencyContact.relation}) • {myHealth.emergencyContact.phone}
                  </Text>
                </View>
              </Row>
            </Card>
          </View>

          <View style={{ gap: 9 }}>
            <SectionTitle title="Latest vitals" subtitle="Recorded at home and at visits" />
            <View style={styles.vitalGrid}>
              {vitals.map((vital) => {
                const tone = vitalTone[vital.tone];
                return (
                  <View key={vital.label} style={styles.vitalCard}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <IconBadge name={vital.icon} color={tone.color} background={tone.bg} size={30} iconSize={15} />
                      <Text style={styles.vitalDate}>{vital.measured}</Text>
                    </Row>
                    <Text style={styles.vitalValue}>
                      {vital.value} <Text style={styles.vitalUnit}>{vital.unit}</Text>
                    </Text>
                    <Text style={styles.vitalLabel}>{vital.label}</Text>
                    <Text style={[styles.vitalNote, { color: tone.color }]}>{vital.note}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 9 }}>
            <SectionTitle title="Who can view this record" subtitle="Authorised Family Circle members" />
            <Card style={{ gap: 10 }}>
              <Row gap={8} style={{ flexWrap: 'wrap' }}>
                {authorised.map((member) => (
                  <Row key={member.id} gap={5}>
                    <Avatar name={member.name} color={member.color} size={24} />
                    <Text style={styles.viewerName}>{member.isSelf ? 'You' : member.name.split(' ')[0]}</Text>
                  </Row>
                ))}
              </Row>
              <Button
                label="Manage access"
                size="sm"
                variant="soft"
                icon="people"
                onPress={() => router.push('/family')}
              />
            </Card>
          </View>
        </View>
      ) : null}

      {tab === 'Vitals' ? (
        <View style={{ gap: 16 }}>
          <View style={{ gap: 9 }}>
            <SectionTitle title="Log a reading" subtitle="Blood pressure, weight, glucose and more" />
            <Card style={{ gap: 12 }}>
              <View style={{ gap: 5 }}>
                <Text style={styles.fieldLabel}>Family member</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                  {data.members.map((member) => (
                    <Chip
                      key={member.id}
                      label={member.isSelf ? 'You' : member.name.split(' ')[0]}
                      active={readingMember === member.id}
                      onPress={() => setReadingMember(member.id)}
                    />
                  ))}
                </ScrollView>
              </View>
              <View style={{ gap: 5 }}>
                <Text style={styles.fieldLabel}>Measurement</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                  {readingTypes.map((type) => (
                    <Chip
                      key={type}
                      label={readingMeta[type].label}
                      active={readingType === type}
                      onPress={() => {
                        setReadingType(type);
                        setReadingValue('');
                        setReadingValue2('');
                        setReadingError('');
                      }}
                    />
                  ))}
                </ScrollView>
              </View>
              <View style={styles.readingInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>
                    {readingType === 'bp' ? 'Systolic (top)' : readingMeta[readingType].label}
                  </Text>
                  <TextInput
                    value={readingValue}
                    onChangeText={setReadingValue}
                    placeholder={readingMeta[readingType].unit}
                    placeholderTextColor={colors.inkFaint}
                    keyboardType="decimal-pad"
                    style={styles.readingInput}
                  />
                </View>
                {readingType === 'bp' ? (
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fieldLabel}>Diastolic (bottom)</Text>
                    <TextInput
                      value={readingValue2}
                      onChangeText={setReadingValue2}
                      placeholder="mmHg"
                      placeholderTextColor={colors.inkFaint}
                      keyboardType="decimal-pad"
                      style={styles.readingInput}
                    />
                  </View>
                ) : null}
              </View>
              <TextInput
                value={readingNote}
                onChangeText={setReadingNote}
                placeholder="Note (optional) — e.g. before medication, after exercise"
                placeholderTextColor={colors.inkFaint}
                style={styles.readingInput}
              />
              {readingError ? <Text style={styles.readingError}>{readingError}</Text> : null}
              <Button label="Save reading" icon="add-circle-outline" size="sm" onPress={submitReading} />
            </Card>
          </View>

          <View style={{ gap: 9 }}>
            <SectionTitle title="Readings log" subtitle={`${sortedReadings.length} recorded`} />
            {sortedReadings.length === 0 ? (
              <Card>
                <Text style={styles.emptyText}>No readings yet — log your first one above.</Text>
              </Card>
            ) : (
              sortedReadings.slice(0, 40).map((reading) => {
                const member = memberById(data, reading.memberId);
                const meta = readingMeta[reading.type];
                const valueText =
                  reading.type === 'bp' && reading.value2 !== undefined
                    ? `${reading.value}/${reading.value2}`
                    : `${reading.value}`;
                return (
                  <Card key={reading.id} style={styles.readingRow}>
                    <IconBadge name={meta.icon} color={colors.primary} background={colors.primarySoft} size={38} iconSize={17} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Row gap={6}>
                        <Text style={styles.readingTitle}>{meta.label}</Text>
                        {member?.isSelf ? <Tag label="You" background={colors.goldSoft} color="#8A6317" /> : null}
                      </Row>
                      <Text style={styles.readingMeta}>
                        {member?.name ?? 'Family member'} • {timeAgo(reading.measuredAt)}
                      </Text>
                      {reading.note ? <Text style={styles.readingNote}>{reading.note}</Text> : null}
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <Text style={styles.readingValue}>
                        {valueText} <Text style={styles.readingUnit}>{reading.unit || meta.unit}</Text>
                      </Text>
                      <Pressable onPress={() => deleteReading(reading.id)} hitSlop={8}>
                        <Ionicons name="trash-outline" size={15} color={colors.inkFaint} />
                      </Pressable>
                    </View>
                  </Card>
                );
              })
            )}
          </View>
        </View>
      ) : null}

      {tab === 'Visits' ? (
        <View style={{ gap: 10 }}>
          <SectionTitle title="Visit history" subtitle={`${visits.length} recorded visits`} />
          {visits.map((visit) => (
            <Card key={visit.id} style={{ gap: 4 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={styles.visitReason}>{visit.reason}</Text>
                <Text style={styles.visitDate}>{visit.date}</Text>
              </Row>
              <Text style={styles.visitProvider}>
                {visit.provider} • {visit.place}
              </Text>
              <Text style={styles.visitOutcome}>{visit.outcome}</Text>
            </Card>
          ))}
          <Button
            label="Book a follow-up visit"
            icon="calendar"
            variant="ghost"
            onPress={() => router.push('/book')}
          />
        </View>
      ) : null}

      {tab === 'Lab results' ? (
        <View style={{ gap: 10 }}>
          <SectionTitle title="Laboratory results" subtitle="Latest first" />
          {labResults.map((result) => (
            <Card key={result.id} style={styles.resultCard}>
              <IconBadge
                name={result.status === 'normal' ? 'checkmark-circle' : 'alert-circle'}
                color={result.status === 'normal' ? colors.primary : colors.orange}
                background={result.status === 'normal' ? colors.primarySoft : colors.orangeSoft}
                size={38}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.resultTest}>{result.test}</Text>
                <Text style={styles.resultDetail}>{result.detail}</Text>
                <Text style={styles.resultDate}>{result.date}</Text>
              </View>
              <Tag
                label={result.value}
                background={result.status === 'normal' ? colors.primarySoft : colors.orangeSoft}
                color={result.status === 'normal' ? colors.primary : colors.orange}
              />
            </Card>
          ))}
          <Button
            label="Request a lab test"
            icon="flask"
            variant="soft"
            onPress={() => router.push('/care?tab=labs' as never)}
          />
        </View>
      ) : null}

      {tab === 'Vaccines' ? (
        <View style={{ gap: 10 }}>
          <SectionTitle title="Immunisations" subtitle="Adult record" />
          {immunisations.map((item) => (
            <Card key={item.id} style={styles.resultCard}>
              <IconBadge name="shield-checkmark" size={38} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.resultTest}>{item.name}</Text>
                <Text style={styles.resultDetail}>{item.date}</Text>
              </View>
              <Tag
                label={item.status}
                background={item.status === 'Due' ? colors.goldSoft : colors.primarySoft}
                color={item.status === 'Due' ? '#8A6317' : colors.primary}
              />
            </Card>
          ))}
          <Card style={{ backgroundColor: colors.blueSoft, borderColor: colors.blueSoft, gap: 5 }}>
            <Row gap={6}>
              <Ionicons name="people" size={14} color={colors.blue} />
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.blue }}>Child immunisations</Text>
            </Row>
            <Text style={{ fontSize: 11, color: colors.inkSoft, lineHeight: 16 }}>
              Track your child’s full EPI schedule from birth to 18 months in the Maternal & child hub.
            </Text>
            <Pressable onPress={() => router.push('/maternal')} hitSlop={6}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.blue }}>Open immunisation schedule →</Text>
            </Pressable>
          </Card>
        </View>
      ) : null}

      <InlineNote icon="shield-checkmark-outline">
        Prototype record. In production, records would be encrypted, access-logged and linked to a verified NHIS or
        facility identity.
      </InlineNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  shareButton: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idCard: { borderRadius: radius.lg, padding: 16, gap: 14, overflow: 'hidden' },
  idGlow: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(231,175,47,0.18)',
    right: -50,
    top: -60,
  },
  idName: { fontSize: 15.5, fontWeight: '800', color: colors.white },
  idMeta: { fontSize: 10, color: 'rgba(255,255,255,0.75)' },
  qrBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(0,0,0,0.14)',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  idLabel: {
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.62)',
  },
  idValue: { fontSize: 10.5, fontWeight: '700', color: colors.white },
  idDivider: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.2)' },
  summaryLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: colors.inkFaint,
  },
  summaryValue: { fontSize: 12.5, fontWeight: '600', color: colors.ink, marginTop: 2, lineHeight: 17 },
  divider: { height: 1, backgroundColor: colors.line },
  vitalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  vitalCard: {
    width: '48.6%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 11,
    gap: 5,
  },
  vitalDate: { fontSize: 8.5, color: colors.inkFaint },
  vitalValue: { fontSize: 18, fontWeight: '800', color: colors.ink, marginTop: 2 },
  vitalUnit: { fontSize: 9.5, fontWeight: '600', color: colors.inkSoft },
  vitalLabel: { fontSize: 10, color: colors.inkSoft, fontWeight: '600' },
  vitalNote: { fontSize: 9, fontWeight: '700' },
  viewerName: { fontSize: 10.5, fontWeight: '600', color: colors.inkSoft },
  visitReason: { fontSize: 12.5, fontWeight: '800', color: colors.ink, flex: 1 },
  visitDate: { fontSize: 10, color: colors.inkFaint },
  visitProvider: { fontSize: 10.5, color: colors.primary, fontWeight: '600' },
  visitOutcome: { fontSize: 11, color: colors.inkSoft, lineHeight: 16, marginTop: 2 },
  resultCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  resultTest: { fontSize: 12.5, fontWeight: '800', color: colors.ink },
  resultDetail: { fontSize: 10.5, color: colors.inkSoft },
  resultDate: { fontSize: 9.5, color: colors.inkFaint },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: colors.inkFaint,
  },
  readingInputs: { flexDirection: 'row', gap: 10 },
  readingInput: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13.5,
    color: colors.ink,
  },
  readingError: { fontSize: 11.5, fontWeight: '600', color: colors.emergencyDark },
  emptyText: { fontSize: 12, color: colors.inkSoft },
  readingRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  readingTitle: { fontSize: 12.5, fontWeight: '800', color: colors.ink },
  readingMeta: { fontSize: 10, color: colors.inkSoft },
  readingNote: { fontSize: 10.5, color: colors.inkSoft, fontStyle: 'italic' },
  readingValue: { fontSize: 14, fontWeight: '800', color: colors.primary },
  readingUnit: { fontSize: 9.5, fontWeight: '600', color: colors.inkSoft },
});
