import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import {
  API_URL,
  ApiError,
  addMemberRemote,
  addReminderRemote,
  cancelAppointmentRemote,
  createAppointment,
  createReadingRemote,
  createConsultation,
  deleteReadingRemote,
  demoLogin,
  fetchBootstrap,
  joinCircleRemote,
  loginWithCredentials,
  logoutRemote,
  markTakenRemote,
  registerAccount,
  resetRemote,
  restoreSession,
  setPermissionRemote,
  toggleReminderRemote,
  type AuthUser,
} from '@/lib/api';
import { isoIn, today } from '@/lib/date';
import { cancelMedicationReminder, scheduleMedicationReminder } from '@/lib/notifications';

export type PermissionKey = 'updates' | 'appointments' | 'medications';
export type Permissions = Record<PermissionKey, boolean>;

export type FamilyMember = {
  id: string;
  name: string;
  relation: string;
  role: 'admin' | 'adult' | 'child' | 'elder' | 'caregiver';
  age?: number;
  color: string;
  permissions: Permissions;
  isSelf?: boolean;
  inviteCode?: string;
};

export type AppointmentStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled';
export type AppointmentKind = 'hospital' | 'doctor' | 'lab';

export type Appointment = {
  id: string;
  kind: AppointmentKind;
  patientId: string;
  patientName: string;
  providerId: string;
  providerName: string;
  detail: string;
  location: string;
  date: string;
  time: string;
  mode: 'In person' | 'Virtual';
  reason: string;
  status: AppointmentStatus;
  ref: string;
  fee?: number;
  createdAt: string;
};

export type Reminder = {
  id: string;
  medicine: string;
  dose: string;
  patientId: string;
  times: string[];
  active: boolean;
  taken: string[];
  instruction: string;
};

export type Activity = {
  id: string;
  memberId: string;
  text: string;
  at: string;
};

export type HealthReading = {
  id: string;
  memberId: string;
  type: 'bp' | 'weight' | 'glucose' | 'temperature' | 'heart_rate' | 'spo2';
  value: number;
  value2?: number;
  unit: string;
  note?: string;
  measuredAt: string;
  createdAt: string;
};

export type AppData = {
  version: number;
  circleCode: string;
  members: FamilyMember[];
  appointments: Appointment[];
  reminders: Reminder[];
  readings: HealthReading[];
  activity: Activity[];
};

export type BookInput = {
  kind: AppointmentKind;
  patientId: string;
  providerId: string;
  providerName: string;
  detail: string;
  location: string;
  date: string;
  time: string;
  mode: 'In person' | 'Virtual';
  reason: string;
  fee?: number;
};

const STORAGE_KEY = 'medilink.demo.v1';
const VERSION = 1;

const ISO_NOW = () => new Date().toISOString();
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3600_000).toISOString();

const allPermissions: Permissions = { updates: true, appointments: true, medications: true };

function seed(): AppData {
  return {
    version: VERSION,
    circleCode: 'MEDI-8K2P',
    members: [
      {
        id: 'self',
        name: 'Akosua Mensah',
        relation: 'You',
        role: 'admin',
        age: 34,
        color: '#0B6E4F',
        permissions: { ...allPermissions },
        isSelf: true,
      },
      {
        id: 'kwame',
        name: 'Kwame Mensah',
        relation: 'Son',
        role: 'child',
        age: 8,
        color: '#2B6C90',
        permissions: { updates: true, appointments: true, medications: true },
      },
      {
        id: 'ama',
        name: 'Ama Mensah',
        relation: 'Mother',
        role: 'elder',
        age: 68,
        color: '#B96C25',
        permissions: { updates: true, appointments: true, medications: true },
      },
      {
        id: 'kojo',
        name: 'Kojo Mensah',
        relation: 'Brother',
        role: 'adult',
        age: 38,
        color: '#6B58A6',
        permissions: { updates: true, appointments: true, medications: false },
      },
      {
        id: 'esi',
        name: 'Esi Boateng',
        relation: 'Caregiver',
        role: 'caregiver',
        age: 41,
        color: '#1F7A73',
        permissions: { updates: true, appointments: true, medications: true },
      },
    ],
    appointments: [
      {
        id: 'a1',
        kind: 'hospital',
        patientId: 'kwame',
        patientName: 'Kwame Mensah',
        providerId: 'korle-bu',
        providerName: 'Korle Bu Teaching Hospital',
        detail: 'Child health clinic',
        location: 'Korle Bu, Accra',
        date: isoIn(2),
        time: '9:30 AM',
        mode: 'In person',
        reason: 'Persistent cough for five days, worse at night.',
        status: 'confirmed',
        ref: 'ML-4821',
        createdAt: hoursAgo(20),
      },
      {
        id: 'a2',
        kind: 'doctor',
        patientId: 'self',
        patientName: 'Akosua Mensah',
        providerId: 'efua-asante',
        providerName: 'Dr. Efua Asante',
        detail: 'Blood pressure review',
        location: 'Virtual consultation',
        date: isoIn(5),
        time: '4:00 PM',
        mode: 'Virtual',
        reason: 'Home readings averaging 132/84 this month.',
        status: 'confirmed',
        ref: 'ML-5107',
        fee: 80,
        createdAt: hoursAgo(5),
      },
      {
        id: 'a3',
        kind: 'lab',
        patientId: 'ama',
        patientName: 'Ama Mensah',
        providerId: 'ridge',
        providerName: 'Ridge Hospital Laboratory',
        detail: 'Full blood count (FBC)',
        location: 'Ridge, Accra',
        date: isoIn(-26),
        time: '8:00 AM',
        mode: 'In person',
        reason: 'Routine monitoring for hypertension medication.',
        status: 'completed',
        ref: 'ML-3990',
        fee: 90,
        createdAt: hoursAgo(26 * 24),
      },
      {
        id: 'a4',
        kind: 'hospital',
        patientId: 'ama',
        patientName: 'Ama Mensah',
        providerId: 'ridge',
        providerName: 'Ridge Hospital',
        detail: 'Physiotherapy review',
        location: 'Ridge, Accra',
        date: isoIn(-9),
        time: '11:00 AM',
        mode: 'In person',
        reason: 'Knee pain follow-up.',
        status: 'completed',
        ref: 'ML-4412',
        createdAt: hoursAgo(9 * 24),
      },
    ],
    reminders: [
      {
        id: 'r1',
        medicine: 'Amlodipine',
        dose: '5 mg tablet',
        patientId: 'ama',
        times: ['8:00 AM'],
        active: true,
        taken: [isoIn(-1), isoIn(-2), isoIn(-3), isoIn(-5)],
        instruction: 'Take with water after breakfast.',
      },
      {
        id: 'r2',
        medicine: 'Metformin',
        dose: '500 mg tablet',
        patientId: 'ama',
        times: ['8:00 AM', '8:00 PM'],
        active: true,
        taken: [isoIn(-1), isoIn(-2), isoIn(-4)],
        instruction: 'Take with food to protect the stomach.',
      },
      {
        id: 'r3',
        medicine: 'Cetirizine',
        dose: '5 mg syrup',
        patientId: 'kwame',
        times: ['8:00 PM'],
        active: true,
        taken: [],
        instruction: 'For night-time cough and hay fever.',
      },
      {
        id: 'r4',
        medicine: 'Folic acid',
        dose: '5 mg tablet',
        patientId: 'self',
        times: ['8:00 AM'],
        active: true,
        taken: [today()],
        instruction: 'Daily supplement with breakfast.',
      },
    ],
    readings: [
      {
        id: 'rd-seed-1',
        memberId: 'ama',
        type: 'bp',
        value: 138,
        value2: 86,
        unit: 'mmHg',
        note: 'Morning, before medication',
        measuredAt: hoursAgo(30),
        createdAt: hoursAgo(30),
      },
      {
        id: 'rd-seed-2',
        memberId: 'self',
        type: 'weight',
        value: 64.5,
        unit: 'kg',
        measuredAt: hoursAgo(50),
        createdAt: hoursAgo(50),
      },
    ],
    activity: [
      {
        id: 'act1',
        memberId: 'kojo',
        text: "Booked Ama's physiotherapy review for next week",
        at: hoursAgo(2),
      },
      {
        id: 'act2',
        memberId: 'esi',
        text: "Marked Ama's blood pressure medicine as taken",
        at: hoursAgo(4),
      },
      {
        id: 'act3',
        memberId: 'self',
        text: "Shared Kwame's lab result with the Family Circle",
        at: hoursAgo(26),
      },
      {
        id: 'act4',
        memberId: 'self',
        text: 'Added Esi Boateng as a caregiver',
        at: hoursAgo(52),
      },
    ],
  };
}

export type BackendStatus = 'connecting' | 'online' | 'offline';

export type AuthSession = {
  status: 'loading' | 'signedOut' | 'signedIn';
  user: AuthUser | null;
};

type AppContextValue = {
  hydrated: boolean;
  auth: AuthSession;
  data: AppData;
  self: FamilyMember;
  backend: BackendStatus;
  apiUrl: string;
  retryBackend: () => void;
  signIn: (phone: string, pin: string) => Promise<void>;
  signUp: (input: { name: string; phone: string; pin: string; role: string }) => Promise<void>;
  demoSignIn: () => Promise<void>;
  signOut: () => Promise<void>;
  book: (input: BookInput) => Appointment;
  cancelAppointment: (id: string) => void;
  addReminder: (input: { medicine: string; dose: string; patientId: string; times: string[]; instruction: string }) => void;
  addReading: (input: {
    memberId: string;
    type: HealthReading['type'];
    value: number;
    value2?: number;
    note?: string;
  }) => void;
  deleteReading: (id: string) => void;
  toggleReminder: (id: string) => void;
  markTaken: (id: string) => void;
  setPermission: (memberId: string, key: PermissionKey, value: boolean) => void;
  addMember: (input: { name: string; relation: string; age?: number; permissions: Permissions }) => FamilyMember;
  joinCircle: (code: string) => Promise<void>;
  requestConsultation: (input: {
    doctorId: string;
    memberId: string;
    date: string;
    time: string;
    mode: 'Virtual' | 'In person';
    reason: string;
  }) => Promise<void>;
  resetDemo: () => void;
};

const AppContext = createContext<AppContextValue | null>(null);

const memberColors = ['#0B6E4F', '#2B6C90', '#B96C25', '#6B58A6', '#1F7A73', '#C2402F'];

function makeCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `MEDI-${suffix}`;
}

function makeRef() {
  return `ML-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(() => seed());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          const parsed = JSON.parse(raw) as AppData;
          if (parsed.version === VERSION) setData({ ...parsed, readings: parsed.readings ?? [] });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
  }, [data, hydrated]);

  const [auth, setAuth] = useState<AuthSession>({ status: 'loading', user: null });

  useEffect(() => {
    let active = true;
    restoreSession()
      .then((user) => {
        if (active) setAuth(user ? { status: 'signedIn', user } : { status: 'signedOut', user: null });
      })
      .catch(() => {
        if (active) setAuth({ status: 'signedOut', user: null });
      });
    return () => {
      active = false;
    };
  }, []);

  const signOut = useCallback(async () => {
    await logoutRemote().catch(() => {});
    setAuth({ status: 'signedOut', user: null });
    setData(seed());
  }, []);

  const signIn = useCallback(async (phone: string, pin: string) => {
    const user = await loginWithCredentials(phone, pin);
    setAuth({ status: 'signedIn', user });
  }, []);

  const signUp = useCallback(async (input: { name: string; phone: string; pin: string; role: string }) => {
    const user = await registerAccount(input);
    setAuth({ status: 'signedIn', user });
  }, []);

  const demoSignIn = useCallback(async () => {
    const user = await demoLogin();
    setAuth({ status: 'signedIn', user });
  }, []);

  const [backend, setBackend] = useState<BackendStatus>('connecting');
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());

  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queueRef.current.then(task, task);
    queueRef.current = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }, []);

  const sync = useCallback(async () => {
    try {
      const serverData = await enqueue(fetchBootstrap);
      setData(serverData);
      setBackend('online');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) void signOut();
      setBackend('offline');
    }
  }, [enqueue, signOut]);

  const retryBackend = useCallback(() => {
    setBackend('connecting');
    void sync();
  }, [sync]);

  useEffect(() => {
    if (!hydrated || auth.status !== 'signedIn') return;
    queueMicrotask(() => void sync());
  }, [hydrated, auth.status, sync]);

  const pushRemote = useCallback(
    (task: () => Promise<AppData>) => {
      enqueue(task)
        .then((serverData) => {
          setData(serverData);
          setBackend('online');
        })
        .catch((error) => {
          if (error instanceof ApiError && error.status === 401) void signOut();
          setBackend('offline');
        });
    },
    [enqueue, signOut],
  );

  const pushActivity = useCallback((current: AppData, text: string, memberId = 'self'): AppData => {
    return {
      ...current,
      activity: [{ id: `act-${Date.now()}`, memberId, text, at: ISO_NOW() }, ...current.activity],
    };
  }, []);

  const self = data.members.find((member) => member.isSelf) ?? data.members[0];

  const book = useCallback(
    (input: BookInput) => {
      const patient = data.members.find((member) => member.id === input.patientId) ?? self;
      const appointment: Appointment = {
        ...input,
        id: `a-${Date.now()}`,
        patientName: patient.name,
        status: 'requested',
        ref: makeRef(),
        createdAt: ISO_NOW(),
      };
      setData((current) => {
        const next: AppData = {
          ...current,
          appointments: [appointment, ...current.appointments],
        };
        return pushActivity(next, `Requested ${input.detail.toLowerCase()} for ${patient.name}`);
      });
      pushRemote(() =>
        createAppointment({
          ...input,
          id: appointment.id,
          ref: appointment.ref,
          createdAt: appointment.createdAt,
        }).then((result) => result.data),
      );
      return appointment;
    },
    [data.members, pushActivity, pushRemote, self],
  );

  const cancelAppointment = useCallback(
    (id: string) => {
      setData((current) => {
        const appointment = current.appointments.find((item) => item.id === id);
        const next: AppData = {
          ...current,
          appointments: current.appointments.map((item) =>
            item.id === id ? { ...item, status: 'cancelled' } : item,
          ),
        };
        return appointment
          ? pushActivity(next, `Cancelled ${appointment.detail.toLowerCase()} for ${appointment.patientName}`)
          : next;
      });
      pushRemote(() => cancelAppointmentRemote(id));
    },
    [pushActivity, pushRemote],
  );

  const addReminder = useCallback(
    (input: { medicine: string; dose: string; patientId: string; times: string[]; instruction: string }) => {
      const patient = data.members.find((member) => member.id === input.patientId) ?? self;
      const reminder: Reminder = {
        ...input,
        id: `r-${Date.now()}`,
        active: true,
        taken: [],
      };
      setData((current) => {
        const next: AppData = { ...current, reminders: [reminder, ...current.reminders] };
        return pushActivity(next, `Added a ${input.medicine} reminder for ${patient.name}`);
      });
      pushRemote(() => addReminderRemote(reminder).then((result) => result.data));
      void scheduleMedicationReminder({
        reminderId: reminder.id,
        medicine: reminder.medicine,
        dose: reminder.dose,
        patientName: patient.name,
        times: reminder.times,
      });
    },
    [data.members, pushActivity, pushRemote, self],
  );

  const toggleReminder = useCallback(
    (id: string) => {
      const reminder = data.reminders.find((item) => item.id === id);
      setData((current) => ({
        ...current,
        reminders: current.reminders.map((item) =>
          item.id === id ? { ...item, active: !item.active } : item,
        ),
      }));
      pushRemote(() => toggleReminderRemote(id));
      if (reminder) {
        if (reminder.active) {
          void cancelMedicationReminder(id);
        } else {
          const patient = data.members.find((member) => member.id === reminder.patientId);
          void scheduleMedicationReminder({
            reminderId: reminder.id,
            medicine: reminder.medicine,
            dose: reminder.dose,
            patientName: patient?.name,
            times: reminder.times,
          });
        }
      }
    },
    [data.reminders, data.members, pushRemote],
  );

  const markTaken = useCallback(
    (id: string) => {
      setData((current) => {
        const reminder = current.reminders.find((item) => item.id === id);
        if (!reminder) return current;
        const day = today();
        const already = reminder.taken.includes(day);
        const next: AppData = {
          ...current,
          reminders: current.reminders.map((item) =>
            item.id === id
              ? {
                  ...item,
                  taken: already ? item.taken.filter((entry) => entry !== day) : [...item.taken, day],
                }
              : item,
          ),
        };
        if (already) return next;
        const patient = current.members.find((member) => member.id === reminder.patientId);
        return pushActivity(next, `Marked ${reminder.medicine} as taken for ${patient?.name ?? 'a family member'}`);
      });
      pushRemote(() => markTakenRemote(id));
    },
    [pushActivity, pushRemote],
  );

  const addReading = useCallback(
    (input: { memberId: string; type: HealthReading['type']; value: number; value2?: number; note?: string }) => {
      const member = data.members.find((item) => item.id === input.memberId) ?? self;
      const reading: HealthReading = {
        id: `rd-${Date.now()}`,
        memberId: member.id,
        type: input.type,
        value: input.value,
        ...(input.value2 === undefined ? {} : { value2: input.value2 }),
        unit: '',
        ...(input.note ? { note: input.note } : {}),
        measuredAt: ISO_NOW(),
        createdAt: ISO_NOW(),
      };
      setData((current) => ({
        ...current,
        readings: [reading, ...current.readings],
      }));
      pushRemote(() => createReadingRemote(input).then((result) => result.data));
    },
    [data.members, pushRemote, self],
  );

  const deleteReading = useCallback(
    (id: string) => {
      setData((current) => ({ ...current, readings: current.readings.filter((item) => item.id !== id) }));
      pushRemote(() => deleteReadingRemote(id));
    },
    [pushRemote],
  );

  const setPermission = useCallback(
    (memberId: string, key: PermissionKey, value: boolean) => {
      setData((current) => ({
        ...current,
        members: current.members.map((member) =>
          member.id === memberId ? { ...member, permissions: { ...member.permissions, [key]: value } } : member,
        ),
      }));
      pushRemote(() => setPermissionRemote(memberId, key, value));
    },
    [pushRemote],
  );

  const addMember = useCallback(
    (input: { name: string; relation: string; age?: number; permissions: Permissions }) => {
      const member: FamilyMember = {
        id: `m-${Date.now()}`,
        name: input.name,
        relation: input.relation,
        role: input.relation === 'Child' ? 'child' : input.relation === 'Elder' ? 'elder' : input.relation === 'Caregiver' ? 'caregiver' : 'adult',
        age: input.age,
        color: memberColors[Math.floor(Math.random() * memberColors.length)],
        permissions: input.permissions,
        inviteCode: makeCode(),
      };
      setData((current) => {
        const next: AppData = { ...current, members: [...current.members, member] };
        return pushActivity(next, `Invited ${member.name} to the Family Circle`);
      });
      pushRemote(() =>
        addMemberRemote({
          id: member.id,
          name: member.name,
          relation: member.relation,
          age: member.age,
          color: member.color,
          inviteCode: member.inviteCode,
          permissions: member.permissions,
        }).then((result) => result.data),
      );
      return member;
    },
    [pushActivity, pushRemote],
  );

  const joinCircle = useCallback(
    async (code: string) => {
      const next = await enqueue(() => joinCircleRemote(code));
      setData(next);
      setBackend('online');
    },
    [enqueue],
  );

  const requestConsultation = useCallback(
    async (input: {
      doctorId: string;
      memberId: string;
      date: string;
      time: string;
      mode: 'Virtual' | 'In person';
      reason: string;
    }) => {
      const next = await enqueue(() => createConsultation(input).then((result) => result.data));
      setData(next);
      setBackend('online');
    },
    [enqueue],
  );

  const resetDemo = useCallback(() => {
    setData(seed());
    pushRemote(resetRemote);
  }, [pushRemote]);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      auth,
      data,
      self,
      backend,
      apiUrl: API_URL,
      retryBackend,
      signIn,
      signUp,
      demoSignIn,
      signOut,
      book,
      cancelAppointment,
      addReminder,
      toggleReminder,
      markTaken,
      addReading,
      deleteReading,
      setPermission,
      addMember,
      joinCircle,
      requestConsultation,
      resetDemo,
    }),
    [
      hydrated,
      auth,
      data,
      self,
      backend,
      retryBackend,
      signIn,
      signUp,
      demoSignIn,
      signOut,
      book,
      cancelAppointment,
      addReminder,
      toggleReminder,
      markTaken,
      addReading,
      deleteReading,
      setPermission,
      addMember,
      joinCircle,
      requestConsultation,
      resetDemo,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}

export function memberById(data: AppData, id: string): FamilyMember | undefined {
  return data.members.find((member) => member.id === id);
}

export function roleLabel(member: FamilyMember) {
  if (member.isSelf) return 'Circle admin';
  if (member.role === 'elder') return 'Older adult';
  if (member.role === 'child') return 'Child';
  if (member.role === 'caregiver') return 'Caregiver';
  return 'Adult member';
}
