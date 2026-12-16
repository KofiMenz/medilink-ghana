import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type {
  AppData,
  Appointment,
  BookInput,
  FamilyMember,
  PermissionKey,
  Permissions,
  Reminder,
} from '@/store/app-store';

const TOKEN_KEY = 'medilink.api.token.v1';
const API_PORT = 4000;

export const DEMO_LOGIN = {
  phone: process.env.EXPO_PUBLIC_DEMO_PHONE ?? '0240000001',
  pin: process.env.EXPO_PUBLIC_DEMO_PIN ?? '1234',
};

function resolveApiRoot(): string {
  const override = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (override) return override.replace(/\/+$/, '').replace(/\/api$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:${API_PORT}`;
  }
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig?.debuggerHost ??
    '';
  const host = hostUri.split(':')[0];
  if (host && host !== 'localhost' && host !== '127.0.0.1') return `http://${host}:${API_PORT}`;
  return `http://localhost:${API_PORT}`;
}

export const API_ROOT = resolveApiRoot();
export const API_URL = `${API_ROOT}/api`;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type Session = {
  token: string;
  expiresAt: string;
  user: { id: string; name: string; phone: string };
  circleCode: string;
};

let cachedToken: string | null = null;

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
      signal: controller.signal,
    });
    const text = await response.text();
    const payload = text ? JSON.parse(text) : null;
    if (!response.ok) {
      throw new ApiError(payload?.error ?? `Request failed (${response.status})`, response.status);
    }
    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('Cannot reach the MEDILINK API', 0);
  } finally {
    clearTimeout(timer);
  }
}

async function loginDemo(): Promise<string> {
  const session = await request<Session>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(DEMO_LOGIN),
  });
  cachedToken = session.token;
  await AsyncStorage.setItem(TOKEN_KEY, session.token).catch(() => {});
  return session.token;
}

async function getToken(): Promise<string> {
  if (cachedToken) return cachedToken;
  const stored = await AsyncStorage.getItem(TOKEN_KEY).catch(() => null);
  if (stored) {
    cachedToken = stored;
    return stored;
  }
  return loginDemo();
}

async function authed<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = await getToken();
  const init: RequestInit = {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
  try {
    return await request<T>(path, init, token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      cachedToken = null;
      await AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
      const nextToken = await loginDemo();
      return request<T>(path, init, nextToken);
    }
    throw error;
  }
}

export async function fetchBootstrap(): Promise<AppData> {
  const result = await authed<{ data: AppData }>('/bootstrap');
  return result.data;
}

export function createAppointment(input: BookInput & { id: string; ref: string; createdAt: string }) {
  return authed<{ appointment: Appointment; data: AppData }>('/appointments', 'POST', input);
}

export async function cancelAppointmentRemote(id: string): Promise<AppData> {
  const result = await authed<{ data: AppData }>(`/appointments/${encodeURIComponent(id)}/cancel`, 'PATCH');
  return result.data;
}

export function addReminderRemote(input: {
  id: string;
  medicine: string;
  dose: string;
  patientId: string;
  times: string[];
  instruction: string;
}) {
  return authed<{ reminder: Reminder; data: AppData }>('/reminders', 'POST', input);
}

export async function toggleReminderRemote(id: string): Promise<AppData> {
  const result = await authed<{ data: AppData }>(`/reminders/${encodeURIComponent(id)}/toggle`, 'PATCH');
  return result.data;
}

export async function markTakenRemote(id: string): Promise<AppData> {
  const result = await authed<{ data: AppData }>(`/reminders/${encodeURIComponent(id)}/taken`, 'POST');
  return result.data;
}

export async function setPermissionRemote(
  memberId: string,
  key: PermissionKey,
  value: boolean,
): Promise<AppData> {
  const result = await authed<{ data: AppData }>(
    `/members/${encodeURIComponent(memberId)}/permissions`,
    'PATCH',
    { key, value },
  );
  return result.data;
}

export function addMemberRemote(input: {
  id: string;
  name: string;
  relation: string;
  age?: number;
  color: string;
  inviteCode?: string;
  permissions: Permissions;
}) {
  return authed<{ member: FamilyMember; data: AppData }>('/members', 'POST', input);
}

export async function resetRemote(): Promise<AppData> {
  const result = await authed<{ data: AppData }>('/reset', 'POST');
  return result.data;
}
