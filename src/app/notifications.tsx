import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ScreenHeader } from '@/components/screen-header';
import { Button, Card, InlineNote, Loading, Row } from '@/components/ui';
import { colors, radius } from '@/constants/theme';
import {
  ApiError,
  fetchNotifications,
  markNotificationsReadRemote,
  type AppNotification,
} from '@/lib/api';

const KIND_META: Record<string, { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }> = {
  consultation: { icon: 'calendar', color: colors.primary, bg: colors.primarySoft },
  lab: { icon: 'flask', color: colors.purple, bg: colors.purpleSoft },
  pharmacy: { icon: 'medical', color: '#8A6317', bg: colors.goldSoft },
  prescription: { icon: 'document-text', color: colors.blue, bg: colors.blueSoft },
  payment: { icon: 'card', color: colors.blue, bg: colors.blueSoft },
};

function timeAgo(iso: string, now: number) {
  const then = new Date(iso).getTime();
  const mins = Math.max(0, Math.floor((now - then) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function NotificationsScreen() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unread, setUnread] = useState(0);
  const [now, setNow] = useState(0);

  useEffect(() => {
    let active = true;
    fetchNotifications()
      .then((result) => {
        if (!active) return;
        setItems(result.notifications);
        setUnread(result.unread);
        setNow(Date.now());
        setError('');
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Could not load notifications');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const open = async (item: AppNotification) => {
    if (!item.read) {
      setItems((list) => list.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
      setUnread((count) => Math.max(0, count - 1));
      markNotificationsReadRemote(item.id).catch(() => {});
    }
    if (item.link) router.push(item.link as never);
  };

  const markAll = async () => {
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    setUnread(0);
    markNotificationsReadRemote().catch(() => {});
  };

  return (
    <Screen contentStyle={{ gap: 14 }}>
      <ScreenHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} unread` : 'You’re all caught up'}
        right={
          unread > 0 ? (
            <Button label="Mark all read" variant="ghost" size="sm" full={false} onPress={() => void markAll()} />
          ) : undefined
        }
      />

      {loading ? <Loading /> : null}
      {error ? <InlineNote tone="warn">{error}</InlineNote> : null}

      {!loading && !error && items.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: 34, gap: 8 }}>
          <Ionicons name="notifications-off-outline" size={30} color={colors.inkFaint} />
          <Text style={styles.empty}>No notifications yet</Text>
          <Text style={styles.emptySub}>
            Consultation updates, lab results, prescription and payment alerts will appear here.
          </Text>
        </Card>
      ) : null}

      {items.map((item) => {
        const meta = KIND_META[item.kind] ?? { icon: 'ellipse' as const, color: colors.inkSoft, bg: colors.surfaceMuted };
        return (
          <Pressable key={item.id} onPress={() => void open(item)}>
            <Card style={[styles.item, !item.read && styles.itemUnread]}>
              <Row gap={11} style={{ alignItems: 'flex-start' }}>
                <View style={[styles.iconWrap, { backgroundColor: meta.bg }]}>
                  <Ionicons name={meta.icon} size={17} color={meta.color} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Row gap={6} style={{ alignItems: 'center' }}>
                    <Text style={[styles.itemTitle, !item.read && { color: colors.ink }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    {!item.read ? <View style={styles.dot} /> : null}
                  </Row>
                  <Text style={styles.itemBody}>{item.body}</Text>
                  <Text style={styles.itemTime}>{timeAgo(item.createdAt, now)}</Text>
                </View>
                {item.link ? <Ionicons name="chevron-forward" size={15} color={colors.inkFaint} /> : null}
              </Row>
            </Card>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { paddingVertical: 12 },
  itemUnread: { borderColor: colors.primaryMid, backgroundColor: colors.primarySoft },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { flex: 1, fontSize: 13, fontWeight: '800', color: colors.inkSoft },
  itemBody: { fontSize: 11.5, color: colors.inkSoft, lineHeight: 16 },
  itemTime: { fontSize: 10, color: colors.inkFaint, marginTop: 3 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary },
  empty: { fontSize: 14, fontWeight: '800', color: colors.ink },
  emptySub: { fontSize: 11.5, color: colors.inkSoft, textAlign: 'center', lineHeight: 16, paddingHorizontal: 16 },
});
