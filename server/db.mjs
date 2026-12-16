import { Buffer } from 'node:buffer';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dbFile = process.env.MEDILINK_DB ?? join(here, 'medilink.db');
mkdirSync(dirname(dbFile), { recursive: true });

export const db = new DatabaseSync(dbFile);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS circles (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    pin_hash TEXT NOT NULL,
    circle_id TEXT NOT NULL REFERENCES circles(id)
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS members (
    circle_id TEXT NOT NULL,
    id TEXT NOT NULL,
    name TEXT NOT NULL,
    relation TEXT NOT NULL,
    role TEXT NOT NULL,
    age INTEGER,
    color TEXT NOT NULL,
    permissions TEXT NOT NULL,
    is_self INTEGER NOT NULL DEFAULT 0,
    invite_code TEXT,
    position INTEGER NOT NULL,
    PRIMARY KEY (circle_id, id)
  );

  CREATE TABLE IF NOT EXISTS appointments (
    circle_id TEXT NOT NULL,
    id TEXT NOT NULL,
    kind TEXT NOT NULL,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    provider_id TEXT NOT NULL,
    provider_name TEXT NOT NULL,
    detail TEXT NOT NULL,
    location TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    mode TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL,
    ref TEXT NOT NULL,
    fee REAL,
    created_at TEXT NOT NULL,
    position INTEGER NOT NULL,
    PRIMARY KEY (circle_id, id)
  );

  CREATE TABLE IF NOT EXISTS reminders (
    circle_id TEXT NOT NULL,
    id TEXT NOT NULL,
    medicine TEXT NOT NULL,
    dose TEXT NOT NULL,
    patient_id TEXT NOT NULL,
    times TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    taken TEXT NOT NULL DEFAULT '[]',
    instruction TEXT NOT NULL,
    position INTEGER NOT NULL,
    PRIMARY KEY (circle_id, id)
  );

  CREATE TABLE IF NOT EXISTS activity (
    circle_id TEXT NOT NULL,
    id TEXT NOT NULL,
    member_id TEXT NOT NULL,
    text TEXT NOT NULL,
    at TEXT NOT NULL,
    PRIMARY KEY (circle_id, id)
  );

  CREATE TABLE IF NOT EXISTS audit_log (
    id TEXT PRIMARY KEY,
    at TEXT NOT NULL,
    user_id TEXT,
    action TEXT NOT NULL,
    detail TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_audit_log_at ON audit_log (at);

  CREATE TABLE IF NOT EXISTS provider_profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    facility_name TEXT,
    specialization TEXT,
    license_number TEXT,
    phone TEXT,
    city TEXT,
    bio TEXT,
    verified_at TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS lab_tests (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    sample TEXT NOT NULL,
    price REAL NOT NULL,
    turnaround TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS lab_orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    patient_name TEXT NOT NULL,
    test_codes TEXT NOT NULL,
    total REAL NOT NULL,
    lab_id TEXT,
    status TEXT NOT NULL DEFAULT 'requested',
    scheduled_date TEXT,
    notes TEXT,
    result_ref TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS prescriptions (
    id TEXT PRIMARY KEY,
    prescriber_id TEXT NOT NULL REFERENCES users(id),
    prescriber_name TEXT NOT NULL,
    patient_user_id TEXT REFERENCES users(id),
    patient_name TEXT NOT NULL,
    patient_phone TEXT,
    items TEXT NOT NULL,
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pharmacy_orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    prescription_id TEXT REFERENCES prescriptions(id),
    pharmacy_id TEXT REFERENCES users(id),
    items TEXT NOT NULL,
    total REAL,
    fulfilment TEXT NOT NULL DEFAULT 'pickup',
    status TEXT NOT NULL DEFAULT 'pending',
    address TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_lab_orders_user ON lab_orders (user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_rx_patient ON prescriptions (patient_user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_rx_prescriber ON prescriptions (prescriber_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_pharm_orders_user ON pharmacy_orders (user_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_pharm_orders_pharmacy ON pharmacy_orders (pharmacy_id, status);

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    provider TEXT NOT NULL,
    reference TEXT NOT NULL UNIQUE,
    amount REAL NOT NULL,
    currency TEXT NOT NULL DEFAULT 'GHS',
    kind TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    metadata TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_payments_user ON payments (user_id, created_at);

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    link TEXT,
    read_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, created_at);

  CREATE TABLE IF NOT EXISTS consents (
    user_id TEXT NOT NULL,
    scope TEXT NOT NULL,
    granted INTEGER NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (user_id, scope)
  );

  CREATE TABLE IF NOT EXISTS facility_profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    facility_type TEXT,
    departments TEXT NOT NULL DEFAULT '[]',
    beds_total INTEGER,
    beds_available INTEGER,
    emergency_capacity INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS patient_profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    date_of_birth TEXT,
    sex TEXT,
    blood_group TEXT,
    nhis_number TEXT,
    allergies TEXT NOT NULL DEFAULT '[]',
    height_cm REAL,
    weight_kg REAL,
    emergency_name TEXT,
    emergency_relation TEXT,
    emergency_phone TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS provider_schedules (
    user_id TEXT PRIMARY KEY REFERENCES users(id),
    schedule TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS consultation_requests (
    id TEXT PRIMARY KEY,
    doctor_id TEXT NOT NULL REFERENCES users(id),
    patient_user_id TEXT NOT NULL REFERENCES users(id),
    circle_id TEXT NOT NULL,
    member_id TEXT NOT NULL,
    member_name TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    mode TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'requested',
    appointment_id TEXT,
    created_at TEXT NOT NULL,
    responded_at TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_consult_doctor ON consultation_requests (doctor_id, status);
  CREATE INDEX IF NOT EXISTS idx_consult_patient ON consultation_requests (patient_user_id, created_at);

  CREATE TABLE IF NOT EXISTS medications (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    strength TEXT,
    form TEXT,
    category TEXT NOT NULL,
    description TEXT,
    base_price REAL
  );

  CREATE TABLE IF NOT EXISTS pharmacy_stock (
    pharmacy_id TEXT NOT NULL REFERENCES users(id),
    medication_id TEXT NOT NULL REFERENCES medications(id),
    quantity INTEGER NOT NULL DEFAULT 0,
    price REAL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (pharmacy_id, medication_id)
  );

  CREATE TABLE IF NOT EXISTS health_readings (
    circle_id TEXT NOT NULL,
    id TEXT NOT NULL,
    member_id TEXT NOT NULL,
    type TEXT NOT NULL,
    value REAL NOT NULL,
    value2 REAL,
    unit TEXT NOT NULL,
    note TEXT,
    measured_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (circle_id, id)
  );

  CREATE INDEX IF NOT EXISTS idx_appointments_circle ON appointments (circle_id, position);
  CREATE INDEX IF NOT EXISTS idx_reminders_circle ON reminders (circle_id, position);
  CREATE INDEX IF NOT EXISTS idx_activity_circle ON activity (circle_id, at);
`);

const userColumns = db.prepare('PRAGMA table_info(users)').all().map((column) => column.name);
if (!userColumns.includes('role')) {
  db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'patient'");
}
if (!userColumns.includes('status')) {
  db.exec("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
}

export class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const pad = (value) => String(value).padStart(2, '0');
const isoIn = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};
const hoursAgo = (hours) => new Date(Date.now() - hours * 3600_000).toISOString();
const nowIso = () => new Date().toISOString();

const allPermissions = { updates: true, appointments: true, medications: true };
const memberColors = ['#0B6E4F', '#2B6C90', '#B96C25', '#6B58A6', '#1F7A73', '#C2402F'];
const codeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode = () => {
  let suffix = '';
  for (let i = 0; i < 4; i += 1) suffix += codeAlphabet[Math.floor(Math.random() * codeAlphabet.length)];
  return `MEDI-${suffix}`;
};
const makeRef = () => `ML-${Math.floor(1000 + Math.random() * 9000)}`;
const makeId = (prefix) => `${prefix}-${Date.now()}-${randomBytes(3).toString('hex')}`;

function optionalId(value, prefix) {
  if (value === undefined || value === null) return makeId(prefix);
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{3,80}$/.test(value)) {
    throw new RequestError('Invalid identifier');
  }
  return value;
}

function hashPin(pin) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(pin, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function checkPin(pin, stored) {
  const [salt, expected] = stored.split(':');
  if (!salt || !expected) return false;
  const actual = scryptSync(pin, salt, 64);
  const expectedBuffer = Buffer.from(expected, 'hex');
  return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
}

const normalizePhone = (phone) => String(phone ?? '').replace(/\D/g, '');

export const USER_ROLES = ['patient', 'doctor', 'nurse', 'hospital', 'pharmacy', 'laboratory', 'admin'];
const PROVIDER_ROLES = ['doctor', 'nurse', 'hospital', 'pharmacy', 'laboratory'];

export function audit(userId, action, detail = '') {
  db.prepare('INSERT INTO audit_log (id, at, user_id, action, detail) VALUES (?, ?, ?, ?, ?)').run(
    makeId('log'),
    nowIso(),
    userId ?? null,
    action,
    String(detail).slice(0, 500),
  );
}

export function listAudit(limit = 200) {
  return db
    .prepare('SELECT * FROM audit_log ORDER BY at DESC LIMIT ?')
    .all(Math.min(Math.max(Number(limit) || 200, 1), 1000))
    .map((row) => ({ id: row.id, at: row.at, userId: row.user_id, action: row.action, detail: row.detail }));
}

export function listUsers({ role, status } = {}) {
  const clauses = [];
  const params = [];
  if (role && USER_ROLES.includes(role)) {
    clauses.push('role = ?');
    params.push(role);
  }
  if (status && ['active', 'pending', 'suspended'].includes(status)) {
    clauses.push('status = ?');
    params.push(status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db
    .prepare(`SELECT id, name, phone, role, status FROM users ${where} ORDER BY rowid`)
    .all(...params)
    .map((row) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      role: row.role ?? 'patient',
      status: row.status ?? 'active',
    }));
}

export function setUserStatus(userId, status) {
  if (!['active', 'pending', 'suspended'].includes(status)) {
    throw new RequestError('Status must be active, pending or suspended');
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) throw new RequestError('User not found', 404);
  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, userId);
  if (status === 'active') {
    db.prepare(
      'INSERT INTO provider_profiles (user_id, updated_at) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET verified_at = COALESCE(verified_at, excluded.updated_at), updated_at = excluded.updated_at',
    ).run(userId, nowIso());
  } else if (status === 'suspended') {
    db.prepare('UPDATE provider_profiles SET verified_at = NULL WHERE user_id = ?').run(userId);
  }
  return { id: userId, status };
}

export function requireAdmin(user) {
  if (!user || (user.role ?? 'patient') !== 'admin' || user.status === 'suspended') {
    throw new RequestError('Administrator access required', 403);
  }
}

export function getProviderProfile(userId) {
  const row = db.prepare('SELECT * FROM provider_profiles WHERE user_id = ?').get(userId);
  if (!row) return null;
  return {
    facilityName: row.facility_name,
    specialization: row.specialization,
    licenseNumber: row.license_number,
    phone: row.phone,
    city: row.city,
    bio: row.bio,
    verifiedAt: row.verified_at,
    updatedAt: row.updated_at,
  };
}

export function upsertProviderProfile(userId, input) {
  const field = (value, max = 160) => {
    if (value === undefined || value === null) return null;
    const trimmed = String(value).trim();
    if (trimmed.length > max) throw new RequestError('Profile field is too long');
    return trimmed || null;
  };
  const profile = {
    facilityName: field(input.facilityName, 160),
    specialization: field(input.specialization, 160),
    licenseNumber: field(input.licenseNumber, 80),
    phone: field(input.phone, 30),
    city: field(input.city, 80),
    bio: field(input.bio, 1000),
  };
  db.prepare(
    `INSERT INTO provider_profiles (user_id, facility_name, specialization, license_number, phone, city, bio, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       facility_name = excluded.facility_name,
       specialization = excluded.specialization,
       license_number = excluded.license_number,
       phone = excluded.phone,
       city = excluded.city,
       bio = excluded.bio,
       updated_at = excluded.updated_at`,
  ).run(
    userId,
    profile.facilityName,
    profile.specialization,
    profile.licenseNumber,
    profile.phone,
    profile.city,
    profile.bio,
    nowIso(),
  );
  return getProviderProfile(userId);
}

function memberFromRow(row) {
  return {
    id: row.id,
    name: row.name,
    relation: row.relation,
    role: row.role,
    ...(row.age === null ? {} : { age: row.age }),
    color: row.color,
    permissions: JSON.parse(row.permissions),
    isSelf: row.is_self === 1,
    ...(row.invite_code ? { inviteCode: row.invite_code } : {}),
  };
}

function appointmentFromRow(row) {
  return {
    id: row.id,
    kind: row.kind,
    patientId: row.patient_id,
    patientName: row.patient_name,
    providerId: row.provider_id,
    providerName: row.provider_name,
    detail: row.detail,
    location: row.location,
    date: row.date,
    time: row.time,
    mode: row.mode,
    reason: row.reason,
    status: row.status,
    ref: row.ref,
    ...(row.fee === null ? {} : { fee: row.fee }),
    createdAt: row.created_at,
  };
}

function reminderFromRow(row) {
  return {
    id: row.id,
    medicine: row.medicine,
    dose: row.dose,
    patientId: row.patient_id,
    times: JSON.parse(row.times),
    active: row.active === 1,
    taken: JSON.parse(row.taken),
    instruction: row.instruction,
  };
}

export function getData(circleId) {
  const circle = db.prepare('SELECT code FROM circles WHERE id = ?').get(circleId);
  if (!circle) throw new RequestError('Family circle not found', 404);
  return {
    version: 1,
    circleCode: circle.code,
    members: db
      .prepare('SELECT * FROM members WHERE circle_id = ? ORDER BY position')
      .all(circleId)
      .map(memberFromRow),
    appointments: db
      .prepare('SELECT * FROM appointments WHERE circle_id = ? ORDER BY position')
      .all(circleId)
      .map(appointmentFromRow),
    reminders: db
      .prepare('SELECT * FROM reminders WHERE circle_id = ? ORDER BY position')
      .all(circleId)
      .map(reminderFromRow),
    readings: db
      .prepare('SELECT * FROM health_readings WHERE circle_id = ? ORDER BY measured_at DESC, created_at DESC LIMIT 500')
      .all(circleId)
      .map(readingFromRow),
    activity: db
      .prepare('SELECT * FROM activity WHERE circle_id = ? ORDER BY at DESC')
      .all(circleId)
      .map((row) => ({ id: row.id, memberId: row.member_id, text: row.text, at: row.at })),
  };
}

function nextPosition(table, circleId) {
  const row = db
    .prepare(`SELECT COALESCE(MIN(position), 0) AS position FROM ${table} WHERE circle_id = ?`)
    .get(circleId);
  return row.position - 1;
}

function addActivity(circleId, text, memberId = 'self') {
  db.prepare('INSERT INTO activity (circle_id, id, member_id, text, at) VALUES (?, ?, ?, ?, ?)').run(
    circleId,
    makeId('act'),
    memberId,
    text,
    nowIso(),
  );
}

function seedFamily(circleId) {
  const member = db.prepare(
    `INSERT INTO members (circle_id, id, name, relation, role, age, color, permissions, is_self, invite_code, position)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const seedMembers = [
    ['self', 'Akosua Mensah', 'You', 'admin', 34, '#0B6E4F', allPermissions, 1, null],
    ['kwame', 'Kwame Mensah', 'Son', 'child', 8, '#2B6C90', allPermissions, 0, null],
    ['ama', 'Ama Mensah', 'Mother', 'elder', 68, '#B96C25', allPermissions, 0, null],
    ['kojo', 'Kojo Mensah', 'Brother', 'adult', 38, '#6B58A6', { updates: true, appointments: true, medications: false }, 0, null],
    ['esi', 'Esi Boateng', 'Caregiver', 'caregiver', 41, '#1F7A73', allPermissions, 0, null],
  ];
  seedMembers.forEach((row, index) => {
    member.run(
      circleId,
      row[0],
      row[1],
      row[2],
      row[3],
      row[4],
      row[5],
      JSON.stringify(row[6]),
      row[7],
      row[8],
      (index + 1) * 10,
    );
  });

  const appointment = db.prepare(
    `INSERT INTO appointments (circle_id, id, kind, patient_id, patient_name, provider_id, provider_name,
      detail, location, date, time, mode, reason, status, ref, fee, created_at, position)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const seedAppointments = [
    ['a1', 'hospital', 'kwame', 'Kwame Mensah', 'korle-bu', 'Korle Bu Teaching Hospital', 'Child health clinic', 'Korle Bu, Accra', isoIn(2), '9:30 AM', 'In person', 'Persistent cough for five days, worse at night.', 'confirmed', 'ML-4821', null, hoursAgo(20)],
    ['a2', 'doctor', 'self', 'Akosua Mensah', 'efua-asante', 'Dr. Efua Asante', 'Blood pressure review', 'Virtual consultation', isoIn(5), '4:00 PM', 'Virtual', 'Home readings averaging 132/84 this month.', 'confirmed', 'ML-5107', 80, hoursAgo(5)],
    ['a3', 'lab', 'ama', 'Ama Mensah', 'ridge', 'Ridge Hospital Laboratory', 'Full blood count (FBC)', 'Ridge, Accra', isoIn(-26), '8:00 AM', 'In person', 'Routine monitoring for hypertension medication.', 'completed', 'ML-3990', 90, hoursAgo(26 * 24)],
    ['a4', 'hospital', 'ama', 'Ama Mensah', 'ridge', 'Ridge Hospital', 'Physiotherapy review', 'Ridge, Accra', isoIn(-9), '11:00 AM', 'In person', 'Knee pain follow-up.', 'completed', 'ML-4412', null, hoursAgo(9 * 24)],
  ];
  seedAppointments.forEach((row, index) => {
    appointment.run(circleId, ...row, (index + 1) * 10);
  });

  const reminder = db.prepare(
    `INSERT INTO reminders (circle_id, id, medicine, dose, patient_id, times, active, taken, instruction, position)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const seedReminders = [
    ['r1', 'Amlodipine', '5 mg tablet', 'ama', ['8:00 AM'], 1, [isoIn(-1), isoIn(-2), isoIn(-3), isoIn(-5)], 'Take with water after breakfast.'],
    ['r2', 'Metformin', '500 mg tablet', 'ama', ['8:00 AM', '8:00 PM'], 1, [isoIn(-1), isoIn(-2), isoIn(-4)], 'Take with food to protect the stomach.'],
    ['r3', 'Cetirizine', '5 mg syrup', 'kwame', ['8:00 PM'], 1, [], 'For night-time cough and hay fever.'],
    ['r4', 'Folic acid', '5 mg tablet', 'self', ['8:00 AM'], 1, [isoIn(0)], 'Daily supplement with breakfast.'],
  ];
  seedReminders.forEach((row, index) => {
    reminder.run(circleId, row[0], row[1], row[2], row[3], JSON.stringify(row[4]), row[5], JSON.stringify(row[6]), row[7], (index + 1) * 10);
  });

  [
    ['act1', 'kojo', "Booked Ama's physiotherapy review for next week", hoursAgo(2)],
    ['act2', 'esi', "Marked Ama's blood pressure medicine as taken", hoursAgo(4)],
    ['act3', 'self', "Shared Kwame's lab result with the Family Circle", hoursAgo(26)],
    ['act4', 'self', 'Added Esi Boateng as a caregiver', hoursAgo(52)],
  ].forEach(([id, memberId, text, at]) => {
    db.prepare('INSERT INTO activity (circle_id, id, member_id, text, at) VALUES (?, ?, ?, ?, ?)').run(
      circleId,
      id,
      memberId,
      text,
      at,
    );
  });
}

const circleCount = db.prepare('SELECT COUNT(*) AS count FROM circles').get();
if (circleCount.count === 0) {
  db.prepare('INSERT INTO circles (id, code) VALUES (?, ?)').run('c1', 'MEDI-8K2P');
  db.prepare('INSERT INTO users (id, name, phone, pin_hash, circle_id) VALUES (?, ?, ?, ?, ?)').run(
    'u1',
    'Akosua Mensah',
    '0240000001',
    hashPin('1234'),
    'c1',
  );
  seedFamily('c1');
}

const adminPhone = normalizePhone(process.env.MEDILINK_ADMIN_PHONE ?? '');
const adminPin = String(process.env.MEDILINK_ADMIN_PIN ?? '');
const adminName = String(process.env.MEDILINK_ADMIN_NAME ?? 'MEDILINK Admin').trim() || 'MEDILINK Admin';
if (adminPhone && /^\d{4,8}$/.test(adminPin)) {
  const existingAdmin = db.prepare('SELECT id FROM users WHERE phone = ?').get(adminPhone);
  if (!existingAdmin) {
    const adminCircleId = makeId('c');
    db.prepare('INSERT INTO circles (id, code) VALUES (?, ?)').run(adminCircleId, makeCode());
    db.prepare('INSERT INTO users (id, name, phone, pin_hash, circle_id, role, status) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      makeId('u'),
      adminName,
      adminPhone,
      hashPin(adminPin),
      adminCircleId,
      'admin',
      'active',
    );
    audit(null, 'admin.bootstrap', `phone=${adminPhone}`);
    console.log(`[medilink] admin account created for ${adminPhone}`);
  }
}

const labTestCount = db.prepare('SELECT COUNT(*) AS count FROM lab_tests').get();
if (labTestCount.count === 0) {
  const insertTest = db.prepare(
    'INSERT INTO lab_tests (code, name, category, sample, price, turnaround) VALUES (?, ?, ?, ?, ?, ?)',
  );
  const catalogue = [
    ['FBC', 'Full blood count (FBC)', 'Haematology', 'Whole blood (EDTA)', 90, 'Same day'],
    ['ESR', 'Erythrocyte sedimentation rate', 'Haematology', 'Whole blood', 40, 'Same day'],
    ['BLOOD-GROUP', 'Blood grouping & Rh factor', 'Haematology', 'Whole blood', 50, 'Same day'],
    ['GLUCOSE-FBS', 'Fasting blood glucose', 'Chemistry', 'Plasma', 45, 'Same day'],
    ['GLUCOSE-HB1AC', 'HbA1c (diabetes monitoring)', 'Chemistry', 'Whole blood (EDTA)', 120, '24 hours'],
    ['LIPID', 'Lipid profile (cholesterol)', 'Chemistry', 'Plasma', 110, '24 hours'],
    ['LFT', 'Liver function tests (LFT)', 'Chemistry', 'Serum', 130, '24 hours'],
    ['RFT', 'Renal function tests (RFT)', 'Chemistry', 'Serum', 130, '24 hours'],
    ['MALARIA-RDT', 'Malaria rapid diagnostic test', 'Microbiology', 'Whole blood', 35, '30 minutes'],
    ['MALARIA-PCR', 'Malaria PCR', 'Microbiology', 'Whole blood', 180, '48 hours'],
    ['TYPHOID', 'Typhoid (Widal) test', 'Microbiology', 'Serum', 40, 'Same day'],
    ['HBSAG', 'Hepatitis B surface antigen', 'Microbiology', 'Serum', 70, '24 hours'],
    ['HIV', 'HIV screening test', 'Microbiology', 'Serum/whole blood', 30, 'Same day'],
    ['HCG', 'Pregnancy test (hCG)', 'Hormones', 'Urine/serum', 45, 'Same day'],
    ['URINALYSIS', 'Urinalysis & microscopy', 'Chemistry', 'Urine', 40, 'Same day'],
    ['STOOL-MC', 'Stool microscopy & culture', 'Microbiology', 'Stool', 80, '48 hours'],
    ['COVID-PCR', 'COVID-19 PCR', 'Microbiology', 'Nasopharyngeal swab', 250, '24 hours'],
  ];
  for (const row of catalogue) insertTest.run(...row);
}

const medicationCount = db.prepare('SELECT COUNT(*) AS count FROM medications').get();
if (medicationCount.count === 0) {
  const insertMed = db.prepare(
    'INSERT INTO medications (id, name, strength, form, category, description, base_price) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  const catalogue = [
    ['med-paracetamol', 'Paracetamol', '500mg', 'Tablets', 'Pain & fever', 'For mild to moderate pain and fever', 8],
    ['med-ibuprofen', 'Ibuprofen', '400mg', 'Tablets', 'Pain & fever', 'Anti-inflammatory pain relief', 12],
    ['med-amoxicillin', 'Amoxicillin', '500mg', 'Capsules', 'Antibiotics', 'Broad-spectrum antibiotic — finish the course', 25],
    ['med-amox-clav', 'Amoxicillin + Clavulanate', '625mg', 'Tablets', 'Antibiotics', 'For resistant infections', 45],
    ['med-azithromycin', 'Azithromycin', '500mg', 'Tablets', 'Antibiotics', 'For respiratory and some other infections', 60],
    ['med-cipro', 'Ciprofloxacin', '500mg', 'Tablets', 'Antibiotics', 'For certain bacterial infections', 55],
    ['med-metronidazole', 'Metronidazole', '400mg', 'Tablets', 'Antibiotics', 'For anaerobic and protozoal infections', 20],
    ['med-ors', 'Oral rehydration salts', 'sachet', 'Powder', 'Rehydration', 'For diarrhoea and dehydration', 5],
    ['med-zinc', 'Zinc sulfate', '20mg', 'Tablets', 'Supplements', 'Supports recovery from diarrhoea', 15],
    ['med-vitc', 'Vitamin C', '1000mg', 'Tablets', 'Supplements', 'Immune support', 18],
    ['med-folic', 'Folic acid', '5mg', 'Tablets', 'Supplements', 'Important in pregnancy', 12],
    ['med-iron', 'Iron + folic acid', 'tablets', 'Tablets', 'Supplements', 'For anaemia', 14],
    ['med-alu', 'Artemether + Lumefantrine', '20/120mg', 'Tablets', 'Antimalarials', 'Complete the full course as directed', 45],
    ['med-artesunate', 'Artesunate', 'injection', 'Injection', 'Antimalarials', 'Severe malaria — clinical use', 80],
    ['med-meben', 'Mebendazole', '500mg', 'Tablets', 'Antiparasitics', 'For intestinal worms', 18],
    ['med-omeprazole', 'Omeprazole', '20mg', 'Capsules', 'Acid & gut', 'For acid reflux and ulcers', 22],
    ['med-ranitidine', 'Ranitidine', '150mg', 'Tablets', 'Acid & gut', 'Reduces stomach acid', 16],
    ['med-loperamide', 'Loperamide', '2mg', 'Capsules', 'Gut', 'For diarrhoea — not for children under 12', 15],
    ['med-salbutamol', 'Salbutamol', '100mcg', 'Inhaler', 'Respiratory', 'Reliever for asthma', 35],
    ['med-prednisolone', 'Prednisolone', '5mg', 'Tablets', 'Steroids', 'Short courses only — follow prescription', 20],
    ['med-amlodipine', 'Amlodipine', '5mg', 'Tablets', 'Cardiovascular', 'Blood pressure medication', 18],
    ['med-losartan', 'Losartan', '50mg', 'Tablets', 'Cardiovascular', 'Blood pressure medication', 25],
    ['med-metformin', 'Metformin', '500mg', 'Tablets', 'Diabetes', 'Blood sugar management', 15],
    ['med-glibenclamide', 'Glibenclamide', '5mg', 'Tablets', 'Diabetes', 'Blood sugar management', 12],
    ['med-insulin', 'Insulin (Mixtard)', 'vial', 'Injection', 'Diabetes', 'Keep refrigerated', 180],
    ['med-cetirizine', 'Cetirizine', '10mg', 'Tablets', 'Allergy', 'For allergies and hay fever', 14],
    ['med-dexamethasone', 'Dexamethasone', '0.5mg', 'Tablets', 'Steroids', 'Anti-inflammatory — prescription use', 18],
    ['med-chloroquine', 'Chloroquine', '250mg', 'Tablets', 'Antimalarials', 'As directed by clinician', 30],
  ];
  for (const row of catalogue) insertMed.run(...row);
}

function sessionFor(user) {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(nowIso());
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 3600_000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, user.id, expiresAt);
  const circle = db.prepare('SELECT code FROM circles WHERE id = ?').get(user.circle_id);
  return {
    token,
    expiresAt,
    user: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role ?? 'patient',
      status: user.status ?? 'active',
    },
    circleCode: circle.code,
  };
}

export function login(phone, pin) {
  const normalized = normalizePhone(phone);
  if (!normalized || !pin) throw new RequestError('Phone and PIN are required');
  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(normalized);
  if (!user || !checkPin(String(pin), user.pin_hash)) {
    audit(null, 'auth.login_failed', `phone=${normalized}`);
    throw new RequestError('Invalid phone or PIN', 401);
  }
  if (user.status === 'suspended') throw new RequestError('This account has been suspended', 403);
  audit(user.id, 'auth.login', `role=${user.role ?? 'patient'}`);
  return sessionFor(user);
}

export function register(input) {
  const name = String(input.name ?? '').trim();
  if (name.length < 2 || name.length > 80) throw new RequestError('Enter your full name');
  const normalized = normalizePhone(input.phone);
  if (normalized.length < 9 || normalized.length > 15) {
    throw new RequestError('Enter a valid Ghana phone number');
  }
  const pin = String(input.pin ?? '');
  if (!/^\d{4,8}$/.test(pin)) throw new RequestError('PIN must be 4 to 8 digits');
  const role = USER_ROLES.includes(input.role) ? input.role : 'patient';
  if (db.prepare('SELECT 1 FROM users WHERE phone = ?').get(normalized)) {
    throw new RequestError('An account already exists for this phone number', 409);
  }

  const circleId = makeId('c');
  let code = '';
  do {
    code = makeCode();
  } while (db.prepare('SELECT 1 FROM circles WHERE code = ?').get(code));

  const status = PROVIDER_ROLES.includes(role) ? 'pending' : 'active';
  const userId = makeId('u');

  db.exec('BEGIN');
  try {
    db.prepare('INSERT INTO circles (id, code) VALUES (?, ?)').run(circleId, code);
    db.prepare('INSERT INTO users (id, name, phone, pin_hash, circle_id, role, status) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      userId,
      name,
      normalized,
      hashPin(pin),
      circleId,
      role,
      status,
    );
    db.prepare(
      `INSERT INTO members (circle_id, id, name, relation, role, age, color, permissions, is_self, invite_code, position)
       VALUES (?, 'self', ?, 'You', 'admin', NULL, ?, ?, 1, NULL, 10)`,
    ).run(circleId, name, memberColors[0], JSON.stringify(allPermissions));
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  audit(userId, 'auth.register', `role=${role}`);
  return sessionFor(user);
}

export function userForToken(token) {
  if (!token) return null;
  const session = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?').get(token);
  if (!session) return null;
  if (session.expires_at <= nowIso()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id) ?? null;
}

export function logout(token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

function text(value, field, max = 300) {
  if (typeof value !== 'string' || !value.trim()) throw new RequestError(`${field} is required`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new RequestError(`${field} is too long`);
  return trimmed;
}

function oneOf(value, allowed, field) {
  if (!allowed.includes(value)) throw new RequestError(`${field} must be one of: ${allowed.join(', ')}`);
  return value;
}

function getMember(circleId, id) {
  const member = db.prepare('SELECT * FROM members WHERE circle_id = ? AND id = ?').get(circleId, id);
  if (!member) throw new RequestError('Family member not found');
  return member;
}

export function bookAppointment(circleId, input) {
  const patient = getMember(circleId, String(input.patientId ?? ''));
  const id = optionalId(input.id, 'a');
  const existing = db.prepare('SELECT * FROM appointments WHERE circle_id = ? AND id = ?').get(circleId, id);
  if (existing) return { appointment: appointmentFromRow(existing), data: getData(circleId) };

  const detail = text(input.detail, 'Appointment type', 120);
  let ref = typeof input.ref === 'string' && /^ML-\d{4}$/.test(input.ref) ? input.ref : null;
  if (ref && db.prepare('SELECT 1 FROM appointments WHERE circle_id = ? AND ref = ?').get(circleId, ref)) {
    ref = null;
  }
  while (!ref) {
    const candidate = makeRef();
    if (!db.prepare('SELECT 1 FROM appointments WHERE circle_id = ? AND ref = ?').get(circleId, candidate)) {
      ref = candidate;
    }
  }
  const fee = input.fee === undefined || input.fee === null ? null : Number(input.fee);
  if (fee !== null && (!Number.isFinite(fee) || fee < 0)) throw new RequestError('Fee must be a positive number');
  const createdAt =
    typeof input.createdAt === 'string' && !Number.isNaN(Date.parse(input.createdAt))
      ? input.createdAt
      : nowIso();

  const appointment = {
    id,
    kind: oneOf(input.kind, ['hospital', 'doctor', 'lab'], 'Appointment kind'),
    patientId: patient.id,
    patientName: patient.name,
    providerId: text(input.providerId, 'Provider', 80),
    providerName: text(input.providerName, 'Provider name', 160),
    detail,
    location: text(input.location, 'Location', 160),
    date: text(input.date, 'Date', 10),
    time: text(input.time, 'Time', 20),
    mode: input.mode === 'Virtual' ? 'Virtual' : 'In person',
    reason: text(input.reason, 'Reason', 500),
    status: 'requested',
    ref,
    ...(fee === null ? {} : { fee }),
    createdAt,
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(appointment.date)) throw new RequestError('Date must use YYYY-MM-DD');

  db.prepare(
    `INSERT INTO appointments (circle_id, id, kind, patient_id, patient_name, provider_id, provider_name,
      detail, location, date, time, mode, reason, status, ref, fee, created_at, position)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    circleId,
    appointment.id,
    appointment.kind,
    appointment.patientId,
    appointment.patientName,
    appointment.providerId,
    appointment.providerName,
    appointment.detail,
    appointment.location,
    appointment.date,
    appointment.time,
    appointment.mode,
    appointment.reason,
    appointment.status,
    appointment.ref,
    fee,
    appointment.createdAt,
    nextPosition('appointments', circleId),
  );
  addActivity(circleId, `Requested ${detail.toLowerCase()} for ${patient.name}`);
  return { appointment, data: getData(circleId) };
}

export function cancelAppointment(circleId, id) {
  const appointment = db
    .prepare('SELECT * FROM appointments WHERE circle_id = ? AND id = ?')
    .get(circleId, id);
  if (!appointment) throw new RequestError('Appointment not found', 404);
  if (appointment.status !== 'cancelled') {
    db.prepare("UPDATE appointments SET status = 'cancelled' WHERE circle_id = ? AND id = ?").run(circleId, id);
    db.prepare("UPDATE consultation_requests SET status = 'declined', responded_at = ? WHERE appointment_id = ? AND status = 'requested'").run(nowIso(), id);
    addActivity(circleId, `Cancelled ${appointment.detail.toLowerCase()} for ${appointment.patient_name}`);
  }
  return getData(circleId);
}

export function addReminder(circleId, input) {
  const patient = getMember(circleId, String(input.patientId ?? ''));
  const id = optionalId(input.id, 'r');
  const existing = db.prepare('SELECT * FROM reminders WHERE circle_id = ? AND id = ?').get(circleId, id);
  if (existing) return { reminder: reminderFromRow(existing), data: getData(circleId) };

  const times = Array.isArray(input.times) ? input.times.map((time) => text(time, 'Reminder time', 20)) : [];
  if (times.length === 0 || times.length > 6) throw new RequestError('Provide between 1 and 6 reminder times');
  const reminder = {
    id,
    medicine: text(input.medicine, 'Medicine', 80),
    dose: text(input.dose, 'Dose', 60),
    patientId: patient.id,
    times,
    active: true,
    taken: [],
    instruction: text(input.instruction, 'Instruction', 240),
  };
  db.prepare(
    `INSERT INTO reminders (circle_id, id, medicine, dose, patient_id, times, active, taken, instruction, position)
     VALUES (?, ?, ?, ?, ?, ?, 1, '[]', ?, ?)`,
  ).run(
    circleId,
    reminder.id,
    reminder.medicine,
    reminder.dose,
    reminder.patientId,
    JSON.stringify(times),
    reminder.instruction,
    nextPosition('reminders', circleId),
  );
  addActivity(circleId, `Added a ${reminder.medicine} reminder for ${patient.name}`);
  return { reminder, data: getData(circleId) };
}

export function toggleReminder(circleId, id) {
  const reminder = db.prepare('SELECT * FROM reminders WHERE circle_id = ? AND id = ?').get(circleId, id);
  if (!reminder) throw new RequestError('Reminder not found', 404);
  db.prepare('UPDATE reminders SET active = ? WHERE circle_id = ? AND id = ?').run(
    reminder.active === 1 ? 0 : 1,
    circleId,
    id,
  );
  return getData(circleId);
}

export function markTaken(circleId, id) {
  const reminder = db.prepare('SELECT * FROM reminders WHERE circle_id = ? AND id = ?').get(circleId, id);
  if (!reminder) throw new RequestError('Reminder not found', 404);
  const day = isoIn(0);
  const taken = JSON.parse(reminder.taken);
  const already = taken.includes(day);
  const next = already ? taken.filter((entry) => entry !== day) : [...taken, day];
  db.prepare('UPDATE reminders SET taken = ? WHERE circle_id = ? AND id = ?').run(
    JSON.stringify(next),
    circleId,
    id,
  );
  if (!already) {
    const patient = db.prepare('SELECT name FROM members WHERE circle_id = ? AND id = ?').get(circleId, reminder.patient_id);
    addActivity(circleId, `Marked ${reminder.medicine} as taken for ${patient?.name ?? 'a family member'}`);
  }
  return getData(circleId);
}

export function setPermission(circleId, memberId, key, value) {
  if (!['updates', 'appointments', 'medications'].includes(key)) {
    throw new RequestError('Unknown permission');
  }
  if (typeof value !== 'boolean') throw new RequestError('Permission value must be true or false');
  const member = getMember(circleId, memberId);
  const permissions = { ...JSON.parse(member.permissions), [key]: value };
  db.prepare('UPDATE members SET permissions = ? WHERE circle_id = ? AND id = ?').run(
    JSON.stringify(permissions),
    circleId,
    memberId,
  );
  return getData(circleId);
}

export function addMember(circleId, input) {
  const id = optionalId(input.id, 'm');
  const existing = db.prepare('SELECT * FROM members WHERE circle_id = ? AND id = ?').get(circleId, id);
  if (existing) return { member: memberFromRow(existing), data: getData(circleId) };

  const name = text(input.name, 'Name', 80);
  const relation = text(input.relation, 'Relationship', 40);
  const age = input.age === undefined || input.age === null || input.age === '' ? null : Number(input.age);
  if (age !== null && (!Number.isInteger(age) || age < 0 || age > 120)) {
    throw new RequestError('Age must be a whole number between 0 and 120');
  }
  const permissions = {
    updates: input.permissions?.updates === true,
    appointments: input.permissions?.appointments === true,
    medications: input.permissions?.medications === true,
  };
  const role = relation === 'Child' ? 'child' : relation === 'Elder' ? 'elder' : relation === 'Caregiver' ? 'caregiver' : 'adult';
  const color =
    typeof input.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(input.color)
      ? input.color
      : memberColors[Math.floor(Math.random() * memberColors.length)];
  let inviteCode =
    typeof input.inviteCode === 'string' && /^MEDI-[A-Z0-9]{4}$/.test(input.inviteCode)
      ? input.inviteCode
      : null;
  while (!inviteCode || db.prepare('SELECT 1 FROM members WHERE invite_code = ?').get(inviteCode)) {
    inviteCode = makeCode();
  }
  const member = {
    id,
    name,
    relation,
    role,
    ...(age === null ? {} : { age }),
    color,
    permissions,
    inviteCode,
    isSelf: false,
  };
  db.prepare(
    `INSERT INTO members (circle_id, id, name, relation, role, age, color, permissions, is_self, invite_code, position)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
  ).run(
    circleId,
    member.id,
    member.name,
    member.relation,
    member.role,
    age,
    member.color,
    JSON.stringify(permissions),
    inviteCode,
    nextPosition('members', circleId),
  );
  addActivity(circleId, `Invited ${member.name} to the Family Circle`);
  return { member, data: getData(circleId) };
}

export function joinCircle(user, input) {
  const code = String(input.code ?? '').trim().toUpperCase();
  if (!/^MEDI-[A-Z0-9]{4}$/.test(code)) throw new RequestError('Enter a valid invite code');
  const circle = db.prepare('SELECT id FROM circles WHERE code = ?').get(code);
  if (!circle) throw new RequestError('Invite code not found', 404);
  if (circle.id === user.circle_id) throw new RequestError('You are already in this circle');
  const memberCount = db.prepare('SELECT COUNT(*) AS n FROM members WHERE circle_id = ?').get(user.circle_id).n;
  if (memberCount > 1) {
    throw new RequestError('This account already looks after other members — it cannot join another circle', 409);
  }
  db.prepare('UPDATE users SET circle_id = ? WHERE id = ?').run(circle.id, user.id);
  addActivity(circle.id, `${user.name} joined the Family Circle`);
  audit(user.id, 'family.joined', `circle=${circle.id}`);
  return getData(circle.id);
}

export function resetDemo(circleId) {
  db.prepare('DELETE FROM activity WHERE circle_id = ?').run(circleId);
  db.prepare('DELETE FROM reminders WHERE circle_id = ?').run(circleId);
  db.prepare('DELETE FROM appointments WHERE circle_id = ?').run(circleId);
  db.prepare('DELETE FROM members WHERE circle_id = ?').run(circleId);
  seedFamily(circleId);
  return getData(circleId);
}

/* ---------- Laboratory ---------- */

export function listLabTests() {
  return db
    .prepare('SELECT * FROM lab_tests WHERE active = 1 ORDER BY category, name')
    .all()
    .map((row) => ({
      code: row.code,
      name: row.name,
      category: row.category,
      sample: row.sample,
      price: row.price,
      turnaround: row.turnaround,
    }));
}

function labOrderFromRow(row) {
  return {
    id: row.id,
    patientName: row.patient_name,
    testCodes: JSON.parse(row.test_codes),
    total: row.total,
    labId: row.lab_id,
    status: row.status,
    scheduledDate: row.scheduled_date,
    notes: row.notes,
    resultRef: row.result_ref,
    createdAt: row.created_at,
  };
}

export function createLabOrder(user, input) {
  const codes = Array.isArray(input.testCodes) ? [...new Set(input.testCodes.map(String))] : [];
  if (codes.length === 0 || codes.length > 10) throw new RequestError('Select between 1 and 10 tests');
  const tests = codes.map((code) => {
    const test = db.prepare('SELECT * FROM lab_tests WHERE code = ? AND active = 1').get(code);
    if (!test) throw new RequestError(`Unknown or unavailable lab test: ${code}`);
    return test;
  });
  const scheduledDate =
    typeof input.scheduledDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.scheduledDate)
      ? input.scheduledDate
      : null;
  const total = tests.reduce((sum, test) => sum + test.price, 0);
  const order = {
    id: makeId('lab'),
    patientName: String(input.patientName ?? user.name).trim().slice(0, 120) || user.name,
    testCodes: codes,
    total,
    status: 'requested',
    scheduledDate,
    notes: typeof input.notes === 'string' ? input.notes.trim().slice(0, 500) || null : null,
    createdAt: nowIso(),
  };
  db.prepare(
    `INSERT INTO lab_orders (id, user_id, patient_name, test_codes, total, status, scheduled_date, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    order.id,
    user.id,
    order.patientName,
    JSON.stringify(codes),
    total,
    order.status,
    order.scheduledDate,
    order.notes,
    order.createdAt,
  );
  return labOrderFromRow(
    db.prepare('SELECT * FROM lab_orders WHERE id = ?').get(order.id),
  );
}

export function listLabOrders(userId) {
  return db
    .prepare('SELECT * FROM lab_orders WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId)
    .map(labOrderFromRow);
}

export function listLabOrdersForStaff() {
  return db
    .prepare('SELECT * FROM lab_orders ORDER BY created_at DESC LIMIT 500')
    .all()
    .map(labOrderFromRow);
}

export function updateLabOrderStatus(user, id, status, extra = {}) {
  if (!['laboratory', 'hospital', 'admin'].includes(user.role ?? 'patient') || user.status !== 'active') {
    throw new RequestError('Laboratory staff access required', 403);
  }
  if (!['requested', 'scheduled', 'sample_collected', 'resulted', 'cancelled'].includes(status)) {
    throw new RequestError('Invalid lab order status');
  }
  const order = db.prepare('SELECT * FROM lab_orders WHERE id = ?').get(id);
  if (!order) throw new RequestError('Lab order not found', 404);
  const resultRef =
    typeof extra.resultRef === 'string' && extra.resultRef.trim()
      ? extra.resultRef.trim().slice(0, 120)
      : order.result_ref;
  const scheduledDate =
    typeof extra.scheduledDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(extra.scheduledDate)
      ? extra.scheduledDate
      : order.scheduled_date;
  db.prepare('UPDATE lab_orders SET status = ?, result_ref = ?, scheduled_date = ?, lab_id = ? WHERE id = ?').run(
    status,
    resultRef,
    scheduledDate,
    user.id,
    id,
  );
  if (order.status !== status && status !== 'requested') {
    let testLabel = 'Your lab order';
    try {
      const codes = JSON.parse(order.test_codes);
      if (Array.isArray(codes) && codes.length) testLabel = codes.join(', ');
    } catch { /* keep default */ }
    notify(order.user_id, 'lab', `Lab order ${status.replace(/_/g, ' ')}`, `${testLabel} is now ${status.replace(/_/g, ' ')}.`, '/lab');
  }
  return labOrderFromRow(db.prepare('SELECT * FROM lab_orders WHERE id = ?').get(id));
}

export function cancelLabOrder(userId, id) {
  const order = db.prepare('SELECT * FROM lab_orders WHERE id = ? AND user_id = ?').get(id, userId);
  if (!order) throw new RequestError('Lab order not found', 404);
  if (order.status === 'resulted') throw new RequestError('Resulted orders cannot be cancelled');
  db.prepare("UPDATE lab_orders SET status = 'cancelled' WHERE id = ?").run(id);
  return labOrderFromRow(db.prepare('SELECT * FROM lab_orders WHERE id = ?').get(id));
}

/* ---------- Prescriptions ---------- */

const RX_STATUSES = ['active', 'dispensed', 'cancelled'];

function prescriptionFromRow(row) {
  return {
    id: row.id,
    prescriberId: row.prescriber_id,
    prescriberName: row.prescriber_name,
    patientUserId: row.patient_user_id,
    patientName: row.patient_name,
    patientPhone: row.patient_phone,
    items: JSON.parse(row.items),
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
  };
}

function requireVerifiedProvider(user, roles) {
  if (!roles.includes(user.role ?? 'patient') || user.status !== 'active') {
    throw new RequestError('A verified healthcare provider account is required', 403);
  }
}

export function createPrescription(prescriber, input) {
  requireVerifiedProvider(prescriber, ['doctor', 'hospital']);
  const patientPhone = normalizePhone(input.patientPhone);
  if (patientPhone.length < 9) throw new RequestError('A valid patient phone number is required');
  const patient = db.prepare('SELECT * FROM users WHERE phone = ?').get(patientPhone);
  if (!patient) throw new RequestError('No MEDILINK account found for that phone number', 404);

  const items = Array.isArray(input.items) ? input.items : [];
  if (items.length === 0 || items.length > 20) throw new RequestError('Add between 1 and 20 medicines');
  const cleanItems = items.map((item) => {
    const medicine = String(item?.medicine ?? '').trim();
    if (!medicine || medicine.length > 120) throw new RequestError('Each item needs a medicine name');
    return {
      medicine,
      dose: String(item?.dose ?? '').trim().slice(0, 60) || null,
      frequency: String(item?.frequency ?? '').trim().slice(0, 60) || null,
      duration: String(item?.duration ?? '').trim().slice(0, 60) || null,
    };
  });

  const prescription = {
    id: makeId('rx'),
    prescriberId: prescriber.id,
    prescriberName: prescriber.name,
    patientUserId: patient.id,
    patientName: String(input.patientName ?? patient.name).trim().slice(0, 120) || patient.name,
    patientPhone,
    items: cleanItems,
    notes: typeof input.notes === 'string' ? input.notes.trim().slice(0, 500) || null : null,
    status: 'active',
    createdAt: nowIso(),
  };
  db.prepare(
    `INSERT INTO prescriptions (id, prescriber_id, prescriber_name, patient_user_id, patient_name, patient_phone, items, notes, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    prescription.id,
    prescription.prescriberId,
    prescription.prescriberName,
    prescription.patientUserId,
    prescription.patientName,
    prescription.patientPhone,
    JSON.stringify(cleanItems),
    prescription.notes,
    prescription.status,
    prescription.createdAt,
  );
  notify(
    prescription.patientUserId,
    'prescription',
    'New prescription',
    `${prescription.prescriberName} issued a prescription for ${prescription.patientName}.`,
    '/prescriptions',
  );
  return prescriptionFromRow(db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(prescription.id));
}

export function listPrescriptionsForPatient(userId, phone) {
  return db
    .prepare(
      `SELECT * FROM prescriptions WHERE patient_user_id = ? OR patient_phone = ? ORDER BY created_at DESC LIMIT 200`,
    )
    .all(userId, normalizePhone(phone))
    .map(prescriptionFromRow);
}

export function listPrescriptionsByPrescriber(userId) {
  return db
    .prepare('SELECT * FROM prescriptions WHERE prescriber_id = ? ORDER BY created_at DESC LIMIT 200')
    .all(userId)
    .map(prescriptionFromRow);
}

export function cancelPrescription(prescriber, id) {
  requireVerifiedProvider(prescriber, ['doctor', 'hospital', 'admin']);
  const rx = db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(id);
  if (!rx) throw new RequestError('Prescription not found', 404);
  if (rx.prescriber_id !== prescriber.id && prescriber.role !== 'admin') {
    throw new RequestError('Only the prescriber can cancel this prescription', 403);
  }
  db.prepare("UPDATE prescriptions SET status = 'cancelled' WHERE id = ?").run(id);
  return prescriptionFromRow(db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(id));
}

/* ---------- Pharmacy orders ---------- */

const PHARM_ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];

function pharmacyOrderFromRow(row) {
  return {
    id: row.id,
    prescriptionId: row.prescription_id,
    pharmacyId: row.pharmacy_id,
    pharmacyName: row.pharmacy_name ?? null,
    items: JSON.parse(row.items),
    total: row.total,
    fulfilment: row.fulfilment,
    status: row.status,
    address: row.address,
    createdAt: row.created_at,
  };
}

function requireVerifiedPharmacy(user) {
  if (user.role !== 'pharmacy' || user.status !== 'active') {
    throw new RequestError('A verified pharmacy account is required', 403);
  }
}

export function createPharmacyOrder(user, input) {
  const items = Array.isArray(input.items) ? input.items : [];
  if (items.length === 0 || items.length > 30) throw new RequestError('Add between 1 and 30 items');
  const cleanItems = items.map((item) => {
    const name = String(item?.name ?? item?.medicine ?? '').trim();
    if (!name || name.length > 160) throw new RequestError('Each item needs a name');
    const qty = Number(item?.qty ?? 1);
    return { name, qty: Number.isFinite(qty) && qty > 0 ? Math.min(Math.floor(qty), 99) : 1 };
  });

  let prescriptionId = null;
  if (input.prescriptionId) {
    const rx = db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(String(input.prescriptionId));
    if (!rx || (rx.patient_user_id !== user.id && rx.patient_phone !== normalizePhone(user.phone))) {
      throw new RequestError('Prescription not found', 404);
    }
    if (rx.status !== 'active') throw new RequestError('This prescription is no longer active', 409);
    prescriptionId = rx.id;
  }

  const fulfilment = input.fulfilment === 'delivery' ? 'delivery' : 'pickup';
  const address = fulfilment === 'delivery' ? String(input.address ?? '').trim().slice(0, 300) || null : null;
  if (fulfilment === 'delivery' && !address) throw new RequestError('Delivery address is required');

  const order = {
    id: makeId('ord'),
    prescriptionId,
    items: cleanItems,
    fulfilment,
    address,
    status: 'pending',
    createdAt: nowIso(),
  };
  db.prepare(
    `INSERT INTO pharmacy_orders (id, user_id, prescription_id, items, fulfilment, status, address, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(order.id, user.id, order.prescriptionId, JSON.stringify(cleanItems), order.fulfilment, order.status, order.address, order.createdAt);
  return pharmacyOrderFromRow(db.prepare('SELECT * FROM pharmacy_orders WHERE id = ?').get(order.id));
}

export function listPharmacyOrdersForPatient(userId) {
  return db
    .prepare(
      `SELECT o.*, p.facility_name AS pharmacy_name
       FROM pharmacy_orders o LEFT JOIN provider_profiles p ON p.user_id = o.pharmacy_id
       WHERE o.user_id = ? ORDER BY o.created_at DESC LIMIT 200`,
    )
    .all(userId)
    .map(pharmacyOrderFromRow);
}

export function listPharmacyOrdersForPharmacy(user) {
  requireVerifiedPharmacy(user);
  return db
    .prepare(
      `SELECT o.*, p.facility_name AS pharmacy_name
       FROM pharmacy_orders o LEFT JOIN provider_profiles p ON p.user_id = o.pharmacy_id
       WHERE o.pharmacy_id IS NULL OR o.pharmacy_id = ?
       ORDER BY o.created_at DESC LIMIT 300`,
    )
    .all(user.id)
    .map(pharmacyOrderFromRow);
}

export function updatePharmacyOrder(user, id, input) {
  requireVerifiedPharmacy(user);
  const order = db.prepare('SELECT * FROM pharmacy_orders WHERE id = ?').get(id);
  if (!order) throw new RequestError('Order not found', 404);
  if (order.pharmacy_id && order.pharmacy_id !== user.id) {
    throw new RequestError('This order is assigned to another pharmacy', 409);
  }
  const status = PHARM_ORDER_STATUSES.includes(input.status) ? input.status : null;
  if (!status) throw new RequestError('Invalid order status');
  const claim = input.claim === true || status !== 'pending';
  db.prepare('UPDATE pharmacy_orders SET status = ?, pharmacy_id = ? WHERE id = ?').run(
    status,
    claim ? user.id : order.pharmacy_id,
    id,
  );
  if (order.prescription_id && status === 'delivered') {
    db.prepare("UPDATE prescriptions SET status = 'dispensed' WHERE id = ? AND status = 'active'").run(order.prescription_id);
  }
  if (status === 'cancelled' && order.pharmacy_id === user.id) {
    db.prepare('UPDATE pharmacy_orders SET pharmacy_id = NULL WHERE id = ?').run(id);
  }
  if (order.status !== status && status !== 'pending') {
    notify(order.user_id, 'pharmacy', `Pharmacy order ${status}`, `Your medicine order is now ${status}.`, '/prescriptions');
  }
  return pharmacyOrderFromRow(
    db
      .prepare(
        `SELECT o.*, p.facility_name AS pharmacy_name
         FROM pharmacy_orders o LEFT JOIN provider_profiles p ON p.user_id = o.pharmacy_id
         WHERE o.id = ?`,
      )
      .get(id),
  );
}

/* ---------- Payments ---------- */

export function createPaymentRecord(userId, { provider, reference, amount, currency = 'GHS', kind, metadata }) {
  const id = makeId('pay');
  const now = nowIso();
  db.prepare(
    `INSERT INTO payments (id, user_id, provider, reference, amount, currency, kind, status, metadata, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
  ).run(id, userId, provider, reference, amount, currency, kind, metadata ? JSON.stringify(metadata).slice(0, 2000) : null, now, now);
  return paymentFromRow(db.prepare('SELECT * FROM payments WHERE id = ?').get(id));
}

function paymentFromRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    provider: row.provider,
    reference: row.reference,
    amount: row.amount,
    currency: row.currency,
    kind: row.kind,
    status: row.status,
    metadata: row.metadata ? JSON.parse(row.metadata) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getPaymentByReference(reference) {
  const row = db.prepare('SELECT * FROM payments WHERE reference = ?').get(String(reference));
  return row ? paymentFromRow(row) : null;
}

export function updatePaymentStatus(reference, status) {
  if (!['pending', 'success', 'failed', 'abandoned'].includes(status)) {
    throw new RequestError('Invalid payment status');
  }
  const previous = getPaymentByReference(reference);
  db.prepare('UPDATE payments SET status = ?, updated_at = ? WHERE reference = ?').run(status, nowIso(), String(reference));
  const payment = getPaymentByReference(reference);
  if (payment && previous && previous.status === 'pending' && ['success', 'failed'].includes(status)) {
    notify(
      payment.userId,
      'payment',
      status === 'success' ? 'Payment received' : 'Payment failed',
      `Your ${payment.currency} ${payment.amount} payment is ${status}.`,
      '/payments',
    );
  }
  return payment;
}

export function listPaymentsForUser(userId) {
  return db
    .prepare('SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 200')
    .all(userId)
    .map(paymentFromRow);
}

export function adminStats() {
  const one = (sql) => db.prepare(sql).get().n;
  return {
    users: one('SELECT COUNT(*) AS n FROM users'),
    patients: one("SELECT COUNT(*) AS n FROM users WHERE role = 'patient'"),
    providersPending: one("SELECT COUNT(*) AS n FROM users WHERE role != 'patient' AND role != 'admin' AND status = 'pending'"),
    providersActive: one("SELECT COUNT(*) AS n FROM users WHERE role != 'patient' AND role != 'admin' AND status = 'active'"),
    providersSuspended: one("SELECT COUNT(*) AS n FROM users WHERE role != 'patient' AND role != 'admin' AND status = 'suspended'"),
    appointments: one('SELECT COUNT(*) AS n FROM appointments'),
    labOrders: one('SELECT COUNT(*) AS n FROM lab_orders'),
    pharmacyOrders: one('SELECT COUNT(*) AS n FROM pharmacy_orders'),
    prescriptions: one('SELECT COUNT(*) AS n FROM prescriptions'),
    payments: one('SELECT COUNT(*) AS n FROM payments'),
    paymentsSucceeded: one("SELECT COUNT(*) AS n FROM payments WHERE status = 'success'"),
    revenueGhs: db.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE status = 'success'").get().total,
    auditEntries: one('SELECT COUNT(*) AS n FROM audit_log'),
  };
}

export function listAllPayments(limit = 300) {
  return db
    .prepare('SELECT * FROM payments ORDER BY created_at DESC LIMIT ?')
    .all(Math.min(Math.max(Number(limit) || 300, 1), 1000))
    .map(paymentFromRow);
}

/* ---------- Consents (Act 843) ---------- */

export const CONSENT_SCOPES = ['health_records_share', 'family_circle', 'service_messages'];

export function listConsents(userId) {
  const rows = db.prepare('SELECT scope, granted, updated_at FROM consents WHERE user_id = ?').all(userId);
  const map = Object.fromEntries(rows.map((row) => [row.scope, { granted: row.granted === 1, updatedAt: row.updated_at }]));
  return CONSENT_SCOPES.map((scope) => ({
    scope,
    granted: map[scope]?.granted ?? false,
    updatedAt: map[scope]?.updatedAt ?? null,
  }));
}

export function setConsent(userId, scope, granted) {
  if (!CONSENT_SCOPES.includes(scope)) throw new RequestError('Unknown consent scope');
  if (typeof granted !== 'boolean') throw new RequestError('Consent value must be true or false');
  db.prepare(
    `INSERT INTO consents (user_id, scope, granted, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, scope) DO UPDATE SET granted = excluded.granted, updated_at = excluded.updated_at`,
  ).run(userId, scope, granted ? 1 : 0, nowIso());
  return { scope, granted };
}

/* ---------- Account data rights (Act 843) ---------- */

export function exportUserData(user) {
  const circle = db.prepare('SELECT * FROM circles WHERE id = ?').get(user.circle_id);
  const payments = listPaymentsForUser(user.id);
  const consents = listConsents(user.id);
  const profile = getProviderProfile(user.id);
  const prescriptions = listPrescriptionsForPatient(user.id, user.phone);
  const pharmacyOrders = listPharmacyOrdersForPatient(user.id);
  const labOrders = listLabOrders(user.id);
  return {
    exportedAt: nowIso(),
    account: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role ?? 'patient',
      status: user.status ?? 'active',
    },
    circle: circle ? getData(user.circle_id) : null,
    providerProfile: profile,
    patientProfile: getPatientProfile(user.id),
    prescriptions,
    pharmacyOrders,
    labOrders,
    payments,
    consents,
  };
}

export function deleteUserAccount(userId) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) throw new RequestError('User not found', 404);
  const circleId = user.circle_id;

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM consents WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM provider_profiles WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM payments WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM lab_orders WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM pharmacy_orders WHERE user_id = ?').run(userId);
    db.prepare(
      'UPDATE pharmacy_orders SET prescription_id = NULL WHERE prescription_id IN (SELECT id FROM prescriptions WHERE patient_user_id = ? OR prescriber_id = ?)',
    ).run(userId, userId);
    db.prepare('DELETE FROM prescriptions WHERE patient_user_id = ? OR prescriber_id = ?').run(userId, userId);
    db.prepare('UPDATE pharmacy_orders SET pharmacy_id = NULL WHERE pharmacy_id = ?').run(userId);
    db.prepare('UPDATE lab_orders SET lab_id = NULL WHERE lab_id = ?').run(userId);
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);

    const remaining = db.prepare('SELECT COUNT(*) AS count FROM users WHERE circle_id = ?').get(circleId);
    if (remaining.count === 0) {
      db.prepare('DELETE FROM members WHERE circle_id = ?').run(circleId);
      db.prepare('DELETE FROM appointments WHERE circle_id = ?').run(circleId);
      db.prepare('DELETE FROM reminders WHERE circle_id = ?').run(circleId);
      db.prepare('DELETE FROM activity WHERE circle_id = ?').run(circleId);
      db.prepare('DELETE FROM circles WHERE id = ?').run(circleId);
    }
    audit(null, 'account.deleted', `user=${userId} role=${user.role ?? 'patient'}`);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/* ---------- Facility management (hospitals & clinics) ---------- */

export function getFacilityProfile(userId) {
  const row = db.prepare('SELECT * FROM facility_profiles WHERE user_id = ?').get(userId);
  if (!row) return null;
  return {
    facilityType: row.facility_type,
    departments: JSON.parse(row.departments),
    bedsTotal: row.beds_total,
    bedsAvailable: row.beds_available,
    emergencyCapacity: row.emergency_capacity,
    updatedAt: row.updated_at,
  };
}

export function upsertFacilityProfile(user, input) {
  if (user.role !== 'hospital' || user.status !== 'active') {
    throw new RequestError('A verified hospital or clinic account is required', 403);
  }
  const facilityType =
    typeof input.facilityType === 'string' && ['hospital', 'clinic', 'maternity', 'diagnostic'].includes(input.facilityType)
      ? input.facilityType
      : null;
  const departments = Array.isArray(input.departments)
    ? input.departments
        .map((name) => String(name ?? '').trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 40)
    : [];
  const bedsTotal = input.bedsTotal === null || input.bedsTotal === undefined || input.bedsTotal === ''
    ? null
    : Number(input.bedsTotal);
  const bedsAvailable = input.bedsAvailable === null || input.bedsAvailable === undefined || input.bedsAvailable === ''
    ? null
    : Number(input.bedsAvailable);
  for (const value of [bedsTotal, bedsAvailable]) {
    if (value !== null && (!Number.isInteger(value) || value < 0 || value > 100000)) {
      throw new RequestError('Bed counts must be whole numbers');
    }
  }
  if (bedsTotal !== null && bedsAvailable !== null && bedsAvailable > bedsTotal) {
    throw new RequestError('Available beds cannot exceed total beds');
  }
  const emergencyCapacity = Number.isInteger(Number(input.emergencyCapacity))
    ? Math.max(0, Math.min(Number(input.emergencyCapacity), 10000))
    : 0;
  db.prepare(
    `INSERT INTO facility_profiles (user_id, facility_type, departments, beds_total, beds_available, emergency_capacity, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       facility_type = excluded.facility_type,
       departments = excluded.departments,
       beds_total = excluded.beds_total,
       beds_available = excluded.beds_available,
       emergency_capacity = excluded.emergency_capacity,
       updated_at = excluded.updated_at`,
  ).run(
    user.id,
    facilityType,
    JSON.stringify(departments),
    bedsTotal,
    bedsAvailable,
    emergencyCapacity,
    nowIso(),
  );
  return getFacilityProfile(user.id);
}

export function listFacilityProfiles() {
  return db
    .prepare(
      `SELECT f.*, u.name AS facility_name, p.facility_name AS profile_name, p.city, p.specialization
       FROM facility_profiles f
       JOIN users u ON u.id = f.user_id
       LEFT JOIN provider_profiles p ON p.user_id = f.user_id
       WHERE u.status = 'active' AND u.role = 'hospital'
       ORDER BY u.name`,
    )
    .all()
    .map((row) => ({
      userId: row.user_id,
      name: row.profile_name ?? row.facility_name,
      city: row.city,
      facilityType: row.facility_type,
      departments: JSON.parse(row.departments),
      bedsTotal: row.beds_total,
      bedsAvailable: row.beds_available,
      emergencyCapacity: row.emergency_capacity,
      updatedAt: row.updated_at,
    }));
}

/* ---------- Pharmacy catalogue & inventory ---------- */

export function listMedications() {
  return db
    .prepare('SELECT * FROM medications ORDER BY category, name')
    .all()
    .map((row) => ({
      id: row.id,
      name: row.name,
      strength: row.strength,
      form: row.form,
      category: row.category,
      description: row.description,
      basePrice: row.base_price,
    }));
}

function stockFromRow(row) {
  return {
    medicationId: row.medication_id,
    name: row.name,
    strength: row.strength,
    form: row.form,
    category: row.category,
    quantity: row.quantity,
    price: row.price ?? row.base_price,
    updatedAt: row.updated_at,
  };
}

const STOCK_SELECT = `
  SELECT s.*, m.name, m.strength, m.form, m.category, m.base_price
  FROM pharmacy_stock s JOIN medications m ON m.id = s.medication_id
`;

export function getPharmacyStock(user) {
  requireVerifiedPharmacy(user);
  return db
    .prepare(`${STOCK_SELECT} WHERE s.pharmacy_id = ? ORDER BY m.category, m.name`)
    .all(user.id)
    .map(stockFromRow);
}

export function setPharmacyStock(user, items) {
  requireVerifiedPharmacy(user);
  if (!Array.isArray(items) || items.length > 500) throw new RequestError('Invalid stock list');
  const seen = new Set();
  const clean = items.map((item) => {
    const medicationId = String(item?.medicationId ?? '');
    if (!db.prepare('SELECT 1 FROM medications WHERE id = ?').get(medicationId)) {
      throw new RequestError('Unknown medication in stock list');
    }
    if (seen.has(medicationId)) throw new RequestError('Duplicate medication in stock list');
    seen.add(medicationId);
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 1000000) {
      throw new RequestError('Stock quantities must be whole numbers');
    }
    const price = item?.price === null || item?.price === undefined || item?.price === ''
      ? null
      : Number(item.price);
    if (price !== null && (!Number.isFinite(price) || price < 0 || price > 1000000)) {
      throw new RequestError('Prices must be positive numbers');
    }
    return { medicationId, quantity, price };
  });
  db.exec('BEGIN');
  try {
    const upsert = db.prepare(
      `INSERT INTO pharmacy_stock (pharmacy_id, medication_id, quantity, price, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(pharmacy_id, medication_id) DO UPDATE SET
         quantity = excluded.quantity, price = excluded.price, updated_at = excluded.updated_at`,
    );
    const now = nowIso();
    for (const item of clean) upsert.run(user.id, item.medicationId, item.quantity, item.price, now);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return getPharmacyStock(user);
}

export function listVerifiedPharmacies() {
  return db
    .prepare(
      `SELECT u.id, u.name, p.facility_name, p.city,
              (SELECT COUNT(*) FROM pharmacy_stock s WHERE s.pharmacy_id = u.id AND s.quantity > 0) AS stock_count
       FROM users u
       LEFT JOIN provider_profiles p ON p.user_id = u.id
       WHERE u.role = 'pharmacy' AND u.status = 'active'
       ORDER BY u.name`,
    )
    .all()
    .map((row) => ({
      id: row.id,
      name: row.facility_name ?? row.name,
      city: row.city,
      stockCount: row.stock_count,
    }));
}

export function getPublicPharmacyStock(pharmacyId) {
  const owner = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'pharmacy' AND status = 'active'").get(pharmacyId);
  if (!owner) throw new RequestError('Pharmacy not found', 404);
  const pharmacy = listVerifiedPharmacies().find((p) => p.id === pharmacyId);
  return {
    pharmacy,
    items: db
      .prepare(`${STOCK_SELECT} WHERE s.pharmacy_id = ? AND s.quantity > 0 ORDER BY m.category, m.name`)
      .all(pharmacyId)
      .map(stockFromRow),
  };
}

/* ---------- Health readings (vitals) ---------- */

const READING_TYPES = {
  bp: { label: 'Blood pressure', unit: 'mmHg', fields: 2 },
  weight: { label: 'Weight', unit: 'kg', fields: 1 },
  glucose: { label: 'Blood glucose', unit: 'mmol/L', fields: 1 },
  temperature: { label: 'Temperature', unit: '°C', fields: 1 },
  heart_rate: { label: 'Heart rate', unit: 'bpm', fields: 1 },
  spo2: { label: 'Oxygen saturation', unit: '%', fields: 1 },
};

const READING_RANGES = {
  bp: [[50, 300], [30, 200]],
  weight: [[1, 500]],
  glucose: [[1, 60]],
  temperature: [[30, 45]],
  heart_rate: [[20, 250]],
  spo2: [[50, 100]],
};

function readingFromRow(row) {
  return {
    id: row.id,
    memberId: row.member_id,
    type: row.type,
    value: row.value,
    ...(row.value2 === null ? {} : { value2: row.value2 }),
    unit: row.unit,
    ...(row.note ? { note: row.note } : {}),
    measuredAt: row.measured_at,
    createdAt: row.created_at,
  };
}

export function addReading(circleId, input) {
  const member = getMember(circleId, String(input.memberId ?? 'self'));
  const type = String(input.type ?? '');
  const spec = READING_TYPES[type];
  if (!spec) throw new RequestError(`Reading type must be one of: ${Object.keys(READING_TYPES).join(', ')}`);
  const value = Number(input.value);
  const [min, max] = READING_RANGES[type][0];
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RequestError(`Value must be between ${min} and ${max} ${spec.unit}`);
  }
  let value2 = null;
  if (spec.fields === 2) {
    value2 = Number(input.value2);
    const [min2, max2] = READING_RANGES[type][1];
    if (!Number.isFinite(value2) || value2 < min2 || value2 > max2) {
      throw new RequestError(`Second value must be between ${min2} and ${max2} ${spec.unit}`);
    }
    if (type === 'bp' && value2 >= value) throw new RequestError('Diastolic must be lower than systolic');
  }
  const measuredAt =
    typeof input.measuredAt === 'string' && !Number.isNaN(Date.parse(input.measuredAt))
      ? new Date(input.measuredAt).toISOString()
      : nowIso();
  const note = typeof input.note === 'string' ? input.note.trim().slice(0, 200) || null : null;
  const id = makeId('rd');
  db.prepare(
    `INSERT INTO health_readings (circle_id, id, member_id, type, value, value2, unit, note, measured_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(circleId, id, member.id, type, value, value2, spec.unit, note, measuredAt, nowIso());
  addActivity(circleId, `Logged ${spec.label.toLowerCase()} for ${member.name}`, member.id);
  const reading = readingFromRow(db.prepare('SELECT * FROM health_readings WHERE circle_id = ? AND id = ?').get(circleId, id));
  return { reading, data: getData(circleId) };
}

export function deleteReading(circleId, id) {
  const row = db.prepare('SELECT * FROM health_readings WHERE circle_id = ? AND id = ?').get(circleId, id);
  if (!row) throw new RequestError('Reading not found', 404);
  db.prepare('DELETE FROM health_readings WHERE circle_id = ? AND id = ?').run(circleId, id);
  return getData(circleId);
}

/* ---------- Verified clinicians directory ---------- */

export function listVerifiedClinicians() {
  return db
    .prepare(
      `SELECT u.id, u.name, u.role, p.facility_name, p.specialization, p.license_number, p.city, p.bio
       FROM users u
       JOIN provider_profiles p ON p.user_id = u.id
       WHERE u.role IN ('doctor', 'nurse') AND u.status = 'active'
       ORDER BY u.role, u.name`,
    )
    .all()
    .map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      facilityName: row.facility_name,
      specialization: row.specialization,
      city: row.city,
      bio: row.bio,
      licenseVerified: Boolean(row.license_number),
    }));
}


/* ---------- Provider schedules & consultations ---------- */

const SCHEDULE_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function toMinutes(value) {
  const [h, m] = String(value).split(':').map(Number);
  return h * 60 + m;
}

function requireClinician(user) {
  if (!['doctor', 'nurse'].includes(user.role ?? 'patient') || user.status !== 'active') {
    throw new RequestError('A verified doctor or nurse account is required', 403);
  }
}

function normalizeSchedule(input) {
  const raw = Array.isArray(input?.slots) ? input.slots : Array.isArray(input?.schedule) ? input.schedule : null;
  if (!raw) throw new RequestError('Schedule slots are required');
  if (raw.length > 21) throw new RequestError('Too many schedule slots');
  const slots = [];
  const seen = new Set();
  for (const slot of raw) {
    const day = Number(slot?.day);
    const start = String(slot?.start ?? '');
    const end = String(slot?.end ?? '');
    if (!Number.isInteger(day) || day < 0 || day > 6) throw new RequestError('Schedule day must be 0-6');
    if (!SCHEDULE_TIME.test(start) || !SCHEDULE_TIME.test(end)) {
      throw new RequestError('Schedule times must use HH:MM (24-hour)');
    }
    if (toMinutes(end) <= toMinutes(start)) throw new RequestError('Schedule end must be after start');
    if (toMinutes(end) - toMinutes(start) > 12 * 60) throw new RequestError('Schedule blocks cannot exceed 12 hours');
    const key = `${day}|${start}|${end}`;
    if (seen.has(key)) continue;
    seen.add(key);
    slots.push({ day, start, end });
  }
  slots.sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
  return slots;
}

export function getProviderSchedule(userId) {
  const row = db.prepare('SELECT schedule FROM provider_schedules WHERE user_id = ?').get(userId);
  return row ? JSON.parse(row.schedule) : [];
}

export function setProviderSchedule(user, input) {
  requireClinician(user);
  const slots = normalizeSchedule(input);
  db.prepare(
    `INSERT INTO provider_schedules (user_id, schedule, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET schedule = excluded.schedule, updated_at = excluded.updated_at`,
  ).run(user.id, JSON.stringify(slots), nowIso());
  return slots;
}

function scheduleCovers(slots, date, time) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  const minutes = toMinutes(time);
  return slots.some((slot) => slot.day === day && minutes >= toMinutes(slot.start) && minutes < toMinutes(slot.end));
}

export function getClinicianDetail(id) {
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.role, p.facility_name, p.specialization, p.license_number, p.city, p.bio
       FROM users u JOIN provider_profiles p ON p.user_id = u.id
       WHERE u.id = ? AND u.role IN ('doctor', 'nurse') AND u.status = 'active'`,
    )
    .get(String(id));
  if (!row) throw new RequestError('Clinician not found', 404);
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    facilityName: row.facility_name,
    specialization: row.specialization,
    city: row.city,
    bio: row.bio,
    licenseVerified: Boolean(row.license_number),
    schedule: getProviderSchedule(row.id),
  };
}

function consultationFromRow(row) {
  return {
    id: row.id,
    doctorId: row.doctor_id,
    doctorName: row.doctor_name ?? null,
    memberId: row.member_id,
    memberName: row.member_name,
    date: row.date,
    time: row.time,
    mode: row.mode,
    reason: row.reason,
    status: row.status,
    appointmentId: row.appointment_id,
    createdAt: row.created_at,
    respondedAt: row.responded_at,
  };
}

export function createConsultationRequest(user, input) {
  const doctor = db
    .prepare("SELECT u.*, p.facility_name, p.city AS profile_city, p.specialization FROM users u LEFT JOIN provider_profiles p ON p.user_id = u.id WHERE u.id = ?")
    .get(String(input.doctorId ?? input.clinicianId ?? ''));
  if (!doctor || !['doctor', 'nurse'].includes(doctor.role) || doctor.status !== 'active') {
    throw new RequestError('Clinician not found', 404);
  }
  const member = getMember(user.circle_id, String(input.memberId ?? 'self'));
  const date = text(input.date, 'Date', 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new RequestError('Date must use YYYY-MM-DD');
  const today = nowIso().slice(0, 10);
  if (date < today) throw new RequestError('Pick a date in the future');
  const time = text(input.time, 'Time', 5);
  if (!SCHEDULE_TIME.test(time)) throw new RequestError('Time must use HH:MM (24-hour)');
  const mode = input.mode === 'In person' ? 'In person' : 'Virtual';
  const reason = text(input.reason, 'Reason for consultation', 500);
  const slots = getProviderSchedule(doctor.id);
  if (slots.length === 0) throw new RequestError('This clinician has not published availability yet', 409);
  if (!scheduleCovers(slots, date, time)) {
    throw new RequestError('That time is outside the clinician\u2019s published availability', 409);
  }

  const id = makeId('con');
  const appointmentId = makeId('a');
  let ref = makeRef();
  while (db.prepare('SELECT 1 FROM appointments WHERE circle_id = ? AND ref = ?').get(user.circle_id, ref)) {
    ref = makeRef();
  }
  const location = mode === 'Virtual' ? 'Virtual consultation' : doctor.facility_name ?? doctor.profile_city ?? 'In person';
  const createdAt = nowIso();

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO consultation_requests (id, doctor_id, patient_user_id, circle_id, member_id, member_name,
        date, time, mode, reason, status, appointment_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', ?, ?)`,
    ).run(id, doctor.id, user.id, user.circle_id, member.id, member.name, date, time, mode, reason, appointmentId, createdAt);
    db.prepare(
      `INSERT INTO appointments (circle_id, id, kind, patient_id, patient_name, provider_id, provider_name,
        detail, location, date, time, mode, reason, status, ref, fee, created_at, position)
       VALUES (?, ?, 'doctor', ?, ?, ?, ?, 'Consultation', ?, ?, ?, ?, ?, 'requested', ?, NULL, ?, ?)`,
    ).run(
      user.circle_id,
      appointmentId,
      member.id,
      member.name,
      doctor.id,
      doctor.name,
      location,
      date,
      time,
      mode,
      reason,
      ref,
      createdAt,
      nextPosition('appointments', user.circle_id),
    );
    addActivity(user.circle_id, `Requested a consultation with ${doctor.name} for ${member.name}`, member.id);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  audit(user.id, 'consultation.requested', `${id} doctor=${doctor.id} ${date} ${time}`);
  notify(doctor.id, 'consultation', 'New consultation request', `${member.name} requested ${date} ${time} (${mode}).`, '/provider');
  return { request: consultationFromRow(db.prepare('SELECT * FROM consultation_requests WHERE id = ?').get(id)), data: getData(user.circle_id) };
}

export function listConsultationRequests(doctor) {
  requireClinician(doctor);
  return db
    .prepare(
      `SELECT r.*, u.name AS doctor_name FROM consultation_requests r
       JOIN users u ON u.id = r.doctor_id
       WHERE r.doctor_id = ? ORDER BY r.created_at DESC LIMIT 300`,
    )
    .all(doctor.id)
    .map(consultationFromRow);
}

export function listConsultationRequestsForPatient(userId) {
  return db
    .prepare(
      `SELECT r.*, u.name AS doctor_name FROM consultation_requests r
       JOIN users u ON u.id = r.doctor_id
       WHERE r.patient_user_id = ? ORDER BY r.created_at DESC LIMIT 200`,
    )
    .all(userId)
    .map(consultationFromRow);
}

export function respondConsultationRequest(doctor, id, input) {
  requireClinician(doctor);
  const request = db.prepare('SELECT * FROM consultation_requests WHERE id = ? AND doctor_id = ?').get(String(id), doctor.id);
  if (!request) throw new RequestError('Request not found', 404);
  if (request.status !== 'requested') throw new RequestError('This request has already been answered', 409);
  const action = input.action === 'confirm' ? 'confirm' : input.action === 'decline' ? 'decline' : null;
  if (!action) throw new RequestError('Action must be confirm or decline');

  let date = request.date;
  let time = request.time;
  if (action === 'confirm' && (input.date || input.time)) {
    date = input.date ? text(input.date, 'Date', 10) : date;
    time = input.time ? text(input.time, 'Time', 5) : time;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new RequestError('Date must use YYYY-MM-DD');
    if (!SCHEDULE_TIME.test(time)) throw new RequestError('Time must use HH:MM (24-hour)');
    const slots = getProviderSchedule(doctor.id);
    if (slots.length > 0 && !scheduleCovers(slots, date, time)) {
      throw new RequestError('The new time is outside your published availability', 409);
    }
  }

  const status = action === 'confirm' ? 'confirmed' : 'declined';
  const appointmentStatus = action === 'confirm' ? 'confirmed' : 'cancelled';
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE consultation_requests SET status = ?, responded_at = ? WHERE id = ?').run(
      status,
      nowIso(),
      request.id,
    );
    db.prepare('UPDATE appointments SET status = ?, date = ?, time = ? WHERE id = ?').run(
      appointmentStatus,
      date,
      time,
      request.appointment_id,
    );
    addActivity(
      request.circle_id,
      `${doctor.name} ${action === 'confirm' ? 'confirmed' : 'declined'} the consultation for ${request.member_name}`,
      request.member_id,
    );
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  audit(doctor.id, `consultation.${action}`, request.id);
  notify(
    request.patient_user_id,
    'consultation',
    action === 'confirm' ? 'Consultation confirmed' : 'Consultation declined',
    `${doctor.name} ${action === 'confirm' ? 'confirmed' : 'declined'} your ${date} ${time} request for ${request.member_name}.`,
    '/appointments',
  );
  return consultationFromRow(db.prepare('SELECT * FROM consultation_requests WHERE id = ?').get(request.id));
}

/* ---------- Patient profile ---------- */

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const SEXES = ['female', 'male', 'other'];

function profileFromRow(row) {
  if (!row) return null;
  return {
    name: row.user_name,
    dateOfBirth: row.date_of_birth,
    sex: row.sex,
    bloodGroup: row.blood_group,
    nhisNumber: row.nhis_number,
    allergies: JSON.parse(row.allergies),
    heightCm: row.height_cm,
    weightKg: row.weight_kg,
    emergencyName: row.emergency_name,
    emergencyRelation: row.emergency_relation,
    emergencyPhone: row.emergency_phone,
    updatedAt: row.updated_at,
  };
}

export function getPatientProfile(userId) {
  const row = db
    .prepare('SELECT p.*, u.name AS user_name FROM patient_profiles p JOIN users u ON u.id = p.user_id WHERE p.user_id = ?')
    .get(userId);
  return profileFromRow(row);
}

function optText(value, max = 160) {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  if (trimmed.length > max) throw new RequestError('Profile field is too long');
  return trimmed || null;
}

function optNumber(value, min, max, label) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) {
    throw new RequestError(`${label} must be between ${min} and ${max}`);
  }
  return num;
}

export function upsertPatientProfile(user, input) {
  const dateOfBirth = optText(input.dateOfBirth, 10);
  if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
    throw new RequestError('Date of birth must use YYYY-MM-DD');
  }
  const sex = optText(input.sex, 10);
  if (sex && !SEXES.includes(sex)) throw new RequestError(`Sex must be one of: ${SEXES.join(', ')}`);
  const bloodGroup = optText(input.bloodGroup, 3);
  if (bloodGroup && !BLOOD_GROUPS.includes(bloodGroup)) {
    throw new RequestError(`Blood group must be one of: ${BLOOD_GROUPS.join(', ')}`);
  }
  const nhisNumber = optText(input.nhisNumber, 20);
  if (nhisNumber && !/^[0-9A-Za-z-]{4,20}$/.test(nhisNumber)) {
    throw new RequestError('Enter a valid NHIS number');
  }
  const allergies = Array.isArray(input.allergies)
    ? input.allergies.map((a) => String(a ?? '').trim().slice(0, 80)).filter(Boolean).slice(0, 20)
    : [];
  const heightCm = optNumber(input.heightCm, 50, 250, 'Height');
  const weightKg = optNumber(input.weightKg, 20, 400, 'Weight');
  const emergencyPhone = optText(input.emergencyPhone, 30);
  if (emergencyPhone && !/^\+?[0-9\s()-]{7,30}$/.test(emergencyPhone)) {
    throw new RequestError('Enter a valid emergency contact phone');
  }

  const name = optText(input.name, 80);
  if (name) {
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, user.id);
  }

  db.prepare(
    `INSERT INTO patient_profiles (user_id, date_of_birth, sex, blood_group, nhis_number, allergies,
      height_cm, weight_kg, emergency_name, emergency_relation, emergency_phone, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       date_of_birth = excluded.date_of_birth,
       sex = excluded.sex,
       blood_group = excluded.blood_group,
       nhis_number = excluded.nhis_number,
       allergies = excluded.allergies,
       height_cm = excluded.height_cm,
       weight_kg = excluded.weight_kg,
       emergency_name = excluded.emergency_name,
       emergency_relation = excluded.emergency_relation,
       emergency_phone = excluded.emergency_phone,
       updated_at = excluded.updated_at`,
  ).run(
    user.id,
    dateOfBirth,
    sex,
    bloodGroup,
    nhisNumber,
    JSON.stringify(allergies),
    heightCm,
    weightKg,
    optText(input.emergencyName, 80),
    optText(input.emergencyRelation, 40),
    emergencyPhone,
    nowIso(),
  );
  return getPatientProfile(user.id);
}

export function changeUserPin(userId, currentPin, newPin, keepToken) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) throw new RequestError('User not found', 404);
  if (!checkPin(String(currentPin ?? ''), user.pin_hash)) {
    throw new RequestError('Current PIN is incorrect', 401);
  }
  const pin = String(newPin ?? '');
  if (!/^\d{4,8}$/.test(pin)) throw new RequestError('New PIN must be 4 to 8 digits');
  if (checkPin(pin, user.pin_hash)) throw new RequestError('New PIN must be different');
  db.prepare('UPDATE users SET pin_hash = ? WHERE id = ?').run(hashPin(pin), userId);
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token != ?').run(userId, keepToken);
  audit(userId, 'auth.pin_changed');
}

export function rescheduleConsultation(user, id, input) {
  const request = db.prepare('SELECT * FROM consultation_requests WHERE id = ? AND patient_user_id = ?').get(String(id), user.id);
  if (!request) throw new RequestError('Request not found', 404);
  if (request.status !== 'requested') throw new RequestError('Only pending requests can be rescheduled', 409);

  const date = text(input.date, 'Date', 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new RequestError('Date must use YYYY-MM-DD');
  if (date < nowIso().slice(0, 10)) throw new RequestError('Pick a date in the future');
  const time = text(input.time, 'Time', 5);
  if (!SCHEDULE_TIME.test(time)) throw new RequestError('Time must use HH:MM (24-hour)');

  const doctor = db.prepare('SELECT * FROM users WHERE id = ?').get(request.doctor_id);
  const slots = getProviderSchedule(doctor.id);
  if (slots.length > 0 && !scheduleCovers(slots, date, time)) {
    throw new RequestError('That time is outside the clinician\u2019s published availability', 409);
  }

  db.exec('BEGIN');
  try {
    db.prepare('UPDATE consultation_requests SET date = ?, time = ? WHERE id = ?').run(date, time, request.id);
    db.prepare('UPDATE appointments SET date = ?, time = ? WHERE id = ?').run(date, time, request.appointment_id);
    addActivity(request.circle_id, `Rescheduled the consultation with ${doctor.name} to ${date} ${time}`, request.member_id);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  audit(user.id, 'consultation.rescheduled', `${request.id} -> ${date} ${time}`);
  notify(request.doctor_id, 'consultation', 'Consultation rescheduled', `${request.member_name} moved the request to ${date} ${time}.`, '/provider');
  return consultationFromRow(db.prepare('SELECT * FROM consultation_requests WHERE id = ?').get(request.id));
}

/* ---------- Notifications ---------- */

export function notify(userId, kind, title, body, link = null) {
  if (!userId) return;
  db.prepare(
    'INSERT INTO notifications (id, user_id, kind, title, body, link, read_at, created_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?)',
  ).run(makeId('ntf'), userId, kind, String(title).slice(0, 140), String(body).slice(0, 400), link, nowIso());
}

function notificationFromRow(row) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    link: row.link,
    read: row.read_at != null,
    createdAt: row.created_at,
  };
}

export function listNotifications(userId, { unreadOnly = false, limit = 100 } = {}) {
  const where = unreadOnly ? 'WHERE user_id = ? AND read_at IS NULL' : 'WHERE user_id = ?';
  return db
    .prepare(`SELECT * FROM notifications ${where} ORDER BY created_at DESC LIMIT ?`)
    .all(userId, Math.min(limit, 200))
    .map(notificationFromRow);
}

export function unreadNotificationCount(userId) {
  return db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL').get(userId).n;
}

export function markNotificationsRead(userId, id = null) {
  if (id) {
    db.prepare('UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?').run(nowIso(), String(id), userId);
  } else {
    db.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL').run(nowIso(), userId);
  }
}
