import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import {
  Button,
  Card,
  Chip,
  IconBadge,
  InlineNote,
  Row,
  SectionTitle,
  Segmented,
  Stepper,
  Tag,
} from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import {
  ancChecklist,
  ancFrequencyForWeek,
  babySizeForWeek,
  childHealthTips,
  epiSchedule,
  pregnancyDangerSigns,
  trimesterForWeek,
} from '@/data/health';

type Hub = 'pregnancy' | 'child';

export default function MaternalScreen() {
  const [hub, setHub] = useState<Hub>('pregnancy');
  const [weeks, setWeeks] = useState(24);
  const [stage, setStage] = useState('6w');

  const baby = babySizeForWeek(weeks);
  const trimester = trimesterForWeek(weeks);
  const ancFrequency = ancFrequencyForWeek(weeks);
  const progress = Math.min(100, Math.round((weeks / 40) * 100));
  const selectedIndex = epiSchedule.findIndex((item) => item.key === stage);
  const selectedStage = epiSchedule[selectedIndex] ?? epiSchedule[1];

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title="Maternal & child" subtitle="Ghana health guidance" />

      <Segmented
        items={[
          { key: 'pregnancy', label: 'Pregnancy' },
          { key: 'child', label: 'Child health' },
        ]}
        value={hub}
        onChange={setHub}
      />

      {hub === 'pregnancy' ? (
        <View style={{ gap: 16 }}>
          <LinearGradient
            colors={['#B96C25', '#D08A3C']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}>
            <View style={styles.heroGlow} />
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={styles.heroEyebrow}>Pregnancy tracker</Text>
              <Tag label={trimester} background="rgba(255,255,255,0.2)" color={colors.white} />
            </Row>
            <Row gap={8} style={{ alignItems: 'baseline' }}>
              <Text style={styles.heroWeek}>{weeks}</Text>
              <Text style={styles.heroWeeksLabel}>weeks pregnant</Text>
            </Row>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={styles.heroMeta}>Baby is about the size of {baby.size}</Text>
              <Text style={styles.heroMeta}>{progress}%</Text>
            </Row>
          </LinearGradient>

          <Stepper value={weeks} onChange={setWeeks} min={4} max={40} suffix="weeks" />

          <View style={styles.statRow}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Baby length</Text>
              <Text style={styles.statValue}>{baby.length}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>ANC visits</Text>
              <Text style={styles.statValue}>{ancFrequency}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Expected</Text>
              <Text style={styles.statValue}>40 weeks</Text>
            </View>
          </View>

          <View style={{ gap: 9 }}>
            <SectionTitle title="Antenatal checklist" subtitle="Bring this to your next visit" />
            <Card style={{ padding: 6 }}>
              {ancChecklist.map((item, index) => (
                <Row key={item} gap={9} style={[styles.checkRow, index > 0 && styles.checkDivider]}>
                  <View style={styles.checkIcon}>
                    <Ionicons name="checkmark" size={13} color={colors.primary} />
                  </View>
                  <Text style={styles.checkText}>{item}</Text>
                </Row>
              ))}
            </Card>
          </View>

          <View style={{ gap: 9 }}>
            <SectionTitle title="Danger signs" subtitle="Go to a clinic immediately" />
            <Card style={{ gap: 8, backgroundColor: colors.emergencySoft, borderColor: '#F0CDC7' }}>
              {pregnancyDangerSigns.map((sign) => (
                <Row key={sign} gap={7} style={{ alignItems: 'flex-start' }}>
                  <Ionicons name="alert-circle" size={14} color={colors.emergency} style={{ marginTop: 1 }} />
                  <Text style={styles.dangerText}>{sign}</Text>
                </Row>
              ))}
              <Pressable
                onPress={() => router.push('/emergency')}
                style={({ pressed }) => [styles.dangerButton, pressed && { opacity: 0.85 }]}>
                <Ionicons name="call" size={14} color={colors.white} />
                <Text style={styles.dangerButtonText}>Open emergency hub</Text>
              </Pressable>
            </Card>
          </View>

          <Button
            label="Request antenatal appointment"
            icon="calendar"
            size="lg"
            onPress={() => router.push('/book?kind=hospital&id=korle-bu' as never)}
          />
          <InlineNote icon="information-circle-outline">
            Tracker estimates only. Your clinic’s dating scan and card are the safest guide for your pregnancy.
          </InlineNote>
        </View>
      ) : (
        <View style={{ gap: 16 }}>
          <LinearGradient
            colors={['#0A5C43', '#0B6E4F', '#128A63']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}>
            <View style={styles.heroGlow} />
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={styles.heroEyebrow}>Ghana EPI schedule</Text>
              <Tag label="Birth – 18 months" background="rgba(255,255,255,0.2)" color={colors.white} />
            </Row>
            <Text style={styles.childTitle}>Protect your child on time</Text>
            <Text style={styles.childBody}>
              Select your child’s current stage to see which vaccines are due. Always bring the weighing card.
            </Text>
          </LinearGradient>

          <View style={{ gap: 8 }}>
            <SectionTitle title="Child’s age" />
            <Row gap={6} style={{ flexWrap: 'wrap' }}>
              {epiSchedule.map((item) => (
                <Chip key={item.key} label={item.label} active={stage === item.key} onPress={() => setStage(item.key)} />
              ))}
            </Row>
          </View>

          <View style={{ gap: 9 }}>
            <SectionTitle
              title={`Due at ${selectedStage.label}`}
              subtitle={selectedStage.when}
            />
            <Card style={{ gap: 10, borderColor: colors.primary, borderWidth: 1.5 }}>
              <Row gap={8}>
                <IconBadge name="shield-checkmark" size={38} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.dueTitle}>Vaccines due now</Text>
                  <Text style={styles.dueBody}>Bring the child’s weighing card to the nearest child welfare clinic.</Text>
                </View>
                <Tag label="Due" background={colors.goldSoft} color="#8A6317" />
              </Row>
              <Row gap={6} style={{ flexWrap: 'wrap' }}>
                {selectedStage.vaccines.map((vaccine) => (
                  <Tag key={vaccine} label={vaccine} background={colors.primarySoft} color={colors.primary} />
                ))}
              </Row>
            </Card>
          </View>

          <View style={{ gap: 9 }}>
            <SectionTitle title="Full schedule" subtitle="Check off with your clinic card" />
            <Card style={{ padding: 5 }}>
              {epiSchedule.map((item, index) => {
                const done = index < selectedIndex;
                const isCurrent = index === selectedIndex;
                return (
                  <View key={item.key} style={[styles.scheduleRow, index > 0 && styles.checkDivider]}>
                    <View
                      style={[
                        styles.scheduleDot,
                        done && styles.scheduleDotDone,
                        isCurrent && styles.scheduleDotCurrent,
                      ]}>
                      {done ? <Ionicons name="checkmark" size={12} color={colors.white} /> : null}
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.scheduleLabel, isCurrent && { color: colors.primary }]}>
                        {item.label}
                      </Text>
                      <Text style={styles.scheduleVaccines}>{item.vaccines.join(' • ')}</Text>
                    </View>
                    {isCurrent ? <Tag label="Due now" background={colors.goldSoft} color="#8A6317" /> : null}
                    {done ? <Tag label="Given" background={colors.primarySoft} color={colors.primary} /> : null}
                  </View>
                );
              })}
            </Card>
          </View>

          <View style={{ gap: 9 }}>
            <SectionTitle title="Everyday child health" />
            <Card style={{ gap: 8 }}>
              {childHealthTips.map((tip) => (
                <Row key={tip} gap={7} style={{ alignItems: 'flex-start' }}>
                  <Ionicons name="checkmark-circle" size={14} color={colors.primary} style={{ marginTop: 1 }} />
                  <Text style={styles.tipText}>{tip}</Text>
                </Row>
              ))}
            </Card>
          </View>

          <Button
            label="Book child welfare clinic"
            icon="calendar"
            size="lg"
            onPress={() => router.push('/book?kind=hospital&id=korle-bu&patient=kwame' as never)}
          />
          <InlineNote icon="shield-checkmark-outline">
            Schedule follows Ghana’s routine immunisation guide. Your clinic card remains the final record — catch-up
            doses are usually possible.
          </InlineNote>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.lg, padding: 16, gap: 8, overflow: 'hidden' },
  heroGlow: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.14)',
    right: -40,
    top: -50,
  },
  heroEyebrow: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.8)',
  },
  heroWeek: { fontSize: 44, fontWeight: '900', color: colors.white, letterSpacing: -1.5, lineHeight: 48 },
  heroWeeksLabel: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.85)' },
  progressBar: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.24)', overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: colors.white },
  heroMeta: { fontSize: 10.5, color: 'rgba(255,255,255,0.85)' },
  statRow: { flexDirection: 'row', gap: 8 },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    padding: 10,
    gap: 3,
  },
  statLabel: { fontSize: 8.5, fontWeight: '700', color: colors.inkFaint, textTransform: 'uppercase', letterSpacing: 0.4 },
  statValue: { fontSize: 12, fontWeight: '800', color: colors.ink },
  checkRow: { paddingVertical: 8, paddingHorizontal: 8, alignItems: 'flex-start' },
  checkDivider: { borderTopWidth: 1, borderTopColor: colors.line },
  checkIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkText: { flex: 1, fontSize: 11.5, color: colors.ink, lineHeight: 16.5 },
  dangerText: { flex: 1, fontSize: 11.5, color: '#7A3A30', lineHeight: 16.5 },
  dangerButton: {
    marginTop: 3,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.emergency,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dangerButtonText: { fontSize: 11.5, fontWeight: '700', color: colors.white },
  childTitle: { fontSize: 21, fontWeight: '800', color: colors.white, letterSpacing: -0.3 },
  childBody: { fontSize: 11.5, color: 'rgba(255,255,255,0.8)', lineHeight: 17 },
  dueTitle: { fontSize: 13, fontWeight: '800', color: colors.ink },
  dueBody: { fontSize: 10.5, color: colors.inkSoft, lineHeight: 15, marginTop: 1 },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 8, paddingVertical: 9 },
  scheduleDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  scheduleDotDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  scheduleDotCurrent: { borderColor: colors.gold, borderWidth: 2 },
  scheduleLabel: { fontSize: 11.5, fontWeight: '700', color: colors.ink },
  scheduleVaccines: { fontSize: 9.5, color: colors.inkSoft, lineHeight: 13.5 },
  tipText: { flex: 1, fontSize: 11.5, color: colors.inkSoft, lineHeight: 16.5 },
});
