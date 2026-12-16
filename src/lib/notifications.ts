import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const CHANNEL_ID = 'medication-reminders';
const IDS_KEY = 'medilink.notif.ids.v1';

type NotificationsModule = typeof import('expo-notifications');

let cached: NotificationsModule | null = null;

async function notifications(): Promise<NotificationsModule | null> {
  if (Platform.OS === 'web') return null;
  if (!cached) {
    try {
      cached = await import('expo-notifications');
    } catch {
      return null;
    }
  }
  return cached;
}

function parseTime(time: string): { hour: number; minute: number } | null {
  const match = time.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? '0');
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

async function ensurePermission(N: NotificationsModule): Promise<boolean> {
  if (Platform.OS === 'android') {
    await N.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Medication reminders',
      importance: N.AndroidImportance.HIGH,
    }).catch(() => {});
  }
  const existing = await N.getPermissionsAsync().catch(() => null);
  if (existing?.granted) return true;
  const requested = await N.requestPermissionsAsync().catch(() => null);
  return requested?.granted === true;
}

async function storedIds(): Promise<Record<string, string[]>> {
  try {
    const raw = await AsyncStorage.getItem(IDS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}

async function saveIds(map: Record<string, string[]>) {
  await AsyncStorage.setItem(IDS_KEY, JSON.stringify(map)).catch(() => {});
}

export async function scheduleMedicationReminder(input: {
  reminderId: string;
  medicine: string;
  dose: string;
  patientName?: string;
  times: string[];
}): Promise<void> {
  const N = await notifications();
  if (!N) return;
  try {
    if (!(await ensurePermission(N))) return;
    const map = await storedIds();
    await cancelIds(N, map[input.reminderId] ?? []);
    const ids: string[] = [];
    for (const time of input.times) {
      const parsed = parseTime(time);
      if (!parsed) continue;
      const id = await N.scheduleNotificationAsync({
        content: {
          title: `Time for ${input.medicine}`,
          body: `${input.dose}${input.patientName ? ` — for ${input.patientName}` : ''}`,
          sound: true,
          data: { type: 'medication', reminderId: input.reminderId },
        },
        trigger: {
          type: N.SchedulableTriggerInputTypes.DAILY,
          hour: parsed.hour,
          minute: parsed.minute,
          channelId: CHANNEL_ID,
        },
      });
      ids.push(id);
    }
    if (ids.length > 0) {
      map[input.reminderId] = ids;
      await saveIds(map);
    } else {
      delete map[input.reminderId];
      await saveIds(map);
    }
  } catch {
    /* notifications are best-effort */
  }
}

async function cancelIds(N: NotificationsModule, ids: string[]) {
  for (const id of ids) {
    await N.cancelScheduledNotificationAsync(id).catch(() => {});
  }
}

export async function cancelMedicationReminder(reminderId: string): Promise<void> {
  const N = await notifications();
  if (!N) return;
  try {
    const map = await storedIds();
    await cancelIds(N, map[reminderId] ?? []);
    delete map[reminderId];
    await saveIds(map);
  } catch {
    /* best-effort */
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  const N = await notifications();
  if (!N) return false;
  return ensurePermission(N);
}
