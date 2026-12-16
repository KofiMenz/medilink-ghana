# Ghana Integrations — Requirements & Status

This document tracks every external integration the platform needs for the
Ghanaian market. **Nothing below is claimed operational until credentials,
permissions and successful sandbox/production tests are in place.**

## Status legend

- ✅ Implemented and verified
- 🟡 Scaffolded (code exists, credentials/tests pending)
- ⬜ Not started (requirements documented)

## Identity & coverage

| Integration | Status | Requirements |
|---|---|---|
| Ghana Card verification | ⬜ | Integration with an authorised verification provider (e.g. National Identification Authority APIs or licensed aggregators). Requires: provider contract, API credentials, consent flow per Act 843, test identities. |
| NHIS membership verification | ⬜ | NHIS or authorised aggregator access. Requires: institutional agreement, API credentials, member consent capture, fallback manual verification workflow. |
| Phone-number identity (fallback) | 🟡 | Phone + PIN auth is live today. OTP via SMS (see below) is the planned second factor. |

## Payments

| Integration | Status | Requirements |
|---|---|---|
| Paystack (cards, mobile money, GH₵) | 🟡 | `server/payments.mjs` implements initialize/verify/webhook-signature. Needs `PAYSTACK_SECRET_KEY`, webhook URL registration, and sandbox tests before go-live. |
| Hubtel (MTN MoMo, AirtelTigo, Vodafone Cash, cards) | ⬜ | Merchant account + API credentials (`HUBTEL_CLIENT_ID`, `HUBTEL_CLIENT_SECRET`, `HUBTEL_MERCHANT_ACCOUNT`). |
| MTN Mobile Money (direct) | ⬜ | MTN MoMo API product subscription, API user + API key, targeted sandbox tests. |
| Telecel Cash | ⬜ | Via Hubtel or direct merchant integration. |
| AT Money | ⬜ | Via aggregator; confirm product availability. |

Payment records are stored in the `payments` table with provider, reference,
amount, currency, kind and status. Webhook verification uses Paystack's
HMAC-SHA512 signature check.

## Communications

| Integration | Status | Requirements |
|---|---|---|
| SMS notifications | ⬜ | SMS aggregator account (e.g. mNotify, Arkesel, Hubtel SMS, or Twilio). Needs sender ID registration, API key, delivery receipts. |
| WhatsApp notifications | ⬜ | WhatsApp Business API via an authorised BSP (Meta Cloud API or partner). Needs business verification, message templates approval, opt-in management. |
| Push notifications | ⬜ | Expo Push API works with EAS builds; needs `expo-notifications` integration and user permission flow. |

## Compliance notes (Act 843, 2012)

- Patient consent must be captured before sharing records with providers.
- Medical data should be encrypted at rest/in transit; audit logs are already
  recorded in `audit_log`.
- Data retention and breach-notification procedures must be documented before
  production launch.
- See `docs/legal.md` for draft privacy policy and terms.
