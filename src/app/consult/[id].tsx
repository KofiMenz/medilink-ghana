import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Avatar, Button, Card, IconBadge, InlineNote, Row, SectionTitle, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { doctorById } from '@/data/care';

type Phase = 'ready' | 'connecting' | 'live' | 'ended';

const checklist = [
  { icon: 'volume-mute' as const, label: 'Quiet, private space' },
  { icon: 'wifi' as const, label: 'Stable internet connection' },
  { icon: 'medkit' as const, label: 'Medicine list nearby' },
  { icon: 'document-text' as const, label: 'Recent test results ready' },
];

function formatTime(total: number) {
  const mins = Math.floor(total / 60)
    .toString()
    .padStart(2, '0');
  const secs = (total % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function ConsultScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const doctor = doctorById(params.id);
  const [phase, setPhase] = useState<Phase>('ready');
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [camera, setCamera] = useState(true);
  const [notes, setNotes] = useState('');
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    if (phase !== 'connecting') return;
    const timer = setTimeout(() => setPhase('live'), 1600);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'live') return;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  if (!doctor) {
    return (
      <Screen>
        <ScreenHeader title="Consultation" />
        <Text style={{ color: colors.inkSoft }}>This clinician could not be found.</Text>
      </Screen>
    );
  }

  if (phase === 'live' || phase === 'connecting') {
    return (
      <SafeAreaView style={styles.callRoot} edges={['top', 'bottom']}>
        <View style={styles.callHeader}>
          <View style={styles.securePill}>
            <Ionicons name="lock-closed" size={11} color="#8FE3C0" />
            <Text style={styles.secureText}>Simulated secure call</Text>
          </View>
          <Text style={styles.timer}>{phase === 'live' ? formatTime(seconds) : 'Connecting…'}</Text>
          <Tag label="Demo" background="rgba(255,255,255,0.12)" color={colors.white} />
        </View>

        <View style={styles.videoArea}>
          <View style={styles.videoRingOuter} />
          <View style={styles.videoRingInner} />
          <Avatar name={doctor.name} color={doctor.color} size={96} />
          <Text style={styles.callName}>{doctor.name}</Text>
          <Text style={styles.callSpecialty}>{doctor.specialty}</Text>
          {phase === 'connecting' ? (
            <Row gap={7} style={{ marginTop: 10 }}>
              <ActivityIndicator size="small" color="#8FE3C0" />
              <Text style={styles.connectingText}>Connecting securely…</Text>
            </Row>
          ) : (
            <Row gap={6} style={{ marginTop: 8 }}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>{muted ? 'You are muted' : 'Connected • you are live'}</Text>
            </Row>
          )}
        </View>

        <View style={styles.selfPreview}>
          <Ionicons name={camera ? 'person' : 'videocam-off'} size={22} color="rgba(255,255,255,0.7)" />
          <Text style={styles.selfText}>{camera ? 'Your camera preview' : 'Camera off'}</Text>
        </View>

        {chatOpen ? (
          <View style={styles.chat}>
            <Text style={styles.chatTitle}>Consultation notes (demo)</Text>
            <Text style={styles.chatMessage}>
              <Text style={styles.chatWho}>{doctor.name.split(' ')[1]}: </Text>
              Hello Akosua, can you hear me clearly?
            </Text>
            <Text style={styles.chatMessage}>
              <Text style={styles.chatWho}>You: </Text>
              Yes, good afternoon doctor.
            </Text>
            <Text style={styles.chatHint}>
              In the full product, the clinician’s notes are saved to your health record with your consent.
            </Text>
          </View>
        ) : null}

        <View style={styles.controls}>
          <Pressable
            onPress={() => setMuted((value) => !value)}
            style={({ pressed }) => [styles.control, muted && styles.controlActive, pressed && { opacity: 0.8 }]}>
            <Ionicons name={muted ? 'mic-off' : 'mic'} size={20} color={colors.white} />
            <Text style={styles.controlLabel}>{muted ? 'Unmute' : 'Mute'}</Text>
          </Pressable>
          <Pressable
            onPress={() => setCamera((value) => !value)}
            style={({ pressed }) => [styles.control, !camera && styles.controlActive, pressed && { opacity: 0.8 }]}>
            <Ionicons name={camera ? 'videocam' : 'videocam-off'} size={20} color={colors.white} />
            <Text style={styles.controlLabel}>{camera ? 'Camera' : 'Camera off'}</Text>
          </Pressable>
          <Pressable
            onPress={() => setChatOpen((value) => !value)}
            style={({ pressed }) => [styles.control, chatOpen && styles.controlActive, pressed && { opacity: 0.8 }]}>
            <Ionicons name="chatbubbles" size={20} color={colors.white} />
            <Text style={styles.controlLabel}>Notes</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setPhase('ended');
              setChatOpen(false);
            }}
            style={({ pressed }) => [styles.endControl, pressed && { opacity: 0.85 }]}>
            <Ionicons name="call" size={20} color={colors.white} />
            <Text style={styles.controlLabel}>End</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (phase === 'ended') {
    return (
      <Screen contentStyle={{ gap: 16 }}>
        <ScreenHeader title="Consultation ended" close />
        <View style={styles.endedIcon}>
          <Ionicons name="checkmark" size={34} color={colors.white} />
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={styles.endedTitle}>Call complete</Text>
          <Text style={styles.endedBody}>
            {doctor.name} • {formatTime(seconds)} demo call
          </Text>
        </View>

        <Card style={{ gap: 9 }}>
          <SectionTitle title="Summary (demo)" />
          <Text style={styles.endedSummary}>
            Blood pressure readings reviewed. Continue home monitoring twice a week and keep the current dose until
            your next visit. A follow-up has been suggested in four weeks.
          </Text>
          <View style={styles.divider} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={styles.endedMetaLabel}>Clinician</Text>
            <Text style={styles.endedMetaValue}>{doctor.name}</Text>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={styles.endedMetaLabel}>Notes saved</Text>
            <Text style={styles.endedMetaValue}>Demo only</Text>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={styles.endedMetaLabel}>Fee</Text>
            <Text style={styles.endedMetaValue}>GHS {doctor.fee}</Text>
          </Row>
        </Card>

        <InlineNote icon="information-circle-outline">
          This consultation was simulated. No video was streamed, no payment was taken and no clinical note left this
          device.
        </InlineNote>

        <Button
          label="Book a follow-up"
          icon="calendar"
          size="lg"
          onPress={() => router.replace(`/book?kind=doctor&id=${doctor.id}` as never)}
        />
        <Button label="Back to home" variant="ghost" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  return (
    <Screen contentStyle={{ gap: 16 }} keyboard>
      <ScreenHeader title="Virtual consultation" subtitle="Waiting room" close />

      <LinearGradient
        colors={[doctor.color, `${doctor.color}CC`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.waitingHero}>
        <View style={styles.heroGlow} />
        <Row gap={13}>
          <Avatar name={doctor.name} color="rgba(255,255,255,0.22)" size={62} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.waitingName}>{doctor.name}</Text>
            <Text style={styles.waitingSpecialty}>{doctor.specialty}</Text>
            <Row gap={5}>
              <Ionicons name="star" size={12} color={colors.gold} />
              <Text style={styles.waitingRating}>
                {doctor.rating.toFixed(1)} • {doctor.languages.join(' / ')}
              </Text>
            </Row>
          </View>
          <View style={styles.waitingStatus}>
            <View style={styles.waitingDot} />
            <Text style={styles.waitingStatusText}>{doctor.availability}</Text>
          </View>
        </Row>
      </LinearGradient>

      <Card style={{ gap: 11 }}>
        <SectionTitle title="Before you begin" subtitle="A few things make the call smoother" />
        {checklist.map((item) => (
          <Row key={item.label} gap={9}>
            <IconBadge name={item.icon} size={30} iconSize={15} />
            <Text style={styles.checklistText}>{item.label}</Text>
            <Ionicons name="checkmark-circle" size={17} color={colors.primary} />
          </Row>
        ))}
      </Card>

      <View style={{ gap: 7 }}>
        <SectionTitle title="What would you like to discuss?" subtitle="Shared with the clinician for this call" />
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="e.g. Home blood pressure readings and occasional headaches"
          placeholderTextColor={colors.inkFaint}
          multiline
          style={styles.input}
        />
      </View>

      <InlineNote icon="videocam-outline" tone="warn">
        Demo video: this prototype simulates the consultation screen. A production build would use a licensed
        telemedicine provider and record consent.
      </InlineNote>

      <Button label="Start consultation" icon="videocam" size="lg" onPress={() => setPhase('connecting')} />
      <Text style={styles.feeNote}>
        Consultation fee GHS {doctor.fee} • Payment would be confirmed after the call in the full product
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  waitingHero: { borderRadius: radius.lg, padding: 16, overflow: 'hidden' },
  heroGlow: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.13)',
    right: -40,
    top: -50,
  },
  waitingName: { fontSize: 17.5, fontWeight: '800', color: colors.white },
  waitingSpecialty: { fontSize: 11.5, color: 'rgba(255,255,255,0.82)', fontWeight: '600' },
  waitingRating: { fontSize: 10, color: 'rgba(255,255,255,0.72)' },
  waitingStatus: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 11,
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignItems: 'center',
    gap: 3,
    maxWidth: 96,
  },
  waitingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#7BE3B8' },
  waitingStatusText: { fontSize: 9, fontWeight: '700', color: colors.white, textAlign: 'center' },
  checklistText: { flex: 1, fontSize: 11.5, fontWeight: '600', color: colors.ink },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
    minHeight: 82,
    textAlignVertical: 'top',
    fontSize: 13,
    color: colors.ink,
  },
  feeNote: { fontSize: 10, color: colors.inkFaint, textAlign: 'center' },
  callRoot: { flex: 1, backgroundColor: '#08150F', paddingHorizontal: 16, justifyContent: 'space-between', paddingVertical: 12 },
  callHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  securePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(143,227,192,0.12)',
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  secureText: { fontSize: 8.5, fontWeight: '700', color: '#8FE3C0', textTransform: 'uppercase', letterSpacing: 0.4 },
  timer: { fontSize: 12, fontWeight: '700', color: colors.white, letterSpacing: 1 },
  videoArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  videoRingOuter: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 1,
    borderColor: 'rgba(143,227,192,0.14)',
  },
  videoRingInner: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 1,
    borderColor: 'rgba(143,227,192,0.22)',
  },
  callName: { fontSize: 19, fontWeight: '800', color: colors.white, marginTop: 14 },
  callSpecialty: { fontSize: 11.5, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  connectingText: { fontSize: 11, color: '#8FE3C0', fontWeight: '600' },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#7BE3B8' },
  liveText: { fontSize: 10.5, color: 'rgba(255,255,255,0.65)' },
  selfPreview: {
    position: 'absolute',
    right: 16,
    top: 58,
    width: 86,
    height: 112,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  selfText: { fontSize: 8, color: 'rgba(255,255,255,0.5)', textAlign: 'center', paddingHorizontal: 5 },
  chat: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 12,
    gap: 6,
    marginBottom: 12,
  },
  chatTitle: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.6, textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)' },
  chatMessage: { fontSize: 11.5, color: colors.white, lineHeight: 16 },
  chatWho: { fontWeight: '800', color: '#8FE3C0' },
  chatHint: { fontSize: 9, color: 'rgba(255,255,255,0.45)', lineHeight: 13, marginTop: 2 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18,
    padding: 10,
    gap: 6,
  },
  control: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    borderRadius: 12,
  },
  controlActive: { backgroundColor: 'rgba(255,255,255,0.12)' },
  controlLabel: { fontSize: 8.5, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
  endControl: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: colors.emergency,
  },
  endedIcon: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 4,
  },
  endedTitle: { fontSize: 20, fontWeight: '800', color: colors.ink },
  endedBody: { fontSize: 11.5, color: colors.inkSoft },
  endedSummary: { fontSize: 12, color: colors.inkSoft, lineHeight: 18 },
  divider: { height: 1, backgroundColor: colors.line },
  endedMetaLabel: { fontSize: 11, color: colors.inkSoft },
  endedMetaValue: { fontSize: 11, fontWeight: '700', color: colors.ink },
});
