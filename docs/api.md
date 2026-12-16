# MediLink Ghana — API Documentation

Base URL: `http://<host>:<port>/api` (development default `http://localhost:4000/api`).
The admin web console is served at `/admin` on the same origin.

## Conventions

- **Auth**: `POST /api/auth/login` or `/api/auth/register` returns a bearer `token`.
  Send it on every authenticated request as `Authorization: Bearer <token>`.
  Sessions expire after 7 days. `POST /api/auth/logout` revokes the token.
- **Content type**: `application/json` for all request bodies. Responses are JSON.
- **Errors**: `{ "error": "message" }` with an appropriate HTTP status
  (`400` validation, `401` unauthenticated/bad credentials, `403` forbidden,
  `404` not found, `409` conflict, `429` rate limited, `503` integration not configured).
- **Rate limiting**: auth endpoints are limited to 10 attempts per 10 minutes
  (login: per IP+phone, register: per IP).
- **Audit**: sensitive mutations are written to `audit_log` (visible in the admin console).

## Roles & verification

Roles: `patient` (default), `doctor`, `nurse`, `hospital`, `pharmacy`, `laboratory`, `admin`.
Provider accounts register as `pending` until an admin sets them `active` via
`POST /api/admin/users/:id/status` (`active` | `suspended`). Admin accounts are
provisioned via `MEDILINK_ADMIN_PHONE/PIN/NAME` env vars, never self-assigned.

---

## Auth & account

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | — | `{ name, phone, pin, role? }` → `{ token, user }`. Ghana phone format; PIN 4–8 digits. |
| POST | `/auth/login` | — | `{ phone, pin }` → `{ token, user, expiresAt }`. |
| POST | `/auth/logout` | Bearer | Revokes the session token. |
| POST | `/auth/change-pin` | Bearer | `{ currentPin, newPin }` — 204; revokes all other sessions. |
| GET | `/me` | Bearer | Current user incl. `role`, `status`, `circleId`. |
| GET | `/bootstrap` | Bearer | Full circle data: members, appointments, reminders, readings, consultations-adjacent data. |
| GET | `/account/export` | Bearer | GDPR/Act 843 export: `{ data }` with profile, circle, consents, payments, provider/patient profiles. |
| DELETE | `/account` | Bearer | `{ confirm: "DELETE" }` — permanently deletes the account and associated data. |

## Patient profile

| Method | Path | Description |
|---|---|---|
| GET | `/profile` | `{ profile }` — DOB, sex, blood group, NHIS, allergies, height/weight, emergency contact. |
| PUT | `/profile` | Upsert profile fields (all optional; validated server-side). Also updates `name` on the user record when provided. |

## Family circle

| Method | Path | Description |
|---|---|---|
| POST | `/circles/join` | `{ code }` — join a circle by its `MEDI-XXXX` invite code. |
| POST | `/members` | Add a circle member `{ name, relationship, dateOfBirth?, ... }`. |
| PATCH | `/members/:id/permissions` | Update what circle members can view/do. |

## Appointments & consultations

| Method | Path | Description |
|---|---|---|
| POST | `/appointments` | Book against the static directory `{ kind, providerId, memberId, date, time, mode, reason }`. Status `requested`. |
| PATCH | `/appointments/:id/cancel` | Cancel an appointment (also declines linked pending consultation). |
| GET | `/clinicians` | Verified doctors/nurses with public profiles. |
| GET | `/clinicians/:id` | Clinician detail + published weekly schedule. |
| GET/PUT | `/provider/schedule` | Clinician's weekly availability `[{ day, start, end }]` (day = JS `getDay()`, 0–6). Doctors/nurses only. |
| POST | `/consultations` | `{ doctorId, memberId, date, time, mode, reason }` — creates request + linked appointment; time must fall inside published availability. |
| GET | `/consultations` | Patient: own requests. Clinician: requests addressed to them. |
| POST | `/consultations/:id/respond` | Clinician `{ action: "confirm" \| "decline", date?, time? }` — confirm may propose a new in-slot time; updates the appointment. |
| POST | `/consultations/:id/reschedule` | Patient reschedules a still-`requested` booking; re-validates availability. |

## Health records

| Method | Path | Description |
|---|---|---|
| POST | `/readings` | Log a vital `{ memberId, type, ... }` — types: BP (systolic/diastolic), weight, glucose, temperature, heart rate, SpO2. Range-validated. |
| DELETE | `/readings/:id` | Remove a reading. |
| POST | `/reminders` | Add medication reminder `{ memberId, medicine, dose, times[], ... }`. |
| PATCH | `/reminders/:id/toggle` | Enable/disable. |
| PATCH | `/reminders/:id/taken` | Mark dose taken. |

## Laboratory

| Method | Path | Description |
|---|---|---|
| GET | `/lab/tests` | Seeded Ghana test catalogue. |
| POST | `/lab/orders` | Patient books a test `{ testId, memberId, ... }`. |
| GET | `/lab/orders` | Patient's orders; lab/hospital staff see orders to fulfil. |
| PATCH | `/lab/orders/:id/status` | Staff: `requested → scheduled → sample_collected → resulted` (+ `resultRef`). |
| POST | `/lab/orders/:id/cancel` | Patient cancels own order. |

## Prescriptions & pharmacy

| Method | Path | Description |
|---|---|---|
| POST | `/prescriptions` | Verified doctor/hospital issues `{ patientPhone, items[], notes? }`. |
| GET | `/prescriptions` | Issuer's list; patient view by phone match. |
| POST | `/prescriptions/:id/cancel` | Issuer cancels. |
| GET | `/medications` | Medicine catalogue (28 seeded Ghana-relevant items). |
| GET/PUT | `/pharmacy/stock` | Verified pharmacy inventory `{ medicationId, quantity, price? }[]`. |
| POST | `/pharmacy/orders` | Patient orders against a prescription `{ prescriptionId, fulfilment: pickup\|delivery, ... }`. |
| GET | `/pharmacy/orders` | Patient orders; verified pharmacies see claimable/claimed orders. |
| PATCH | `/pharmacy/orders/:id` | Pharmacy `{ action }` claim → preparing → ready → delivered; decline releases. Delivery auto-dispenses the prescription. Only `active` verified pharmacies. |
| GET | `/pharmacies` | Verified pharmacies (public). |
| GET | `/pharmacies/:id/stock` | Public in-stock listing for a pharmacy. |

## Facilities (hospitals/clinics)

| Method | Path | Description |
|---|---|---|
| GET/PUT | `/facility/me` | Verified hospital manages `{ type, departments[], bedsTotal, bedsAvailable, emergencyCapacity }`. |
| GET | `/facilities` | Public list of active verified facilities. |

## Providers

| Method | Path | Description |
|---|---|---|
| GET/PUT | `/provider/me` | Provider profile `{ specialization, facilityName, city, bio, licenseNumber? }`. Pending providers can edit; only active providers are publicly listed. |

## Payments

| Method | Path | Description |
|---|---|---|
| POST | `/payments/initialize` | `{ amount, provider?, reference? }` → Paystack checkout URL. **503 until `PAYSTACK_SECRET_KEY` is configured.** |
| GET | `/payments/:id/verify` | Verifies a pending payment with Paystack; webhook `POST /payments/webhook` (HMAC-SHA512) also settles. |
| GET | `/payments` | Payment history for the account. |

## Consents (Act 843)

| Method | Path | Description |
|---|---|---|
| GET | `/consents` | Current consent scopes. |
| PUT | `/consents` | `{ scope, granted }` — scopes: `health_records_share`, `family_circle`, `service_messages`. Audit-logged. |

## Admin (admin role only)

| Method | Path | Description |
|---|---|---|
| GET | `/admin/users?role=&status=` | User list with filters. |
| POST | `/admin/users/:id/status` | `{ status: active\|suspended }` — verification workflow. |
| GET | `/admin/audit?action=&limit=` | Audit log. |
| GET | `/admin/stats` | Platform analytics: users, providers by status, appointments, orders, revenue. |
| GET | `/admin/payments` | All payment records. |

## Notifications

| Method | Path | Description |
|---|---|---|
| GET | `/notifications?unread=1` | In-app notification inbox for the current user. |
| POST | `/notifications/read` | `{ id? }` — mark one or all as read. |

## Health & ops

- `GET /health` → `{ ok: true }` (unauthenticated liveness check).
- `GET /admin` → admin web dashboard (login + user management + audit + payments + stats).
- Backups: `npm run db:backup` snapshots the SQLite DB to `server/backups/` (`VACUUM INTO`).

## Environment

See `.env.example`. Key vars: `PORT`, `MEDILINK_ADMIN_PHONE/PIN/NAME`,
`PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET`, plus documented placeholders
for Hubtel/MoMo/NHIS/Ghana Card/SMS — none are active without credentials.
