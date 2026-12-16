import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  IconBadge,
  InlineNote,
  Loading,
  Row,
  SearchField,
  SectionTitle,
  Tag,
} from '@/components/ui';
import { colors } from '@/constants/theme';
import {
  ApiError,
  cancelLabOrderRemote,
  createLabOrder,
  fetchLabOrders,
  fetchLabTests,
  type LabOrder,
  type LabTest,
} from '@/lib/api';

const statusTone: Record<string, { label: string; bg: string; fg: string }> = {
  requested: { label: 'Requested', bg: colors.goldSoft, fg: '#8A6317' },
  scheduled: { label: 'Scheduled', bg: colors.blueSoft, fg: colors.blue },
  sample_collected: { label: 'Sample collected', bg: colors.purpleSoft, fg: colors.purple },
  resulted: { label: 'Resulted', bg: colors.primarySoft, fg: colors.primary },
  cancelled: { label: 'Cancelled', bg: colors.surfaceMuted, fg: colors.inkSoft },
};

const cedi = (value: number) => `GH₵${value.toFixed(0)}`;

export default function LabScreen() {
  const [tests, setTests] = useState<LabTest[]>([]);
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const [testResult, orderResult] = await Promise.all([fetchLabTests(), fetchLabOrders()]);
      setTests(testResult.tests);
      setOrders(orderResult.orders);
      setError('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load lab services.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const categories = useMemo(() => {
    const set = new Set(tests.map((test) => test.category));
    return ['All', ...Array.from(set)];
  }, [tests]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tests.filter((test) => {
      if (category !== 'All' && test.category !== category) return false;
      if (!q) return true;
      return test.name.toLowerCase().includes(q) || test.category.toLowerCase().includes(q);
    });
  }, [tests, query, category]);

  const total = useMemo(
    () => tests.filter((test) => selected.has(test.code)).reduce((sum, test) => sum + test.price, 0),
    [tests, selected],
  );

  const toggle = (code: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(code)) next.delete(code);
      else if (next.size < 10) next.add(code);
      return next;
    });
  };

  const submit = async () => {
    if (busy || selected.size === 0) return;
    setBusy(true);
    setError('');
    try {
      await createLabOrder({ testCodes: Array.from(selected) });
      setSelected(new Set());
      setNotice('Lab request sent — the laboratory will confirm your booking.');
      await load();
      setTimeout(() => setNotice(''), 3500);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the request.');
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (id: string) => {
    try {
      await cancelLabOrderRemote(id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not cancel the request.');
    }
  };

  if (loading) return <Loading />;

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader title="Laboratory" subtitle="Book tests and track results" />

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

      <SectionTitle title="My lab requests" subtitle="Status updates from the laboratory" />
      {orders.length === 0 ? (
        <Card>
          <EmptyState
            icon="flask-outline"
            title="No lab requests yet"
            body="Pick tests from the catalogue below and send a request to a partner laboratory."
          />
        </Card>
      ) : (
        orders.map((order) => {
          const tone = statusTone[order.status] ?? statusTone.requested;
          const names = order.testCodes
            .map((code) => tests.find((test) => test.code === code)?.name ?? code)
            .join(', ');
          return (
            <Card key={order.id} style={{ gap: 8 }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.orderTitle}>{names}</Text>
                  <Text style={styles.orderMeta}>
                    {order.patientName}
                    {order.scheduledDate ? ` • ${order.scheduledDate}` : ''}
                  </Text>
                </View>
                <Tag label={tone.label} background={tone.bg} color={tone.fg} />
              </Row>
              <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.orderTotal}>{cedi(order.total)}</Text>
                {order.status !== 'resulted' && order.status !== 'cancelled' ? (
                  <Pressable onPress={() => cancel(order.id)} hitSlop={6}>
                    <Text style={styles.cancelLink}>Cancel</Text>
                  </Pressable>
                ) : null}
              </Row>
              {order.resultRef ? (
                <InlineNote icon="document-text-outline" tone="success">
                  Result reference: {order.resultRef}
                </InlineNote>
              ) : null}
            </Card>
          );
        })
      )}

      <SectionTitle title="Test catalogue" subtitle="Prices in Ghana cedis — confirm at the lab" />
      <SearchField value={query} onChangeText={setQuery} placeholder="Search tests" />
      <Row style={{ flexWrap: 'wrap', gap: 8 }}>
        {categories.map((item) => (
          <Chip
            key={item}
            label={item}
            active={category === item}
            onPress={() => setCategory(item)}
          />
        ))}
      </Row>

      {filtered.map((test) => {
        const active = selected.has(test.code);
        return (
          <Pressable key={test.code} onPress={() => toggle(test.code)}>
            <Card style={[styles.testCard, active && styles.testCardActive]}>
              <Row gap={11}>
                <IconBadge
                  name="flask"
                  color={active ? colors.white : colors.primary}
                  background={active ? 'rgba(255,255,255,0.2)' : colors.primarySoft}
                />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.testName, active && { color: colors.white }]}>{test.name}</Text>
                  <Text style={[styles.testMeta, active && { color: 'rgba(255,255,255,0.75)' }]}>
                    {test.category} • {test.sample} • {test.turnaround}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={[styles.testPrice, active && { color: colors.white }]}>{cedi(test.price)}</Text>
                  <Ionicons
                    name={active ? 'checkmark-circle' : 'add-circle-outline'}
                    size={20}
                    color={active ? colors.white : colors.primary}
                  />
                </View>
              </Row>
            </Card>
          </Pressable>
        );
      })}

      {filtered.length === 0 ? (
        <EmptyState icon="search-outline" title="No tests found" body="Try a different search or category." />
      ) : null}

      {selected.size > 0 ? (
        <Card style={{ gap: 10, backgroundColor: colors.primaryDark, borderColor: colors.primaryDark }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: colors.white, fontWeight: '800', fontSize: 14 }}>
              {selected.size} test{selected.size > 1 ? 's' : ''} selected
            </Text>
            <Text style={{ color: colors.gold, fontWeight: '800', fontSize: 15 }}>{cedi(total)}</Text>
          </Row>
          <Button
            label={busy ? 'Sending…' : 'Request these tests'}
            icon="send"
            variant="gold"
            disabled={busy}
            onPress={submit}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  orderTitle: { fontSize: 13.5, fontWeight: '700', color: colors.ink },
  orderMeta: { fontSize: 11, color: colors.inkSoft },
  orderTotal: { fontSize: 13, fontWeight: '800', color: colors.primary },
  cancelLink: { fontSize: 11.5, fontWeight: '700', color: colors.emergency },
  testCard: { paddingVertical: 12 },
  testCardActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  testName: { fontSize: 13.5, fontWeight: '700', color: colors.ink },
  testMeta: { fontSize: 10.5, color: colors.inkSoft },
  testPrice: { fontSize: 13, fontWeight: '800', color: colors.primary },
});
