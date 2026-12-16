import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Avatar, Button, Card, EmptyState, Row, Segmented, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { dayNum, formatDate, monthShort, today } from '@/lib/date';
import { memberById, useApp } from '@/store/app-store';
import type { Appointment } from '@/store/app-store';

export default function AppointmentsScreen() {
  const { data, cancelAppointment } = useApp();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [cancelId, setCancelId] = useState('');

  const upcoming = data.appointments
    .filter(
      (appointment) =>
        (appointment.status === 'confirmed' || appointment.status === 'requested') &&
        appointment.date >= today(),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const past = data.appointments
    .filter(
      (appointment) =>
        appointment.status === 'completed' ||
        appointment.status === 'cancelled' ||
        ((appointment.status === 'confirmed' || appointment.status === 'requested') && appointment.date < today()),
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const list = tab === 'upcoming' ? upcoming : past;

  const renderCard = (appointment: Appointment) => {
    const patient = memberById(data, appointment.patientId);
    const isCancellable = appointment.status === 'confirmed' || appointment.status === 'requested';
    const statusPalette =
      appointment.status === 'completed'
        ? { bg: colors.primarySoft, fg: colors.primary, label: 'Completed' }
        : appointment.status === 'cancelled'
          ? { bg: colors.surfaceMuted, fg: colors.inkFaint, label: 'Cancelled' }
          : appointment.status === 'confirmed'
            ? { bg: colors.primarySoft, fg: colors.primary, label: 'Confirmed' }
            : { bg: colors.goldSoft, fg: '#8A6317', label: 'Requested' };

    return (
      <Card key={appointment.id} style={{ gap: 11 }}>
        <Row gap={11} style={{ alignItems: 'flex-start' }}>
          <View style={styles.dateBlock}>
            <Text style={styles.dateDay}>{dayNum(appointment.date)}</Text>
            <Text style={styles.dateMonth}>{monthShort(appointment.date).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Row gap={7}>
              <Text style={styles.detail} numberOfLines={1}>
                {appointment.detail}
              </Text>
              <View style={[styles.status, { backgroundColor: statusPalette.bg }]}>
                <Text style={[styles.statusText, { color: statusPalette.fg }]}>{statusPalette.label}</Text>
              </View>
            </Row>
            <Text style={styles.provider} numberOfLines={1}>
              {appointment.providerName}
            </Text>
            <Text style={styles.meta}>
              {formatDate(appointment.date)} • {appointment.time}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {appointment.mode === 'Virtual' ? 'Virtual consultation' : appointment.location}
            </Text>
            <Row gap={7} style={{ marginTop: 4, flexWrap: 'wrap' }}>
              {patient ? (
                <Row gap={4}>
                  <Avatar name={patient.name} color={patient.color} size={18} />
                  <Text style={styles.forText}>{patient.isSelf ? 'You' : patient.name.split(' ')[0]}</Text>
                </Row>
              ) : null}
              <Tag label={appointment.ref} icon="pricetag-outline" />
              {appointment.fee ? <Tag label={`GHS ${appointment.fee}`} /> : null}
            </Row>
          </View>
        </Row>

        {appointment.status === 'confirmed' && appointment.mode === 'Virtual' && appointment.date === today() ? (
          <Button
            label="Join virtual consultation"
            icon="videocam"
            size="sm"
            onPress={() => router.push(`/consult/${appointment.providerId}` as never)}
          />
        ) : null}

        {isCancellable && tab === 'upcoming' ? (
          <View style={[styles.cardFooter, { justifyContent: 'flex-end' }]}>
            <Pressable
              onPress={() => {
                if (cancelId === appointment.id) {
                  cancelAppointment(appointment.id);
                  setCancelId('');
                } else {
                  setCancelId(appointment.id);
                }
              }}
              hitSlop={6}>
              <Text style={[styles.cancel, cancelId === appointment.id && styles.cancelConfirm]}>
                {cancelId === appointment.id ? 'Tap again to cancel' : 'Cancel request'}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </Card>
    );
  };

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title="Appointments" subtitle="Requests & visits" />

      <Button label="Request a new appointment" icon="add" onPress={() => router.push('/book')} />

      <Segmented
        items={[
          { key: 'upcoming', label: `Upcoming (${upcoming.length})` },
          { key: 'past', label: `Past (${past.length})` },
        ]}
        value={tab}
        onChange={setTab}
      />

      {list.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title={tab === 'upcoming' ? 'No upcoming visits' : 'No past visits'}
          body={
            tab === 'upcoming'
              ? 'Request a hospital visit, virtual consultation or lab test.'
              : 'Completed and cancelled requests will appear here.'
          }
        />
      ) : (
        <View style={{ gap: 11 }}>{list.map(renderCard)}</View>
      )}

      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft, gap: 5 }}>
        <Row gap={6}>
          <Ionicons name="people" size={14} color={colors.primary} />
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.primary }}>
            Family Circle coordination
          </Text>
        </Row>
        <Text style={{ fontSize: 11, color: colors.inkSoft, lineHeight: 16 }}>
          Authorised members can see and manage these visits. Reminders for a visit are sent to the whole circle.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dateBlock: {
    width: 50,
    height: 54,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDay: { fontSize: 18, fontWeight: '800', color: colors.primary, lineHeight: 20 },
  dateMonth: { fontSize: 8.5, fontWeight: '800', color: colors.primary, letterSpacing: 1 },
  detail: { fontSize: 13.5, fontWeight: '800', color: colors.ink, flexShrink: 1 },
  provider: { fontSize: 11.5, fontWeight: '600', color: colors.inkSoft },
  meta: { fontSize: 10.5, color: colors.inkSoft },
  status: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 9, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
  forText: { fontSize: 10, fontWeight: '600', color: colors.inkSoft },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  cancel: { fontSize: 10.5, color: colors.inkSoft, fontWeight: '600' },
  cancelConfirm: { color: colors.emergency, fontWeight: '800' },
});
