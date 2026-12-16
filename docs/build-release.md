# Build & Release Guide

## Prerequisites

- Node.js 20+ and npm
- An Expo account (`npx eas-cli login`) for cloud builds
- `eas.json` is already configured with `development`, `preview` and
  `production` profiles

## Mobile builds (EAS)

```bash
npm install
npx eas-cli login

# Android — installable APK for testing
npx eas-cli build -p android --profile preview

# Android — production AAB for Google Play
npx eas-cli build -p android --profile production

# iOS — production build (requires Apple Developer account)
npx eas-cli build -p ios --profile production
```

Both profiles run as standalone apps — no Expo Go required.

Before a production build, set the real API URL:

```bash
# .env.local or EAS environment variables
EXPO_PUBLIC_API_URL=https://<your-api-host>
```

Update the placeholder `https://api.medilink.example.com` values in
`eas.json` (or use EAS environment variables / secrets instead).

## App store submission

- **Google Play**: upload the `.aab` from the production build. Complete the
  data-safety form (health data is collected — declare it accurately),
  content rating, and target API level requirements.
- **App Store**: `eas submit -p ios` after the production build; complete
  App Store Connect metadata, privacy nutrition labels, and review notes.
  iOS builds require an Apple Developer Program membership and signing
  credentials managed by EAS.

## Versioning

`appVersionSource: "remote"` in `eas.json` lets EAS manage build numbers.
Bump `expo.version` in `app.json` for user-facing releases.

## OTA updates (optional)

Once an EAS project ID is configured, JavaScript-only fixes can ship via:

```bash
npx eas-cli update --branch production
```
