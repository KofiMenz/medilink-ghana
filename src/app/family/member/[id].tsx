import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Avatar, Button, Card, EmptyState, IconBadge, InlineNote, Row, SectionTitle, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { formatDate, today } from '@/lib/date';
import { roleLabel, useApp } from '@/store/app-store';
import type { PermissionKey } from '@/store/app-store';

const permissionInfo: { key: PermissionKey; title: string; body: string }[] = [
  { key: 'updates', title: 'Receive health updates', body: 'Visit summaries, results and care notes marked shareable.' },
  { key: 'appointments', title: 'Manage appointments', body: 'View, book and reschedule visits on this person’s behalf.' },
  { key: 'medications', title: 'View medication reminders', body: 'See the medicine schedule and mark doses as taken.' },
];

export default function MemberScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const { data, setPermission } = useApp();
  const member = data.members.find((item) => item.id === params.id);

  if (!member) {
    return (
      <Screen>
        <ScreenHeader title="Family member" />
        <Text style={{ color: colors.inkSoft }}>This family member could not be found.</Text>
      </Screen>
    );
  }

  const upcoming = data.appointments
    .filter(
      (appointment) =>
        appointment.patientId === member.id &&
        (appointment.status === 'confirmed' || appointment.status === 'requested') &&
        appointment.date >= today(),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const reminders = data.reminders.filter((reminder) => reminder.patientId === member.id && reminder.active);

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title={member.isSelf ? 'Your access' : member.name} subtitle={member.relation} />

      <Card style={{ gap: 13 }}>
        <Row gap={12}>
          <Avatar name={member.name} color={member.color} size={56} />
          <View style={{ flex: 1, gap: 2 }}>
            <Row gap={6}>
              <Text style={styles.name}>{member.name}</Text>
              {member.isSelf ? <Tag label="You" background={colors.goldSoft} color="#8A6317" /> : null}
            </Row>
            <Text style={styles.meta}>
              {member.relation} • {roleLabel(member)}
              {member.age ? ` • ${member.age} yrs` : ''}
            </Text>
            <Text style={styles.meta}>Family Health Circle • linked {member.isSelf ? 'as admin' : 'member'}</Text>
          </View>
        </Row>
        <View style={styles.summary}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{upcoming.length}</Text>
            <Text style={styles.summaryLabel}>Upcoming</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{reminders.length}</Text>
            <Text style={styles.summaryLabel}>Medicines</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{Object.values(member.permissions).filter(Boolean).length}/3</Text>
            <Text style={styles.summaryLabel}>Permissions</Text>
          </View>
        </View>
      </Card>

      <View style={{ gap: 9 }}>
        <SectionTitle
          title="Access & permissions"
          subtitle={member.isSelf ? 'You are the circle admin' : 'Changes apply immediately'}
        />
        <Card style={{ gap: 2 }}>
          {permissionInfo.map((item, index) => (
            <View key={item.key} style={[styles.permissionRow, index > 0 && styles.divider]}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.permissionTitle}>{item.title}</Text>
                <Text style={styles.permissionBody}>{item.body}</Text>
              </View>
              <Switch
                value={member.permissions[item.key]}
                disabled={member.isSelf}
                onValueChange={(value) => setPermission(member.id, item.key, value)}
                trackColor={{ false: '#D8E1DA', true: colors.mint }}
                thumbColor={member.permissions[item.key] ? colors.primary : '#FFFFFF'}
              />
            </View>
          ))}
        </Card>
        {member.isSelf ? (
          <InlineNote icon="key-outline">
            As circle admin you always have full access to your own record. Invite and permission changes are recorded
            in the activity feed.
          </InlineNote>
        ) : null}
      </View>

      <View style={{ gap: 9 }}>
        <SectionTitle
          title="Upcoming visits"
          subtitle={`${member.isSelf ? 'Your' : member.name.split(' ')[0] + '’s'} appointments`}
        />
        {upcoming.length === 0 ? (
          <EmptyState icon="calendar-outline" title="No upcoming visits" body="Book a visit for this family member." />
        ) : (
          upcoming.map((appointment) => (
            <Card key={appointment.id} style={styles.visitCard}>
              <View style={styles.visitDate}>
                <Text style={styles.visitDay}>{formatDate(appointment.date, { day: 'numeric' })}</Text>
                <Text style={styles.visitMonth}>{formatDate(appointment.date, { month: 'short' }).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.visitDetail}>{appointment.detail}</Text>
                <Text style={styles.visitMeta}>{appointment.providerName}</Text>
                <Text style={styles.visitMeta}>
                  {appointment.time} • {appointment.mode}
                </Text>
              </View>
              <Tag
                label={appointment.status === 'confirmed' ? 'Confirmed' : 'Requested'}
                background={appointment.status === 'confirmed' ? colors.primarySoft : colors.goldSoft}
                color={appointment.status === 'confirmed' ? colors.primary : '#8A6317'}
              />
            </Card>
          ))
        )}
        <Button
          label={`Book for ${member.isSelf ? 'yourself' : member.name.split(' ')[0]}`}
          icon="calendar"
          variant="soft"
          onPress={() => router.push(`/book?patient=${member.id}` as never)}
        />
      </View>

      <View style={{ gap: 9 }}>
        <SectionTitle title="Medication schedule" subtitle="Shared reminders" />
        {reminders.length === 0 ? (
          <Card style={{ alignItems: 'center', gap: 4, paddingVertical: 18 }}>
            <Ionicons name="alarm-outline" size={22} color={colors.inkFaint} />
            <Text style={{ fontSize: 11.5, color: colors.inkSoft }}>No active reminders for this member.</Text>
          </Card>
        ) : (
          reminders.map((reminder) => (
            <Card key={reminder.id} style={styles.reminderCard}>
              <IconBadge name="medkit" color="#8A6317" background={colors.goldSoft} size={34} iconSize={16} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.reminderName}>
                  {reminder.medicine} <Text style={styles.reminderDose}>{reminder.dose}</Text>
                </Text>
                <Text style={styles.reminderMeta}>{reminder.times.join(' & ')} • {reminder.instruction}</Text>
              </View>
              <Tag
                label={reminder.taken.includes(today()) ? 'Taken' : 'Due'}
                background={reminder.taken.includes(today()) ? colors.primarySoft : colors.goldSoft}
                color={reminder.taken.includes(today()) ? colors.primary : '#8A6317'}
              />
            </Card>
          ))
        )}
        <Button label="Open reminders" variant="ghost" icon="alarm" onPress={() => router.push('/reminders')} />
      </View>

      <InlineNote icon="lock-closed-outline">
        Only information this member has authorised is visible. Consent can be withdrawn at any time; the circle
        activity feed records changes. Demo data stays on this device.
      </InlineNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 16, fontWeight: '800', color: colors.ink },
  meta: { fontSize: 10.5, color: colors.inkSoft },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingVertical: 9,
  },
  summaryItem: { flex: 1, alignItems: 'center', gap: 1 },
  summaryValue: { fontSize: 16, fontWeight: '800', color: colors.primary },
  summaryLabel: { fontSize: 8.5, color: colors.inkSoft, textTransform: 'uppercase', letterSpacing: 0.4 },
  summaryDivider: { width: 1, height: 22, backgroundColor: colors.line },
  permissionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  permissionTitle: { fontSize: 12, fontWeight: '700', color: colors.ink },
  permissionBody: { fontSize: 10, color: colors.inkSoft, lineHeight: 14 },
  visitCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  visitDate: {
    width: 42,
    height: 46,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visitDay: { fontSize: 16, fontWeight: '800', color: colors.primary, lineHeight: 18 },
  visitMonth: { fontSize: 8, fontWeight: '800', color: colors.primary },
  visitDetail: { fontSize: 12, fontWeight: '800', color: colors.ink },
  visitMeta: { fontSize: 10, color: colors.inkSoft, lineHeight: 14 },
  reminderCard: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  reminderName: { fontSize: 11.5, fontWeight: '800', color: colors.ink },
  reminderDose: { fontSize: 9.5, fontWeight: '500', color: colors.inkSoft },
  reminderMeta: { fontSize: 9.5, color: colors.inkSoft, lineHeight: 13 },
});
