import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Button, Card, Chip, IconBadge, InlineNote, Row, SectionTitle, Tag, type IconName } from '@/components/ui';
import { colors, radius } from '@/constants/theme';

const plans: {
  id: string;
  name: string;
  price: string;
  cadence: string;
  icon: IconName;
  color: string;
  bg: string;
  badge?: string;
  features: string[];
}[] = [
  {
    id: 'hospital',
    name: 'Hospital Care Plan',
    price: 'GHS 1,200',
    cadence: 'per facility / month',
    icon: 'business',
    color: colors.primary,
    bg: colors.primarySoft,
    features: [
      'Verified directory listing and department pages',
      'Appointment requests routed to your front desk',
      'Doctor profiles and availability display',
      'Monthly request and no-show reports',
    ],
  },
  {
    id: 'pharmacy',
    name: 'Pharmacy Network',
    price: 'GHS 450',
    cadence: 'per pharmacy / month',
    icon: 'storefront',
    color: colors.teal,
    bg: colors.tealSoft,
    features: [
      'Directory listing with NHIS and delivery badges',
      'Prescription refill requests',
      'Chronic medicine reminder referrals',
      'Stock and service updates',
    ],
  },
  {
    id: 'family',
    name: 'Family Premium',
    price: 'GHS 25',
    cadence: 'per family / month',
    icon: 'people',
    color: colors.purple,
    bg: colors.purpleSoft,
    badge: 'Most popular',
    features: [
      'Unlimited Family Health Circle members',
      'Shared records, appointments and medication reports',
      'Priority virtual consultation slots',
      'Caregiver access with audit trail',
    ],
  },
  {
    id: 'institutional',
    name: 'Institutional Contract',
    price: 'Custom',
    cadence: 'annual agreement',
    icon: 'briefcase',
    color: colors.orange,
    bg: colors.orangeSoft,
    features: [
      'Employer, school and insurer health programmes',
      'Screening days and immunisation campaigns',
      'Aggregated, de-identified health reporting',
      'Dedicated account and onboarding support',
    ],
  },
];

const streams: { title: string; body: string; icon: IconName; color: string; bg: string }[] = [
  { title: 'Hospital subscriptions', body: 'Recurring facility plans for listings, appointment routing and analytics.', icon: 'business', color: colors.primary, bg: colors.primarySoft },
  { title: 'Pharmacy partnerships', body: 'Network fees and refill referrals for participating pharmacies.', icon: 'storefront', color: colors.teal, bg: colors.tealSoft },
  { title: 'Premium family accounts', body: 'GHS 25/month for advanced circle coordination and reports.', icon: 'people', color: colors.purple, bg: colors.purpleSoft },
  { title: 'Institutional contracts', body: 'Annual employer, school and insurer programmes.', icon: 'briefcase', color: colors.orange, bg: colors.orangeSoft },
  { title: 'Telemedicine commission', body: 'From 12% of each completed virtual consultation.', icon: 'videocam', color: colors.blue, bg: colors.blueSoft },
];

export default function PartnersScreen() {
  const [org, setOrg] = useState('');
  const [contact, setContact] = useState('');
  const [type, setType] = useState('Hospital');
  const [sent, setSent] = useState(false);

  const types = ['Hospital', 'Pharmacy', 'Employer / insurer', 'Family plan'];

  return (
    <Screen contentStyle={{ gap: 18 }} keyboard>
      <ScreenHeader title="Partner programme" subtitle="For facilities & institutions" />

      <LinearGradient
        colors={['#062E22', '#0B6E4F', '#128A63']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <View style={styles.heroGlow} />
        <Row gap={7}>
          <IconBadge name="pulse" color={colors.primaryDark} background={colors.gold} size={32} iconSize={16} />
          <Text style={styles.heroEyebrow}>MEDILINK for partners</Text>
        </Row>
        <Text style={styles.heroTitle}>Reach families across Ghana</Text>
        <Text style={styles.heroBody}>
          Join the referral and appointment network that helps families find trusted care, and gives facilities a
          predictable digital front door.
        </Text>
        <Row gap={6} style={{ flexWrap: 'wrap', marginTop: 4 }}>
          <Tag label="Hospitals" background="rgba(255,255,255,0.14)" color={colors.white} />
          <Tag label="Pharmacies" background="rgba(255,255,255,0.14)" color={colors.white} />
          <Tag label="Labs" background="rgba(255,255,255,0.14)" color={colors.white} />
          <Tag label="Employers" background="rgba(255,255,255,0.14)" color={colors.white} />
        </Row>
      </LinearGradient>

      <View style={{ gap: 10 }}>
        <SectionTitle title="Partner plans" subtitle="Indicative prototype pricing" />
        {plans.map((plan) => (
          <Card key={plan.id} style={{ gap: 11 }}>
            <Row gap={10}>
              <IconBadge name={plan.icon} color={plan.color} background={plan.bg} size={42} iconSize={19} />
              <View style={{ flex: 1, gap: 1 }}>
                <Row gap={6}>
                  <Text style={styles.planName}>{plan.name}</Text>
                  {plan.badge ? <Tag label={plan.badge} background={colors.goldSoft} color="#8A6317" /> : null}
                </Row>
                <Text style={styles.planPrice}>
                  {plan.price} <Text style={styles.planCadence}>{plan.cadence}</Text>
                </Text>
              </View>
            </Row>
            <View style={{ gap: 6 }}>
              {plan.features.map((feature) => (
                <Row key={feature} gap={7} style={{ alignItems: 'flex-start' }}>
                  <Ionicons name="checkmark-circle" size={14} color={plan.color} style={{ marginTop: 1 }} />
                  <Text style={styles.feature}>{feature}</Text>
                </Row>
              ))}
            </View>
          </Card>
        ))}
      </View>

      <View style={{ gap: 9 }}>
        <SectionTitle title="How MEDILINK earns" subtitle="Five complementary revenue streams" />
        <Card style={{ gap: 10 }}>
          {streams.map((stream, index) => (
            <View key={stream.title} style={[styles.streamRow, index > 0 && styles.divider]}>
              <IconBadge name={stream.icon} color={stream.color} background={stream.bg} size={34} iconSize={16} />
              <View style={{ flex: 1 }}>
                <Text style={styles.streamTitle}>{stream.title}</Text>
                <Text style={styles.streamBody}>{stream.body}</Text>
              </View>
            </View>
          ))}
        </Card>
      </View>

      <View style={{ gap: 10 }}>
        <SectionTitle title="Request a conversation" subtitle="No payment is taken in the prototype" />
        {sent ? (
          <Card style={{ gap: 8, alignItems: 'center', paddingVertical: 22 }}>
            <IconBadge name="checkmark-circle" size={46} iconSize={24} />
            <Text style={styles.sentTitle}>Request noted</Text>
            <Text style={styles.sentBody}>
              Thanks, {org.trim() || 'partner'}. In the full product, our partnerships team would contact you within two
              working days.
            </Text>
            <Button
              label="Send another"
              variant="ghost"
              size="sm"
              full={false}
              onPress={() => {
                setSent(false);
                setOrg('');
                setContact('');
              }}
            />
          </Card>
        ) : (
          <Card style={{ gap: 11 }}>
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Organisation</Text>
              <TextInput
                value={org}
                onChangeText={setOrg}
                placeholder="e.g. Ridge Hospital"
                placeholderTextColor={colors.inkFaint}
                style={styles.input}
              />
            </View>
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Contact person</Text>
              <TextInput
                value={contact}
                onChangeText={setContact}
                placeholder="Name and phone or email"
                placeholderTextColor={colors.inkFaint}
                style={styles.input}
              />
            </View>
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Partner type</Text>
              <Row gap={6} style={{ flexWrap: 'wrap' }}>
                {types.map((item) => (
                  <Chip key={item} label={item} active={type === item} onPress={() => setType(item)} />
                ))}
              </Row>
            </View>
            <Button
              label="Request a call"
              icon="call"
              disabled={!org.trim() || !contact.trim()}
              onPress={() => setSent(true)}
            />
          </Card>
        )}
      </View>

      <InlineNote icon="document-text-outline">
        Pricing and revenue shares are illustrative for this concept prototype and would be finalised in partner
        agreements.
      </InlineNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.lg, padding: 17, gap: 7, overflow: 'hidden' },
  heroGlow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(231,175,47,0.16)',
    right: -50,
    top: -60,
  },
  heroEyebrow: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.gold,
  },
  heroTitle: { fontSize: 24, fontWeight: '800', color: colors.white, letterSpacing: -0.5, marginTop: 4 },
  heroBody: { fontSize: 11.5, color: 'rgba(255,255,255,0.8)', lineHeight: 17 },
  planName: { fontSize: 14, fontWeight: '800', color: colors.ink, flexShrink: 1 },
  planPrice: { fontSize: 13, fontWeight: '800', color: colors.primary },
  planCadence: { fontSize: 9.5, fontWeight: '500', color: colors.inkFaint },
  feature: { flex: 1, fontSize: 11, color: colors.inkSoft, lineHeight: 16 },
  streamRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  streamTitle: { fontSize: 12, fontWeight: '700', color: colors.ink },
  streamBody: { fontSize: 10, color: colors.inkSoft, lineHeight: 14, marginTop: 1 },
  label: {
    fontSize: 10,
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
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
    color: colors.ink,
  },
  sentTitle: { fontSize: 17, fontWeight: '800', color: colors.ink },
  sentBody: { fontSize: 11.5, color: colors.inkSoft, textAlign: 'center', lineHeight: 17, paddingHorizontal: 8 },
});
