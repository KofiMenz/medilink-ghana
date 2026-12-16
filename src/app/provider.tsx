import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Button, Card, InlineNote, Loading, Row, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import {
  ApiError,
  fetchProviderMe,
  saveProviderProfile,
  type ProviderMe,
  type ProviderProfile,
} from '@/lib/api';
import { useApp } from '@/store/app-store';

const roleLabels: Record<string, string> = {
  doctor: 'Doctor',
  nurse: 'Nurse',
  hospital: 'Hospital / Clinic',
  pharmacy: 'Pharmacy',
  laboratory: 'Laboratory',
};

function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  multiline?: boolean;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.inkFaint}
        multiline={multiline}
        style={[styles.input, multiline && { height: 84, textAlignVertical: 'top', paddingTop: 12 }]}
      />
    </View>
  );
}

const toText = (value: string | null | undefined) => value ?? '';

export default function ProviderScreen() {
  const { auth, backend } = useApp();
  const [me, setMe] = useState<ProviderMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const [facilityName, setFacilityName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    let active = true;
    fetchProviderMe()
      .then((result) => {
        if (!active) return;
        setMe(result);
        const profile: ProviderProfile | null = result.profile;
        if (profile) {
          setFacilityName(toText(profile.facilityName));
          setSpecialization(toText(profile.specialization));
          setLicenseNumber(toText(profile.licenseNumber));
          setPhone(toText(profile.phone));
          setCity(toText(profile.city));
          setBio(toText(profile.bio));
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Could not load provider profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const role = me?.role ?? auth.user?.role ?? 'patient';
  const status = me?.status ?? auth.user?.status ?? 'active';
  const isProvider = ['doctor', 'nurse', 'hospital', 'pharmacy', 'laboratory'].includes(role);

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const result = await saveProviderProfile({
        facilityName,
        specialization,
        licenseNumber,
        phone,
        city,
        bio,
      });
      setMe((current) => (current ? { ...current, profile: result.profile } : current));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader
        title="Provider dashboard"
        subtitle={roleLabels[role] ?? 'Healthcare provider'}
      />

      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ gap: 3, flex: 1 }}>
            <Text style={styles.cardTitle}>{auth.user?.name ?? 'Provider account'}</Text>
            <Text style={styles.cardSub}>
              {roleLabels[role] ?? role}
              {me?.profile?.facilityName ? ` • ${me.profile.facilityName}` : ''}
            </Text>
          </View>
          <Tag
            label={status === 'active' ? 'Verified' : status === 'pending' ? 'Pending review' : 'Suspended'}
            background={
              status === 'active'
                ? colors.primarySoft
                : status === 'pending'
                  ? colors.goldSoft
                  : colors.emergencySoft
            }
            color={
              status === 'active' ? colors.primary : status === 'pending' ? '#8A6317' : colors.emergencyDark
            }
            icon={status === 'active' ? 'checkmark-circle' : 'time-outline'}
          />
        </Row>
        {status === 'pending' ? (
          <InlineNote icon="hourglass-outline" tone="warn">
            Your provider account is under review by the MEDILINK team. Complete your
            professional profile below — verification is required before you can receive
            patients or dispense prescriptions.
          </InlineNote>
        ) : status === 'suspended' ? (
          <InlineNote icon="ban-outline" tone="warn">
            This account has been suspended. Contact MEDILINK support if you believe this is a mistake.
          </InlineNote>
        ) : (
          <InlineNote icon="shield-checkmark-outline" tone="success">
            Your account is verified{me?.profile?.verifiedAt ? ` since ${me.profile.verifiedAt.slice(0, 10)}` : ''}.
          </InlineNote>
        )}
        {backend === 'offline' ? (
          <InlineNote icon="cloud-offline-outline" tone="warn">
            API unreachable — profile changes will fail until the backend reconnects.
          </InlineNote>
        ) : null}
      </Card>

      {isProvider ? (
        <Card style={{ gap: 12 }}>
          <Text style={styles.sectionLabel}>Professional profile</Text>
          <FormField
            label="Facility / practice name"
            value={facilityName}
            onChangeText={setFacilityName}
            placeholder="e.g. Accra Specialist Clinic"
          />
          <FormField
            label="Specialisation"
            value={specialization}
            onChangeText={setSpecialization}
            placeholder={role === 'hospital' ? 'e.g. General medicine, Maternity' : 'e.g. Cardiology, Paediatrics'}
          />
          <FormField
            label="License / registration number"
            value={licenseNumber}
            onChangeText={setLicenseNumber}
            placeholder="e.g. MDC-2024-00123"
          />
          <FormField label="Practice phone" value={phone} onChangeText={setPhone} placeholder="024 000 0000" />
          <FormField label="City" value={city} onChangeText={setCity} placeholder="e.g. Accra" />
          <FormField
            label="About"
            value={bio}
            onChangeText={setBio}
            placeholder="Brief professional summary shown to patients"
            multiline
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {saved ? (
            <Row gap={6} style={{ alignItems: 'center' }}>
              <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
              <Text style={styles.saved}>Profile saved</Text>
            </Row>
          ) : null}
          <Button
            label={saving ? 'Saving…' : 'Save profile'}
            icon="save-outline"
            disabled={saving}
            onPress={save}
          />
        </Card>
      ) : (
        <Card style={{ gap: 8 }}>
          <Text style={styles.sectionLabel}>Provider tools</Text>
          <InlineNote icon="information-circle-outline">
            Patient accounts manage family health here. Healthcare providers register with a
            provider role to unlock schedules, patient records with consent, prescriptions and
            earnings dashboards in the next release.
          </InlineNote>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.ink },
  cardSub: { fontSize: 12, color: colors.inkSoft },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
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
    fontSize: 14,
    color: colors.ink,
  },
  error: { fontSize: 12, fontWeight: '600', color: colors.emergencyDark },
  saved: { fontSize: 12, fontWeight: '700', color: colors.primary },
});
