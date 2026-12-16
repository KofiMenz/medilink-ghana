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

export function resetDemo(circleId) {
  db.prepare('DELETE FROM activity WHERE circle_id = ?').run(circleId);
  db.prepare('DELETE FROM reminders WHERE circle_id = ?').run(circleId);
  db.prepare('DELETE FROM appointments WHERE circle_id = ?').run(circleId);
  db.prepare('DELETE FROM members WHERE circle_id = ?').run(circleId);
  seedFamily(circleId);
  return getData(circleId);
}
