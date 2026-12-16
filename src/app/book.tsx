import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import {
  Avatar,
  Button,
  Card,
  Chip,
  IconBadge,
  InlineNote,
  Row,
  SectionTitle,
  Tag,
} from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import {
  doctorById,
  doctors,
  hospitalById,
  hospitals,
  labTestById,
  labTests,
} from '@/data/care';
import { formatDate, upcomingDays } from '@/lib/date';
import { useApp } from '@/store/app-store';
import type { Appointment, AppointmentKind } from '@/store/app-store';

const timeSlots = ['8:00 AM', '9:30 AM', '11:00 AM', '1:00 PM', '2:30 PM', '4:00 PM', '5:30 PM'];

function asKind(value?: string): AppointmentKind | null {
  return value === 'hospital' || value === 'doctor' || value === 'lab' ? value : null;
}

export default function BookScreen() {
  const params = useLocalSearchParams<{ kind?: string; id?: string; patient?: string; mode?: string }>();
  const { data, book } = useApp();

  const initialKind = asKind(params.kind);
  const initialDoctor = initialKind === 'doctor' && params.id ? doctorById(params.id) : undefined;
  const [kind, setKind] = useState<AppointmentKind | null>(initialKind);
  const [providerId, setProviderId] = useState(params.id ?? '');
  const [patientId, setPatientId] = useState(
    data.members.some((member) => member.id === params.patient) ? (params.patient as string) : 'self',
  );
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [mode, setMode] = useState<'In person' | 'Virtual'>(
    params.mode === 'in-person' || initialDoctor?.mode === 'in-person' ? 'In person' : 'Virtual',
  );
  const [department, setDepartment] = useState('');
  const [reason, setReason] = useState('');
  const [insurance, setInsurance] = useState('NHIS');
  const [confirmed, setConfirmed] = useState<Appointment | null>(null);

  const doctor = kind === 'doctor' ? doctorById(providerId) : undefined;
  const hospital = kind === 'hospital' ? hospitalById(providerId) : undefined;
  const lab = kind === 'lab' ? labTestById(providerId) : undefined;
  const provider = doctor ?? hospital ?? lab;

  const days = useMemo(() => upcomingDays(8), []);
  const selectedDay = days.find((day) => day.iso === date);
  const patient = data.members.find((member) => member.id === patientId) ?? data.members[0];

  const detail =
    kind === 'hospital'
      ? department || hospital?.departments[0] || 'Outpatients (OPD)'
      : kind === 'lab'
        ? lab?.name ?? 'Laboratory test'
        : doctor
          ? `${doctor.specialty} consultation`
          : 'Consultation';

  const providerName =
    kind === 'hospital' ? hospital?.name : kind === 'doctor' ? doctor?.name : lab?.lab;
  const location =
    kind === 'hospital'
      ? `${hospital?.area}, ${hospital?.city}`
      : kind === 'lab'
        ? `${lab?.lab}, ${lab?.city}`
        : mode === 'Virtual'
          ? 'Virtual consultation'
          : `${doctor?.hospitalName}, ${doctor?.city}`;
  const fee = kind === 'doctor' ? doctor?.fee : kind === 'lab' ? lab?.price : undefined;

  const canSubmit = Boolean(providerName && date && time && !selectedDay?.closed);

  const resetProvider = () => {
    setKind(null);
    setProviderId('');
    setDate('');
    setTime('');
    setReason('');
    setDepartment('');
  };

  const submit = () => {
    if (!kind || !providerName || !date || !time) return;
    const appointment = book({
      kind,
      patientId,
      providerId,
      providerName,
      detail,
      location,
      date,
      time,
      mode: kind === 'hospital' || kind === 'lab' ? 'In person' : mode,
      reason: reason.trim() || 'General consultation request',
      fee,
    });
    setConfirmed(appointment);
  };

  if (confirmed) {
    return (
      <Screen contentStyle={{ gap: 16, paddingTop: 20 }}>
        <ScreenHeader title="Request sent" close />
        <View style={styles.successIcon}>
          <Ionicons name="checkmark" size={40} color={colors.white} />
        </View>
        <View style={{ alignItems: 'center', gap: 5 }}>
          <Text style={styles.successTitle}>Appointment requested</Text>
          <Text style={styles.successBody}>
            {confirmed.patientName} • {formatDate(confirmed.date)} at {confirmed.time}
          </Text>
          <View style={styles.refPill}>
            <Text style={styles.refLabel}>Reference</Text>
            <Text style={styles.refValue}>{confirmed.ref}</Text>
          </View>
        </View>

        <Card style={{ gap: 9 }}>
          <Row gap={10}>
            <IconBadge name="medkit" size={38} iconSize={18} />
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryTitle}>{confirmed.detail}</Text>
              <Text style={styles.summaryBody}>{confirmed.providerName}</Text>
              <Text style={styles.summaryBody}>{confirmed.location}</Text>
            </View>
          </Row>
          <View style={styles.divider} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={styles.summaryBody}>Status</Text>
            <Tag label="Requested" background={colors.goldSoft} color="#8A6317" icon="hourglass-outline" />
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={styles.summaryBody}>Payer</Text>
            <Text style={styles.summaryValue}>{insurance}</Text>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={styles.summaryBody}>Fee</Text>
            <Text style={styles.summaryValue}>{fee ? `GHS ${fee}` : 'Billed at facility'}</Text>
          </Row>
        </Card>

        <InlineNote icon="information-circle-outline">
          Demo request saved on this device. The facility would confirm by SMS or in-app notification in the full
          product. A family activity update was added for authorised members.
        </InlineNote>

        <Button label="View my appointments" icon="calendar" size="lg" onPress={() => router.replace('/appointments')} />
        <Button label="Back to home" variant="ghost" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  if (!kind || !provider) {
    return (
      <Screen contentStyle={{ gap: 16 }}>
        <ScreenHeader title="Book a visit" subtitle="Choose a provider" close />
        <Text style={styles.pickerIntro}>
          Pick a hospital, clinician or lab test to start a request. You can choose who the visit is for on the next
          screen.
        </Text>

        <View style={{ gap: 9 }}>
          <SectionTitle title="Hospitals & clinics" />
          {hospitals.slice(0, 4).map((item) => (
            <Card
              key={item.id}
              style={styles.pickCard}
              onPress={() => {
                setKind('hospital');
                setProviderId(item.id);
                setDepartment(item.departments[0]);
                setMode('In person');
              }}>
              <IconBadge name="business" color={item.color} background={`${item.color}14`} size={42} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.pickTitle}>{item.name}</Text>
                <Text style={styles.pickBody}>
                  {item.type} • {item.area}, {item.city}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
            </Card>
          ))}
        </View>

        <View style={{ gap: 9 }}>
          <SectionTitle title="Doctors" />
          {doctors.slice(0, 3).map((item) => (
            <Card
              key={item.id}
              style={styles.pickCard}
              onPress={() => {
                setKind('doctor');
                setProviderId(item.id);
                setMode(item.mode === 'in-person' ? 'In person' : 'Virtual');
              }}>
              <Avatar name={item.name} color={item.color} size={40} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.pickTitle}>{item.name}</Text>
                <Text style={styles.pickBody}>
                  {item.specialty} • GHS {item.fee}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
            </Card>
          ))}
        </View>

        <View style={{ gap: 9 }}>
          <SectionTitle title="Lab tests" />
          {labTests.slice(0, 3).map((item) => (
            <Card
              key={`${item.id}-${item.lab}`}
              style={styles.pickCard}
              onPress={() => {
                setKind('lab');
                setProviderId(item.id);
                setMode('In person');
              }}>
              <IconBadge name="flask" color={item.color} background={`${item.color}14`} size={42} />
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.pickTitle}>{item.name}</Text>
                <Text style={styles.pickBody}>
                  {item.lab} • GHS {item.price}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
            </Card>
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen contentStyle={{ gap: 16 }} keyboard>
      <ScreenHeader
        title={kind === 'lab' ? 'Request lab test' : kind === 'doctor' ? 'Book consultation' : 'Request appointment'}
        subtitle="New request"
        close
      />

      <Card style={styles.providerCard}>
        {doctor ? (
          <Avatar name={doctor.name} color={doctor.color} size={44} />
        ) : (
          <IconBadge
            name={kind === 'hospital' ? 'business' : 'flask'}
            color={(hospital ?? lab)?.color ?? colors.primary}
            background={`${(hospital ?? lab)?.color ?? colors.primary}14`}
            size={44}
          />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.providerTitle}>{providerName}</Text>
          <Text style={styles.providerBody}>
            {kind === 'doctor'
              ? `${doctor?.specialty} • ${doctor?.city}`
              : kind === 'lab'
                ? `${lab?.lab} • ${lab?.turnaround} results`
                : `${hospital?.type} • ${hospital?.area}, ${hospital?.city}`}
          </Text>
          <Row gap={5} style={{ marginTop: 2 }}>
            {fee ? <Tag label={`GHS ${fee}`} background={colors.primarySoft} color={colors.primary} icon="card-outline" /> : null}
            {kind === 'lab' && lab?.fasting ? (
              <Tag label="Fasting required" background={colors.goldSoft} color="#8A6317" icon="restaurant-outline" />
            ) : null}
          </Row>
        </View>
        <Pressable onPress={resetProvider} hitSlop={8}>
          <Text style={styles.change}>Change</Text>
        </Pressable>
      </Card>

      <View style={{ gap: 8 }}>
        <SectionTitle title="Who is this for?" />
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {data.members.map((member) => (
            <Chip
              key={member.id}
              label={member.isSelf ? 'You' : member.name.split(' ')[0]}
              active={patientId === member.id}
              onPress={() => setPatientId(member.id)}
              icon={member.isSelf ? 'person' : 'person-outline'}
            />
          ))}
        </Row>
        <Text style={styles.helper}>
          Booking for {patient.isSelf ? 'yourself' : `${patient.name} (${patient.relation.toLowerCase()})`}
        </Text>
      </View>

      {kind === 'hospital' && hospital ? (
        <View style={{ gap: 8 }}>
          <SectionTitle title="Clinic or department" />
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            {hospital.departments.map((item) => (
              <Chip key={item} label={item} active={detail === item} onPress={() => setDepartment(item)} />
            ))}
          </Row>
        </View>
      ) : null}

      {kind === 'doctor' && doctor && doctor.mode === 'both' ? (
        <View style={{ gap: 8 }}>
          <SectionTitle title="Visit type" />
          <Row gap={6}>
            <Chip
              label="Virtual consult"
              icon="videocam"
              active={mode === 'Virtual'}
              onPress={() => setMode('Virtual')}
            />
            <Chip
              label="In person"
              icon="business"
              active={mode === 'In person'}
              onPress={() => setMode('In person')}
            />
          </Row>
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <SectionTitle title="Choose a date" />
        <View style={styles.dayRow}>
          {days.map((day) => {
            const active = date === day.iso;
            return (
              <Pressable
                key={day.iso}
                disabled={day.closed}
                onPress={() => {
                  setDate(day.iso);
                  setTime('');
                }}
                style={[
                  styles.day,
                  active && styles.dayActive,
                  day.closed && styles.dayClosed,
                ]}>
                <Text style={[styles.dayWeek, active && styles.dayTextActive]}>{day.weekday}</Text>
                <Text style={[styles.dayNum, active && styles.dayTextActive]}>{day.day}</Text>
                <Text style={[styles.dayMonth, active && styles.dayTextActive]}>{day.month}</Text>
              </Pressable>
            );
          })}
        </View>
        {selectedDay?.closed ? (
          <Text style={styles.helperWarn}>Clinics are closed on Sundays — pick another day.</Text>
        ) : null}
      </View>

      <View style={{ gap: 8 }}>
        <SectionTitle title="Available times" subtitle={date ? formatDate(date) : 'Select a date first'} />
        <Row gap={7} style={{ flexWrap: 'wrap' }}>
          {timeSlots.map((slot) => (
            <Chip
              key={slot}
              label={slot}
              active={time === slot}
              onPress={() => setTime(slot)}
            />
          ))}
        </Row>
      </View>

      <View style={{ gap: 8 }}>
        <SectionTitle title="Reason for visit" subtitle="Optional, but helps the clinician prepare" />
        <TextInput
          value={reason}
          onChangeText={setReason}
          placeholder={kind === 'lab' ? 'Any symptoms or referral details' : 'Briefly describe the problem'}
          placeholderTextColor={colors.inkFaint}
          multiline
          style={styles.input}
        />
      </View>

      <View style={{ gap: 8 }}>
        <SectionTitle title="How will you pay?" />
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {['NHIS', 'Private insurance', 'Self-pay'].map((option) => (
            <Chip
              key={option}
              label={option}
              active={insurance === option}
              onPress={() => setInsurance(option)}
            />
          ))}
        </Row>
      </View>

      <Card style={{ gap: 9, backgroundColor: colors.surfaceMuted, borderColor: colors.surfaceMuted }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={styles.summaryLabel}>Patient</Text>
          <Text style={styles.summaryValue}>{patient.name}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={styles.summaryLabel}>Visit</Text>
          <Text style={styles.summaryValue} numberOfLines={1}>{detail}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={styles.summaryLabel}>When</Text>
          <Text style={styles.summaryValue}>
            {date ? formatDate(date) : 'Not selected'} {time ? `• ${time}` : ''}
          </Text>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={styles.summaryLabel}>Mode</Text>
          <Text style={styles.summaryValue}>{kind === 'doctor' ? mode : kind === 'lab' ? 'Lab visit' : 'In person'}</Text>
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={styles.summaryLabel}>Fee</Text>
          <Text style={styles.summaryValue}>{fee ? `GHS ${fee}` : 'Billed at facility'}</Text>
        </Row>
      </Card>

      {!canSubmit ? (
        <InlineNote icon="information-circle-outline" tone="warn">
          Select a date and time to enable the request.
        </InlineNote>
      ) : null}

      <Button
        label={kind === 'lab' ? 'Send lab request' : 'Send appointment request'}
        icon="paper-plane"
        size="lg"
        disabled={!canSubmit}
        onPress={submit}
      />
      <Text style={styles.footerNote}>
        Requests are saved on this device for the demo. No payment is taken and no data leaves your phone.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pickerIntro: { fontSize: 12.5, color: colors.inkSoft, lineHeight: 19 },
  pickCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  pickTitle: { fontSize: 12.5, fontWeight: '800', color: colors.ink },
  pickBody: { fontSize: 10.5, color: colors.inkSoft, marginTop: 1 },
  providerCard: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  providerTitle: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  providerBody: { fontSize: 10.5, color: colors.inkSoft },
  change: { fontSize: 11.5, fontWeight: '700', color: colors.primary },
  helper: { fontSize: 10.5, color: colors.inkFaint },
  helperWarn: { fontSize: 10.5, color: '#8A6317', fontWeight: '600' },
  dayRow: { flexDirection: 'row', gap: 6 },
  day: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 1,
  },
  dayActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayClosed: { opacity: 0.4 },
  dayWeek: { fontSize: 9.5, fontWeight: '700', color: colors.inkFaint, textTransform: 'uppercase' },
  dayNum: { fontSize: 16, fontWeight: '800', color: colors.ink },
  dayMonth: { fontSize: 8.5, color: colors.inkFaint },
  dayTextActive: { color: colors.white },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
    minHeight: 88,
    textAlignVertical: 'top',
    fontSize: 13,
    color: colors.ink,
  },
  summaryLabel: { fontSize: 11.5, color: colors.inkSoft },
  summaryValue: { fontSize: 11.5, fontWeight: '700', color: colors.ink, maxWidth: '68%' },
  footerNote: { fontSize: 10, color: colors.inkFaint, textAlign: 'center', lineHeight: 14 },
  successIcon: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 6,
  },
  successTitle: { fontSize: 21, fontWeight: '800', color: colors.ink },
  successBody: { fontSize: 12.5, color: colors.inkSoft },
  refPill: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  refLabel: { fontSize: 9.5, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, color: colors.primary },
  refValue: { fontSize: 12.5, fontWeight: '800', color: colors.primary, letterSpacing: 0.5 },
  summaryTitle: { fontSize: 13, fontWeight: '800', color: colors.ink },
  summaryBody: { fontSize: 11, color: colors.inkSoft, lineHeight: 15.5 },
  divider: { height: 1, backgroundColor: colors.line },
});
