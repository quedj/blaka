import crypto from 'crypto';
import type { Request } from 'express';

export interface AuthenticatedContext {
  ok: boolean;
  status: number;
  error?: string;
  userId: string;
  email: string;
  fullName: string;
  handle: string;
  avatarUrl: string;
  isAdmin: boolean;
  isServerAdminToken: boolean;
}

let fallbackEphemeralSecret = '';

function getAdminSigningSecret(): string {
  const envSecret = String(
    process.env.ADMIN_ACCESS_SECRET || process.env.CLERK_SECRET_KEY || ''
  ).trim();
  if (envSecret) return envSecret;
  if (!fallbackEphemeralSecret) {
    fallbackEphemeralSecret = crypto.randomBytes(32).toString('hex');
  }
  return fallbackEphemeralSecret;
}

export function isPrimaryAdminIdentity(email?: string, handle?: string): boolean {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanHandle = String(handle || '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '');
  const expectedBare = getPrimaryAdminHandle().replace(/^@+/, '');
  if (cleanEmail && cleanEmail === getPrimaryAdminEmail()) return true;
  if (cleanHandle && (cleanHandle === expectedBare || cleanHandle === 'tr16945')) return true;
  return false;
}

interface CachedJwkSet {
  fetchedAt: number;
  keys: Array<Record<string, any>>;
}

interface CachedClerkUser {
  fetchedAt: number;
  email: string;
  fullName: string;
  handle: string;
  avatarUrl: string;
  isAdmin: boolean;
}

const jwksCache = new Map<string, CachedJwkSet>();
const clerkUserCache = new Map<string, CachedClerkUser>();

function base64UrlDecodeToBuffer(str: string): Buffer {
  const padLen = (4 - (str.length % 4)) % 4;
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  return Buffer.from(padded, 'base64');
}

function base64UrlEncode(buf: Buffer | string): string {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function issueAdminServerToken(email: string, handle = '@admin'): string {
  const payload = {
    sub: 'admin-server',
    email: email.toLowerCase(),
    handle,
    role: 'admin',
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', getAdminSigningSecret())
    .update(encoded)
    .digest();
  return `blaka_admin.${encoded}.${base64UrlEncode(sig)}`;
}

export function verifyAdminServerToken(token: string): {
  valid: boolean;
  email?: string;
  handle?: string;
} {
  if (!token || !token.startsWith('blaka_admin.')) return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false };
  const [, encoded, providedSig] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', getAdminSigningSecret()).update(encoded).digest()
  );

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }

  try {
    const payload = JSON.parse(base64UrlDecodeToBuffer(encoded).toString('utf8'));
    if (!payload?.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return { valid: false };
    }
    return {
      valid: true,
      email: String(payload.email || getPrimaryAdminEmail()),
      handle: String(payload.handle || '@admin'),
    };
  } catch {
    return { valid: false };
  }
}

async function fetchJwksKeys(jwksUrl: string): Promise<Array<Record<string, any>>> {
  const cached = jwksCache.get(jwksUrl);
  if (cached && Date.now() - cached.fetchedAt < 10 * 60 * 1000) {
    return cached.keys;
  }

  const headers: Record<string, string> = {};
  const clerkSecret = String(process.env.CLERK_SECRET_KEY || '').trim();
  if (jwksUrl.startsWith('https://api.clerk.com/') && clerkSecret) {
    headers.Authorization = `Bearer ${clerkSecret}`;
  }

  const res = await fetch(jwksUrl, { headers });
  if (!res.ok) return [];
  const json = await res.json().catch(() => ({}));
  const keys = Array.isArray(json?.keys) ? json.keys : [];
  jwksCache.set(jwksUrl, { fetchedAt: Date.now(), keys });
  return keys;
}

function getAllowedClerkIssuerHost(): string | null {
  const pubKey = String(
    process.env.VITE_CLERK_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
      ''
  ).trim();
  const match = pubKey.match(/^pk_(?:test|live)_(.+)$/);
  if (!match) return null;
  try {
    const decoded = Buffer.from(match[1], 'base64').toString('utf8').replace(/\$$/, '').trim();
    if (/^[a-z0-9.-]+$/i.test(decoded) && decoded.includes('.')) {
      return decoded.toLowerCase();
    }
  } catch {
    return null;
  }
  return null;
}

function isTrustedClerkIssuerUrl(iss: string): boolean {
  try {
    const parsed = new URL(iss);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const configuredHost = getAllowedClerkIssuerHost();
    if (configuredHost && host === configuredHost) return true;
    return (
      host.endsWith('.clerk.accounts.dev') ||
      host.endsWith('.clerk.com') ||
      host.endsWith('.clerk.accounts.lclclerk.com')
    );
  } catch {
    return false;
  }
}

async function verifyClerkJwtSignature(token: string): Promise<Record<string, any> | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  let header: Record<string, any>;
  let payload: Record<string, any>;
  try {
    header = JSON.parse(base64UrlDecodeToBuffer(parts[0]).toString('utf8'));
    payload = JSON.parse(base64UrlDecodeToBuffer(parts[1]).toString('utf8'));
  } catch {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === 'number' && payload.exp < nowSec - 15) {
    return null;
  }
  if (typeof payload.nbf === 'number' && payload.nbf > nowSec + 30) {
    return null;
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    return null;
  }

  const jwksUrls: string[] = [];
  if (typeof payload.iss === 'string' && isTrustedClerkIssuerUrl(payload.iss)) {
    jwksUrls.push(`${payload.iss.replace(/\/+$/, '')}/.well-known/jwks.json`);
  }
  if (process.env.CLERK_SECRET_KEY) {
    jwksUrls.push('https://api.clerk.com/v1/jwks');
  }

  const signingInput = Buffer.from(`${parts[0]}.${parts[1]}`, 'utf8');
  const signature = base64UrlDecodeToBuffer(parts[2]);

  for (const url of jwksUrls) {
    try {
      const keys = await fetchJwksKeys(url);
      const matchingKey =
        keys.find((k) => header.kid && k.kid === header.kid) || keys[0];
      if (!matchingKey) continue;

      const publicKey = crypto.createPublicKey({
        key: matchingKey as any,
        format: 'jwk',
      });
      const verified = crypto.verify('RSA-SHA256', signingInput, publicKey, signature);
      if (verified) {
        return payload;
      }
    } catch {
      // try next JWKS endpoint
    }
  }

  return null;
}

async function resolveClerkUserProfile(userId: string): Promise<CachedClerkUser | null> {
  const cached = clerkUserCache.get(userId);
  if (cached && Date.now() - cached.fetchedAt < 5 * 60 * 1000) {
    return cached;
  }

  const clerkSecret = String(process.env.CLERK_SECRET_KEY || '').trim();
  if (!clerkSecret) return null;

  try {
    const res = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}`, {
      headers: {
        Authorization: `Bearer ${clerkSecret}`,
      },
    });
    if (!res.ok) return null;
    const u = await res.json().catch(() => null);
    if (!u) return null;

    const primaryEmailObj = Array.isArray(u.email_addresses)
      ? u.email_addresses.find((e: any) => e.id === u.primary_email_address_id) ||
        u.email_addresses[0]
      : null;
    const email = String(primaryEmailObj?.email_address || '').trim().toLowerCase();
    const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ').trim() || u.username || 'Blaka Member';
    const rawUsername = String(u.username || '').trim();
    const handle = rawUsername
      ? rawUsername.startsWith('@')
        ? rawUsername
        : `@${rawUsername}`
      : email.includes('@')
      ? `@${email.split('@')[0].replace(/[^a-z0-9_]/gi, '_').toLowerCase()}`
      : `@${userId.slice(-8).toLowerCase()}`;
    const isAdmin =
      isPrimaryAdminIdentity(email, handle) ||
      String(u.public_metadata?.role || '').toLowerCase() === 'admin';

    const profile: CachedClerkUser = {
      fetchedAt: Date.now(),
      email,
      fullName,
      handle,
      avatarUrl: String(u.image_url || ''),
      isAdmin,
    };
    clerkUserCache.set(userId, profile);
    return profile;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string {
  const authHeader = String(req.headers.authorization || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  const adminHeader = String(req.headers['x-blaka-admin-token'] || '').trim();
  if (adminHeader) return adminHeader;
  return '';
}

export async function authenticateRequest(req: Request): Promise<AuthenticatedContext> {
  const token = extractBearerToken(req);
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'Authentication required. Please sign in with Clerk.',
      userId: '',
      email: '',
      fullName: '',
      handle: '',
      avatarUrl: '',
      isAdmin: false,
      isServerAdminToken: false,
    };
  }

  // 1. Server-issued admin session token
  const adminCheck = verifyAdminServerToken(token);
  if (adminCheck.valid) {
    return {
      ok: true,
      status: 200,
      userId: 'admin-server',
      email: adminCheck.email || getPrimaryAdminEmail(),
      fullName: 'Blaka Admin',
      handle: adminCheck.handle || '@admin',
      avatarUrl: '',
      isAdmin: true,
      isServerAdminToken: true,
    };
  }

  // 2. Verify Clerk RS256 JWT via JWKS
  const claims = await verifyClerkJwtSignature(token);
  if (!claims) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid or expired Clerk session token. Please sign in again.',
      userId: '',
      email: '',
      fullName: '',
      handle: '',
      avatarUrl: '',
      isAdmin: false,
      isServerAdminToken: false,
    };
  }

  const userId = String(claims.sub);
  const clerkUser = await resolveClerkUserProfile(userId);
  const email = (
    clerkUser?.email ||
    String(claims.email || claims.primary_email || '')
  )
    .trim()
    .toLowerCase();
  const fullName =
    clerkUser?.fullName || String(claims.full_name || claims.name || 'Blaka Member');
  const handle =
    clerkUser?.handle ||
    (email.includes('@')
      ? `@${email.split('@')[0].replace(/[^a-z0-9_]/gi, '_').toLowerCase()}`
      : `@${userId.slice(-8).toLowerCase()}`);
  const isAdmin = Boolean(
    clerkUser?.isAdmin ||
      isPrimaryAdminIdentity(email, handle) ||
      String((claims.public_metadata as any)?.role || '').toLowerCase() === 'admin'
  );

  return {
    ok: true,
    status: 200,
    userId,
    email,
    fullName,
    handle,
    avatarUrl: clerkUser?.avatarUrl || String(claims.image_url || ''),
    isAdmin,
    isServerAdminToken: false,
  };
}

export function getPrimaryAdminEmail(): string {
  return String(process.env.ADMIN_EMAIL || 'tr16945@gmail.com')
    .trim()
    .toLowerCase();
}

export function getPrimaryAdminHandle(): string {
  const raw = String(process.env.ADMIN_HANDLE || '@tr16945')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '');
  return `@${raw || 'tr16945'}`;
}
