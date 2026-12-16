import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type {
  AppData,
  Appointment,
  BookInput,
  FamilyMember,
  HealthReading,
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

export type AuthUser = {
  id: string;
  name: string;
  phone: string;
  role: string;
  status: string;
};

type Session = {
  token: string;
  expiresAt: string;
  user: AuthUser;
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

async function storeSession(session: Session): Promise<AuthUser> {
  cachedToken = session.token;
  await AsyncStorage.setItem(TOKEN_KEY, session.token).catch(() => {});
  return session.user;
}

export async function clearSession(): Promise<void> {
  cachedToken = null;
  await AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
}

export async function loginWithCredentials(phone: string, pin: string): Promise<AuthUser> {
  const session = await request<Session>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone, pin }),
  });
  return storeSession(session);
}

export async function registerAccount(input: {
  name: string;
  phone: string;
  pin: string;
  role: string;
}): Promise<AuthUser> {
  const session = await request<Session>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return storeSession(session);
}

export function demoLogin(): Promise<AuthUser> {
  return loginWithCredentials(DEMO_LOGIN.phone, DEMO_LOGIN.pin);
}

export async function restoreSession(): Promise<AuthUser | null> {
  const token = cachedToken ?? (await AsyncStorage.getItem(TOKEN_KEY).catch(() => null));
  if (!token) return null;
  try {
    const me = await request<{ user: AuthUser }>('/me', {}, token);
    cachedToken = token;
    return me.user;
  } catch {
    await clearSession();
    return null;
  }
}

export async function logoutRemote(): Promise<void> {
  const token = cachedToken;
  if (token) await request('/auth/logout', { method: 'POST' }, token).catch(() => {});
  await clearSession();
}

async function authToken(): Promise<string> {
  const token = cachedToken ?? (await AsyncStorage.getItem(TOKEN_KEY).catch(() => null));
  if (!token) throw new ApiError('Sign in required', 401);
  cachedToken = token;
  return token;
}

async function authed<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = await authToken();
  const init: RequestInit = {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
  try {
    return await request<T>(path, init, token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) await clearSession();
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

export async function joinCircleRemote(code: string): Promise<AppData> {
  const result = await authed<{ data: AppData }>('/circles/join', 'POST', { code });
  return result.data;
}

export async function resetRemote(): Promise<AppData> {
  const result = await authed<{ data: AppData }>('/reset', 'POST');
  return result.data;
}

export type ProviderProfile = {
  facilityName: string | null;
  specialization: string | null;
  licenseNumber: string | null;
  phone: string | null;
  city: string | null;
  bio: string | null;
  verifiedAt: string | null;
  updatedAt: string | null;
};

export type ProviderMe = {
  role: string;
  status: string;
  profile: ProviderProfile | null;
};

export function fetchProviderMe(): Promise<ProviderMe> {
  return authed<ProviderMe>('/provider/me');
}

export function saveProviderProfile(input: {
  facilityName?: string;
  specialization?: string;
  licenseNumber?: string;
  phone?: string;
  city?: string;
  bio?: string;
}): Promise<{ profile: ProviderProfile }> {
  return authed<{ profile: ProviderProfile }>('/provider/me', 'PUT', input);
}

/* ---------- Laboratory ---------- */

export type LabTest = {
  code: string;
  name: string;
  category: string;
  sample: string;
  price: number;
  turnaround: string;
};

export type LabOrder = {
  id: string;
  patientName: string;
  testCodes: string[];
  total: number;
  labId: string | null;
  status: string;
  scheduledDate: string | null;
  notes: string | null;
  resultRef: string | null;
  createdAt: string;
};

export function fetchLabTests(): Promise<{ tests: LabTest[] }> {
  return authed('/lab/tests');
}

export function fetchLabOrders(): Promise<{ orders: LabOrder[] }> {
  return authed('/lab/orders');
}

export function createLabOrder(input: {
  testCodes: string[];
  scheduledDate?: string;
  notes?: string;
  patientName?: string;
}): Promise<{ order: LabOrder }> {
  return authed('/lab/orders', 'POST', input);
}

export function cancelLabOrderRemote(id: string): Promise<{ order: LabOrder }> {
  return authed(`/lab/orders/${encodeURIComponent(id)}/cancel`, 'POST');
}

export function updateLabOrderStatusRemote(
  id: string,
  input: { status: string; scheduledDate?: string; resultRef?: string },
): Promise<{ order: LabOrder }> {
  return authed(`/lab/orders/${encodeURIComponent(id)}/status`, 'PATCH', input);
}

/* ---------- Prescriptions & pharmacy ---------- */

export type PrescriptionItem = {
  medicine: string;
  dose: string | null;
  frequency: string | null;
  duration: string | null;
};

export type Prescription = {
  id: string;
  prescriberId: string;
  prescriberName: string;
  patientUserId: string | null;
  patientName: string;
  patientPhone: string | null;
  items: PrescriptionItem[];
  notes: string | null;
  status: string;
  createdAt: string;
};

export type PharmacyOrderItem = { name: string; qty: number };

export type PharmacyOrder = {
  id: string;
  prescriptionId: string | null;
  pharmacyId: string | null;
  pharmacyName: string | null;
  items: PharmacyOrderItem[];
  total: number | null;
  fulfilment: string;
  status: string;
  address: string | null;
  createdAt: string;
};

export function fetchPrescriptions(): Promise<{ prescriptions: Prescription[] }> {
  return authed('/prescriptions');
}

export function createPrescription(input: {
  patientPhone: string;
  patientName?: string;
  items: PrescriptionItem[];
  notes?: string;
}): Promise<{ prescription: Prescription }> {
  return authed('/prescriptions', 'POST', input);
}

export function fetchPharmacyOrders(): Promise<{ orders: PharmacyOrder[] }> {
  return authed('/pharmacy/orders');
}

export function createPharmacyOrder(input: {
  prescriptionId?: string;
  items: PharmacyOrderItem[];
  fulfilment?: 'pickup' | 'delivery';
  address?: string;
}): Promise<{ order: PharmacyOrder }> {
  return authed('/pharmacy/orders', 'POST', input);
}

export function updatePharmacyOrderRemote(
  id: string,
  input: { status: string; claim?: boolean },
): Promise<{ order: PharmacyOrder }> {
  return authed(`/pharmacy/orders/${encodeURIComponent(id)}`, 'PATCH', input);
}

/* ---------- Consents & payments ---------- */

export type ConsentScope = 'health_records_share' | 'family_circle' | 'service_messages';

export type Consent = { scope: ConsentScope; granted: boolean; updatedAt: string | null };

export function fetchConsents(): Promise<{ consents: Consent[]; scopes: ConsentScope[] }> {
  return authed('/consents');
}

export function setConsentRemote(scope: ConsentScope, granted: boolean): Promise<{ consent: Consent }> {
  return authed('/consents', 'PUT', { scope, granted });
}

export type Payment = {
  id: string;
  userId?: string;
  provider: string;
  reference: string;
  amount: number;
  currency: string;
  kind: string;
  status: string;
  createdAt: string;
};

export function fetchPayments(): Promise<{ payments: Payment[] }> {
  return authed('/payments');
}

export function initializePayment(input: {
  amount: number;
  kind: string;
  description?: string;
  callbackUrl?: string;
}): Promise<{ payment: Payment; authorizationUrl: string }> {
  return authed('/payments/initialize', 'POST', input);
}

export function verifyPaymentRemote(reference: string): Promise<{ payment: Payment }> {
  return authed(`/payments/${encodeURIComponent(reference)}/verify`);
}

export function exportAccountData(): Promise<{ data: unknown }> {
  return authed('/account/export');
}

export function deleteAccountRemote(): Promise<{ deleted: boolean }> {
  return authed('/account', 'DELETE', { confirm: 'DELETE' });
}

/* ---------- Facility management ---------- */

export type FacilityProfile = {
  facilityType: string | null;
  departments: string[];
  bedsTotal: number | null;
  bedsAvailable: number | null;
  emergencyCapacity: number;
  updatedAt: string | null;
};

export function fetchFacilityMe(): Promise<{ facility: FacilityProfile | null }> {
  return authed('/facility/me');
}

export function saveFacilityProfile(input: {
  facilityType?: string | null;
  departments?: string[];
  bedsTotal?: number | null;
  bedsAvailable?: number | null;
  emergencyCapacity?: number;
}): Promise<{ facility: FacilityProfile }> {
  return authed('/facility/me', 'PUT', input);
}

export type FacilityListing = {
  userId: string;
  name: string;
  city: string | null;
  facilityType: string | null;
  departments: string[];
  bedsTotal: number | null;
  bedsAvailable: number | null;
  emergencyCapacity: number;
};

export function fetchFacilities(): Promise<{ facilities: FacilityListing[] }> {
  return authed('/facilities');
}

/* ---------- Medication catalogue & pharmacy stock ---------- */

export type Medication = {
  id: string;
  name: string;
  strength: string | null;
  form: string | null;
  category: string;
  description: string | null;
  basePrice: number | null;
};

export type StockItem = {
  medicationId: string;
  name: string;
  strength: string | null;
  form: string | null;
  category: string;
  quantity: number;
  price: number | null;
  updatedAt: string;
};

export function fetchMedications(): Promise<{ medications: Medication[] }> {
  return authed('/medications');
}

export function fetchPharmacyStock(): Promise<{ stock: StockItem[] }> {
  return authed('/pharmacy/stock');
}

export function savePharmacyStock(
  items: { medicationId: string; quantity: number; price: number | null }[],
): Promise<{ stock: StockItem[] }> {
  return authed('/pharmacy/stock', 'PUT', { items });
}

export type VerifiedPharmacy = {
  id: string;
  name: string;
  city: string | null;
  stockCount: number;
};

export function fetchVerifiedPharmacies(): Promise<{ pharmacies: VerifiedPharmacy[] }> {
  return authed('/pharmacies');
}

export function fetchPublicPharmacyStock(
  pharmacyId: string,
): Promise<{ pharmacy: VerifiedPharmacy | null; items: StockItem[] }> {
  return authed(`/pharmacies/${encodeURIComponent(pharmacyId)}/stock`);
}

/* ---------- Health readings ---------- */

export function createReadingRemote(input: {
  memberId: string;
  type: string;
  value: number;
  value2?: number;
  note?: string;
  measuredAt?: string;
}): Promise<{ reading: HealthReading; data: AppData }> {
  return authed('/readings', 'POST', input);
}

export async function deleteReadingRemote(id: string): Promise<AppData> {
  const result = await authed<{ data: AppData }>(`/readings/${encodeURIComponent(id)}`, 'DELETE');
  return result.data;
}

/* ---------- Verified clinicians ---------- */

export type VerifiedClinician = {
  id: string;
  name: string;
  role: 'doctor' | 'nurse';
  facilityName: string | null;
  specialization: string | null;
  city: string | null;
  bio: string | null;
  licenseVerified: boolean;
};

export function fetchVerifiedClinicians(): Promise<{ clinicians: VerifiedClinician[] }> {
  return authed('/clinicians');
}

/* ---------- Schedules & consultations ---------- */

export type ScheduleSlot = { day: number; start: string; end: string };

export type ClinicianDetail = VerifiedClinician & { schedule: ScheduleSlot[] };

export type ConsultationRequest = {
  id: string;
  doctorId: string;
  doctorName: string | null;
  memberId: string;
  memberName: string;
  date: string;
  time: string;
  mode: 'Virtual' | 'In person';
  reason: string;
  status: 'requested' | 'confirmed' | 'declined';
  appointmentId: string | null;
  createdAt: string;
  respondedAt: string | null;
};

export function fetchClinician(id: string): Promise<{ clinician: ClinicianDetail }> {
  return authed(`/clinicians/${encodeURIComponent(id)}`);
}

export function fetchMySchedule(): Promise<{ schedule: ScheduleSlot[] }> {
  return authed('/provider/schedule');
}

export function saveMySchedule(slots: ScheduleSlot[]): Promise<{ schedule: ScheduleSlot[] }> {
  return authed('/provider/schedule', 'PUT', { slots });
}

export function fetchConsultationRequests(): Promise<{ requests: ConsultationRequest[] }> {
  return authed('/consultations');
}

export function createConsultation(input: {
  doctorId: string;
  memberId: string;
  date: string;
  time: string;
  mode: 'Virtual' | 'In person';
  reason: string;
}): Promise<{ request: ConsultationRequest; data: AppData }> {
  return authed('/consultations', 'POST', input);
}

export function respondConsultationRemote(
  id: string,
  action: 'confirm' | 'decline',
  reschedule?: { date?: string; time?: string },
): Promise<{ request: ConsultationRequest }> {
  return authed(`/consultations/${encodeURIComponent(id)}/respond`, 'POST', { action, ...reschedule });
}

/* ---------- Patient profile ---------- */

export type PatientProfile = {
  name: string;
  dateOfBirth: string | null;
  sex: string | null;
  bloodGroup: string | null;
  nhisNumber: string | null;
  allergies: string[];
  heightCm: number | null;
  weightKg: number | null;
  emergencyName: string | null;
  emergencyRelation: string | null;
  emergencyPhone: string | null;
  updatedAt: string | null;
};

export function fetchProfile(): Promise<{ profile: PatientProfile | null }> {
  return authed('/profile');
}

export function saveProfile(input: {
  name?: string;
  dateOfBirth?: string | null;
  sex?: string | null;
  bloodGroup?: string | null;
  nhisNumber?: string | null;
  allergies?: string[];
  heightCm?: number | null;
  weightKg?: number | null;
  emergencyName?: string | null;
  emergencyRelation?: string | null;
  emergencyPhone?: string | null;
}): Promise<{ profile: PatientProfile }> {
  return authed('/profile', 'PUT', input);
}

export function changePinRemote(currentPin: string, newPin: string): Promise<void> {
  return authed('/auth/change-pin', 'POST', { currentPin, newPin }).then(() => undefined);
}

export function rescheduleConsultationRemote(
  id: string,
  input: { date: string; time: string },
): Promise<{ request: ConsultationRequest }> {
  return authed(`/consultations/${encodeURIComponent(id)}/reschedule`, 'POST', input);
}

/* ---------- Notifications ---------- */

export type AppNotification = {
  id: string;
  kind: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
};

export function fetchNotifications(unreadOnly = false): Promise<{ notifications: AppNotification[]; unread: number }> {
  return authed(`/notifications${unreadOnly ? '?unread=1' : ''}`);
}

export function markNotificationsReadRemote(id?: string): Promise<{ unread: number }> {
  return authed('/notifications/read', 'POST', id ? { id } : {});
}
