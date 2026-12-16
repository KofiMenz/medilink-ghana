import { createHmac, timingSafeEqual } from 'node:crypto';

import { RequestError } from './db.mjs';

/**
 * Payment provider abstraction.
 *
 * Providers are only "operational" when their credentials are configured via
 * environment variables. Until then every call fails closed with a 503 so the
 * app can never pretend a payment succeeded.
 *
 * Supported (credentials required):
 *   - Paystack:   PAYSTACK_SECRET_KEY
 *   - Hubtel:     HUBTEL_CLIENT_ID, HUBTEL_CLIENT_SECRET, HUBTEL_MERCHANT_ACCOUNT
 * Planned (not yet implemented): MTN MoMo, Telecel Cash, AT Money — these are
 * typically reached through Hubtel or Paystack Ghana aggregates.
 */

const PAYSTACK_BASE = 'https://api.paystack.co';

export function paymentProvider() {
  if (process.env.PAYSTACK_SECRET_KEY) return 'paystack';
  return null;
}

export async function initializePaystack({ email, amountPesewas, reference, callbackUrl, metadata }) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new RequestError('Paystack is not configured on this server', 503);
  const response = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      amount: amountPesewas,
      reference,
      callback_url: callbackUrl,
      metadata,
      currency: 'GHS',
    }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.status) {
    throw new RequestError(payload.message ?? 'Paystack initialization failed', 502);
  }
  return { authorizationUrl: payload.data.authorization_url, accessCode: payload.data.access_code };
}

export async function verifyPaystack(reference) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new RequestError('Paystack is not configured on this server', 503);
  const response = await fetch(`${PAYSTACK_BASE}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.status) {
    throw new RequestError(payload.message ?? 'Paystack verification failed', 502);
  }
  const data = payload.data ?? {};
  return {
    status: data.status === 'success' ? 'success' : data.status === 'failed' ? 'failed' : 'pending',
    amount: typeof data.amount === 'number' ? data.amount / 100 : null,
    currency: data.currency ?? 'GHS',
  };
}

export function verifyPaystackSignature(rawBody, signature) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return false;
  const expected = createHmac('sha512', secret).update(rawBody).digest('hex');
  const provided = String(signature ?? '');
  if (expected.length !== provided.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
}

export async function verifyWithProvider(provider, reference) {
  if (provider === 'paystack') return verifyPaystack(reference);
  throw new RequestError(`Payment provider '${provider}' is not supported`, 400);
}
