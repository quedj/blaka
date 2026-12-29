import crypto from 'crypto';

export type BlakaPaymentType = 'donation' | 'stream_ticket' | 'item_purchase';
export type BlakaSettlementMode = 'DIRECT_WALLET' | 'ESCROW';

export interface PaystackConfigStatus {
  configured: boolean;
  mode: 'live' | 'test' | 'sandbox';
  currency: 'ZAR';
  publicKey: string;
  payoutSchedule: {
    dayOfWeek: 'Monday';
    timeSAST: '00:00 AM SAST (UTC+2)';
    cronUTC: '0 22 * * SUN';
    nextPayoutISO: string;
    nextPayoutDisplay: string;
    countdownLabel: string;
  };
  paymentRules: {
    donation: 'DIRECT_WALLET';
    stream_ticket: 'DIRECT_WALLET';
    item_purchase: 'ESCROW';
  };
}

// Authoritative South African Bank Branch/Paystack Bank Codes (ZAR / BASA)
export const SA_BANK_CODES: Record<string, string> = {
  FNB: '250655',
  'FIRST NATIONAL BANK': '250655',
  CAPITEC: '470010',
  'CAPITEC BANK': '470010',
  'STANDARD BANK': '051001',
  NEDBANK: '198765',
  ABSA: '632005',
  TYMEBANK: '678910',
  INVESTEC: '580105',
  'DISCOVERY BANK': '679000',
  'AFRICAN BANK': '430000',
  'BIDVEST BANK': '462005',
};

const PAYSTACK_API_BASE = 'https://api.paystack.co';

export function getPaystackSecretKey(): string {
  return String(process.env.PAYSTACK_SECRET_KEY || '').trim();
}

export function getPaystackPublicKey(): string {
  return String(
    process.env.VITE_PAYSTACK_PUBLIC_KEY || process.env.PAYSTACK_PUBLIC_KEY || ''
  ).trim();
}

export function resolveSettlementMode(paymentType: BlakaPaymentType): BlakaSettlementMode {
  // Business Rule:
  // - Donations & Paid Stream Tickets -> DIRECT_WALLET (no escrow, instant credit to Blaka account)
  // - Item Purchases in Stream / Drops -> ESCROW (held until delivery confirmation)
  return paymentType === 'item_purchase' ? 'ESCROW' : 'DIRECT_WALLET';
}

export function computeNextMondayMidnightSAST(now = new Date()): {
  nextPayoutISO: string;
  nextPayoutDisplay: string;
  countdownLabel: string;
} {
  // South Africa Standard Time (SAST) is fixed UTC+2 year-round (no DST)
  const SAST_OFFSET_MS = 2 * 60 * 60 * 1000;
  const sastNow = new Date(now.getTime() + SAST_OFFSET_MS);
  const day = sastNow.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const daysUntilMonday = day === 0 ? 1 : day === 1 ? 7 : 8 - day;

  const nextMondaySastMidnight = new Date(
    Date.UTC(
      sastNow.getUTCFullYear(),
      sastNow.getUTCMonth(),
      sastNow.getUTCDate() + daysUntilMonday,
      0,
      0,
      0,
      0
    )
  );

  // Convert back from SAST wall-clock to UTC timestamp (Sunday 22:00:00.000Z)
  const nextUtc = new Date(nextMondaySastMidnight.getTime() - SAST_OFFSET_MS);
  const diffMs = Math.max(0, nextUtc.getTime() - now.getTime());
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dStr = `${String(nextMondaySastMidnight.getUTCDate()).padStart(2, '0')} ${
    months[nextMondaySastMidnight.getUTCMonth()]
  } ${nextMondaySastMidnight.getUTCFullYear()}`;

  return {
    nextPayoutISO: nextUtc.toISOString(),
    nextPayoutDisplay: `Monday, ${dStr} · 00:00 AM SAST`,
    countdownLabel: days > 0 ? `${days}d ${hours}h` : `${hours}h ${mins}m`,
  };
}

export function getPaystackConfigStatus(): PaystackConfigStatus {
  const secret = getPaystackSecretKey();
  const mode: 'live' | 'test' | 'sandbox' = secret.startsWith('sk_live_')
    ? 'live'
    : secret.startsWith('sk_test_')
      ? 'test'
      : secret.length > 10
        ? 'test'
        : 'sandbox';
  const schedule = computeNextMondayMidnightSAST();

  return {
    configured: mode !== 'sandbox',
    mode,
    currency: 'ZAR',
    publicKey: getPaystackPublicKey(),
    payoutSchedule: {
      dayOfWeek: 'Monday',
      timeSAST: '00:00 AM SAST (UTC+2)',
      cronUTC: '0 22 * * SUN',
      ...schedule,
    },
    paymentRules: {
      donation: 'DIRECT_WALLET',
      stream_ticket: 'DIRECT_WALLET',
      item_purchase: 'ESCROW',
    },
  };
}

export function verifyPaystackWebhookSignature(
  rawBody: string | Buffer,
  signatureHeader: string | undefined
): boolean {
  const secret = String(process.env.PAYSTACK_WEBHOOK_SECRET || getPaystackSecretKey()).trim();
  if (!secret || !signatureHeader) return false;
  const computed = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
  try {
    const a = Buffer.from(computed, 'utf8');
    const b = Buffer.from(signatureHeader.trim(), 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function resolveSouthAfricanBankCode(bankName: string, fallbackBranchCode?: string): string {
  const upper = String(bankName || '').trim().toUpperCase();
  if (SA_BANK_CODES[upper]) return SA_BANK_CODES[upper];
  for (const [k, code] of Object.entries(SA_BANK_CODES)) {
    if (upper.includes(k)) return code;
  }
  const digits = String(fallbackBranchCode || '').replace(/\D/g, '');
  if (digits.length === 6) return digits;
  return '250655';
}

export async function initializePaystackCharge(params: {
  email: string;
  amountZAR: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, any>;
}): Promise<{
  ok: boolean;
  mode: 'live' | 'test' | 'sandbox';
  reference: string;
  authorizationUrl: string;
  accessCode: string;
  error?: string;
}> {
  const status = getPaystackConfigStatus();
  const secret = getPaystackSecretKey();

  if (!status.configured) {
    return {
      ok: true,
      mode: 'sandbox',
      reference: params.reference,
      authorizationUrl: '',
      accessCode: `SBX-${params.reference.slice(-8)}`,
    };
  }

  try {
    const amountKobo = Math.round(params.amountZAR * 100);
    const resp = await fetch(`${PAYSTACK_API_BASE}/transaction/initialize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: params.email,
        amount: amountKobo,
        currency: 'ZAR',
        reference: params.reference,
        callback_url: params.callbackUrl,
        channels: ['card', 'bank', 'eft', 'qr', 'apple_pay'],
        metadata: params.metadata,
      }),
    });
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.status || !data?.data?.authorization_url) {
      return {
        ok: false,
        mode: status.mode,
        reference: params.reference,
        authorizationUrl: '',
        accessCode: '',
        error: data?.message || `Paystack initialization failed (${resp.status}).`,
      };
    }

    return {
      ok: true,
      mode: status.mode,
      reference: String(data.data.reference || params.reference),
      authorizationUrl: String(data.data.authorization_url),
      accessCode: String(data.data.access_code || ''),
    };
  } catch (err: any) {
    return {
      ok: false,
      mode: status.mode,
      reference: params.reference,
      authorizationUrl: '',
      accessCode: '',
      error: err?.message || 'Unable to reach Paystack API.',
    };
  }
}

export async function verifyPaystackCharge(reference: string): Promise<{
  ok: boolean;
  verified: boolean;
  mode: 'live' | 'test' | 'sandbox';
  amountZAR?: number;
  channel?: string;
  paidAt?: string;
  gatewayResponse?: string;
  error?: string;
}> {
  const status = getPaystackConfigStatus();
  const secret = getPaystackSecretKey();

  if (!status.configured) {
    return {
      ok: true,
      verified: true,
      mode: 'sandbox',
      channel: 'sandbox_card',
      paidAt: new Date().toISOString(),
      gatewayResponse: 'Approved (Paystack Sandbox Mode — configure PAYSTACK_SECRET_KEY for live ZAR)',
    };
  }

  try {
    const resp = await fetch(
      `${PAYSTACK_API_BASE}/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${secret}`,
        },
      }
    );
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.status || !data?.data) {
      return {
        ok: false,
        verified: false,
        mode: status.mode,
        error: data?.message || `Paystack verify failed (${resp.status}).`,
      };
    }
    const tx = data.data;
    const isSuccess = String(tx.status || '').toLowerCase() === 'success';
    return {
      ok: true,
      verified: isSuccess,
      mode: status.mode,
      amountZAR: Number(tx.amount || 0) / 100,
      channel: String(tx.channel || 'card'),
      paidAt: String(tx.paid_at || new Date().toISOString()),
      gatewayResponse: String(tx.gateway_response || tx.status || ''),
      error: isSuccess ? undefined : `Paystack transaction status: ${tx.status}`,
    };
  } catch (err: any) {
    return {
      ok: false,
      verified: false,
      mode: status.mode,
      error: err?.message || 'Unable to verify Paystack transaction.',
    };
  }
}

export async function dispatchPaystackBankTransfer(params: {
  recipientName: string;
  accountNumber: string;
  bankName: string;
  branchCode?: string;
  amountZAR: number;
  reference: string;
  reason: string;
}): Promise<{
  ok: boolean;
  mode: 'live' | 'test' | 'sandbox';
  transferCode: string;
  status: 'processed' | 'queued' | 'failed';
  note: string;
}> {
  const status = getPaystackConfigStatus();
  const secret = getPaystackSecretKey();

  if (!status.configured) {
    return {
      ok: true,
      mode: 'sandbox',
      transferCode: `TRF-SBX-${params.reference.slice(-8)}`,
      status: 'processed',
      note: 'Monday 00:00 AM payout recorded in sandbox mode (configure PAYSTACK_SECRET_KEY to execute live SA bank EFT transfers).',
    };
  }

  try {
    const bankCode = resolveSouthAfricanBankCode(params.bankName, params.branchCode);
    const recResp = await fetch(`${PAYSTACK_API_BASE}/transferrecipient`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'basa',
        name: params.recipientName,
        account_number: params.accountNumber,
        bank_code: bankCode,
        currency: 'ZAR',
      }),
    });
    const recData: any = await recResp.json().catch(() => ({}));
    const recipientCode = recData?.data?.recipient_code;
    if (!recResp.ok || !recipientCode) {
      return {
        ok: false,
        mode: status.mode,
        transferCode: '',
        status: 'failed',
        note: recData?.message || 'Failed to register Paystack ZAR transfer recipient.',
      };
    }

    const trfResp = await fetch(`${PAYSTACK_API_BASE}/transfer`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        source: 'balance',
        amount: Math.round(params.amountZAR * 100),
        currency: 'ZAR',
        recipient: recipientCode,
        reference: params.reference,
        reason: params.reason,
      }),
    });
    const trfData: any = await trfResp.json().catch(() => ({}));
    if (!trfResp.ok || !trfData?.status) {
      return {
        ok: false,
        mode: status.mode,
        transferCode: '',
        status: 'failed',
        note: trfData?.message || 'Paystack transfer initiation failed.',
      };
    }

    return {
      ok: true,
      mode: status.mode,
      transferCode: String(trfData?.data?.transfer_code || params.reference),
      status: trfData?.data?.status === 'success' ? 'processed' : 'queued',
      note: `Paystack transfer initiated (${trfData?.data?.status || 'pending'}).`,
    };
  } catch (err: any) {
    return {
      ok: false,
      mode: status.mode,
      transferCode: '',
      status: 'failed',
      note: err?.message || 'Paystack transfer request failed.',
    };
  }
}
