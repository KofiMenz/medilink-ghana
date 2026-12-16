import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Card, EmptyState, IconBadge, Loading, Row, Tag } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import { fetchPublicPharmacyStock, type StockItem, type VerifiedPharmacy } from '@/lib/api';

export default function LivePharmacyScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const [pharmacy, setPharmacy] = useState<VerifiedPharmacy | null>(null);
  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    fetchPublicPharmacyStock(String(params.id ?? ''))
      .then((result) => {
        if (!active) return;
        setPharmacy(result.pharmacy);
        setItems(result.items);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load this pharmacy');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [item.name, item.strength ?? '', item.form ?? '', item.category].join(' ').toLowerCase().includes(q),
    );
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, StockItem[]>();
    for (const item of filtered) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <ScreenHeader
        title={pharmacy?.name ?? 'Pharmacy'}
        subtitle={pharmacy ? `Verified pharmacy${pharmacy.city ? ` • ${pharmacy.city}` : ''}` : undefined}
      />

      {loading ? <Loading /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!loading && !error ? (
        <>
          <Card style={{ gap: 8, backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
            <Row gap={7}>
              <Ionicons name="shield-checkmark" size={15} color={colors.primary} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                Verified MediLink pharmacy
              </Text>
            </Row>
            <Text style={{ fontSize: 11.5, color: colors.inkSoft, lineHeight: 16 }}>
              Stock quantities are reported by the pharmacy and may change. Prescription items are only
              dispensed after verification against your prescription.
            </Text>
          </Card>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search this pharmacy's stock…"
            placeholderTextColor={colors.inkFaint}
            style={styles.search}
          />

          {filtered.length === 0 ? (
            <EmptyState
              icon="medical-outline"
              title="Nothing in stock"
              body="This pharmacy hasn't listed matching items right now."
            />
          ) : (
            grouped.map(([category, list]) => (
              <View key={category} style={{ gap: 9 }}>
                <Text style={styles.category}>{category}</Text>
                {list.map((item) => (
                  <Card key={item.medicationId} style={{ gap: 7 }}>
                    <Row gap={11}>
                      <IconBadge name="medical" color={colors.primary} background={colors.primarySoft} size={42} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.itemName} numberOfLines={1}>
                          {item.name}
                          {item.strength ? ` ${item.strength}` : ''}
                        </Text>
                        <Text style={styles.itemMeta} numberOfLines={1}>
                          {[item.form, item.category].filter(Boolean).join(' • ')}
                        </Text>
                        <Row gap={6} style={{ marginTop: 2 }}>
                          <Tag
                            label={item.quantity > 10 ? 'In stock' : `Only ${item.quantity} left`}
                            background={item.quantity > 10 ? colors.primarySoft : colors.goldSoft}
                            color={item.quantity > 10 ? colors.primary : '#8A6317'}
                            icon="cube-outline"
                          />
                        </Row>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 1 }}>
                        <Text style={styles.price}>GHS {item.price ?? '—'}</Text>
                        <Text style={styles.priceLabel}>per unit</Text>
                      </View>
                    </Row>
                  </Card>
                ))}
              </View>
            ))
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: 13,
    height: 42,
    fontSize: 13.5,
    color: colors.ink,
  },
  category: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.inkFaint,
    marginTop: 4,
  },
  itemName: { fontSize: 13.5, fontWeight: '800', color: colors.ink },
  itemMeta: { fontSize: 10.5, color: colors.inkSoft },
  price: { fontSize: 13.5, fontWeight: '800', color: colors.primary },
  priceLabel: { fontSize: 9.5, color: colors.inkFaint },
  error: { fontSize: 12.5, fontWeight: '600', color: colors.emergencyDark },
});
