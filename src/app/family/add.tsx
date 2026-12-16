import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Button, Card, Chip, InlineNote, Row, SectionTitle } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { useApp } from '@/store/app-store';
import type { FamilyMember, PermissionKey, Permissions } from '@/store/app-store';

const relations = ['Child', 'Elder', 'Adult', 'Caregiver'];

const permissionInfo: { key: PermissionKey; title: string; body: string; icon: 'heart' | 'calendar' | 'medkit' }[] = [
  { key: 'updates', title: 'Health updates', body: 'Receive authorised visit summaries and results', icon: 'heart' },
  { key: 'appointments', title: 'Appointments', body: 'View, book and reschedule visits for this person', icon: 'calendar' },
  { key: 'medications', title: 'Medication', body: 'See reminders and mark doses as taken', icon: 'medkit' },
];

export default function AddMemberScreen() {
  const { addMember } = useApp();
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('Child');
  const [age, setAge] = useState('');
  const [permissions, setPermissions] = useState<Permissions>({
    updates: true,
    appointments: true,
    medications: false,
  });
  const [created, setCreated] = useState<FamilyMember | null>(null);
  const [notice, setNotice] = useState('');

  const submit = () => {
    if (!name.trim()) return;
    const member = addMember({
      name: name.trim(),
      relation,
      age: age ? Number(age) : undefined,
      permissions,
    });
    setCreated(member);
  };

  const shareInvite = async () => {
    if (!created?.inviteCode) return;
    const message = `Join our Family Health Circle on MEDILINK GHANA. Invite code: ${created.inviteCode}`;
    if (Platform.OS === 'web') {
      const clipboard = (
        globalThis as unknown as {
          navigator?: { clipboard?: { writeText: (text: string) => Promise<void> } };
        }
      ).navigator?.clipboard;
      if (clipboard) {
        await clipboard.writeText(message).catch(() => {});
        setNotice('Invite message copied');
        setTimeout(() => setNotice(''), 2400);
        return;
      }
    }
    try {
      await Share.share({ message });
    } catch {
      setNotice('Invite code: ' + created.inviteCode);
      setTimeout(() => setNotice(''), 2400);
    }
  };

  if (created) {
    return (
      <Screen contentStyle={{ gap: 16, paddingTop: 12 }}>
        <ScreenHeader title="Invite created" close />
        <View style={styles.successIcon}>
          <Ionicons name="person-add" size={32} color={colors.white} />
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={styles.successTitle}>{created.name} added to the circle</Text>
          <Text style={styles.successBody}>
            {created.relation} • {Object.values(created.permissions).filter(Boolean).length} permissions granted
          </Text>
        </View>

        <Card style={{ alignItems: 'center', gap: 7 }}>
          <Text style={styles.codeLabel}>Family invite code</Text>
          <Text style={styles.code}>{created.inviteCode}</Text>
          <Text style={styles.codeBody}>
            Share this code with {created.name.split(' ')[0]}. In the full product, access begins only after they accept
            the invite and verify their phone.
          </Text>
          <Button label="Share invite" icon="share-social" size="sm" variant="soft" onPress={shareInvite} full={false} />
        </Card>

        {notice ? <InlineNote icon="checkmark-circle" tone="success">{notice}</InlineNote> : null}

        <Button label="Done" size="lg" onPress={() => router.back()} />
        <Text style={styles.demoNote}>Prototype invite — the member is added to this demo circle immediately.</Text>
      </Screen>
    );
  }

  return (
    <Screen contentStyle={{ gap: 16 }} keyboard>
      <ScreenHeader
        title="Invite family"
        subtitle="Family Health Circle"
        close
        right={
          <Pressable onPress={() => router.push('/family')} hitSlop={6}>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.primary }}>View circle</Text>
          </Pressable>
        }
      />

      <Text style={styles.intro}>
        Add someone you coordinate care with — a child, an older parent or a trusted caregiver. You decide what they can
        see and do.
      </Text>

      <View style={{ gap: 7 }}>
        <Text style={styles.label}>Full name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Adjoa Mensah"
          placeholderTextColor={colors.inkFaint}
          style={styles.input}
          autoCapitalize="words"
        />
      </View>

      <View style={{ gap: 7 }}>
        <Text style={styles.label}>Relationship</Text>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {relations.map((item) => (
            <Chip key={item} label={item} active={relation === item} onPress={() => setRelation(item)} />
          ))}
        </Row>
        <Text style={styles.helper}>
          {relation === 'Child'
            ? 'You manage appointments and medicines; the child sees age-appropriate information.'
            : relation === 'Elder'
              ? 'Coordinate visits and medicines while respecting their consent.'
              : relation === 'Caregiver'
                ? 'A trusted helper with time-limited, visible access.'
                : 'Another adult family member who helps coordinate care.'}
        </Text>
      </View>

      <View style={{ gap: 7 }}>
        <Text style={styles.label}>Age (optional)</Text>
        <TextInput
          value={age}
          onChangeText={(value) => setAge(value.replace(/[^0-9]/g, ''))}
          placeholder="e.g. 8"
          placeholderTextColor={colors.inkFaint}
          keyboardType="number-pad"
          style={styles.input}
        />
      </View>

      <View style={{ gap: 9 }}>
        <SectionTitle title="Access permissions" subtitle="You can change these at any time" />
        <Card style={{ gap: 4 }}>
          {permissionInfo.map((item, index) => (
            <View key={item.key} style={[styles.permissionRow, index > 0 && styles.divider]}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.permissionTitle}>{item.title}</Text>
                <Text style={styles.permissionBody}>{item.body}</Text>
              </View>
              <Switch
                value={permissions[item.key]}
                onValueChange={(value) => setPermissions((current) => ({ ...current, [item.key]: value }))}
                trackColor={{ false: '#D8E1DA', true: colors.mint }}
                thumbColor={permissions[item.key] ? colors.primary : '#FFFFFF'}
              />
            </View>
          ))}
        </Card>
      </View>

      <InlineNote icon="lock-closed-outline">
        Clinical notes are never shared automatically. Only the permissions you select are granted, and every access is
        visible in the circle activity feed.
      </InlineNote>

      <Button label="Create invite" icon="person-add" size="lg" disabled={!name.trim()} onPress={submit} />
      <Text style={styles.demoNote}>Demo: creates a local member with a sample invite code.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 8,
  },
  successTitle: { fontSize: 19, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  successBody: { fontSize: 11.5, color: colors.inkSoft },
  codeLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  code: { fontSize: 26, fontWeight: '900', color: colors.primary, letterSpacing: 2 },
  codeBody: { fontSize: 11, color: colors.inkSoft, textAlign: 'center', lineHeight: 16 },
  demoNote: { fontSize: 10, color: colors.inkFaint, textAlign: 'center' },
  intro: { fontSize: 12.5, color: colors.inkSoft, lineHeight: 19 },
  label: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 13,
    height: 46,
    fontSize: 13.5,
    color: colors.ink,
  },
  helper: { fontSize: 10.5, color: colors.inkSoft, lineHeight: 15 },
  permissionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  permissionTitle: { fontSize: 12.5, fontWeight: '700', color: colors.ink },
  permissionBody: { fontSize: 10, color: colors.inkSoft, lineHeight: 14 },
});
