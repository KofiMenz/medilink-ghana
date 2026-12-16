import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Avatar, Button, Card, IconBadge, Row, SectionTitle, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { timeAgo } from '@/lib/date';
import { ApiError } from '@/lib/api';
import { memberById, roleLabel, useApp } from '@/store/app-store';

const permissionLabels = {
  updates: 'Health updates',
  appointments: 'Appointments',
  medications: 'Medication',
} as const;

export default function FamilyScreen() {
  const { data, joinCircle } = useApp();
  const [notice, setNotice] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [joinDone, setJoinDone] = useState('');

  const submitJoin = async () => {
    const code = joinCode.trim().toUpperCase();
    if (!code || joinBusy) return;
    setJoinBusy(true);
    setJoinError('');
    setJoinDone('');
    try {
      await joinCircle(code);
      setJoinDone(`Joined circle ${code}`);
      setJoinCode('');
    } catch (error) {
      setJoinError(error instanceof ApiError ? error.message : 'Could not join — check your connection');
    } finally {
      setJoinBusy(false);
    }
  };

  const shareInvite = async () => {
    const message = `Join my Family Health Circle on MEDILINK GHANA. Invite code: ${data.circleCode}`;
    if (Platform.OS === 'web') {
      const clipboard = (
        globalThis as unknown as {
          navigator?: { clipboard?: { writeText: (text: string) => Promise<void> } };
        }
      ).navigator?.clipboard;
      if (clipboard) {
        await clipboard.writeText(message).catch(() => {});
        setNotice('Invite copied to clipboard');
        setTimeout(() => setNotice(''), 2600);
        return;
      }
    }
    try {
      await Share.share({ message });
    } catch {
      setNotice('Invite code: ' + data.circleCode);
      setTimeout(() => setNotice(''), 2600);
    }
  };

  return (
    <Screen contentStyle={{ gap: 18 }}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>Family</Text>
          <Text style={styles.title}>Family Health Circle</Text>
        </View>
        <Pressable
          onPress={() => router.push('/family/add')}
          style={({ pressed }) => [styles.headerButton, pressed && { opacity: 0.7 }]}>
          <Ionicons name="person-add-outline" size={19} color={colors.primary} />
        </Pressable>
      </View>

      <LinearGradient
        colors={['#0A5C43', '#0B6E4F', '#128A63']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <View style={styles.heroGlow} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={styles.heroLabel}>Shared care space</Text>
          <View style={styles.memberCount}>
            <Ionicons name="people" size={12} color={colors.white} />
            <Text style={styles.memberCountText}>{data.members.length}</Text>
          </View>
        </Row>

        <Text style={styles.heroTitle}>Everyone on the same page</Text>
        <Text style={styles.heroBody}>
          Coordinate appointments, medicines and authorised health updates across the family.
        </Text>

        <View style={styles.avatarRow}>
          {data.members.map((member, index) => (
            <View key={member.id} style={{ marginLeft: index === 0 ? 0 : -10 }}>
              <Avatar name={member.name} color={member.color} size={36} ring />
            </View>
          ))}
          <Pressable
            onPress={() => router.push('/family/add')}
            style={({ pressed }) => [styles.addAvatar, pressed && { opacity: 0.7 }]}>
            <Ionicons name="add" size={17} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.inviteBox}>
          <View>
            <Text style={styles.inviteLabel}>Family invite code</Text>
            <Text style={styles.inviteCode}>{data.circleCode}</Text>
          </View>
          <Pressable
            onPress={shareInvite}
            style={({ pressed }) => [styles.shareButton, pressed && { opacity: 0.85 }]}>
            <Ionicons name="share-outline" size={15} color={colors.primaryDark} />
            <Text style={styles.shareText}>Share</Text>
          </Pressable>
        </View>

        {notice ? (
          <View style={styles.notice}>
            <Ionicons name="checkmark-circle" size={13} color={colors.white} />
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        <View style={styles.heroActions}>
          <Pressable
            onPress={() => router.push('/book')}
            style={({ pressed }) => [styles.heroAction, pressed && { opacity: 0.85 }]}>
            <Ionicons name="calendar" size={15} color={colors.white} />
            <Text style={styles.heroActionText}>Book for family</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/family/add')}
            style={({ pressed }) => [styles.heroAction, pressed && { opacity: 0.85 }]}>
            <Ionicons name="person-add" size={15} color={colors.white} />
            <Text style={styles.heroActionText}>Invite</Text>
          </Pressable>
        </View>
      </LinearGradient>

      <Card style={{ gap: 9 }}>
        <Text style={styles.joinTitle}>Have an invite code?</Text>
        <Text style={styles.joinBody}>
          Enter a family invite code to join that circle. This moves your account into their shared care space —
          only do this if the circle is empty or just yours.
        </Text>
        <TextInput
          value={joinCode}
          onChangeText={(text) => setJoinCode(text.toUpperCase())}
          placeholder="MEDI-XXXX"
          placeholderTextColor={colors.inkFaint}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={9}
          style={styles.joinInput}
        />
        {joinError ? <Text style={styles.joinError}>{joinError}</Text> : null}
        {joinDone ? (
          <Row gap={6} style={{ alignItems: 'center' }}>
            <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
            <Text style={styles.joinDone}>{joinDone}</Text>
          </Row>
        ) : null}
        <Button
          label={joinBusy ? 'Joining…' : 'Join circle'}
          icon="enter-outline"
          variant="soft"
          disabled={joinBusy || joinCode.trim().length < 4}
          onPress={submitJoin}
        />
      </Card>

      <View style={{ gap: 10 }}>
        <SectionTitle
          title="Circle members"
          subtitle="Each person controls what is shared"
          actionLabel="Add"
          onAction={() => router.push('/family/add')}
        />
        {data.members.map((member) => {
          const permissions = Object.entries(member.permissions)
            .filter(([, allowed]) => allowed)
            .map(([key]) => permissionLabels[key as keyof typeof permissionLabels]);
          return (
            <Card
              key={member.id}
              style={styles.memberCard}
              onPress={() => router.push(`/family/member/${member.id}` as never)}>
              <Avatar name={member.name} color={member.color} size={46} />
              <View style={{ flex: 1, gap: 3 }}>
                <Row gap={6}>
                  <Text style={styles.memberName} numberOfLines={1}>
                    {member.name}
                  </Text>
                  {member.isSelf ? (
                    <Tag label="You" background={colors.goldSoft} color="#8A6317" />
                  ) : null}
                </Row>
                <Text style={styles.memberRole}>
                  {member.relation} • {roleLabel(member)}
                </Text>
                <Text style={styles.memberPerms} numberOfLines={1}>
                  {permissions.length === 3 ? 'Full authorised access' : permissions.join(' • ')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
            </Card>
          );
        })}
      </View>

      <View style={{ gap: 10 }}>
        <SectionTitle title="Care activity" subtitle="Who did what, and when" />
        <Card style={{ gap: 0, paddingVertical: 4 }}>
          {data.activity.slice(0, 6).map((item, index) => {
            const actor = memberById(data, item.memberId);
            return (
              <View key={item.id} style={[styles.activityRow, index > 0 && styles.activityDivider]}>
                <Avatar name={actor?.name ?? 'Circle'} color={actor?.color ?? colors.inkFaint} size={32} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.activityText}>{item.text}</Text>
                  <Text style={styles.activityMeta}>
                    {actor?.isSelf ? 'You' : actor?.name.split(' ')[0]} • {timeAgo(item.at)}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>
      </View>

      <View style={{ gap: 10 }}>
        <SectionTitle title="Coordinate care" />
        <View style={styles.coordRow}>
          <Pressable
            onPress={() => router.push('/book')}
            style={({ pressed }) => [styles.coordTile, pressed && { opacity: 0.85 }]}>
            <IconBadge name="calendar" />
            <Text style={styles.coordTitle}>Book a visit</Text>
            <Text style={styles.coordBody}>For yourself or a family member</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/reminders')}
            style={({ pressed }) => [styles.coordTile, pressed && { opacity: 0.85 }]}>
            <IconBadge name="alarm" color="#8A6317" background={colors.goldSoft} />
            <Text style={styles.coordTitle}>Medicines</Text>
            <Text style={styles.coordBody}>Family reminder schedule</Text>
          </Pressable>
        </View>
      </View>

      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft, gap: 6 }}>
        <Row gap={7}>
          <Ionicons name="lock-closed" size={14} color={colors.primary} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
            Authorised updates only
          </Text>
        </Row>
        <Text style={{ fontSize: 11.5, color: colors.inkSoft, lineHeight: 16.5 }}>
          Clinical notes stay private unless a member grants access. In this prototype, access settings are stored on
          this device only.
        </Text>
      </Card>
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
  headerButton: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    borderRadius: 24,
    padding: 18,
    overflow: 'hidden',
    gap: 10,
  },
  heroGlow: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(231,175,47,0.2)',
    top: -80,
    right: -50,
  },
  heroLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.7)',
  },
  memberCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  memberCountText: { fontSize: 10.5, fontWeight: '700', color: colors.white },
  heroTitle: { fontSize: 21, fontWeight: '800', color: colors.white, letterSpacing: -0.3 },
  heroBody: { fontSize: 11.5, color: 'rgba(255,255,255,0.78)', lineHeight: 17 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  addAvatar: {
    marginLeft: -8,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#0B6E4F',
  },
  inviteBox: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  inviteLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.66)',
  },
  inviteCode: { fontSize: 15, fontWeight: '800', color: colors.white, letterSpacing: 1.2 },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.gold,
    paddingHorizontal: 12,
  },
  shareText: { fontSize: 11.5, fontWeight: '800', color: colors.primaryDark },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  noticeText: { fontSize: 10.5, color: colors.white, fontWeight: '600' },
  heroActions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  heroAction: {
    flex: 1,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  heroActionText: { fontSize: 11.5, fontWeight: '700', color: colors.white },
  memberCard: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  memberName: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  memberRole: { fontSize: 11, color: colors.inkSoft },
  memberPerms: { fontSize: 10, color: colors.primary, fontWeight: '600' },
  activityRow: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 10 },
  activityDivider: { borderTopWidth: 1, borderTopColor: colors.line },
  activityText: { fontSize: 12, fontWeight: '600', color: colors.ink, lineHeight: 16.5 },
  activityMeta: { fontSize: 10, color: colors.inkFaint },
  coordRow: { flexDirection: 'row', gap: 10 },
  coordTile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    padding: 13,
    gap: 7,
  },
  coordTitle: { fontSize: 12.5, fontWeight: '800', color: colors.ink },
  coordBody: { fontSize: 10.5, color: colors.inkSoft, lineHeight: 14.5 },
  joinTitle: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  joinBody: { fontSize: 11.5, color: colors.inkSoft, lineHeight: 16.5 },
  joinInput: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 13,
    height: 44,
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: 1.5,
  },
  joinError: { fontSize: 11.5, fontWeight: '600', color: colors.emergencyDark },
  joinDone: { fontSize: 11.5, fontWeight: '700', color: colors.primary },
});
