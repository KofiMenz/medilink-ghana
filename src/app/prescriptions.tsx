import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  InlineNote,
  Loading,
  Row,
  SectionTitle,
  Tag,
} from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import {
  ApiError,
  createPharmacyOrder,
  createPrescription,
  fetchPharmacyOrders,
  fetchPrescriptions,
  type PharmacyOrder,
  type Prescription,
} from '@/lib/api';
import { useApp } from '@/store/app-store';

const rxTone: Record<string, { label: string; bg: string; fg: string }> = {
  active: { label: 'Active', bg: colors.primarySoft, fg: colors.primary },
  dispensed: { label: 'Dispensed', bg: colors.blueSoft, fg: colors.blue },
  cancelled: { label: 'Cancelled', bg: colors.surfaceMuted, fg: colors.inkSoft },
};

const orderTone: Record<string, { label: string; bg: string; fg: string }> = {
  pending: { label: 'Awaiting pharmacy', bg: colors.goldSoft, fg: '#8A6317' },
  confirmed: { label: 'Confirmed', bg: colors.blueSoft, fg: colors.blue },
  preparing: { label: 'Preparing', bg: colors.purpleSoft, fg: colors.purple },
  ready: { label: 'Ready', bg: colors.primarySoft, fg: colors.primary },
  delivered: { label: 'Delivered', bg: colors.primarySoft, fg: colors.primary },
  cancelled: { label: 'Cancelled', bg: colors.surfaceMuted, fg: colors.inkSoft },
};

function parseRxLines(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [medicine, dose, frequency, duration] = line.split('|').map((part) => part.trim());
      return { medicine, dose: dose || null, frequency: frequency || null, duration: duration || null };
    })
    .filter((item) => item.medicine);
}

export default function PrescriptionsScreen() {
  const { auth } = useApp();
  const role = auth.user?.role ?? 'patient';
  const canPrescribe = ['doctor', 'hospital'].includes(role) && auth.user?.status === 'active';

  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [orders, setOrders] = useState<PharmacyOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [showRxForm, setShowRxForm] = useState(false);
  const [rxPhone, setRxPhone] = useState('');
  const [rxName, setRxName] = useState('');
  const [rxItems, setRxItems] = useState('');
  const [rxNotes, setRxNotes] = useState('');

  const [orderingRx, setOrderingRx] = useState<string | null>(null);
  const [fulfilment, setFulfilment] = useState<'pickup' | 'delivery'>('pickup');
  const [address, setAddress] = useState('');

  const load = useCallback(async () => {
    try {
      const [rxResult, orderResult] = await Promise.all([fetchPrescriptions(), fetchPharmacyOrders()]);
      setPrescriptions(rxResult.prescriptions);
      setOrders(orderResult.orders);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load prescriptions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(''), 3500);
  };

  const submitPrescription = async () => {
    if (busy) return;
    const items = parseRxLines(rxItems);
    if (!rxPhone.trim() || items.length === 0) {
      setError('Enter the patient phone number and at least one medicine line.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await createPrescription({
        patientPhone: rxPhone.trim(),
        patientName: rxName.trim() || undefined,
        items,
        notes: rxNotes.trim() || undefined,
      });
      setShowRxForm(false);
      setRxPhone('');
      setRxName('');
      setRxItems('');
      setRxNotes('');
      flash('Prescription issued to the patient');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not issue prescription.');
    } finally {
      setBusy(false);
    }
  };

  const submitOrder = async (prescriptionId: string) => {
    if (busy) return;
    if (fulfilment === 'delivery' && !address.trim()) {
      setError('Enter a delivery address.');
      return;
    }
    const rx = prescriptions.find((item) => item.id === prescriptionId);
    if (!rx) return;
    setBusy(true);
    setError('');
    try {
      await createPharmacyOrder({
        prescriptionId,
        items: rx.items.map((item) => ({ name: item.medicine, qty: 1 })),
        fulfilment,
        address: fulfilment === 'delivery' ? address.trim() : undefined,
      });
      setOrderingRx(null);
      setAddress('');
      flash('Order sent to partner pharmacies');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the order.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title="Prescriptions" subtitle="Digital prescriptions and pharmacy orders" />

      {error ? (
        <InlineNote icon="alert-circle-outline" tone="warn">
          {error}
        </InlineNote>
      ) : null}
      {notice ? (
        <InlineNote icon="checkmark-circle-outline" tone="success">
          {notice}
        </InlineNote>
      ) : null}

      {canPrescribe ? (
        <Card style={{ gap: 10 }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.sectionLabel}>Issue a prescription</Text>
            <Pressable onPress={() => setShowRxForm((value) => !value)} hitSlop={6}>
              <Text style={styles.link}>{showRxForm ? 'Close' : 'New'}</Text>
            </Pressable>
          </Row>
          {showRxForm ? (
            <View style={{ gap: 10 }}>
              <View style={styles.fieldRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Patient phone</Text>
                  <TextInput
                    value={rxPhone}
                    onChangeText={setRxPhone}
                    placeholder="024 000 0000"
                    keyboardType="phone-pad"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Patient name (optional)</Text>
                  <TextInput
                    value={rxName}
                    onChangeText={setRxName}
                    placeholder="Full name"
                    style={styles.input}
                  />
                </View>
              </View>
              <View style={{ gap: 4 }}>
                <Text style={styles.fieldLabel}>Medicines — one per line: Medicine | Dose | Frequency | Duration</Text>
                <TextInput
                  value={rxItems}
                  onChangeText={setRxItems}
                  placeholder={'Amoxicillin 500mg | 1 capsule | 3 times daily | 7 days\nParacetamol 500mg | 1 tablet | When needed'}
                  multiline
                  style={[styles.input, { height: 96, textAlignVertical: 'top', paddingTop: 10 }]}
                />
              </View>
              <TextInput
                value={rxNotes}
                onChangeText={setRxNotes}
                placeholder="Notes for the patient or pharmacy (optional)"
                style={styles.input}
              />
              <Button label={busy ? 'Issuing…' : 'Issue prescription'} icon="medkit" disabled={busy} onPress={submitPrescription} />
            </View>
          ) : null}
        </Card>
      ) : null}

      <SectionTitle title="Prescriptions" />
      {prescriptions.length === 0 ? (
        <Card>
          <EmptyState icon="medical-outline" title="No prescriptions" body="Prescriptions issued to your MEDILINK account will appear here." />
        </Card>
      ) : (
        prescriptions.map((rx) => {
          const tone = rxTone[rx.status] ?? rxTone.active;
          const ordered = orders.some((order) => order.prescriptionId === rx.id && order.status !== 'cancelled');
          return (
            <Card key={rx.id} style={{ gap: 9 }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.rxDoctor}>Dr. {rx.prescriberName.replace(/^Dr\.?\s*/i, '')}</Text>
                  <Text style={styles.rxMeta}>
                    {rx.patientName} • {rx.createdAt.slice(0, 10)}
                  </Text>
                </View>
                <Tag label={tone.label} background={tone.bg} color={tone.fg} />
              </Row>
              <View style={{ gap: 5 }}>
                {rx.items.map((item, index) => (
                  <Row key={index} gap={8} style={{ alignItems: 'flex-start' }}>
                    <Ionicons name="ellipse" size={6} color={colors.primary} style={{ marginTop: 6 }} />
                    <Text style={styles.rxItem}>
                      <Text style={{ fontWeight: '700' }}>{item.medicine}</Text>
                      {item.dose ? ` — ${item.dose}` : ''}
                      {item.frequency ? `, ${item.frequency}` : ''}
                      {item.duration ? `, for ${item.duration}` : ''}
                    </Text>
                  </Row>
                ))}
              </View>
              {rx.notes ? <Text style={styles.rxNotes}>{rx.notes}</Text> : null}
              {orderingRx === rx.id ? (
                <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 }}>
                  <Text style={styles.fieldLabel}>Fulfilment</Text>
                  <Row gap={8}>
                    <Chip label="Pharmacy pickup" active={fulfilment === 'pickup'} onPress={() => setFulfilment('pickup')} icon="storefront-outline" />
                    <Chip label="Home delivery" active={fulfilment === 'delivery'} onPress={() => setFulfilment('delivery')} icon="bicycle-outline" />
                  </Row>
                  {fulfilment === 'delivery' ? (
                    <TextInput
                      value={address}
                      onChangeText={setAddress}
                      placeholder="Delivery address"
                      style={styles.input}
                    />
                  ) : null}
                  <Row gap={8}>
                    <View style={{ flex: 1 }}>
                      <Button label="Send order" size="sm" disabled={busy} onPress={() => submitOrder(rx.id)} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button label="Back" size="sm" variant="ghost" onPress={() => setOrderingRx(null)} />
                    </View>
                  </Row>
                </View>
              ) : rx.status === 'active' && !canPrescribe ? (
                ordered ? (
                  <InlineNote icon="time-outline" tone="neutral">
                    This prescription has already been sent to a pharmacy.
                  </InlineNote>
                ) : (
                  <Button
                    label="Order from a pharmacy"
                    icon="cart-outline"
                    variant="soft"
                    size="sm"
                    onPress={() => setOrderingRx(rx.id)}
                  />
                )
              ) : null}
            </Card>
          );
        })
      )}

      <SectionTitle title="Pharmacy orders" subtitle="Track fulfilment by partner pharmacies" />
      {orders.length === 0 ? (
        <Card>
          <EmptyState icon="cart-outline" title="No pharmacy orders" body="Orders placed against your prescriptions will appear here." />
        </Card>
      ) : (
        orders.map((order) => {
          const tone = orderTone[order.status] ?? orderTone.pending;
          return (
            <Card key={order.id} style={{ gap: 7 }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.rxDoctor}>
                    {order.items.map((item) => `${item.name}${item.qty > 1 ? ` ×${item.qty}` : ''}`).join(', ')}
                  </Text>
                  <Text style={styles.rxMeta}>
                    {order.fulfilment === 'delivery' ? 'Home delivery' : 'Pharmacy pickup'}
                    {order.pharmacyName ? ` • ${order.pharmacyName}` : ''}
                    {order.address ? ` • ${order.address}` : ''}
                  </Text>
                </View>
                <Tag label={tone.label} background={tone.bg} color={tone.fg} />
              </Row>
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.inkFaint,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: colors.inkFaint,
    marginBottom: 4,
  },
  fieldRow: { flexDirection: 'row', gap: 10 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13.5,
    color: colors.ink,
  },
  link: { fontSize: 12.5, fontWeight: '700', color: colors.primary },
  rxDoctor: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  rxMeta: { fontSize: 11, color: colors.inkSoft },
  rxItem: { fontSize: 12.5, color: colors.ink, flex: 1 },
  rxNotes: { fontSize: 11.5, color: colors.inkSoft, fontStyle: 'italic' },
});
