import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand-mark';
import { Avatar, Button, Card, IconBadge, type IconName } from '@/components/ui';
import { colors, shadow } from '@/constants/theme';
import { articles } from '@/data/learn';
import { fetchNotifications } from '@/lib/api';
import { formatDate, greeting, greetingEnglish, monthShort, dayNum, today } from '@/lib/date';
import { memberById, useApp } from '@/store/app-store';

const quickActions: {
  label: string;
  icon: IconName;
  color: string;
  bg: string;
  href: string;
}[] = [
  { label: 'Find hospital', icon: 'business', color: colors.primary, bg: colors.primarySoft, href: '/care' },
  { label: 'Book visit', icon: 'calendar', color: colors.blue, bg: colors.blueSoft, href: '/book' },
  { label: 'Consult doctor', icon: 'videocam', color: colors.purple, bg: colors.purpleSoft, href: '/care?tab=doctors' },
  { label: 'Lab tests', icon: 'flask', color: colors.orange, bg: colors.orangeSoft, href: '/care?tab=labs' },
  { label: 'Pharmacies', icon: 'storefront', color: colors.teal, bg: colors.tealSoft, href: '/care?tab=pharmacies' },
  { label: 'Reminders', icon: 'alarm', color: '#8A6317', bg: colors.goldSoft, href: '/reminders' },
  { label: 'Health records', icon: 'folder-open', color: colors.blue, bg: colors.blueSoft, href: '/records' },
  { label: 'Family circle', icon: 'people', color: colors.primary, bg: colors.primarySoft, href: '/family' },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { data, self, markTaken } = useApp();
  const [unread, setUnread] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      fetchNotifications(true)
        .then((result) => {
          if (active) setUnread(result.unread);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  const upcoming = data.appointments
    .filter((appointment) => appointment.status === 'confirmed' || appointment.status === 'requested')
    .filter((appointment) => appointment.date >= today())
    .sort((a, b) => a.date.localeCompare(b.date));
  const next = upcoming[0];
  const nextPatient = next ? memberById(data, next.patientId) : undefined;

  const dueReminder = data.reminders.find(
    (reminder) => reminder.active && !reminder.taken.includes(today()),
  );
  const duePatient = dueReminder ? memberById(data, dueReminder.patientId) : undefined;
  const dueCount = data.reminders.filter(
    (reminder) => reminder.active && !reminder.taken.includes(today()),
  ).length;
  const circle = data.members.slice(0, 4);
  const learnPreview = articles.filter((article) =>
    ['malaria-fever', 'first-aid-bleeding', 'antenatal-first-visit'].includes(article.id),
  );

  const openEmergency = () => router.push('/emergency');

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#0A5C43', '#0B6E4F', '#128A63']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 10 }]}>
        <View style={styles.heroGlow} />
        <View style={styles.heroRow}>
          <BrandMark light />
          <View style={styles.heroActions}>
            <Pressable
              onPress={() => router.push('/notifications')}
              style={({ pressed }) => [styles.heroIconButton, pressed && { opacity: 0.7 }]}>
              <Ionicons name="notifications-outline" size={19} color={colors.white} />
              {unread > 0 ? <View style={styles.notificationDot} /> : null}
            </Pressable>
            <Pressable onPress={() => router.push('/profile')} hitSlop={4}>
              <Avatar name={self.name} color={colors.gold} size={36} ring />
            </Pressable>
          </View>
        </View>

        <View style={{ marginTop: 22, gap: 4 }}>
          <Text style={styles.greeting}>
            {greeting()}, {self.name.split(' ')[0]}
          </Text>
          <Text style={styles.greetingSub}>
            {greetingEnglish()} • Your family’s health, in one place
          </Text>
        </View>

        <Pressable
          onPress={() => router.push('/family')}
          style={({ pressed }) => [styles.circlePill, pressed && { opacity: 0.88 }]}>
          <View style={styles.avatarStack}>
            {circle.map((member, index) => (
              <View key={member.id} style={{ marginLeft: index === 0 ? 0 : -9 }}>
                <Avatar name={member.name} color={member.color} size={26} ring />
              </View>
            ))}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.circleTitle}>{data.members.length} people in your Family Circle</Text>
            <Text style={styles.circleSub}>Authorised updates • shared care</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.8)" />
        </Pressable>
      </LinearGradient>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}>
        <Card style={styles.quickCard}>
          {[quickActions.slice(0, 4), quickActions.slice(4, 8)].map((row, rowIndex) => (
            <View key={rowIndex} style={[styles.quickRow, rowIndex === 0 && { marginBottom: 16 }]}>
              {row.map((action) => (
                <Pressable
                  key={action.label}
                  onPress={() => router.push(action.href as never)}
                  style={({ pressed }) => [styles.quickItem, pressed && { opacity: 0.7 }]}>
                  <View style={[styles.quickIcon, { backgroundColor: action.bg }]}>
                    <Ionicons name={action.icon} size={21} color={action.color} />
                  </View>
                  <Text style={styles.quickLabel}>{action.label}</Text>
                </Pressable>
              ))}
            </View>
          ))}
        </Card>

        <View style={styles.emergency}>
          <View style={styles.emergencyTop}>
            <View style={styles.emergencyIcon}>
              <Ionicons name="call" size={19} color={colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.emergencyTitle}>Emergency? Help is one tap away</Text>
              <Text style={styles.emergencySub}>112 national • 193 ambulance • 24/7</Text>
            </View>
          </View>
          <View style={styles.emergencyButtons}>
            <Pressable
              onPress={() => Linking.openURL('tel:112')}
              style={({ pressed }) => [styles.emergencyCall, pressed && { opacity: 0.85 }]}>
              <Ionicons name="call" size={15} color={colors.white} />
              <Text style={styles.emergencyCallText}>Call 112</Text>
            </Pressable>
            <Pressable
              onPress={openEmergency}
              style={({ pressed }) => [styles.emergencyHub, pressed && { opacity: 0.85 }]}>
              <Text style={styles.emergencyHubText}>Emergency hub</Text>
              <Ionicons name="arrow-forward" size={14} color={colors.emergencyDark} />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Next up</Text>
            <Pressable onPress={() => router.push('/appointments')} hitSlop={6}>
              <Text style={styles.sectionAction}>All appointments</Text>
            </Pressable>
          </View>

          {next ? (
            <Card style={styles.appointmentCard} onPress={() => router.push('/appointments')}>
              <View style={styles.dateBlock}>
                <Text style={styles.dateDay}>{dayNum(next.date)}</Text>
                <Text style={styles.dateMonth}>{monthShort(next.date).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <View style={styles.appointmentTopRow}>
                  <Text style={styles.appointmentDetail} numberOfLines={1}>
                    {next.detail}
                  </Text>
                  <View
                    style={[
                      styles.statusTag,
                      next.status === 'confirmed' ? styles.statusConfirmed : styles.statusRequested,
                    ]}>
                    <Text
                      style={[
                        styles.statusText,
                        { color: next.status === 'confirmed' ? colors.primary : '#8A6317' },
                      ]}>
                      {next.status === 'confirmed' ? 'Confirmed' : 'Requested'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.appointmentProvider} numberOfLines={1}>
                  {next.providerName}
                </Text>
                <View style={styles.metaRow}>
                  <Ionicons name="time-outline" size={13} color={colors.inkSoft} />
                  <Text style={styles.metaText}>
                    {formatDate(next.date)} • {next.time}
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <Ionicons
                    name={next.mode === 'Virtual' ? 'videocam-outline' : 'location-outline'}
                    size={13}
                    color={colors.inkSoft}
                  />
                  <Text style={styles.metaText}>
                    {next.mode === 'Virtual' ? 'Virtual consultation' : next.location}
                  </Text>
                </View>
                {nextPatient ? (
                  <View style={styles.forPill}>
                    <Avatar name={nextPatient.name} color={nextPatient.color} size={18} />
                    <Text style={styles.forText}>For {nextPatient.name.split(' ')[0]}</Text>
                  </View>
                ) : null}
              </View>
            </Card>
          ) : (
            <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
              <IconBadge name="calendar-outline" />
              <Text style={{ fontWeight: '700', color: colors.ink }}>No upcoming visits</Text>
              <Text style={{ fontSize: 12.5, color: colors.inkSoft, textAlign: 'center' }}>
                Request an appointment at a hospital, clinic or virtually.
              </Text>
              <Button label="Book a visit" size="sm" icon="add" onPress={() => router.push('/book')} full={false} />
            </Card>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Medication</Text>
            <Pressable onPress={() => router.push('/reminders')} hitSlop={6}>
              <Text style={styles.sectionAction}>
                {dueCount > 0 ? `${dueCount} due today` : 'All reminders'}
              </Text>
            </Pressable>
          </View>

          {dueReminder ? (
            <Card style={styles.medCard}>
              <IconBadge name="medkit" color="#8A6317" background={colors.goldSoft} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.medName}>
                  {dueReminder.medicine} <Text style={styles.medDose}>{dueReminder.dose}</Text>
                </Text>
                <Text style={styles.medMeta}>
                  {duePatient?.name.split(' ')[0]} • {dueReminder.times[0]} • {dueReminder.instruction}
                </Text>
              </View>
              <Button
                label="Taken"
                icon="checkmark"
                size="sm"
                variant="soft"
                full={false}
                onPress={() => markTaken(dueReminder.id)}
              />
            </Card>
          ) : (
            <Card style={styles.medCard}>
              <IconBadge name="checkmark-circle" background={colors.primarySoft} />
              <View style={{ flex: 1 }}>
                <Text style={styles.medName}>All doses taken today</Text>
                <Text style={styles.medMeta}>Your family circle is up to date.</Text>
              </View>
            </Card>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Family Health Circle</Text>
            <Pressable onPress={() => router.push('/family')} hitSlop={6}>
              <Text style={styles.sectionAction}>Manage</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingRight: 18 }}>
            {data.members.map((member) => {
              const memberNext = data.appointments.find(
                (appointment) =>
                  appointment.patientId === member.id &&
                  (appointment.status === 'confirmed' || appointment.status === 'requested') &&
                  appointment.date >= today(),
              );
              return (
                <Pressable
                  key={member.id}
                  onPress={() => router.push(`/family/member/${member.id}` as never)}
                  style={({ pressed }) => pressed && { opacity: 0.85 }}>
                  <Card style={styles.memberCard}>
                    <Avatar name={member.name} color={member.color} size={42} />
                    <Text style={styles.memberName} numberOfLines={1}>
                      {member.isSelf ? 'You' : member.name.split(' ')[0]}
                    </Text>
                    <Text style={styles.memberRelation} numberOfLines={1}>
                      {member.relation}
                    </Text>
                    <View style={styles.memberNext}>
                      <Ionicons
                        name={memberNext ? 'calendar' : 'checkmark-circle'}
                        size={11}
                        color={memberNext ? colors.primary : colors.inkFaint}
                      />
                      <Text style={styles.memberNextText} numberOfLines={1}>
                        {memberNext ? formatDate(memberNext.date) : 'No visits'}
                      </Text>
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Learn in your language</Text>
            <Pressable onPress={() => router.push('/learn')} hitSlop={6}>
              <Text style={styles.sectionAction}>Open Learn</Text>
            </Pressable>
          </View>
          <View style={{ gap: 10 }}>
            {learnPreview.map((article) => (
              <Pressable
                key={article.id}
                onPress={() => router.push(`/article/${article.id}` as never)}
                style={({ pressed }) => pressed && { opacity: 0.9 }}>
                <Card style={styles.learnCard}>
                  <IconBadge
                    name={article.icon}
                    color={article.color}
                    background={article.background}
                    size={46}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.learnCategory}>{article.category}</Text>
                    <Text style={styles.learnTitle} numberOfLines={2}>
                      {article.title}
                    </Text>
                    <Text style={styles.learnMeta}>{article.minutes} min read</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
                </Card>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.demoNote}>
          <Ionicons name="shield-checkmark-outline" size={14} color={colors.inkFaint} />
          <Text style={styles.demoText}>
            Prototype demo • Sample data only, no real patient records stored
          </Text>
        </View>

        <View style={{ height: 18 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 44,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: 'rgba(231,175,47,0.22)',
    top: -90,
    right: -60,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroIconButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gold,
  },
  greeting: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.5,
  },
  greetingSub: {
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.76)',
    fontWeight: '500',
  },
  circlePill: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  avatarStack: { flexDirection: 'row', alignItems: 'center' },
  circleTitle: { fontSize: 12, fontWeight: '700', color: colors.white },
  circleSub: { fontSize: 10, color: 'rgba(255,255,255,0.68)', marginTop: 1 },
  body: { flex: 1, marginTop: -26 },
  bodyContent: { paddingHorizontal: 18, gap: 22 },
  quickCard: {
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: 22,
    ...shadow,
  },
  quickRow: { flexDirection: 'row' },
  quickItem: { flex: 1, alignItems: 'center', gap: 7 },
  quickIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: colors.ink,
    textAlign: 'center',
  },
  emergency: {
    backgroundColor: colors.emergencySoft,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F3D6D1',
    padding: 14,
    gap: 12,
  },
  emergencyTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  emergencyIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.emergency,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyTitle: { fontSize: 13.5, fontWeight: '800', color: colors.emergencyDark },
  emergencySub: { fontSize: 10.5, color: '#9A5A50', marginTop: 2, fontWeight: '500' },
  emergencyButtons: { flexDirection: 'row', gap: 8 },
  emergencyCall: {
    flex: 1,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.emergency,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emergencyCallText: { color: colors.white, fontSize: 12.5, fontWeight: '700' },
  emergencyHub: {
    flex: 1,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#EDC8C2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  emergencyHubText: { color: colors.emergencyDark, fontSize: 12.5, fontWeight: '700' },
  section: { gap: 11 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  sectionAction: { fontSize: 12.5, fontWeight: '700', color: colors.primary },
  appointmentCard: { flexDirection: 'row', gap: 13, alignItems: 'flex-start' },
  dateBlock: {
    width: 52,
    height: 56,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDay: { fontSize: 19, fontWeight: '800', color: colors.primary, lineHeight: 21 },
  dateMonth: { fontSize: 9, fontWeight: '800', color: colors.primary, letterSpacing: 1 },
  appointmentTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  appointmentDetail: { flex: 1, fontSize: 14.5, fontWeight: '800', color: colors.ink },
  statusTag: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 },
  statusConfirmed: { backgroundColor: colors.primarySoft },
  statusRequested: { backgroundColor: colors.goldSoft },
  statusText: { fontSize: 9.5, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
  appointmentProvider: { fontSize: 12.5, color: colors.inkSoft, fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
  metaText: { fontSize: 11.5, color: colors.inkSoft },
  forPill: {
    marginTop: 6,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 99,
  },
  forText: { fontSize: 10.5, fontWeight: '600', color: colors.inkSoft },
  medCard: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  medName: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  medDose: { fontSize: 11.5, fontWeight: '500', color: colors.inkSoft },
  medMeta: { fontSize: 11, color: colors.inkSoft, lineHeight: 15, marginTop: 1 },
  memberCard: {
    width: 122,
    padding: 12,
    alignItems: 'flex-start',
    gap: 4,
    borderRadius: 16,
  },
  memberName: { fontSize: 12.5, fontWeight: '800', color: colors.ink, marginTop: 3 },
  memberRelation: { fontSize: 10.5, color: colors.inkSoft },
  memberNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  memberNextText: { fontSize: 9.5, color: colors.inkSoft, fontWeight: '600' },
  learnCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  learnCategory: {
    fontSize: 9.5,
    fontWeight: '800',
    color: colors.inkFaint,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  learnTitle: { fontSize: 13.5, fontWeight: '700', color: colors.ink, lineHeight: 18 },
  learnMeta: { fontSize: 10.5, color: colors.inkSoft },
  demoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  demoText: { fontSize: 10, color: colors.inkFaint, fontWeight: '500' },
});
