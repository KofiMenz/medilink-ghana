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

## Roadmap

Provider dashboards, laboratory/pharmacy workflows, payments (Paystack,
Hubtel, MTN MoMo), NHIS & Ghana Card verification, notifications, admin
dashboard, and EAS production builds. Integrations are documented but not
claimed operational until credentials and tests are in place.

## License

Proprietary — © MindsEYE Cr8tive Ltd.
