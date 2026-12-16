import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Avatar, Button, Card, Chip, EmptyState, InlineNote, Row, SectionTitle } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { today } from '@/lib/date';
import { memberById, useApp } from '@/store/app-store';

const timeOptions = ['8:00 AM', '1:00 PM', '8:00 PM'];

export default function RemindersScreen() {
  const { data, markTaken, toggleReminder, addReminder } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [medicine, setMedicine] = useState('');
  const [dose, setDose] = useState('');
  const [instruction, setInstruction] = useState('');
  const [patientId, setPatientId] = useState('self');
  const [times, setTimes] = useState<string[]>(['8:00 AM']);
  const [notice, setNotice] = useState('');

  const active = data.reminders.filter((reminder) => reminder.active);
  const takenToday = active.filter((reminder) => reminder.taken.includes(today())).length;
  const percent = active.length === 0 ? 100 : Math.round((takenToday / active.length) * 100);

  const sorted = [...data.reminders].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1;
    return a.times[0].localeCompare(b.times[0]);
  });

  const toggleTime = (time: string) => {
    setTimes((current) =>
      current.includes(time) ? current.filter((item) => item !== time) : [...current, time].sort(),
    );
  };

  const submit = () => {
    if (!medicine.trim() || times.length === 0) {
      setNotice('Add a medicine name and at least one time.');
      return;
    }
    addReminder({
      medicine: medicine.trim(),
      dose: dose.trim() || 'As prescribed',
      patientId,
      times,
      instruction: instruction.trim() || 'Take as directed by your clinician.',
    });
    setMedicine('');
    setDose('');
    setInstruction('');
    setTimes(['8:00 AM']);
    setShowForm(false);
    setNotice('Reminder added to the family schedule.');
    setTimeout(() => setNotice(''), 3200);
  };

  return (
    <Screen contentStyle={{ gap: 16 }} keyboard>
      <ScreenHeader title="Medication reminders" subtitle="Shared family schedule" />

      <Card style={styles.summary}>
        <Row gap={12}>
          <View style={styles.progressCircle}>
            <Text style={styles.progressValue}>{percent}%</Text>
            <Text style={styles.progressLabel}>today</Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.summaryTitle}>
              {takenToday} of {active.length} doses taken
            </Text>
            <Text style={styles.summaryBody}>
              {percent === 100
                ? 'Every active reminder is done for today. Well done.'
                : 'Tap the circle beside a medicine when it has been taken.'}
            </Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${percent}%` }]} />
            </View>
          </View>
        </Row>
      </Card>

      {notice ? <InlineNote icon="checkmark-circle" tone="success">{notice}</InlineNote> : null}

      <Button
        label={showForm ? 'Close form' : 'Add a reminder'}
        icon={showForm ? 'close' : 'add'}
        variant={showForm ? 'ghost' : 'primary'}
        onPress={() => setShowForm((value) => !value)}
      />

      {showForm ? (
        <Card style={{ gap: 12 }}>
          <SectionTitle title="New reminder" subtitle="Saved on this device for the demo" />
          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Medicine</Text>
            <TextInput
              value={medicine}
              onChangeText={setMedicine}
              placeholder="e.g. Amlodipine"
              placeholderTextColor={colors.inkFaint}
              style={styles.input}
            />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Dose</Text>
            <TextInput
              value={dose}
              onChangeText={setDose}
              placeholder="e.g. 5 mg tablet"
              placeholderTextColor={colors.inkFaint}
              style={styles.input}
            />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Who is it for?</Text>
            <Row gap={6} style={{ flexWrap: 'wrap' }}>
              {data.members.map((member) => (
                <Chip
                  key={member.id}
                  label={member.isSelf ? 'You' : member.name.split(' ')[0]}
                  active={patientId === member.id}
                  onPress={() => setPatientId(member.id)}
                />
              ))}
            </Row>
          </View>
          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Times</Text>
            <Row gap={6} style={{ flexWrap: 'wrap' }}>
              {timeOptions.map((time) => (
                <Chip key={time} label={time} icon="time-outline" active={times.includes(time)} onPress={() => toggleTime(time)} />
              ))}
            </Row>
          </View>
          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Instructions</Text>
            <TextInput
              value={instruction}
              onChangeText={setInstruction}
              placeholder="e.g. Take after breakfast"
              placeholderTextColor={colors.inkFaint}
              style={styles.input}
            />
          </View>
          <Button label="Save reminder" icon="checkmark" onPress={submit} />
        </Card>
      ) : null}

      <View style={{ gap: 10 }}>
        <SectionTitle title="Today & every day" subtitle={`${data.reminders.length} reminders`} />
        {sorted.length === 0 ? (
          <EmptyState icon="alarm-outline" title="No reminders yet" body="Add a medicine to start the family schedule." />
        ) : (
          sorted.map((reminder) => {
            const patient = memberById(data, reminder.patientId);
            const taken = reminder.taken.includes(today());
            return (
              <Card
                key={reminder.id}
                style={[styles.reminderCard, !reminder.active && { opacity: 0.55 }]}>
                <Pressable
                  onPress={() => markTaken(reminder.id)}
                  disabled={!reminder.active}
                  style={({ pressed }) => [
                    styles.check,
                    taken && styles.checkTaken,
                    pressed && { opacity: 0.7 },
                  ]}>
                  {taken ? <Ionicons name="checkmark" size={17} color={colors.white} /> : null}
                </Pressable>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.medicine}>
                    {reminder.medicine} <Text style={styles.dose}>{reminder.dose}</Text>
                  </Text>
                  <Row gap={5}>
                    <Avatar name={patient?.name ?? 'Family'} color={patient?.color ?? colors.inkFaint} size={16} />
                    <Text style={styles.reminderMeta}>
                      {patient?.isSelf ? 'You' : patient?.name.split(' ')[0]} • {reminder.times.join(' & ')}
                    </Text>
                  </Row>
                  <Text style={styles.instruction}>{reminder.instruction}</Text>
                </View>
                <Switch
                  value={reminder.active}
                  onValueChange={() => toggleReminder(reminder.id)}
                  trackColor={{ false: '#D8E1DA', true: colors.mint }}
                  thumbColor={reminder.active ? colors.primary : '#FFFFFF'}
                />
              </Card>
            );
          })
        )}
      </View>

      <InlineNote icon="notifications-outline">
        Reminders are shown inside the app in this prototype. Scheduled push notifications need a production build and
        notification permissions.
      </InlineNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { gap: 0 },
  progressCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 5,
    borderColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  progressValue: { fontSize: 15, fontWeight: '800', color: colors.primary, lineHeight: 17 },
  progressLabel: { fontSize: 8, fontWeight: '600', color: colors.inkFaint, textTransform: 'uppercase' },
  summaryTitle: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  summaryBody: { fontSize: 10.5, color: colors.inkSoft, lineHeight: 14.5 },
  progressBar: {
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
    marginTop: 3,
  },
  progressFill: { height: 5, borderRadius: 3, backgroundColor: colors.primary },
  label: { fontSize: 10.5, fontWeight: '700', color: colors.inkSoft, textTransform: 'uppercase', letterSpacing: 0.4 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13,
    color: colors.ink,
  },
  reminderCard: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkTaken: { backgroundColor: colors.primary, borderColor: colors.primary },
  medicine: { fontSize: 13, fontWeight: '800', color: colors.ink },
  dose: { fontSize: 10.5, fontWeight: '500', color: colors.inkSoft },
  reminderMeta: { fontSize: 10, color: colors.inkSoft, fontWeight: '600' },
  instruction: { fontSize: 9.5, color: colors.inkFaint, lineHeight: 13.5, marginTop: 1 },
});
