# MEDILINK GHANA

Digital health platform for Ghana — connecting patients, families, doctors,
hospitals, pharmacies and laboratories. Built by MindsEYE Cr8tive Ltd, Accra.

## Stack

- **Mobile app** — Expo SDK 58, React Native 0.88, React 19, TypeScript,
  Expo Router (file-based routes in `src/app/`).
- **API** — dependency-free Node.js HTTP server (`server/index.mjs`) with
  SQLite persistence via `node:sqlite` (`server/db.mjs`).

## Getting started

```bash
npm install

# 1. Start the API (terminal 1)
npm run server        # listens on http://localhost:4000

# 2. Start the app (terminal 2)
npx expo start
```

Scan the QR code with Expo Go, or press `a` / `i` for an emulator/simulator.
On a physical device, set `EXPO_PUBLIC_API_URL` in `.env.local` to your
computer's LAN IP (e.g. `http://192.168.1.20:4000`) — see `.env.example`.

### Accounts

- **Create account** — the sign-in screen supports registration with a role
  (patient, doctor, nurse, hospital, pharmacy, laboratory). Provider roles
  are created with `status: pending` until verified by an administrator.
- **Demo account** — phone `024 000 0001`, PIN `1234` (see
  `EXPO_PUBLIC_DEMO_PHONE` / `EXPO_PUBLIC_DEMO_PIN`).

## Project layout

```
src/app/            Expo Router screens (every file is a route)
src/components/     Shared UI components
src/data/           Static Ghana provider & health-content catalogues
src/lib/            API client
src/store/          App state (local-first store + API sync)
src/constants/      Theme tokens
server/             Node API + SQLite database
previews/           UI preview screenshots
```

## Checks

```bash
npx tsc --noEmit     # typecheck
npx expo lint        # lint
npm run server       # API on :4000 (GET /health for a smoke test)
```

## What's implemented

- Patient app: family health circle, appointment booking, medication
  reminders, health records, emergency card, provider directory.
- Auth: phone + PIN registration/login with roles (patient, doctor, nurse,
  hospital, pharmacy, laboratory, admin). Provider roles start `pending`.
- Provider dashboard (`/provider`): verification status + professional
  profile (facility, specialisation, licence, bio).
- Laboratory: test catalogue (17 tests), lab orders with status tracking.
- Prescriptions: verified doctors/hospitals issue digital prescriptions;
  patients order fulfilment from verified pharmacies (pickup/delivery).
- Admin console: `GET /admin` on the API — user verification, status
  management, audit log.
- Payments: Paystack scaffolding (`server/payments.mjs`) — initialize,
  verify, signed webhook; fails closed until `PAYSTACK_SECRET_KEY` is set.
- Audit logging for auth and all mutations (`audit_log` table).

## Roadmap

Telemedicine video, NHIS & Ghana Card verification, MTN MoMo/Hubtel rails,
SMS/WhatsApp notifications, hospital department/bed management, richer
provider dashboards, and App Store/Play submission. See
`docs/integrations.md` for integration requirements — nothing external is
claimed operational without credentials and tests.

Docs: `docs/api.md`, `docs/integrations.md`, `docs/legal.md`,
`docs/deployment.md`, `docs/build-release.md`.

## License

Proprietary — © MindsEYE Cr8tive Ltd.
