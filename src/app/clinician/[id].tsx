import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Avatar, Button, Card, Chip, InlineNote, Loading, Row, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import {
  ApiError,
  fetchClinician,
  fetchConsultationRequests,
  rescheduleConsultationRemote,
  type ClinicianDetail,
  type ConsultationRequest,
  type ScheduleSlot,
} from '@/lib/api';
import { useApp } from '@/store/app-store';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function isoDate(offsetDays: number) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function dayLabel(date: string) {
  return DAY_NAMES[new Date(`${date}T00:00:00`).getDay()];
}

export default function ClinicianScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const { data, requestConsultation } = useApp();
  const [clinician, setClinician] = useState<ClinicianDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [memberId, setMemberId] = useState(data.members[0]?.id ?? 'self');
  const [date, setDate] = useState(isoDate(1));
  const [time, setTime] = useState('');
  const [mode, setMode] = useState<'Virtual' | 'In person'>('Virtual');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState<ConsultationRequest[]>([]);
  const [reschedId, setReschedId] = useState<string | null>(null);
  const [reschedDate, setReschedDate] = useState('');
  const [reschedTime, setReschedTime] = useState('');
  const [reschedBusy, setReschedBusy] = useState(false);
  const [reschedError, setReschedError] = useState('');

  useEffect(() => {
    let active = true;
    fetchClinician(String(params.id ?? ''))
      .then((result) => {
        if (active) setClinician(result.clinician);
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Could not load this clinician');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    fetchConsultationRequests()
      .then((result) => {
        if (!active) return;
        setPending(
          result.requests.filter(
            (request) => request.doctorId === String(params.id) && request.status === 'requested',
          ),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [params.id]);

  const scheduleByDay = useMemo(() => {
    const map = new Map<number, ScheduleSlot[]>();
    for (const slot of clinician?.schedule ?? []) {
      const list = map.get(slot.day) ?? [];
      list.push(slot);
      map.set(slot.day, list);
    }
    return DAY_ORDER.map((day) => ({ day, slots: map.get(day) ?? [] })).filter((entry) => entry.slots.length > 0);
  }, [clinician]);

  const upcomingDates = useMemo(() => Array.from({ length: 14 }, (_, i) => isoDate(i + 1)), []);

  const submit = async () => {
    if (!clinician || sending) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFormError('Pick a date');
      return;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time.trim())) {
      setFormError('Enter a time as HH:MM (24-hour), e.g. 09:30');
      return;
    }
    if (reason.trim().length < 3) {
      setFormError('Tell the clinician what the consultation is about');
      return;
    }
    setSending(true);
    setFormError('');
    try {
      await requestConsultation({
        doctorId: clinician.id,
        memberId,
        date,
        time: time.trim(),
        mode,
        reason: reason.trim(),
      });
      setSent(true);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not send the request — try again');
    } finally {
      setSending(false);
    }
  };

  const reschedule = async (request: ConsultationRequest) => {
    if (reschedBusy || reschedId !== request.id) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(reschedDate)) {
      setReschedError('Pick a date');
      return;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(reschedTime.trim())) {
      setReschedError('Enter a time as HH:MM');
      return;
    }
    setReschedBusy(true);
    setReschedError('');
    try {
      const result = await rescheduleConsultationRemote(request.id, {
        date: reschedDate,
        time: reschedTime.trim(),
      });
      setPending((list) => list.map((item) => (item.id === result.request.id ? result.request : item)));
      setReschedId(null);
    } catch (err) {
      setReschedError(err instanceof ApiError ? err.message : 'Could not reschedule — try again');
    } finally {
      setReschedBusy(false);
    }
  };

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title={clinician?.name ?? 'Clinician'} subtitle={clinician?.specialization ?? clinician?.role} />

      {loading ? <Loading /> : null}
      {error ? <InlineNote tone="warn">{error}</InlineNote> : null}

      {clinician && !loading ? (
        <>
          <Card style={{ gap: 10 }}>
            <Row gap={12}>
              <Avatar name={clinician.name} color={colors.primary} size={52} />
              <View style={{ flex: 1, gap: 3 }}>
                <Row gap={7}>
                  <Text style={styles.name}>{clinician.name}</Text>
                  {clinician.licenseVerified ? (
                    <Tag label="Verified" background={colors.primarySoft} color={colors.primary} icon="checkmark-circle" />
                  ) : null}
                </Row>
                <Text style={styles.meta}>
                  {[clinician.specialization ?? clinician.role, clinician.facilityName, clinician.city]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
              </View>
            </Row>
            {clinician.bio ? <Text style={styles.bio}>{clinician.bio}</Text> : null}
          </Card>

          <Card style={{ gap: 8 }}>
            <Text style={styles.sectionLabel}>Published availability</Text>
            {scheduleByDay.length === 0 ? (
              <Text style={styles.empty}>This clinician has not published availability yet.</Text>
            ) : (
              scheduleByDay.map(({ day, slots }) => (
                <Row key={day} gap={8} style={{ alignItems: 'center' }}>
                  <Text style={styles.dayName}>{DAY_NAMES[day]}</Text>
                  <Text style={styles.daySlots}>
                    {slots.map((slot) => `${slot.start}–${slot.end}`).join(', ')}
                  </Text>
                </Row>
              ))
            )}
          </Card>

          {pending.length > 0 ? (
            <Card style={{ gap: 10 }}>
              <Text style={styles.sectionLabel}>Your pending requests</Text>
              {pending.map((request) => (
                <View key={request.id} style={{ gap: 8 }}>
                  <Row gap={8} style={{ alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pendingTitle}>
                        {request.memberName} • {request.date} {request.time}
                      </Text>
                      <Text style={styles.meta}>
                        {request.mode} • awaiting {clinician.name.split(' ')[0]}&rsquo;s response
                      </Text>
                    </View>
                    <Button
                      label={reschedId === request.id ? 'Close' : 'Reschedule'}
                      icon={reschedId === request.id ? 'close' : 'calendar-outline'}
                      variant="soft"
                      size="sm"
                      full={false}
                      onPress={() => {
                        setReschedId(reschedId === request.id ? null : request.id);
                        setReschedDate(request.date);
                        setReschedTime(request.time);
                        setReschedError('');
                      }}
                    />
                  </Row>
                  {reschedId === request.id ? (
                    <View style={{ gap: 8 }}>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                        {upcomingDates.map((d) => (
                          <Chip
                            key={d}
                            label={`${dayLabel(d)} ${Number(d.slice(8, 10))}`}
                            active={reschedDate === d}
                            onPress={() => setReschedDate(d)}
                          />
                        ))}
                      </ScrollView>
                      <TextInput
                        value={reschedTime}
                        onChangeText={setReschedTime}
                        placeholder="New time HH:MM"
                        placeholderTextColor={colors.inkFaint}
                        keyboardType="numbers-and-punctuation"
                        style={styles.input}
                      />
                      {reschedError ? <Text style={styles.error}>{reschedError}</Text> : null}
                      <Button
                        label={reschedBusy ? 'Saving…' : 'Save new time'}
                        icon="checkmark"
                        size="sm"
                        disabled={reschedBusy}
                        onPress={() => void reschedule(request)}
                      />
                    </View>
                  ) : null}
                </View>
              ))}
            </Card>
          ) : null}

          {sent ? (
            <Card style={{ gap: 10, backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
              <Row gap={7}>
                <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                <Text style={{ fontSize: 13, fontWeight: '800', color: colors.primary }}>
                  Request sent
                </Text>
              </Row>
              <Text style={{ fontSize: 12, color: colors.inkSoft, lineHeight: 17 }}>
                {clinician.name} will confirm or decline. You&rsquo;ll see the outcome in your Appointments —
                a confirmed slot becomes a booked appointment.
              </Text>
              <Button label="View appointments" icon="calendar" size="sm" onPress={() => router.push('/appointments' as never)} />
            </Card>
          ) : scheduleByDay.length === 0 ? null : (
            <Card style={{ gap: 12 }}>
              <Text style={styles.sectionLabel}>Request a consultation</Text>

              <View style={{ gap: 5 }}>
                <Text style={styles.fieldLabel}>For</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                  {data.members.map((member) => (
                    <Chip
                      key={member.id}
                      label={member.isSelf ? 'You' : member.name.split(' ')[0]}
                      active={memberId === member.id}
                      onPress={() => setMemberId(member.id)}
                    />
                  ))}
                </ScrollView>
              </View>

              <View style={{ gap: 5 }}>
                <Text style={styles.fieldLabel}>Date</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
                  {upcomingDates.map((d) => (
                    <Chip
                      key={d}
                      label={`${dayLabel(d)} ${Number(d.slice(8, 10))}`}
                      active={date === d}
                      onPress={() => setDate(d)}
                    />
                  ))}
                </ScrollView>
              </View>

              <View style={{ gap: 5 }}>
                <Text style={styles.fieldLabel}>Time (HH:MM, within availability)</Text>
                <TextInput
                  value={time}
                  onChangeText={setTime}
                  placeholder="e.g. 09:30"
                  placeholderTextColor={colors.inkFaint}
                  keyboardType="numbers-and-punctuation"
                  style={styles.input}
                />
              </View>

              <View style={{ gap: 5 }}>
                <Text style={styles.fieldLabel}>Mode</Text>
                <Row gap={8}>
                  <Chip label="Virtual" icon="videocam" active={mode === 'Virtual'} onPress={() => setMode('Virtual')} />
                  <Chip label="In person" icon="walk" active={mode === 'In person'} onPress={() => setMode('In person')} />
                </Row>
              </View>

              <View style={{ gap: 5 }}>
                <Text style={styles.fieldLabel}>Reason</Text>
                <TextInput
                  value={reason}
                  onChangeText={setReason}
                  placeholder="What's the consultation about?"
                  placeholderTextColor={colors.inkFaint}
                  multiline
                  style={[styles.input, { height: 76, textAlignVertical: 'top', paddingTop: 10 }]}
                />
              </View>

              {formError ? <Text style={styles.error}>{formError}</Text> : null}
              <Button
                label={sending ? 'Sending…' : 'Send request'}
                icon="paper-plane-outline"
                disabled={sending}
                onPress={submit}
              />
            </Card>
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 16, fontWeight: '800', color: colors.ink },
  meta: { fontSize: 11.5, color: colors.inkSoft },
  bio: { fontSize: 12, color: colors.inkSoft, lineHeight: 17 },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: colors.inkFaint,
  },
  dayName: { width: 38, fontSize: 12, fontWeight: '800', color: colors.ink },
  daySlots: { flex: 1, fontSize: 12, color: colors.inkSoft },
  empty: { fontSize: 12, color: colors.inkSoft },
  pendingTitle: { fontSize: 12.5, fontWeight: '700', color: colors.ink },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 13,
    height: 44,
    fontSize: 13.5,
    color: colors.ink,
  },
  error: { fontSize: 11.5, fontWeight: '600', color: colors.emergencyDark },
});
