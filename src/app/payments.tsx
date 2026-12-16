import * as WebBrowser from 'expo-web-browser';
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Button, Card, Chip, EmptyState, InlineNote, Loading, Row, Tag } from '@/components/ui';
import { colors } from '@/constants/theme';
import {
  ApiError,
  fetchPayments,
  initializePayment,
  verifyPaymentRemote,
  type Payment,
} from '@/lib/api';

const statusMeta: Record<string, { label: string; bg: string; fg: string }> = {
  pending: { label: 'Pending', bg: colors.goldSoft, fg: '#8A6317' },
  success: { label: 'Paid', bg: colors.primarySoft, fg: colors.primary },
  failed: { label: 'Failed', bg: colors.emergencySoft, fg: colors.emergencyDark },
  abandoned: { label: 'Abandoned', bg: colors.surfaceMuted, fg: colors.inkSoft },
};

const kindLabels: Record<string, string> = {
  consultation: 'Consultation',
  lab: 'Laboratory',
  pharmacy: 'Pharmacy order',
  appointment: 'Appointment',
  general: 'Payment',
};

const cedi = (value: number, currency = 'GHS') =>
  `${currency === 'GHS' ? 'GH₵' : `${currency} `}${value.toFixed(2)}`;

const QUICK_AMOUNTS = [50, 80, 100, 150];

export default function PaymentsScreen() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState(80);
  const [kind, setKind] = useState('consultation');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const result = await fetchPayments();
      const pending = result.payments.filter((payment) => payment.status === 'pending');
      for (const payment of pending.slice(0, 5)) {
        try {
          await verifyPaymentRemote(payment.reference);
        } catch {
          /* provider unreachable — leave pending */
        }
      }
      setPayments(result.payments);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load payments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const pay = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await initializePayment({ amount, kind, description: kindLabels[kind] ?? 'Payment' });
      setNotice('Complete the payment in your browser, then pull to refresh.');
      await WebBrowser.openBrowserAsync(result.authorizationUrl);
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Payments are not available right now. Online payment providers are still being connected.',
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title="Payments" subtitle="Payment history and checkout" />

      {error ? (
        <InlineNote icon="alert-circle-outline" tone="warn">
          {error}
        </InlineNote>
      ) : null}
      {notice ? (
        <InlineNote icon="information-circle-outline" tone="neutral">
          {notice}
        </InlineNote>
      ) : null}

      <Card style={{ gap: 12 }}>
        <Text style={styles.sectionLabel}>Make a payment</Text>
        <Text style={styles.hint}>
          Cards and mobile money via Paystack are being connected. Until the provider account is
          activated, payments will show an honest unavailable message.
        </Text>
        <View style={{ gap: 6 }}>
          <Text style={styles.fieldLabel}>Amount (GH₵)</Text>
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {QUICK_AMOUNTS.map((value) => (
              <Chip key={value} label={`GH₵${value}`} active={amount === value} onPress={() => setAmount(value)} />
            ))}
          </Row>
        </View>
        <View style={{ gap: 6 }}>
          <Text style={styles.fieldLabel}>For</Text>
          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            {Object.entries(kindLabels).map(([key, label]) => (
              <Chip key={key} label={label} active={kind === key} onPress={() => setKind(key)} />
            ))}
          </Row>
        </View>
        <Button
          label={busy ? 'Preparing…' : `Pay GH₵${amount}`}
          icon="card-outline"
          variant="gold"
          disabled={busy}
          onPress={pay}
        />
      </Card>

      <Text style={styles.sectionLabel}>History</Text>
      {payments.length === 0 ? (
        <Card>
          <EmptyState icon="receipt-outline" title="No payments yet" body="Completed payments will appear here with their references." />
        </Card>
      ) : (
        payments.map((payment) => {
          const meta = statusMeta[payment.status] ?? statusMeta.pending;
          return (
            <Card key={payment.id} style={{ gap: 6 }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.payTitle}>{kindLabels[payment.kind] ?? payment.kind}</Text>
                  <Text style={styles.payMeta}>
                    {payment.reference} • {payment.createdAt.slice(0, 10)} • {payment.provider}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 5 }}>
                  <Text style={styles.payAmount}>{cedi(payment.amount, payment.currency)}</Text>
                  <Tag label={meta.label} background={meta.bg} color={meta.fg} />
                </View>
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
  },
  hint: { fontSize: 11, color: colors.inkSoft, lineHeight: 16 },
  payTitle: { fontSize: 13.5, fontWeight: '700', color: colors.ink },
  payMeta: { fontSize: 10.5, color: colors.inkSoft },
  payAmount: { fontSize: 14, fontWeight: '800', color: colors.primary },
});
