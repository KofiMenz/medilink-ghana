import { Buffer } from 'node:buffer';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  RequestError,
  USER_ROLES,
  addMember,
  addReading,
  addReminder,
  audit,
  bookAppointment,
  cancelAppointment,
  db,
  getData,
  joinCircle,
  cancelLabOrder,
  cancelPrescription,
  CONSENT_SCOPES,
  deleteUserAccount,
  exportUserData,
  getFacilityProfile,
  listFacilityProfiles,
  upsertFacilityProfile,
  listConsents,
  setConsent,
  getPatientProfile,
  upsertPatientProfile,
  changeUserPin,
  getProviderSchedule,
  setProviderSchedule,
  getClinicianDetail,
  createConsultationRequest,
  listConsultationRequests,
  listConsultationRequestsForPatient,
  respondConsultationRequest,
  rescheduleConsultation,
  listNotifications,
  unreadNotificationCount,
  markNotificationsRead,
  listVerifiedClinicians,
  listMedications,
  getPharmacyStock,
  setPharmacyStock,
  listVerifiedPharmacies,
  getPublicPharmacyStock,
  createLabOrder,
  createPharmacyOrder,
  createPrescription,
  getProviderProfile,
  listAudit,
  listLabOrders,
  listLabOrdersForStaff,
  listLabTests,
  listPharmacyOrdersForPatient,
  listPharmacyOrdersForPharmacy,
  listPrescriptionsByPrescriber,
  listPrescriptionsForPatient,
  listUsers,
  login,
  logout,
  markTaken,
  register,
  requireAdmin,
  resetDemo,
  setPermission,
  setUserStatus,
  toggleReminder,
  updateLabOrderStatus,
  updatePharmacyOrder,
  upsertProviderProfile,
  userForToken,
  createPaymentRecord,
  deleteReading,
  getPaymentByReference,
  adminStats,
  listAllPayments,
  listPaymentsForUser,
  updatePaymentStatus,
} from './db.mjs';
import {
  initializePaystack,
  paymentProvider,
  verifyPaystackSignature,
  verifyWithProvider,
} from './payments.mjs';

const PORT = Number(process.env.PORT ?? 4000);
const HOST = process.env.HOST ?? '0.0.0.0';
const MAX_BODY = 256 * 1024;
const ADMIN_HTML = join(dirname(fileURLToPath(import.meta.url)), 'admin.html');
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

function send(res, status, payload) {
  const body = payload === undefined ? '' : JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...corsHeaders,
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new RequestError('Request body is too large', 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new RequestError('Request body must be valid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function tokenFrom(req) {
  const header = String(req.headers.authorization ?? '');
  return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
}

const AUTH_WINDOW_MS = 10 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 10;
const authAttempts = new Map();

function authRateLimit(key) {
  const now = Date.now();
  const hits = (authAttempts.get(key) ?? []).filter((t) => now - t < AUTH_WINDOW_MS);
  if (hits.length >= AUTH_MAX_ATTEMPTS) {
    authAttempts.set(key, hits);
    throw new RequestError('Too many attempts — please wait a few minutes and try again', 429);
  }
  hits.push(now);
  authAttempts.set(key, hits);
  if (authAttempts.size > 10000) authAttempts.clear();
}

function readRaw(req, maxBytes = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new RequestError('Request body is too large', 413));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  const method = req.method ?? 'GET';
  let path = '/';
  try {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    path = url.pathname.replace(/\/+$/, '') || '/';
    const client = req.socket.remoteAddress ?? '-';
    res.on('finish', () =>
      console.log(`${new Date().toISOString()} ${client} ${method} ${path} ${res.statusCode}`),
    );

    if (method === 'OPTIONS') {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }

    if (method === 'GET' && path === '/health') {
      send(res, 200, { ok: true, service: 'medilink-api', time: new Date().toISOString() });
      return;
    }

    if (method === 'GET' && (path === '/admin' || path === '/admin/')) {
      try {
        const html = await readFile(ADMIN_HTML, 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...corsHeaders });
        res.end(html);
      } catch {
        send(res, 500, { error: 'Admin console unavailable' });
      }
      return;
    }

    if (method === 'POST' && path === '/api/payments/webhook') {
      const raw = await readRaw(req);
      const signature = String(req.headers['x-paystack-signature'] ?? '');
      if (!verifyPaystackSignature(raw, signature)) {
        throw new RequestError('Invalid webhook signature', 401);
      }
      let event;
      try {
        event = JSON.parse(raw.toString('utf8'));
      } catch {
        throw new RequestError('Invalid webhook payload');
      }
      if (event?.event === 'charge.success' && event?.data?.reference) {
        updatePaymentStatus(String(event.data.reference), 'success');
        audit(null, 'payment.webhook_success', String(event.data.reference));
      }
      send(res, 200, { received: true });
      return;
    }

    if (method === 'POST' && path === '/api/auth/register') {
      const body = await readJson(req);
      authRateLimit(`register:${client}`);
      send(res, 201, register(body));
      return;
    }

    if (method === 'POST' && path === '/api/auth/login') {
      const body = await readJson(req);
      authRateLimit(`login:${client}:${String(body.phone ?? '').trim()}`);
      const session = login(body.phone, body.pin);
      send(res, 200, session);
      return;
    }

    if (method === 'POST' && path === '/api/auth/logout') {
      const token = tokenFrom(req);
      const owner = userForToken(token);
      logout(token);
      if (owner) audit(owner.id, 'auth.logout');
      send(res, 204);
      return;
    }

    const user = userForToken(tokenFrom(req));
    if (!user) throw new RequestError('Sign in required', 401);
    const circleId = user.circle_id;

    if (method === 'GET' && path === '/api/bootstrap') {
      send(res, 200, { data: getData(circleId) });
      return;
    }

    if (method === 'GET' && path === '/api/me') {
      send(res, 200, {
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role ?? 'patient',
          status: user.status ?? 'active',
        },
        circleCode: getData(circleId).circleCode,
      });
      return;
    }

    if (method === 'POST' && path === '/api/appointments') {
      const body = await readJson(req);
      const result = bookAppointment(circleId, body);
      audit(user.id, 'appointment.booked', `${result.appointment.ref} ${result.appointment.detail}`);
      send(res, 201, result);
      return;
    }

    const cancelMatch = path.match(/^\/api\/appointments\/([^/]+)\/cancel$/);
    if (method === 'PATCH' && cancelMatch) {
      const data = cancelAppointment(circleId, decodeURIComponent(cancelMatch[1]));
      audit(user.id, 'appointment.cancelled', decodeURIComponent(cancelMatch[1]));
      send(res, 200, { data });
      return;
    }

    if (method === 'POST' && path === '/api/reminders') {
      const body = await readJson(req);
      const result = addReminder(circleId, body);
      audit(user.id, 'reminder.added', result.reminder.medicine);
      send(res, 201, result);
      return;
    }

    const toggleMatch = path.match(/^\/api\/reminders\/([^/]+)\/toggle$/);
    if (method === 'PATCH' && toggleMatch) {
      send(res, 200, { data: toggleReminder(circleId, decodeURIComponent(toggleMatch[1])) });
      return;
    }

    const takenMatch = path.match(/^\/api\/reminders\/([^/]+)\/taken$/);
    if (method === 'POST' && takenMatch) {
      send(res, 200, { data: markTaken(circleId, decodeURIComponent(takenMatch[1])) });
      return;
    }

    if (method === 'POST' && path === '/api/readings') {
      const body = await readJson(req);
      const result = addReading(circleId, body);
      audit(user.id, 'reading.added', `${result.reading.type} for ${result.reading.memberId}`);
      send(res, 201, result);
      return;
    }

    const readingMatch = path.match(/^\/api\/readings\/([^/]+)$/);
    if (method === 'DELETE' && readingMatch) {
      send(res, 200, { data: deleteReading(circleId, decodeURIComponent(readingMatch[1])) });
      return;
    }

    const permissionMatch = path.match(/^\/api\/members\/([^/]+)\/permissions$/);
    if (method === 'PATCH' && permissionMatch) {
      const body = await readJson(req);
      send(res, 200, {
        data: setPermission(circleId, decodeURIComponent(permissionMatch[1]), body.key, body.value),
      });
      return;
    }

    if (method === 'POST' && path === '/api/circles/join') {
      const body = await readJson(req);
      send(res, 200, { data: joinCircle(user, body) });
      return;
    }

    if (method === 'POST' && path === '/api/members') {
      const body = await readJson(req);
      const result = addMember(circleId, body);
      audit(user.id, 'member.added', result.member.name);
      send(res, 201, result);
      return;
    }

    if (method === 'GET' && path === '/api/provider/me') {
      send(res, 200, {
        role: user.role ?? 'patient',
        status: user.status ?? 'active',
        profile: getProviderProfile(user.id),
      });
      return;
    }

    if (method === 'PUT' && path === '/api/provider/me') {
      if (!USER_ROLES.includes(user.role) || user.role === 'patient' || user.role === 'admin') {
        throw new RequestError('Only healthcare provider accounts have provider profiles', 403);
      }
      const body = await readJson(req);
      const profile = upsertProviderProfile(user.id, body);
      audit(user.id, 'provider.profile_updated', user.role);
      send(res, 200, { profile });
      return;
    }

    if (method === 'GET' && path === '/api/admin/users') {
      requireAdmin(user);
      send(res, 200, {
        users: listUsers({ role: url.searchParams.get('role') ?? undefined, status: url.searchParams.get('status') ?? undefined }),
      });
      return;
    }

    const statusMatch = path.match(/^\/api\/admin\/users\/([^/]+)\/status$/);
    if (method === 'POST' && statusMatch) {
      requireAdmin(user);
      const body = await readJson(req);
      const targetId = decodeURIComponent(statusMatch[1]);
      const result = setUserStatus(targetId, body.status);
      audit(user.id, 'admin.user_status', `${targetId} -> ${result.status}`);
      send(res, 200, { data: result });
      return;
    }

    if (method === 'GET' && path === '/api/admin/audit') {
      requireAdmin(user);
      send(res, 200, { entries: listAudit(url.searchParams.get('limit')) });
      return;
    }

    /* Laboratory */
    if (method === 'GET' && path === '/api/lab/tests') {
      send(res, 200, { tests: listLabTests() });
      return;
    }

    if (method === 'POST' && path === '/api/lab/orders') {
      const body = await readJson(req);
      const order = createLabOrder(user, body);
      audit(user.id, 'lab.order_created', `${order.id} total=${order.total}`);
      send(res, 201, { order });
      return;
    }

    if (method === 'GET' && path === '/api/lab/orders') {
      if (['laboratory', 'hospital', 'admin'].includes(user.role ?? 'patient') && user.status === 'active') {
        send(res, 200, { orders: listLabOrdersForStaff() });
      } else {
        send(res, 200, { orders: listLabOrders(user.id) });
      }
      return;
    }

    const labCancelMatch = path.match(/^\/api\/lab\/orders\/([^/]+)\/cancel$/);
    if (method === 'POST' && labCancelMatch) {
      send(res, 200, { order: cancelLabOrder(user.id, decodeURIComponent(labCancelMatch[1])) });
      return;
    }

    const labStatusMatch = path.match(/^\/api\/lab\/orders\/([^/]+)\/status$/);
    if (method === 'PATCH' && labStatusMatch) {
      const body = await readJson(req);
      const order = updateLabOrderStatus(user, decodeURIComponent(labStatusMatch[1]), body.status, body);
      audit(user.id, 'lab.order_status', `${order.id} -> ${order.status}`);
      send(res, 200, { order });
      return;
    }

    /* Prescriptions */
    if (method === 'POST' && path === '/api/prescriptions') {
      const body = await readJson(req);
      const prescription = createPrescription(user, body);
      audit(user.id, 'rx.created', `${prescription.id} -> ${prescription.patientPhone}`);
      send(res, 201, { prescription });
      return;
    }

    if (method === 'GET' && path === '/api/prescriptions') {
      if (['doctor', 'hospital'].includes(user.role ?? 'patient') && user.status === 'active') {
        send(res, 200, { prescriptions: listPrescriptionsByPrescriber(user.id) });
      } else {
        send(res, 200, { prescriptions: listPrescriptionsForPatient(user.id, user.phone) });
      }
      return;
    }

    const rxCancelMatch = path.match(/^\/api\/prescriptions\/([^/]+)\/cancel$/);
    if (method === 'POST' && rxCancelMatch) {
      const prescription = cancelPrescription(user, decodeURIComponent(rxCancelMatch[1]));
      audit(user.id, 'rx.cancelled', prescription.id);
      send(res, 200, { prescription });
      return;
    }

    /* Pharmacy orders */
    if (method === 'POST' && path === '/api/pharmacy/orders') {
      const body = await readJson(req);
      const order = createPharmacyOrder(user, body);
      audit(user.id, 'pharmacy.order_created', `${order.id} rx=${order.prescriptionId ?? '-'}`);
      send(res, 201, { order });
      return;
    }

    if (method === 'GET' && path === '/api/pharmacy/orders') {
      if ((user.role ?? 'patient') === 'pharmacy') {
        send(res, 200, { orders: listPharmacyOrdersForPharmacy(user) });
      } else {
        send(res, 200, { orders: listPharmacyOrdersForPatient(user.id) });
      }
      return;
    }

    const pharmMatch = path.match(/^\/api\/pharmacy\/orders\/([^/]+)$/);
    if (method === 'PATCH' && pharmMatch) {
      const body = await readJson(req);
      const order = updatePharmacyOrder(user, decodeURIComponent(pharmMatch[1]), body);
      audit(user.id, 'pharmacy.order_status', `${order.id} -> ${order.status}`);
      send(res, 200, { order });
      return;
    }

    /* Medication catalogue & pharmacy inventory */
    if (method === 'GET' && path === '/api/medications') {
      send(res, 200, { medications: listMedications() });
      return;
    }

    if (method === 'GET' && path === '/api/pharmacy/stock') {
      send(res, 200, { stock: getPharmacyStock(user) });
      return;
    }

    if (method === 'PUT' && path === '/api/pharmacy/stock') {
      const body = await readJson(req);
      const stock = setPharmacyStock(user, body.items);
      audit(user.id, 'pharmacy.stock_updated', `${stock.length} items`);
      send(res, 200, { stock });
      return;
    }

    if (method === 'GET' && path === '/api/clinicians') {
      send(res, 200, { clinicians: listVerifiedClinicians() });
      return;
    }

    const clinicianMatch = path.match(/^\/api\/clinicians\/([^/]+)$/);
    if (method === 'GET' && clinicianMatch) {
      send(res, 200, { clinician: getClinicianDetail(decodeURIComponent(clinicianMatch[1])) });
      return;
    }

    if (method === 'GET' && path === '/api/provider/schedule') {
      send(res, 200, { schedule: getProviderSchedule(user.id) });
      return;
    }

    if (method === 'PUT' && path === '/api/provider/schedule') {
      const body = await readJson(req);
      const schedule = setProviderSchedule(user, body);
      audit(user.id, 'provider.schedule_updated', `${schedule.length} slots`);
      send(res, 200, { schedule });
      return;
    }

    if (method === 'POST' && path === '/api/consultations') {
      const body = await readJson(req);
      const result = createConsultationRequest(user, body);
      send(res, 201, result);
      return;
    }

    if (method === 'GET' && path === '/api/consultations') {
      if (['doctor', 'nurse'].includes(user.role ?? 'patient')) {
        send(res, 200, { requests: listConsultationRequests(user) });
      } else {
        send(res, 200, { requests: listConsultationRequestsForPatient(user.id) });
      }
      return;
    }

    const consultReschedMatch = path.match(/^\/api\/consultations\/([^/]+)\/reschedule$/);
    if (method === 'POST' && consultReschedMatch) {
      const body = await readJson(req);
      const request = rescheduleConsultation(user, decodeURIComponent(consultReschedMatch[1]), body);
      send(res, 200, { request });
      return;
    }

    const consultRespondMatch = path.match(/^\/api\/consultations\/([^/]+)\/respond$/);
    if (method === 'POST' && consultRespondMatch) {
      const body = await readJson(req);
      const request = respondConsultationRequest(user, decodeURIComponent(consultRespondMatch[1]), body);
      send(res, 200, { request });
      return;
    }

    if (method === 'GET' && path === '/api/pharmacies') {
      send(res, 200, { pharmacies: listVerifiedPharmacies() });
      return;
    }

    const pharmStockMatch = path.match(/^\/api\/pharmacies\/([^/]+)\/stock$/);
    if (method === 'GET' && pharmStockMatch) {
      send(res, 200, getPublicPharmacyStock(decodeURIComponent(pharmStockMatch[1])));
      return;
    }

    /* Payments */
    if (method === 'POST' && path === '/api/payments/initialize') {
      const provider = paymentProvider();
      if (!provider) throw new RequestError('Online payments are not configured yet', 503);
      const body = await readJson(req);
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
        throw new RequestError('Amount must be between 0.01 and 100,000 GHS');
      }
      const kind = String(body.kind ?? 'general').slice(0, 60);
      const reference = `MLP-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`;
      const payment = createPaymentRecord(user.id, {
        provider,
        reference,
        amount,
        kind,
        metadata: { description: String(body.description ?? '').slice(0, 200) || null },
      });
      try {
        const init = await initializePaystack({
          email: `${user.phone.replace(/\D/g, '')}@medilink.gh`,
          amountPesewas: Math.round(amount * 100),
          reference,
          callbackUrl: String(body.callbackUrl ?? '').slice(0, 500) || undefined,
          metadata: { kind, paymentId: payment.id, userId: user.id },
        });
        send(res, 201, { payment, authorizationUrl: init.authorizationUrl });
      } catch (error) {
        updatePaymentStatus(reference, 'failed');
        throw error;
      }
      return;
    }

    if (method === 'GET' && path === '/api/payments') {
      send(res, 200, { payments: listPaymentsForUser(user.id) });
      return;
    }

    const payVerifyMatch = path.match(/^\/api\/payments\/([^/]+)\/verify$/);
    if (method === 'GET' && payVerifyMatch) {
      const reference = decodeURIComponent(payVerifyMatch[1]);
      const payment = getPaymentByReference(reference);
      if (!payment) throw new RequestError('Payment not found', 404);
      if (payment.userId !== user.id && (user.role ?? 'patient') !== 'admin') {
        throw new RequestError('Payment not found', 404);
      }
      if (payment.status === 'pending') {
        const result = await verifyWithProvider(payment.provider, reference);
        updatePaymentStatus(reference, result.status);
      }
      send(res, 200, { payment: getPaymentByReference(reference) });
      return;
    }

    if (method === 'GET' && path === '/api/admin/stats') {
      requireAdmin(user);
      send(res, 200, { stats: adminStats() });
      return;
    }

    if (method === 'GET' && path === '/api/admin/payments') {
      requireAdmin(user);
      send(res, 200, { payments: listAllPayments(url.searchParams.get('limit')) });
      return;
    }

    if (method === 'POST' && path === '/api/auth/change-pin') {
      const body = await readJson(req);
      changeUserPin(user.id, body.currentPin, body.newPin, tokenFrom(req));
      send(res, 204);
      return;
    }

    if (method === 'GET' && path === '/api/profile') {
      send(res, 200, { profile: getPatientProfile(user.id) });
      return;
    }

    if (method === 'PUT' && path === '/api/profile') {
      const body = await readJson(req);
      const profile = upsertPatientProfile(user, body);
      audit(user.id, 'profile.updated');
      send(res, 200, { profile });
      return;
    }

    if (method === 'GET' && path === '/api/notifications') {
      const unreadOnly = url.searchParams.get('unread') === '1';
      send(res, 200, {
        notifications: listNotifications(user.id, { unreadOnly }),
        unread: unreadNotificationCount(user.id),
      });
      return;
    }

    if (method === 'POST' && path === '/api/notifications/read') {
      const body = await readJson(req).catch(() => ({}));
      markNotificationsRead(user.id, body.id ? String(body.id) : null);
      send(res, 200, { unread: unreadNotificationCount(user.id) });
      return;
    }

    /* Consents */
    if (method === 'GET' && path === '/api/consents') {
      send(res, 200, { consents: listConsents(user.id), scopes: CONSENT_SCOPES });
      return;
    }

    if (method === 'PUT' && path === '/api/consents') {
      const body = await readJson(req);
      const result = setConsent(user.id, String(body.scope ?? ''), body.granted === true);
      audit(user.id, 'consent.updated', `${result.scope} -> ${result.granted}`);
      send(res, 200, { consent: result });
      return;
    }

    /* Facility management */
    if (method === 'GET' && path === '/api/facility/me') {
      send(res, 200, { facility: getFacilityProfile(user.id) });
      return;
    }

    if (method === 'PUT' && path === '/api/facility/me') {
      const body = await readJson(req);
      const facility = upsertFacilityProfile(user, body);
      audit(user.id, 'facility.updated', user.role);
      send(res, 200, { facility });
      return;
    }

    if (method === 'GET' && path === '/api/facilities') {
      send(res, 200, { facilities: listFacilityProfiles() });
      return;
    }

    /* Account data rights */
    if (method === 'GET' && path === '/api/account/export') {
      audit(user.id, 'account.export');
      send(res, 200, { data: exportUserData(user) });
      return;
    }

    if (method === 'DELETE' && path === '/api/account') {
      const body = await readJson(req).catch(() => ({}));
      if (body.confirm !== 'DELETE') {
        throw new RequestError("Send { confirm: 'DELETE' } to permanently delete your account", 400);
      }
      deleteUserAccount(user.id);
      send(res, 200, { deleted: true });
      return;
    }

    if (method === 'POST' && path === '/api/reset') {
      send(res, 200, { data: resetDemo(circleId) });
      return;
    }

    throw new RequestError('Route not found', 404);
  } catch (error) {
    const status = error instanceof RequestError ? error.status : 500;
    if (status >= 500) console.error('[api]', error);
    if (!res.headersSent) {
      send(res, status, { error: status >= 500 ? 'Internal server error' : error.message });
    }
  }
});

server.listen(PORT, HOST, () => {
  const urls = new Set([`http://localhost:${PORT}`]);
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === 'IPv4' && !entry.internal) urls.add(`http://${entry.address}:${PORT}`);
    }
  }
  console.log(`MEDILINK API listening on ${HOST}:${PORT}`);
  for (const url of urls) console.log(`  ${url}`);
  console.log('Demo login: 024 000 0001 / PIN 1234');
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
