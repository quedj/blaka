import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import agoraTokenPkg from 'agora-token';
import { GoogleGenAI } from '@google/genai';
import {
  authenticateRequest,
  issueAdminServerToken,
  getPrimaryAdminEmail,
  getPrimaryAdminHandle,
  isPrimaryAdminIdentity,
} from './clerkVerify';
import {
  isNeonConfigured,
  ensureNeonSchema,
  pushNeonSchema,
  getNeonSchemaStatus,
  normalizeHandle,
} from './neonDb';
import {
  repo,
  mapUserRowToCurrentUser,
  mapUserRowToPlatformUser,
} from './repository';
import {
  uploadBase64ImageToR2,
  isR2Configured,
  listLocalUploads,
  removeLocalUpload,
} from './r2Upload';
import {
  getBrevoConfig,
  sendBrevoEmail,
  sendWelcomeEmail,
  sendSellerApprovalEmail,
  sendSellerRejectionEmail,
  sendAccountDeletedEmail,
  sendContactNotificationEmail,
  escapeHtml,
} from './brevoEmail';
import {
  BlakaPaymentType,
  computeNextMondayMidnightSAST,
  dispatchPaystackBankTransfer,
  getPaystackConfigStatus,
  initializePaystackCharge,
  resolveSettlementMode,
  verifyPaystackCharge,
  verifyPaystackWebhookSignature,
} from './paystack';

const { RtcTokenBuilder, RtcRole } = agoraTokenPkg as any;

const inventorySchema = z
  .object({
    title: z.string().trim().min(1, 'Item title is required.').max(120),
    price: z.coerce.number().finite().positive('Price must be greater than 0.').max(1_000_000),
    quantity: z.coerce.number().int().min(1).max(10_000).optional().default(1),
    description: z.string().trim().max(2000).optional(),
  })
  .passthrough();

const bidSchema = z
  .object({
    itemId: z.string().trim().min(1).max(100).optional(),
    streamId: z.string().trim().min(1).max(100).optional(),
    auctionId: z.string().trim().min(1).max(100).optional(),
    amount: z.coerce.number().finite().positive().max(1_000_000).optional(),
    amountZar: z.coerce.number().finite().positive().max(1_000_000).optional(),
    bidAmount: z.coerce.number().finite().positive().max(1_000_000).optional(),
  })
  .passthrough()
  .refine(
    (d) => {
      const amt = d.amountZar ?? d.amount ?? d.bidAmount;
      return typeof amt === 'number' && Number.isFinite(amt) && amt > 0;
    },
    { message: 'Valid bid amount in ZAR (1 - 1,000,000) is required.' }
  );

const checkoutSchema = z
  .object({
    itemId: z.string().trim().min(1).max(100).optional(),
    itemTitle: z.string().trim().min(1).max(200).optional(),
    quantity: z.coerce.number().int().min(1).max(100).optional().default(1),
    totalZAR: z.coerce.number().finite().positive().max(5_000_000).optional(),
    subtotalZAR: z.coerce.number().finite().nonnegative().max(5_000_000).optional(),
    idempotencyKey: z.string().trim().min(8).max(128).optional(),
  })
  .passthrough();

const paystackInitSchema = z.object({
  paymentType: z.enum(['donation', 'stream_ticket', 'item_purchase']),
  amountZAR: z.coerce.number().finite().min(5, 'Minimum ZAR amount is R 5.').max(2_000_000),
  recipientHandle: z.string().trim().min(1, 'Recipient handle is required.').max(80),
  recipientName: z.string().trim().max(120).optional(),
  streamId: z.string().trim().max(120).optional(),
  itemId: z.string().trim().max(120).optional(),
  title: z.string().trim().max(200).optional(),
  note: z.string().trim().max(300).optional(),
  callbackUrl: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().min(6).max(128).optional(),
});

const paystackVerifySchema = z.object({
  reference: z.string().trim().min(4, 'Paystack reference required.').max(140),
});

function createServerGeminiClient(): GoogleGenAI | null {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({ apiKey });
}

function sanitizeStorefrontConfig(raw: any): any {
  if (!raw || typeof raw !== 'object') return null;
  const cleanUrl = (v: unknown): string => {
    const s = String(v || '').trim();
    if (!s) return '';
    if (
      s.startsWith('https://') ||
      s.startsWith('http://') ||
      s.startsWith('/') ||
      s.startsWith('data:image/')
    ) {
      return s;
    }
    return '';
  };

  const validTemplates = new Set([
    'guza',
    'elevn',
    'wearday',
    'loco',
    'ushub',
    'nextzen',
    'elevate',
    'moon',
    'stripo',
  ]);
  const templateId = validTemplates.has(String(raw.templateId))
    ? String(raw.templateId)
    : 'guza';

  return {
    templateId,
    storeName: String(raw.storeName || '').slice(0, 80),
    tagline: String(raw.tagline || '').slice(0, 140),
    bio: String(raw.bio || '').slice(0, 800),
    logoUrl: cleanUrl(raw.logoUrl),
    coverArtUrl: cleanUrl(raw.coverArtUrl),
    secondaryBannerUrl: cleanUrl(raw.secondaryBannerUrl),
    primaryColor: String(raw.primaryColor || '#14532D').slice(0, 24),
    accentColor: String(raw.accentColor || '#7CE84E').slice(0, 24),
    backgroundColor: String(raw.backgroundColor || '#FFFFFF').slice(0, 24),
    textColor: String(raw.textColor || '#0A0A0A').slice(0, 24),
    fontStyle: ['editorial', 'street', 'luxury', 'minimal', 'bold'].includes(
      String(raw.fontStyle)
    )
      ? String(raw.fontStyle)
      : 'editorial',
    heroHeadline: String(raw.heroHeadline || '').slice(0, 140),
    heroSubheadline: String(raw.heroSubheadline || '').slice(0, 240),
    heroCtaLabel: String(raw.heroCtaLabel || 'Shop Collection').slice(0, 48),
    announcementText: String(raw.announcementText || '').slice(0, 160),
    promoCode: String(raw.promoCode || '').slice(0, 32),
    discountPercent: Math.max(0, Math.min(90, Number(raw.discountPercent || 0))),
    instagramHandle: String(raw.instagramHandle || '').slice(0, 64),
    tiktokHandle: String(raw.tiktokHandle || '').slice(0, 64),
    websiteUrl: cleanUrl(raw.websiteUrl),
    sections: {
      newArrivals: raw.sections?.newArrivals !== false,
      bestSellers: raw.sections?.bestSellers !== false,
      seasonal: Boolean(raw.sections?.seasonal),
      clearOut: Boolean(raw.sections?.clearOut),
    },
    sectionImages: {
      newArrivals: cleanUrl(raw.sectionImages?.newArrivals),
      bestSellers: cleanUrl(raw.sectionImages?.bestSellers),
      seasonal: cleanUrl(raw.sectionImages?.seasonal),
      clearOut: cleanUrl(raw.sectionImages?.clearOut),
    },
    vacationMode: Boolean(raw.vacationMode),
    vacationReturnDate: String(raw.vacationReturnDate || '').slice(0, 40),
    updatedAt: new Date().toISOString(),
  };
}

async function ensureAuthUserInDb(auth: Awaited<ReturnType<typeof authenticateRequest>>) {
  if (!auth.ok || auth.isServerAdminToken) return null;
  const { user, isNew } = await repo.upsertUserFromAuthWithStatus({
    userId: auth.userId,
    email: auth.email,
    fullName: auth.fullName,
    handle: auth.handle,
    avatarUrl: auth.avatarUrl,
    isAdmin: auth.isAdmin,
  });
  if (isNew && user?.email) {
    sendWelcomeEmail(
      user.email,
      user.full_name || auth.fullName,
      user.handle || auth.handle
    ).catch((err) => {
      console.error('[Brevo] Signup welcome automation error:', err?.message || err);
    });
  }
  return user;
}

async function requireAdmin(req: express.Request, res: express.Response) {
  const auth = await authenticateRequest(req);
  if (!auth.ok) {
    res.status(auth.status).json({ ok: false, error: auth.error });
    return null;
  }
  if (auth.isAdmin || auth.isServerAdminToken) {
    return auth;
  }
  const dbUser = await repo.getUserById(auth.userId);
  if (dbUser && String(dbUser.role).toLowerCase() === 'admin') {
    return { ...auth, isAdmin: true };
  }
  res.status(403).json({ ok: false, error: 'Admin privileges required.' });
  return null;
}

export function createApiApp(options?: { enableLocalUploads?: boolean }) {
  const app = express();

  // Lightweight sliding-window rate limiter & checkout idempotency cache
  const rateLimitBuckets = new Map<string, number[]>();
  const checkoutIdempotencyCache = new Map<string, { createdAt: number; response: any }>();

  const createRateLimiter = (bucketName: string, maxRequests: number, windowMs: number) => {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      const clientIp = forwarded || req.ip || 'unknown';
      const key = `${bucketName}:${clientIp}`;
      const now = Date.now();
      const recent = (rateLimitBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
      if (recent.length >= maxRequests) {
        return res.status(429).json({
          ok: false,
          error: 'Too many requests. Please wait a few minutes and try again.',
        });
      }
      recent.push(now);
      rateLimitBuckets.set(key, recent);
      next();
    };
  };

  const safeServerError = (err: any, fallback: string) =>
    process.env.NODE_ENV === 'production' ? fallback : err?.message || fallback;

  const authRateLimit = createRateLimiter('auth', 10, 15 * 60 * 1000);
  const aiRateLimit = createRateLimiter('ai', 20, 15 * 60 * 1000);
  const publicWriteRateLimit = createRateLimiter('public-write', 15, 15 * 60 * 1000);
  const agoraTokenRateLimit = createRateLimiter('agora-token', 30, 15 * 60 * 1000);

  // Trust reverse proxy headers (Cloudflare / Render / Railway / Nginx) for HTTPS detection
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Enforce HTTPS in production (when behind a TLS-terminating proxy) + baseline security headers
  app.use((req, res, next) => {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const isSecure = Boolean(req.secure || forwardedProto === 'https');
    const host = String(req.headers.host || '').toLowerCase();
    const isLocalHost =
      host.startsWith('localhost') ||
      host.startsWith('127.0.0.1') ||
      host.startsWith('[::1]');

    if (process.env.NODE_ENV === 'production' && !isSecure && !isLocalHost && host) {
      return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
    }

    if (isSecure) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
    next();
  });

  // Native lightweight JSON & URL-encoded body parser (avoids iconv-lite/body-parser CJS stream issue on Cloudflare Workers)
  const MAX_BODY_BYTES = 16 * 1024 * 1024;
  app.use((req, res, next) => {
    const method = (req.method || 'GET').toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      return next();
    }
    if (req.body !== undefined) {
      return next();
    }
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    const isJson = contentType.includes('application/json') || contentType.includes('+json');
    const isForm = contentType.includes('application/x-www-form-urlencoded');
    if (!isJson && !isForm) {
      req.body = {};
      return next();
    }

    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let aborted = false;

    req.on('data', (chunk: Buffer | string) => {
      if (aborted) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        aborted = true;
        res.status(413).json({ ok: false, error: 'Request payload too large (16 MB limit).' });
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (aborted) return;
      const rawBuf = Buffer.concat(chunks);
      (req as any).rawBody = rawBuf;
      const raw = rawBuf.toString('utf8').trim();
      if (!raw) {
        req.body = {};
        return next();
      }
      try {
        if (isJson) {
          req.body = JSON.parse(raw);
        } else {
          req.body = Object.fromEntries(new URLSearchParams(raw).entries());
        }
        next();
      } catch {
        res.status(400).json({ ok: false, error: 'Invalid request body format.' });
      }
    });

    req.on('error', (err) => {
      if (!aborted) {
        aborted = true;
        next(err);
      }
    });
  });

  // Allowlisted CORS for Cloudflare Pages & configured frontend origins (never wildcard with auth)
  const configuredOrigins = new Set(
    [
      process.env.APP_URL,
      ...(String(process.env.ALLOWED_ORIGINS || process.env.CORS_ORIGINS || '').split(',')),
    ]
      .map((s) => String(s || '').trim().replace(/\/+$/, ''))
      .filter(Boolean)
  );

  app.use('/api', (req, res, next) => {
    const origin = String(req.headers.origin || '').trim().replace(/\/+$/, '');
    if (origin) {
      let allowed = configuredOrigins.has(origin);
      if (!allowed) {
        try {
          const parsed = new URL(origin);
          const host = parsed.hostname.toLowerCase();
          if (
            host === 'localhost' ||
            host === '127.0.0.1' ||
            host.endsWith('.pages.dev') ||
            host.endsWith('.workers.dev') ||
            host.endsWith('.blaka.co.za') ||
            host === 'blaka.co.za'
          ) {
            allowed = true;
          }
        } catch {
          allowed = false;
        }
      }
      if (allowed) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type, Authorization, X-Blaka-Admin-Token, Idempotency-Key'
        );
      }
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  if (options?.enableLocalUploads) {
    try {
      const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
      fs.mkdirSync(uploadsDir, { recursive: true });
      app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }));
    } catch {
      // Ignore in read-only serverless runtimes
    }
  }

  // =========================================================================
  // 1. HEALTH & STACK STATUS
  // =========================================================================
  app.get('/api/health', (req, res) => {
    const brevo = getBrevoConfig();
    const neonSchema = getNeonSchemaStatus();
    const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    res.json({
      ok: true,
      service: 'blaka-api',
      stack: {
        auth: 'clerk',
        clerkConfigured: Boolean(
          process.env.CLERK_SECRET_KEY ||
            process.env.VITE_CLERK_PUBLISHABLE_KEY ||
            process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
        ),
        database: isNeonConfigured() ? 'neon-postgres' : 'local-preview-store',
        neonConfigured: isNeonConfigured(),
        neonSchemaInitialized: neonSchema.initialized,
        neonStatementsApplied: neonSchema.statementsApplied,
        neonSchemaError: neonSchema.lastError,
        storage: isR2Configured() ? 'cloudflare-r2' : 'local-preview-uploads',
        r2Configured: isR2Configured(),
        email: brevo.configured ? `brevo-${brevo.mode}` : 'unconfigured',
        brevoConfigured: brevo.configured,
        brevoMode: brevo.mode,
        brevoSmtpHost: brevo.smtpHost,
        brevoSmtpPort: brevo.smtpPort,
        payments: `paystack-${getPaystackConfigStatus().mode}`,
        paystackConfigured: getPaystackConfigStatus().configured,
        paystackMode: getPaystackConfigStatus().mode,
        payoutSchedule: 'Every Monday 00:00 AM SAST (0 22 * * SUN UTC)',
        httpsActive: Boolean(req.secure || forwardedProto === 'https'),
        primaryAdminHandle: getPrimaryAdminHandle(),
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/public-config', (_req, res) => {
    const clerkPublishableKey = String(
      process.env.VITE_CLERK_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
        process.env.CLERK_PUBLISHABLE_KEY ||
        process.env.PUBLIC_CLERK_PUBLISHABLE_KEY ||
        ''
    ).trim();
    const safePubKey =
      clerkPublishableKey.startsWith('pk_test_') || clerkPublishableKey.startsWith('pk_live_')
        ? clerkPublishableKey
        : '';
    res.json({
      ok: true,
      clerkPublishableKey: safePubKey,
    });
  });

  // =========================================================================
  // 2. CLOUDFLARE R2 IMAGE UPLOADS (Authenticated Only)
  // =========================================================================
  app.post('/api/uploads/r2', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: auth.error });
      }
      const { dataUrl, folder } = req.body || {};
      if (!dataUrl || typeof dataUrl !== 'string') {
        return res.status(400).json({ ok: false, error: 'Image dataUrl is required.' });
      }
      const result = await uploadBase64ImageToR2({ dataUrl, folder });
      if (!result.ok) {
        return res.status(400).json(result);
      }
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Image upload failed.',
      });
    }
  });

  // =========================================================================
  // 3. PROFILES & SELLER APPLICATIONS (Clerk + Neon + Resend)
  // =========================================================================
  const handleGetAuthoritativeProfile = async (
    req: express.Request,
    res: express.Response
  ) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: auth.error });
      }
      if (auth.isServerAdminToken) {
        return res.json({
          ok: true,
          profile: {
            id: 'admin-server',
            name: 'Blaka Admin',
            handle: auth.handle,
            email: auth.email,
            avatar: '',
            role: 'admin',
            itemsWonCount: 0,
            watchlistCount: 0,
            followingCount: 0,
            isSeller: true,
            isSellerVerified: true,
            emailVerified: true,
            buyerOnboardingCompleted: true,
            sellerOnboardingCompleted: true,
            sellerApplicationStatus: 'active_seller',
            accountStatus: 'Active',
          },
        });
      }

      const row = await ensureAuthUserInDb(auth);
      return res.json({
        ok: true,
        profile: mapUserRowToCurrentUser(row),
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to load profile.' });
    }
  };

  app.get('/api/profile/me', handleGetAuthoritativeProfile);
  app.post('/api/profile/me', handleGetAuthoritativeProfile);

  app.get('/api/profiles', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      let isAdminCaller = Boolean(auth.ok && (auth.isAdmin || auth.isServerAdminToken));
      if (!isAdminCaller && auth.ok) {
        const callerRow = await repo.getUserById(auth.userId);
        if (callerRow && String(callerRow.role).toLowerCase() === 'admin') {
          isAdminCaller = true;
        }
      }
      const rows = await repo.listUsers();
      const mapped = rows.map((row) => {
        const profile = mapUserRowToPlatformUser(row);
        if (isAdminCaller) return profile;
        return {
          ...profile,
          email: '',
          phone: '',
          sellerApplication: profile.sellerApplication
            ? {
                storeName: profile.sellerApplication.storeName,
                storeBio: profile.sellerApplication.storeBio,
                category: profile.sellerApplication.category,
              }
            : null,
        };
      });
      return res.json({
        ok: true,
        profiles: mapped,
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to load profiles.' });
    }
  });

  app.post('/api/profile/update', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
      await ensureAuthUserInDb(auth);

      const body = req.body || {};
      const patch: Record<string, any> = {};
      if (body.name !== undefined || body.fullName !== undefined) {
        patch.full_name = String(body.name ?? body.fullName).trim().slice(0, 80);
      }
      if (body.handle !== undefined) patch.handle = normalizeHandle(body.handle);
      if (body.phone !== undefined) patch.phone = String(body.phone).trim().slice(0, 32);
      if (body.bio !== undefined) patch.bio = String(body.bio).trim().slice(0, 500);
      if (body.location !== undefined) patch.location = String(body.location).trim().slice(0, 100);
      if (body.avatar !== undefined || body.avatarUrl !== undefined) {
        patch.avatar_url = String(body.avatar ?? body.avatarUrl).trim();
      }
      if (body.storefrontBanner !== undefined) {
        patch.storefront_banner = String(body.storefrontBanner).trim();
      }
      if (body.storefrontConfig !== undefined) {
        patch.storefront_config = sanitizeStorefrontConfig(body.storefrontConfig);
      }
      if (Array.isArray(body.selectedCategories)) {
        patch.selected_categories = body.selectedCategories.slice(0, 20);
      }
      if (Array.isArray(body.savedAddresses)) {
        patch.saved_addresses = body.savedAddresses.slice(0, 20);
      }
      if (body.preferredCourier !== undefined) {
        patch.preferred_courier = String(body.preferredCourier).slice(0, 60);
      }
      if (body.preferredCurrency !== undefined) {
        patch.preferred_currency = String(body.preferredCurrency).slice(0, 12);
      }
      if (body.notificationsEnabled !== undefined) {
        patch.notifications_enabled = Boolean(body.notificationsEnabled);
      }

      const updated = await repo.updateUser(auth.userId, patch);
      return res.json({ ok: true, profile: mapUserRowToCurrentUser(updated) });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Profile update failed.' });
    }
  });

  app.post('/api/profile/complete-buyer-onboarding', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
      await ensureAuthUserInDb(auth);

      const categories = Array.isArray(req.body?.selectedCategories)
        ? req.body.selectedCategories.slice(0, 20)
        : [];
      const onboardingPatch: Record<string, any> = {
        selected_categories: categories,
        buyer_onboarding_completed: true,
      };
      if (typeof req.body?.phone === 'string' && req.body.phone.trim()) {
        onboardingPatch.phone = req.body.phone.trim().slice(0, 32);
      }
      if (typeof req.body?.location === 'string' && req.body.location.trim()) {
        onboardingPatch.location = req.body.location.trim().slice(0, 100);
      }
      if (typeof req.body?.preferredCourier === 'string' && req.body.preferredCourier.trim()) {
        onboardingPatch.preferred_courier = req.body.preferredCourier.trim().slice(0, 60);
      }
      const updated = await repo.updateUser(auth.userId, onboardingPatch);

      return res.json({ ok: true, profile: mapUserRowToCurrentUser(updated) });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Onboarding update failed.' });
    }
  });

  app.post('/api/seller/apply', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
      await ensureAuthUserInDb(auth);

      const appBody = req.body || {};
      const storeName = String(appBody.storeName || '').trim();
      if (!storeName) {
        return res.status(400).json({ ok: false, error: 'Store name is required.' });
      }

      const cleanIdNum = String(appBody.idNumber || '').replace(/\s+/g, '');
      const cleanBankAcc = String(appBody.accountNumber || '').replace(/\s+/g, '');
      const sanitizedStorefront = appBody.storefrontConfig
        ? sanitizeStorefrontConfig(appBody.storefrontConfig)
        : null;

      let idDocumentUrl = '';
      if (typeof appBody.idDocumentDataUrl === 'string' && appBody.idDocumentDataUrl.startsWith('data:image/')) {
        const up = await uploadBase64ImageToR2({
          dataUrl: appBody.idDocumentDataUrl,
          folder: 'kyc',
        });
        if (up.ok && up.url) idDocumentUrl = up.url;
      }

      const applicationRecord = {
        storeName,
        storeBio: String(appBody.storeBio || '').slice(0, 600),
        category: String(appBody.category || 'The Market'),
        experience: String(appBody.experience || ''),
        returnStreet: String(appBody.returnStreet || ''),
        returnCity: String(appBody.returnCity || ''),
        returnPostal: String(appBody.returnPostal || ''),
        contactPhone: String(appBody.contactPhone || ''),
        inventoryDescription: String(appBody.inventoryDescription || '').slice(0, 800),
        idType: appBody.idType === 'passport' ? 'passport' : 'sa_id',
        idNumberLast4: cleanIdNum.slice(-4),
        idNumberMasked: cleanIdNum ? `••••••${cleanIdNum.slice(-4)}` : '',
        bankName: String(appBody.bankName || ''),
        accountNumberLast4: cleanBankAcc.slice(-4),
        accountNumberMasked: cleanBankAcc ? `••••••${cleanBankAcc.slice(-4)}` : '',
        hasIdDocument: Boolean(idDocumentUrl || appBody.hasIdDocument),
        idDocumentUrl,
        storefrontConfig: sanitizedStorefront,
        submittedAt: new Date().toISOString(),
      };

      const updated = await repo.updateUser(auth.userId, {
        role: 'seller',
        is_seller: true,
        is_seller_verified: true,
        seller_onboarding_completed: true,
        seller_application_status: 'active_seller',
        seller_application: applicationRecord,
        ...(sanitizedStorefront ? { storefront_config: sanitizedStorefront } : {}),
        ...(appBody.contactPhone ? { phone: String(appBody.contactPhone).trim() } : {}),
      });

      const targetEmail = String(updated?.email || auth.email || '').trim();
      let emailRes: any = null;
      if (targetEmail) {
        emailRes = await sendSellerApprovalEmail(
          targetEmail,
          updated?.full_name || auth.fullName || 'Seller',
          storeName
        ).catch((err) => ({ ok: false, error: err?.message || 'Brevo seller email error' }));
      }

      return res.json({
        ok: true,
        profile: mapUserRowToCurrentUser(updated),
        emailSent: Boolean(emailRes?.ok),
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: safeServerError(err, 'Seller application failed.') });
    }
  });

  app.post('/api/seller/complete-onboarding', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
      const existing = await ensureAuthUserInDb(auth);
      const isApproved = Boolean(
        auth.isAdmin ||
          existing?.is_seller_verified ||
          existing?.seller_application_status === 'admin_verified' ||
          existing?.seller_application_status === 'active_seller'
      );
      if (!isApproved) {
        return res.status(403).json({
          ok: false,
          error: 'Admin verification is required before activating your Seller Studio.',
        });
      }

      const sanitizedStorefront = req.body?.storefrontConfig
        ? sanitizeStorefrontConfig(req.body.storefrontConfig)
        : existing?.storefront_config || null;

      const updated = await repo.updateUser(auth.userId, {
        role: existing?.role === 'admin' ? 'admin' : 'seller',
        is_seller: true,
        is_seller_verified: true,
        seller_application_status: 'active_seller',
        seller_onboarding_completed: true,
        ...(sanitizedStorefront ? { storefront_config: sanitizedStorefront } : {}),
      });

      return res.json({ ok: true, profile: mapUserRowToCurrentUser(updated) });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to activate seller account.' });
    }
  });

  app.delete('/api/profile/me', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
      const existingUser = await repo.getUserById(auth.userId);
      await repo.deleteUser(auth.userId);

      const targetEmail = existingUser?.email || auth.email;
      let emailSent = false;
      if (targetEmail) {
        const emailRes = await sendAccountDeletedEmail(
          targetEmail,
          existingUser?.full_name || auth.fullName,
          existingUser?.handle || auth.handle
        );
        emailSent = emailRes.ok;
      }

      return res.json({ ok: true, emailSent });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to delete profile.' });
    }
  });

  // =========================================================================
  // 4. INVENTORY CATALOG (Neon PostgreSQL)
  // =========================================================================
  app.get('/api/inventory', async (req, res) => {
    try {
      const sellerHandle = req.query.sellerHandle ? String(req.query.sellerHandle) : undefined;
      const items = await repo.listInventory(sellerHandle);
      return res.json({ ok: true, items });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to fetch inventory.' });
    }
  });

  app.post('/api/inventory', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: auth.error });
      }
      const parsed = inventorySchema.safeParse(req.body || {});
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: 'Invalid inventory payload.',
          details: parsed.error.flatten(),
        });
      }
      const body = parsed.data;
      const saved = await repo.saveInventoryItem({
        ...body,
        sellerId: auth.userId,
        sellerHandle: auth.handle || String(body.sellerHandle || '@seller'),
      });
      return res.json({ ok: true, item: saved });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: safeServerError(err, 'Failed to save inventory item.') });
    }
  });

  app.patch('/api/inventory/:id', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: auth.error });
      }
      const id = String(req.params.id);
      const items = await repo.listInventory();
      const existing = items.find((i) => i.id === id);
      if (!existing) {
        return res.status(404).json({ ok: false, error: 'Item not found.' });
      }
      const isOwner =
        auth.isAdmin ||
        (existing.sellerHandle &&
          normalizeHandle(existing.sellerHandle) === normalizeHandle(auth.handle));
      if (!isOwner) {
        return res.status(403).json({ ok: false, error: 'Forbidden: you do not own this item.' });
      }
      const updated = await repo.saveInventoryItem({ ...existing, ...req.body, id, sellerHandle: existing.sellerHandle });
      return res.json({ ok: true, item: updated });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: safeServerError(err, 'Failed to update item.') });
    }
  });

  app.delete('/api/inventory/:id', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: auth.error });
      }
      const id = String(req.params.id);
      const items = await repo.listInventory();
      const existing = items.find((i) => i.id === id);
      if (!existing) {
        return res.status(404).json({ ok: false, error: 'Item not found.' });
      }
      const isOwner =
        auth.isAdmin ||
        (existing.sellerHandle &&
          normalizeHandle(existing.sellerHandle) === normalizeHandle(auth.handle));
      if (!isOwner) {
        return res.status(403).json({ ok: false, error: 'Forbidden: you do not own this item.' });
      }
      await repo.deleteInventoryItem(id);
      return res.json({ ok: true });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: safeServerError(err, 'Failed to delete item.') });
    }
  });

  // =========================================================================
  // 5. LIVE STREAMS & SHOWROOM CONTROL
  // =========================================================================
  app.get('/api/streams', async (_req, res) => {
    try {
      const streams = await repo.listStreams();
      return res.json({ ok: true, streams });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to load streams.' });
    }
  });

  app.get('/api/streams/:id', async (req, res) => {
    try {
      const stream = await repo.getStreamById(String(req.params.id));
      if (!stream) return res.status(404).json({ ok: false, error: 'Stream not found.' });
      return res.json({ ok: true, stream });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to fetch stream.' });
    }
  });

  app.post('/api/streams', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      const body = req.body || {};
      const saved = await repo.saveStream({
        ...body,
        sellerId: auth.ok ? auth.userId : body.sellerId || null,
        creatorHandle: body.creatorHandle || (auth.ok ? auth.handle : '@seller'),
        creatorName: body.creatorName || (auth.ok ? auth.fullName : 'Blaka Seller'),
      });
      return res.json({ ok: true, stream: saved });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to save stream.' });
    }
  });

  app.post('/api/streams/:id/start', async (req, res) => {
    try {
      const id = String(req.params.id);
      const existing = await repo.getStreamById(id);
      const body = req.body || {};
      const saved = await repo.saveStream({
        ...(existing || {}),
        ...body,
        id: existing?.id || id,
        agoraChannelName: body.agoraChannelName || existing?.agoraChannelName || id,
        isLive: true,
      });
      return res.json({ ok: true, stream: saved });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to start stream.' });
    }
  });

  app.post('/api/streams/:id/end', async (req, res) => {
    try {
      const id = String(req.params.id);
      const existing = await repo.getStreamById(id);
      if (existing) {
        const updated = await repo.saveStream({ ...existing, isLive: false });
        return res.json({ ok: true, stream: updated });
      }
      return res.json({ ok: true });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to end stream.' });
    }
  });

  app.post('/api/streams/:id/feature', async (req, res) => {
    try {
      const id = String(req.params.id);
      const existing = await repo.getStreamById(id);
      if (!existing) return res.status(404).json({ ok: false, error: 'Stream not found.' });
      const item = req.body?.item || req.body || {};
      const nextCurrentItem = {
        ...existing.currentItem,
        id: String(item.id || `lot-${Date.now()}`),
        title: String(item.title || existing.currentItem?.title || 'Featured Lot'),
        startingBid: Number(item.startingBid ?? item.price ?? 100),
        currentBid: Number(item.currentBid ?? item.startingBid ?? item.price ?? 100),
        price: Number(item.price ?? item.startingBid ?? 100),
        highestBidder: '',
        timerSeconds: Number(item.timerSeconds ?? 45),
        isSold: false,
        imageUrl: String(item.imageUrl || existing.thumbnailUrl || ''),
        description: String(item.description || ''),
        condition: String(item.condition || ''),
        listingType: item.listingType === 'sell-only' ? 'sell-only' : 'auction',
        biddingOpen: Boolean(item.biddingOpen),
        nextItem: existing.currentItem?.nextItem || null,
      };
      const updated = await repo.saveStream({ ...existing, currentItem: nextCurrentItem });
      return res.json({ ok: true, stream: updated });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to feature item.' });
    }
  });

  app.post('/api/streams/:id/next-item', async (req, res) => {
    try {
      const id = String(req.params.id);
      const existing = await repo.getStreamById(id);
      if (!existing) return res.status(404).json({ ok: false, error: 'Stream not found.' });
      const nextItem = req.body?.nextItem ?? null;
      const updated = await repo.saveStream({
        ...existing,
        currentItem: {
          ...existing.currentItem,
          nextItem,
        },
      });
      return res.json({ ok: true, stream: updated });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to update Up Next item.' });
    }
  });

  app.post('/api/streams/:id/open-bidding', async (req, res) => {
    try {
      const id = String(req.params.id);
      const existing = await repo.getStreamById(id);
      if (!existing) return res.status(404).json({ ok: false, error: 'Stream not found.' });
      const timerSeconds = Math.max(5, Number(req.body?.timerSeconds || 45));
      const startingBid =
        req.body?.startingBid != null
          ? Number(req.body.startingBid)
          : Number(existing.currentItem?.startingBid || 100);
      const updated = await repo.saveStream({
        ...existing,
        currentItem: {
          ...existing.currentItem,
          biddingOpen: true,
          isSold: false,
          startingBid,
          currentBid: Math.max(startingBid, Number(existing.currentItem?.currentBid || startingBid)),
          timerSeconds,
        },
      });
      return res.json({ ok: true, stream: updated });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to open bidding.' });
    }
  });

  app.post('/api/streams/:id/mark-sold', async (req, res) => {
    try {
      const id = String(req.params.id);
      const existing = await repo.getStreamById(id);
      const { winnerHandle, finalBidZAR, itemId, itemTitle, itemImageUrl } = req.body || {};

      if (existing) {
        await repo.saveStream({
          ...existing,
          currentItem: {
            ...existing.currentItem,
            isSold: true,
            biddingOpen: false,
            highestBidder: winnerHandle || existing.currentItem?.highestBidder || '',
            currentBid: Number(finalBidZAR ?? existing.currentItem?.currentBid ?? 0),
          },
        });
      }

      if (itemId) {
        const inv = await repo.listInventory();
        const found = inv.find((i) => i.id === itemId);
        if (found) {
          await repo.saveInventoryItem({ ...found, isSold: true });
        }
        await repo.trackItemAnalyticsEvent({
          itemId: String(itemId),
          sellerHandle: existing?.creatorHandle || '',
          eventType: 'sale',
          amountZAR: Number(finalBidZAR || 0),
        });
      }

      return res.json({
        ok: true,
        sold: {
          streamId: id,
          itemId,
          itemTitle,
          itemImageUrl,
          winnerHandle,
          finalBidZAR: Number(finalBidZAR || 0),
        },
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to mark item sold.' });
    }
  });

  // Stream Chats
  app.get('/api/streams/:id/chats', async (req, res) => {
    try {
      const chats = await repo.listStreamChats(String(req.params.id));
      return res.json({ ok: true, chats });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to load chats.' });
    }
  });

  app.post('/api/streams/:id/chats', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      const streamId = String(req.params.id);
      const body = req.body || {};
      const text = String(body.text || '').trim().slice(0, 400);
      if (!text) return res.status(400).json({ ok: false, error: 'Message text is required.' });
      const saved = await repo.addStreamChat({
        streamId,
        userId: auth.ok ? auth.userId : String(body.userId || ''),
        username: String(body.username || (auth.ok ? auth.handle : '@guest')),
        text,
        isSystem: Boolean(body.isSystem),
        isBid: Boolean(body.isBid),
        isWin: Boolean(body.isWin),
        bidAmount: body.bidAmount != null ? Number(body.bidAmount) : undefined,
      });
      return res.json({ ok: true, chat: saved });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to post chat.' });
    }
  });

  // =========================================================================
  // 6. BIDS & TIMED AUCTIONS (Neon PostgreSQL)
  // =========================================================================
  app.get('/api/timed-auctions', async (_req, res) => {
    try {
      const auctions = await repo.listTimedAuctions();
      return res.json({ ok: true, auctions });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to load timed auctions.' });
    }
  });

  app.post('/api/timed-auctions', async (req, res) => {
    try {
      const saved = await repo.saveTimedAuction(req.body || {});
      return res.json({ ok: true, auction: saved });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to save timed auction.' });
    }
  });

  const handlePlaceBid = async (req: express.Request, res: express.Response) => {
    try {
      const auth = await authenticateRequest(req);
      const parsed = bidSchema.safeParse(req.body || {});
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: 'Valid bid amount in ZAR is required.',
          details: parsed.error.flatten(),
        });
      }
      const body = parsed.data;
      const amountZar = Number(body.amountZar ?? body.amount ?? body.bidAmount ?? 0);
      const bidderHandle = normalizeHandle(
        String(body.bidderHandle || body.bidder || (auth.ok ? auth.handle : '@member'))
      );
      const streamId = body.streamId ? String(body.streamId) : undefined;
      const auctionId = body.auctionId ? String(body.auctionId) : undefined;
      const itemId = body.itemId ? String(body.itemId) : undefined;
      const bidType = String(body.bidType || (auctionId ? 'timed' : 'live'));

      if (streamId) {
        const stream = await repo.getStreamById(streamId);
        if (stream) {
          const currentBid = Number(stream.currentItem?.currentBid || 0);
          if (amountZar <= currentBid && bidType === 'live') {
            return res.status(409).json({
              ok: false,
              error: `Bid must be higher than current R ${currentBid.toLocaleString()}.`,
              currentBid,
            });
          }
          await repo.saveStream({
            ...stream,
            currentItem: {
              ...stream.currentItem,
              currentBid: Math.max(currentBid, amountZar),
              highestBidder: bidderHandle,
              timerSeconds: Math.max(Number(stream.currentItem?.timerSeconds || 15), 15),
            },
          });
        }
      }

      if (auctionId) {
        const auctions = await repo.listTimedAuctions();
        const found = auctions.find((a) => a.id === auctionId);
        if (found) {
          if (amountZar <= found.currentBidZAR) {
            return res.status(409).json({
              ok: false,
              error: `Bid must exceed R ${found.currentBidZAR.toLocaleString()}.`,
              currentBid: found.currentBidZAR,
            });
          }
          await repo.saveTimedAuction({
            ...found,
            currentBidZAR: amountZar,
            highestBidder: bidderHandle,
            bidsCount: found.bidsCount + 1,
          });
        }
      }

      const bid = await repo.recordBid({
        streamId,
        auctionId,
        itemId,
        bidderId: auth.ok ? auth.userId : undefined,
        bidderHandle,
        amountZar,
        bidType,
      });

      if (itemId) {
        await repo.trackItemAnalyticsEvent({
          itemId,
          eventType: 'bid',
          amountZAR: amountZar,
        });
      }

      return res.json({ ok: true, bid, currentBid: amountZar, highestBidder: bidderHandle });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to place bid.' });
    }
  };

  app.post('/api/bids', handlePlaceBid);
  app.post('/api/bids/place', handlePlaceBid);

  // =========================================================================
  // 7. ORDERS & ESCROW CHECKOUT (Auth + Ownership + Idempotency Protected)
  // =========================================================================
  app.get('/api/orders', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: auth.error });
      }
      const requestedBuyer = req.query.buyerHandle ? String(req.query.buyerHandle) : undefined;
      const requestedSeller = req.query.sellerHandle ? String(req.query.sellerHandle) : undefined;
      const buyerHandle = auth.isAdmin ? requestedBuyer : auth.handle;
      const sellerHandle = auth.isAdmin ? requestedSeller : requestedSeller ? auth.handle : undefined;
      const orders = await repo.listOrders(
        auth.isAdmin
          ? { buyerHandle: requestedBuyer, sellerHandle: requestedSeller }
          : requestedSeller
            ? { sellerHandle }
            : { buyerHandle }
      );
      return res.json({ ok: true, orders });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: safeServerError(err, 'Failed to load orders.') });
    }
  });

  app.post('/api/checkout/complete', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: 'Sign in required to complete checkout.' });
      }
      const parsed = checkoutSchema.safeParse(req.body || {});
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: 'Invalid checkout payload.',
          details: parsed.error.flatten(),
        });
      }
      const body = parsed.data;
      const idempotencyKey = String(
        req.headers['idempotency-key'] || body.idempotencyKey || ''
      ).trim();
      if (idempotencyKey) {
        const cached = checkoutIdempotencyCache.get(`${auth.userId}:${idempotencyKey}`);
        if (cached && Date.now() - cached.createdAt < 10 * 60 * 1000) {
          return res.json({ ...cached.response, deduplicated: true });
        }
      }

      const order = await repo.saveOrder({
        ...body,
        buyerId: auth.userId,
        buyerHandle: auth.handle || body.buyerHandle,
        status: body.isDigital ? 'DELIVERED_RELEASED' : 'HELD_IN_ESCROW',
      });

      if (body.itemId) {
        const items = await repo.listInventory();
        const found = items.find((i) => i.id === body.itemId);
        if (found) {
          await repo.saveInventoryItem({ ...found, isSold: true });
        }
        await repo.trackItemAnalyticsEvent({
          itemId: String(body.itemId),
          sellerHandle: String(body.sellerHandle || ''),
          eventType: 'sale',
          amountZAR: Number(body.subtotalZAR ?? body.totalZAR ?? 0),
        });
      }

      const responsePayload = {
        ok: true,
        order,
        digitalDownloadUrl: order.digital_download_url || '',
      };
      if (idempotencyKey) {
        checkoutIdempotencyCache.set(`${auth.userId}:${idempotencyKey}`, {
          createdAt: Date.now(),
          response: responsePayload,
        });
      }
      return res.json(responsePayload);
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: safeServerError(err, 'Checkout failed.') });
    }
  });

  app.post('/api/orders/update-status', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: auth.error });
      }
      const { orderNumber, status, trackingNumber } = req.body || {};
      if (!orderNumber) return res.status(400).json({ ok: false, error: 'orderNumber required.' });
      const existingOrders = await repo.listOrders();
      const targetOrder = existingOrders.find(
        (o: any) => o.order_number === String(orderNumber) || o.id === String(orderNumber)
      );
      if (!targetOrder) return res.status(404).json({ ok: false, error: 'Order not found.' });
      const caller = normalizeHandle(auth.handle);
      const isAuthorized =
        auth.isAdmin ||
        normalizeHandle(targetOrder.seller_handle || '') === caller ||
        normalizeHandle(targetOrder.buyer_handle || '') === caller;
      if (!isAuthorized) {
        return res.status(403).json({ ok: false, error: 'Forbidden: you cannot modify this order.' });
      }
      const updated = await repo.updateOrderByNumber(String(orderNumber), {
        status: status ? String(status) : undefined,
        trackingNumber: trackingNumber !== undefined ? String(trackingNumber) : undefined,
      });
      if (!updated) return res.status(404).json({ ok: false, error: 'Order not found.' });

      // When an in-stream item order's escrow is released upon delivery, credit the seller's Blaka Wallet
      // so it joins their Monday 00:00 AM SAST payout batch!
      if (String(updated.status || '').toUpperCase() === 'DELIVERED_RELEASED') {
        const netSale = Number(updated.subtotal_zar ?? updated.total_zar ?? 0);
        if (netSale > 0 && updated.seller_handle) {
          await repo.creditBlakaWallet({
            accountHandle: String(updated.seller_handle),
            entryType: 'escrow_release_credit',
            settlementMode: 'ESCROW_RELEASE',
            amountZAR: netSale,
            reference: `ESCROW-REL-${updated.order_number}`,
            description: `Item Sale Escrow Released: ${updated.item_title || updated.order_number}`,
            payerHandle: String(updated.buyer_handle || ''),
            streamId: String(updated.stream_id || ''),
          });
        }
      }

      return res.json({ ok: true, order: updated });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: safeServerError(err, 'Order update failed.') });
    }
  });

  // =========================================================================
  // 7B. PAYSTACK PAYMENTS (DIRECT WALLET FOR DONATIONS/TICKETS; ESCROW ONLY FOR ITEMS)
  //     + WEEKLY MONDAY 00:00 AM SAST PAYOUTS
  // =========================================================================
  app.get('/api/paystack/config', (_req, res) => {
    return res.json({ ok: true, ...getPaystackConfigStatus() });
  });

  app.post('/api/paystack/initialize', publicWriteRateLimit, async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({
          ok: false,
          error: 'Sign in required to make a Paystack payment.',
        });
      }
      const parsed = paystackInitSchema.safeParse(req.body || {});
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: 'Invalid Paystack payment request.',
          details: parsed.error.flatten(),
        });
      }

      const data = parsed.data;
      const settlementMode = resolveSettlementMode(data.paymentType as BlakaPaymentType);
      // Business rule: NO escrow on donations or joining paid streams — ONLY on item purchases!
      const escrowFeeZAR =
        settlementMode === 'ESCROW' ? Number((data.amountZAR * 0.05).toFixed(2)) : 0;
      const chargeAmountZAR =
        settlementMode === 'ESCROW'
          ? Number((data.amountZAR + escrowFeeZAR).toFixed(2))
          : Number(data.amountZAR.toFixed(2));
      const netToRecipientZAR = Number(data.amountZAR.toFixed(2));

      const prefix =
        data.paymentType === 'donation'
          ? 'BLK-DON'
          : data.paymentType === 'stream_ticket'
            ? 'BLK-TKT'
            : 'BLK-ITM';
      const reference = `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto
        .randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;

      const payerEmail =
        auth.email ||
        `${(auth.handle || 'member').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'member'}@blaka.co.za`;
      const appBase = String(process.env.APP_URL || 'https://blaka.co.za').replace(/\/+$/, '');
      const callbackUrl =
        data.callbackUrl && /^https?:\/\//i.test(data.callbackUrl)
          ? data.callbackUrl
          : `${appBase}/?paystack_ref=${encodeURIComponent(reference)}`;

      const initRes = await initializePaystackCharge({
        email: payerEmail,
        amountZAR: chargeAmountZAR,
        reference,
        callbackUrl,
        metadata: {
          paymentType: data.paymentType,
          settlementMode,
          payerHandle: auth.handle,
          recipientHandle: normalizeHandle(data.recipientHandle),
          streamId: data.streamId || '',
          itemId: data.itemId || '',
          title: data.title || '',
          note: data.note || '',
        },
      });

      if (!initRes.ok) {
        return res.status(502).json({
          ok: false,
          error: initRes.error || 'Paystack initialization failed.',
        });
      }

      const txRecord = await repo.savePaystackTransaction({
        reference: initRes.reference,
        paymentType: data.paymentType,
        settlementMode,
        payerId: auth.userId,
        payerHandle: auth.handle,
        payerEmail,
        recipientHandle: data.recipientHandle,
        streamId: data.streamId,
        itemId: data.itemId,
        amountZAR: chargeAmountZAR,
        escrowFeeZAR,
        netToRecipientZAR,
        status: 'pending',
        paystackMode: initRes.mode,
        metadata: {
          title: data.title || '',
          note: data.note || '',
          recipientName: data.recipientName || data.recipientHandle,
        },
      });

      const schedule = computeNextMondayMidnightSAST();
      return res.json({
        ok: true,
        mode: initRes.mode,
        reference: initRes.reference,
        authorizationUrl: initRes.authorizationUrl,
        accessCode: initRes.accessCode,
        paymentType: data.paymentType,
        settlementMode,
        amountZAR: chargeAmountZAR,
        escrowFeeZAR,
        netToRecipientZAR,
        payoutSchedule: schedule.nextPayoutDisplay,
        transaction: txRecord,
      });
    } catch (err: any) {
      return res.status(500).json({
        ok: false,
        error: safeServerError(err, 'Unable to initialize Paystack payment.'),
      });
    }
  });

  const settleVerifiedPaystackTransaction = async (
    reference: string,
    channel?: string
  ): Promise<{
    ok: boolean;
    transaction?: any;
    walletCredit?: any;
    error?: string;
  }> => {
    const existing = await repo.getPaystackTransactionByReference(reference);
    if (!existing) {
      return { ok: false, error: 'Paystack transaction reference not found.' };
    }

    const verified = await repo.markPaystackTransactionVerified(reference, {
      status: 'success',
      channel: channel || existing.channel || 'paystack',
    });

    const tx = verified || existing;
    let walletCredit: any = null;

    // DIRECT_WALLET (Donations & Paid Stream Tickets):
    // Immediately credit the creator's Blaka Account wallet — NO ESCROW!
    if (tx.settlement_mode === 'DIRECT_WALLET') {
      const entryType =
        tx.payment_type === 'stream_ticket' ? 'stream_ticket_credit' : 'donation_credit';
      const meta = (tx.metadata_json || {}) as Record<string, any>;
      const description =
        tx.payment_type === 'stream_ticket'
          ? `Paid Stream Entry: ${meta.title || tx.stream_id || 'Live Session'}`
          : `Live Donation${meta.note ? ` — "${meta.note}"` : ''}`;

      walletCredit = await repo.creditBlakaWallet({
        accountHandle: String(tx.recipient_handle),
        entryType,
        settlementMode: 'DIRECT_WALLET',
        amountZAR: Number(tx.net_to_recipient_zar ?? tx.amount_zar ?? 0),
        reference: `WL-${tx.reference}`,
        description,
        payerHandle: String(tx.payer_handle || ''),
        streamId: String(tx.stream_id || ''),
      });
    }

    return { ok: true, transaction: tx, walletCredit };
  };

  app.post('/api/paystack/verify', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: 'Sign in required to verify payment.' });
      }
      const parsed = paystackVerifySchema.safeParse(req.body || {});
      if (!parsed.success) {
        return res.status(400).json({ ok: false, error: 'Invalid Paystack reference.' });
      }

      const { reference } = parsed.data;
      const existing = await repo.getPaystackTransactionByReference(reference);
      if (!existing) {
        return res.status(404).json({ ok: false, error: 'Transaction reference not found.' });
      }
      const caller = normalizeHandle(auth.handle);
      if (
        !auth.isAdmin &&
        existing.payer_id &&
        existing.payer_id !== auth.userId &&
        normalizeHandle(existing.payer_handle || '') !== caller
      ) {
        return res.status(403).json({ ok: false, error: 'Forbidden: transaction belongs to another user.' });
      }

      const verifyRes = await verifyPaystackCharge(reference);
      if (!verifyRes.ok || !verifyRes.verified) {
        await repo.markPaystackTransactionVerified(reference, { status: 'failed' });
        return res.status(402).json({
          ok: false,
          error: verifyRes.error || 'Paystack payment has not been completed yet.',
        });
      }

      const settled = await settleVerifiedPaystackTransaction(reference, verifyRes.channel);
      if (!settled.ok) {
        return res.status(400).json({ ok: false, error: settled.error });
      }

      const schedule = computeNextMondayMidnightSAST();
      return res.json({
        ok: true,
        mode: verifyRes.mode,
        reference,
        settlementMode: settled.transaction.settlement_mode,
        paymentType: settled.transaction.payment_type,
        amountZAR: Number(settled.transaction.amount_zar || 0),
        netToRecipientZAR: Number(settled.transaction.net_to_recipient_zar || 0),
        directToBlakaAccount: settled.transaction.settlement_mode === 'DIRECT_WALLET',
        payoutSchedule: schedule.nextPayoutDisplay,
        walletCredit: settled.walletCredit,
        transaction: settled.transaction,
      });
    } catch (err: any) {
      return res.status(500).json({
        ok: false,
        error: safeServerError(err, 'Failed to verify Paystack transaction.'),
      });
    }
  });

  // Paystack Server-to-Server Webhook (HMAC-SHA512 verified)
  app.post('/api/paystack/webhook', async (req, res) => {
    try {
      const signature = String(req.headers['x-paystack-signature'] || '');
      const rawBody: Buffer | string = (req as any).rawBody || JSON.stringify(req.body || {});
      if (!verifyPaystackWebhookSignature(rawBody, signature)) {
        return res.status(401).json({ ok: false, error: 'Invalid Paystack webhook signature.' });
      }

      const event = req.body || {};
      if (event.event === 'charge.success' && event.data?.reference) {
        await settleVerifiedPaystackTransaction(
          String(event.data.reference),
          String(event.data.channel || 'paystack_webhook')
        );
      }

      return res.status(200).json({ ok: true, received: true });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: safeServerError(err, 'Webhook processing failed.') });
    }
  });

  // User Blaka Account Wallet Summary (Direct Earnings + Released Item Sales + Pending Escrow + Monday Schedule)
  app.get('/api/wallet/me', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: auth.error });
      }
      const requestedHandle =
        auth.isAdmin && req.query.handle ? String(req.query.handle) : auth.handle;
      const summary = await repo.getUserWalletSummary(requestedHandle);
      const paystack = getPaystackConfigStatus();
      return res.json({
        ok: true,
        wallet: summary,
        paystack,
      });
    } catch (err: any) {
      return res.status(500).json({
        ok: false,
        error: safeServerError(err, 'Failed to load Blaka wallet.'),
      });
    }
  });

  // Admin: View Weekly Monday Payout Batches
  app.get('/api/payouts/batches', async (req, res) => {
    try {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const batches = await repo.listPayoutBatches(50);
      return res.json({
        ok: true,
        batches,
        payoutSchedule: getPaystackConfigStatus().payoutSchedule,
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: safeServerError(err, 'Failed to list payout batches.') });
    }
  });

  // Admin: Manually trigger the Monday 00:00 AM SAST Weekly Payout Batch
  app.post('/api/payouts/process-weekly', async (req, res) => {
    try {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const result = await repo.processWeeklyMondayPayouts(
        'admin_manual',
        dispatchPaystackBankTransfer
      );
      return res.json({
        ok: true,
        ...result,
        payoutSchedule: getPaystackConfigStatus().payoutSchedule,
      });
    } catch (err: any) {
      return res.status(500).json({
        ok: false,
        error: safeServerError(err, 'Weekly payout batch failed.'),
      });
    }
  });

  app.post('/api/orders/digital-download', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: auth.error });
      }
      const { orderNumber } = req.body || {};
      const orders = await repo.listOrders();
      const found = orders.find(
        (o: any) => o.order_number === orderNumber || o.id === orderNumber
      );
      if (!found) return res.status(404).json({ ok: false, error: 'Order not found.' });
      const isBuyerOrAdmin =
        auth.isAdmin ||
        found.buyer_id === auth.userId ||
        normalizeHandle(found.buyer_handle || '') === normalizeHandle(auth.handle);
      if (!isBuyerOrAdmin) {
        return res.status(403).json({ ok: false, error: 'Forbidden: download restricted to order buyer.' });
      }
      return res.json({
        ok: true,
        downloadUrl: found.digital_download_url || '',
        itemTitle: found.item_title,
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: safeServerError(err, 'Download link unavailable.') });
    }
  });

  // =========================================================================
  // 8. DIRECT MESSAGES & ESCROW DISPUTES
  // =========================================================================
  app.get('/api/messages', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      if (!auth.ok) {
        return res.status(auth.status).json({ ok: false, error: auth.error });
      }
      const threadKey = req.query.threadKey ? String(req.query.threadKey) : undefined;
      const participantHandle = auth.isAdmin && req.query.handle
        ? String(req.query.handle)
        : auth.handle;
      const messages = await repo.listDirectMessages({ threadKey, participantHandle });
      return res.json({ ok: true, messages });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to load messages.' });
    }
  });

  app.post('/api/messages/send', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      const { threadKey, recipientHandle, lotTitle, priceZar, body, senderHandle } = req.body || {};
      if (!threadKey || !body || !String(body).trim()) {
        return res.status(400).json({ ok: false, error: 'threadKey and message body are required.' });
      }
      const saved = await repo.addDirectMessage({
        threadKey: String(threadKey),
        senderId: auth.ok ? auth.userId : '',
        senderHandle: String(senderHandle || (auth.ok ? auth.handle : '@member')),
        recipientHandle: String(recipientHandle || '@seller'),
        lotTitle: String(lotTitle || ''),
        priceZar: Number(priceZar || 0),
        body: String(body).trim().slice(0, 1200),
      });
      return res.json({ ok: true, message: saved });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to send message.' });
    }
  });

  app.get('/api/disputes', async (req, res) => {
    try {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const disputes = await repo.listDisputes();
      return res.json({ ok: true, disputes });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: safeServerError(err, 'Failed to fetch disputes.') });
    }
  });

  app.post('/api/disputes/resolve', async (req, res) => {
    try {
      const admin = await requireAdmin(req, res);
      if (!admin) return;
      const { disputeId, resolution } = req.body || {};
      if (!disputeId) return res.status(400).json({ ok: false, error: 'disputeId required.' });
      await repo.resolveDispute(String(disputeId), String(resolution || 'Resolved'));
      return res.json({ ok: true });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to resolve dispute.' });
    }
  });

  // =========================================================================
  // 9. STOREFRONT CONFIG, ITEM ANALYTICS & PLATFORM REVIEWS
  // =========================================================================
  app.get('/api/storefront/:identifier', async (req, res) => {
    try {
      const identifier = decodeURIComponent(String(req.params.identifier || '')).trim();
      const user = await repo.getUserByHandleOrId(identifier);
      if (!user) {
        return res.json({ ok: true, storefrontConfig: null, seller: null });
      }
      return res.json({
        ok: true,
        storefrontConfig: user.storefront_config || null,
        seller: {
          id: user.id,
          name: user.full_name,
          handle: normalizeHandle(user.handle),
          bio: user.bio || '',
          avatarUrl: user.avatar_url || '',
          bannerUrl: user.storefront_banner || '',
          verificationBadge: user.verification_badge || '',
        },
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Storefront lookup failed.' });
    }
  });

  app.get('/api/item-analytics', async (req, res) => {
    try {
      const sellerHandle = req.query.sellerHandle ? String(req.query.sellerHandle) : undefined;
      const itemId = req.query.itemId ? String(req.query.itemId) : undefined;
      const records = await repo.listItemAnalytics({ sellerHandle, itemId });
      return res.json({ ok: true, records });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to load analytics.' });
    }
  });

  app.post('/api/item-analytics/event', async (req, res) => {
    try {
      const { itemId, sellerHandle, eventType, amountZAR } = req.body || {};
      if (!itemId || !eventType) {
        return res.status(400).json({ ok: false, error: 'itemId and eventType are required.' });
      }
      const allowed = new Set([
        'view',
        'storefront_view',
        'live_view',
        'click',
        'save',
        'share',
        'bid',
        'sale',
      ]);
      if (!allowed.has(String(eventType))) {
        return res.status(400).json({ ok: false, error: 'Invalid eventType.' });
      }
      const updated = await repo.trackItemAnalyticsEvent({
        itemId: String(itemId),
        sellerHandle: sellerHandle ? String(sellerHandle) : undefined,
        eventType: eventType as any,
        amountZAR: amountZAR != null ? Number(amountZAR) : undefined,
      });
      return res.json({ ok: true, record: updated });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Analytics tracking failed.' });
    }
  });

  app.get('/api/platform-reviews', async (_req, res) => {
    try {
      const reviews = await repo.listPlatformReviews();
      return res.json({ ok: true, reviews });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to load reviews.' });
    }
  });

  app.post('/api/platform-reviews', async (req, res) => {
    try {
      const auth = await authenticateRequest(req);
      const { authorName, authorHandle, authorRole, rating, headline, comment } = req.body || {};
      if (!authorName || !comment || String(comment).trim().length < 5) {
        return res.status(400).json({ ok: false, error: 'Name and review comment are required.' });
      }
      const review = await repo.addPlatformReview({
        userId: auth.ok ? auth.userId : '',
        authorName: String(authorName).slice(0, 80),
        authorHandle: authorHandle ? String(authorHandle).slice(0, 60) : auth.ok ? auth.handle : '',
        authorRole: ['Buyer', 'Seller', 'Collector'].includes(String(authorRole))
          ? (authorRole as 'Buyer' | 'Seller' | 'Collector')
          : 'Buyer',
        rating: Number(rating || 5),
        headline: String(headline || '').slice(0, 120),
        comment: String(comment).slice(0, 1200),
      });
      return res.json({ ok: true, review });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to save review.' });
    }
  });

  // =========================================================================
  // 10. FOOTER CMS & CONTACT US (Resend + Neon)
  // =========================================================================
  app.get('/api/footer/careers', async (_req, res) => {
    try {
      const items = await repo.listCareers(true);
      return res.json({ ok: true, items });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message });
    }
  });

  app.get('/api/footer/faqs', async (_req, res) => {
    try {
      const items = await repo.listFaqs(true);
      return res.json({ ok: true, items });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message });
    }
  });

  app.get('/api/footer/press', async (_req, res) => {
    try {
      const items = await repo.listPress(true);
      return res.json({ ok: true, items });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message });
    }
  });

  app.post('/api/footer/contact', publicWriteRateLimit, async (req, res) => {
    try {
      const { name, email, subject, category, message } = req.body || {};
      if (!name || !email || !subject || !message) {
        return res.status(400).json({ ok: false, error: 'All contact fields are required.' });
      }
      const saved = await repo.addContactMessage({
        name: String(name).slice(0, 100),
        email: String(email).slice(0, 120),
        subject: String(subject).slice(0, 160),
        category: String(category || 'General').slice(0, 60),
        message: String(message).slice(0, 3000),
      });
      const emailResult = await sendContactNotificationEmail({
        name: saved.name,
        email: saved.email,
        subject: saved.subject,
        category: saved.category,
        message: saved.message,
      });
      return res.json({ ok: true, item: saved, emailDelivered: emailResult.ok });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to submit message.' });
    }
  });

  app.get('/api/admin/footer-content', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const [careers, faqs, press, contact] = await Promise.all([
        repo.listCareers(false),
        repo.listFaqs(false),
        repo.listPress(false),
        repo.listContactMessages(),
      ]);
      return res.json({ ok: true, careers, faqs, press, contact });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message });
    }
  });

  app.post('/api/admin/footer-content/:resource', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const resource = String(req.params.resource) as 'careers' | 'faqs' | 'press' | 'contact';
      if (!['careers', 'faqs', 'press', 'contact'].includes(resource)) {
        return res.status(400).json({ ok: false, error: 'Invalid resource.' });
      }
      const action = (req.body?.action || 'create') as 'create' | 'update' | 'delete';
      const data = await repo.mutateFooterResource(resource, action, req.body?.payload || req.body || {});
      return res.json({ ok: true, data });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message });
    }
  });

  // =========================================================================
  // 11. ADMIN AUTH & OPERATIONS (Clerk / Signed Admin Token + Neon + Brevo)
  // =========================================================================
  app.post('/api/auth/admin-login', authRateLimit, async (req, res) => {
    try {
      const identifier = String(req.body?.email || req.body?.handle || '').trim().toLowerCase();
      const password = String(req.body?.password || '').trim();
      const expectedEmail = getPrimaryAdminEmail();
      const expectedHandle = getPrimaryAdminHandle();
      const expectedSecret = String(process.env.ADMIN_ACCESS_SECRET || '').trim();

      if (!expectedSecret) {
        return res.status(503).json({
          ok: false,
          error:
            'Admin direct login secret is not configured. Sign in via Clerk with @tr16945 (tr16945@gmail.com) or set ADMIN_ACCESS_SECRET in Settings > Secrets.',
        });
      }

      const idMatch = isPrimaryAdminIdentity(identifier, identifier);
      const a = Buffer.from(password);
      const b = Buffer.from(expectedSecret);
      const passMatch = a.length === b.length && crypto.timingSafeEqual(a, b);

      if (!idMatch || !passMatch) {
        return res.status(401).json({ ok: false, error: 'Invalid admin credentials.' });
      }

      const token = issueAdminServerToken(expectedEmail, expectedHandle);
      return res.json({
        ok: true,
        token,
        user: {
          id: 'admin-server',
          name: 'Blaka Admin',
          handle: expectedHandle,
          email: expectedEmail,
          avatar: '',
          role: 'admin',
          itemsWonCount: 0,
          watchlistCount: 0,
          followingCount: 0,
          isSeller: true,
          isSellerVerified: true,
          emailVerified: true,
          buyerOnboardingCompleted: true,
          sellerOnboardingCompleted: true,
          sellerApplicationStatus: 'active_seller',
        },
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Admin login failed.' });
    }
  });

  app.post('/api/admin/db/push-schema', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const result = await pushNeonSchema({ force: true });
      const tables = await repo.getTableHealth();
      return res.status(result.ok ? 200 : 500).json({ ...result, tables });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Schema push failed.' });
    }
  });

  app.get('/api/admin/health', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const tables = await repo.getTableHealth();
      const brevo = getBrevoConfig();
      return res.json({
        ok: true,
        database: isNeonConfigured() ? 'Neon PostgreSQL' : 'Local Preview Store',
        storage: isR2Configured() ? 'Cloudflare R2' : 'Local Preview Uploads',
        email: brevo.configured
          ? brevo.mode === 'smtp'
            ? `Brevo SMTP (${brevo.smtpHost}:${brevo.smtpPort})`
            : 'Brevo Transactional API'
          : 'Unconfigured',
        tables,
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message });
    }
  });

  app.get('/api/admin/users', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    try {
      const rows = await repo.listUsers();
      return res.json({ ok: true, users: rows.map(mapUserRowToPlatformUser) });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message });
    }
  });

  app.post('/api/admin/action', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;

    try {
      const { action, payload = {} } = req.body || {};

      if (action === 'review_seller_application') {
        const userId = String(payload.userId || '');
        const decision = String(payload.decision || 'approve');
        const reason = String(payload.reason || '').trim();
        const user = await repo.getUserById(userId);
        if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });

        if (decision === 'approve') {
          const updated = await repo.updateUser(userId, {
            role: user.role === 'admin' ? 'admin' : 'seller',
            is_seller: true,
            is_seller_verified: true,
            seller_application_status: 'admin_verified',
            verification_badge: 'Verified Seller',
            seller_application: {
              ...(user.seller_application || {}),
              reviewedAt: new Date().toISOString(),
              reviewedBy: admin.handle,
            },
          });

          const emailRes = user.email
            ? await sendSellerApprovalEmail(
                user.email,
                user.full_name,
                user.seller_application?.storeName
              )
            : { ok: false, error: 'User has no email address' };

          return res.json({
            ok: true,
            user: mapUserRowToPlatformUser(updated),
            emailSent: emailRes.ok,
            emailError: emailRes.ok ? undefined : emailRes.error,
          });
        } else {
          const updated = await repo.updateUser(userId, {
            is_seller_verified: false,
            seller_application_status: 'rejected',
            seller_application: {
              ...(user.seller_application || {}),
              reviewedAt: new Date().toISOString(),
              reviewedBy: admin.handle,
              rejectionReason: reason,
            },
          });

          const emailRes = user.email
            ? await sendSellerRejectionEmail(user.email, user.full_name, reason)
            : { ok: false, error: 'User has no email address' };

          return res.json({
            ok: true,
            user: mapUserRowToPlatformUser(updated),
            emailSent: emailRes.ok,
          });
        }
      }

      if (action === 'update_user') {
        const userId = String(payload.userId || '');
        const existingUser = await repo.getUserById(userId);
        const patch: Record<string, any> = {};
        if (payload.role) patch.role = String(payload.role).toLowerCase();
        if (payload.status) patch.account_status = String(payload.status);
        if (payload.isSeller !== undefined) patch.is_seller = Boolean(payload.isSeller);
        if (payload.isSellerVerified !== undefined) {
          patch.is_seller_verified = Boolean(payload.isSellerVerified);
        }
        if (payload.warningStrikes !== undefined) {
          patch.warning_strikes = Number(payload.warningStrikes);
        }
        if (payload.fullName) patch.full_name = String(payload.fullName);
        if (payload.handle) patch.handle = String(payload.handle);
        if (payload.email) patch.email = String(payload.email).toLowerCase();
        if (payload.phone !== undefined) patch.phone = String(payload.phone);
        if (payload.location !== undefined) patch.location = String(payload.location);
        const updated = await repo.updateUser(userId, patch);

        // If seller approval was just toggled ON, send Brevo seller approval email
        let emailSent = false;
        let emailError: string | undefined;
        if (
          payload.isSellerVerified === true &&
          !existingUser?.is_seller_verified &&
          updated?.email
        ) {
          const emailRes = await sendSellerApprovalEmail(
            updated.email,
            updated.full_name,
            updated.seller_application?.storeName
          );
          emailSent = emailRes.ok;
          emailError = emailRes.ok ? undefined : emailRes.error;
        }

        return res.json({
          ok: true,
          user: updated ? mapUserRowToPlatformUser(updated) : null,
          emailSent,
          emailError,
        });
      }

      if (action === 'delete_user') {
        const userId = String(payload.userId || '');
        const existingUser = await repo.getUserById(userId);
        await repo.deleteUser(userId);

        let emailSent = false;
        let emailError: string | undefined;
        if (existingUser?.email) {
          const emailRes = await sendAccountDeletedEmail(
            existingUser.email,
            existingUser.full_name,
            existingUser.handle
          );
          emailSent = emailRes.ok;
          emailError = emailRes.ok ? undefined : emailRes.error;
        }

        return res.json({ ok: true, emailSent, emailError });
      }

      if (action === 'toggle_stream_live') {
        const stream = await repo.getStreamById(String(payload.streamId || ''));
        if (!stream) return res.status(404).json({ ok: false, error: 'Stream not found.' });
        const updated = await repo.saveStream({ ...stream, isLive: Boolean(payload.isLive) });
        return res.json({ ok: true, stream: updated });
      }

      if (action === 'update_order_status') {
        const updated = await repo.updateOrderByNumber(String(payload.orderNumber || payload.orderId || ''), {
          status: payload.status ? String(payload.status) : undefined,
          trackingNumber: payload.trackingNumber,
        });
        return res.json({ ok: true, order: updated });
      }

      if (action === 'delete_order') {
        await repo.deleteOrder(String(payload.orderId || payload.orderNumber || ''));
        return res.json({ ok: true });
      }

      if (action === 'read_table') {
        const table = String(payload.table || '');
        if (table === 'users' || table === 'profiles') {
          return res.json({ ok: true, rows: await repo.listUsers() });
        }
        if (table === 'inventory_items') {
          return res.json({ ok: true, rows: await repo.listInventory() });
        }
        if (table === 'live_streams') {
          return res.json({ ok: true, rows: await repo.listStreams() });
        }
        if (table === 'timed_auctions') {
          return res.json({ ok: true, rows: await repo.listTimedAuctions() });
        }
        if (table === 'orders') {
          return res.json({ ok: true, rows: await repo.listOrders() });
        }
        if (table === 'platform_reviews') {
          return res.json({ ok: true, rows: await repo.listPlatformReviews() });
        }
        if (table === 'item_analytics') {
          return res.json({ ok: true, rows: await repo.listItemAnalytics() });
        }
        if (table === 'escrow_disputes') {
          return res.json({ ok: true, rows: await repo.listDisputes() });
        }
        return res.json({ ok: true, rows: [] });
      }

      if (action === 'list_storage') {
        return res.json({
          ok: true,
          provider: isR2Configured() ? 'Cloudflare R2' : 'Local Preview Uploads',
          bucket: process.env.R2_BUCKET_NAME || 'blaka-media',
          objects: listLocalUploads(),
        });
      }

      if (action === 'remove_storage') {
        const names: string[] = Array.isArray(payload.names) ? payload.names : [];
        let removed = 0;
        for (const n of names) {
          if (removeLocalUpload(n)) removed++;
        }
        return res.json({ ok: true, removed });
      }

      return res.status(400).json({ ok: false, error: `Unknown admin action: ${action}` });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Admin action failed.' });
    }
  });

  // =========================================================================
  // 12. BREVO EMAIL STATUS & TEST ENDPOINTS (SMTP + Transactional API)
  // =========================================================================
  app.get('/api/email/status', (_req, res) => {
    const cfg = getBrevoConfig();
    res.json({
      ok: true,
      provider: 'brevo',
      mode: cfg.mode,
      configured: cfg.configured,
      smtpConfigured: cfg.smtpConfigured,
      apiConfigured: cfg.apiConfigured,
      smtpHost: cfg.smtpHost,
      smtpPort: cfg.smtpPort,
      smtpUser: cfg.smtpUser,
      from: cfg.from,
      listAutomationsOnly: cfg.listAutomationsOnly,
      templates: {
        welcome: cfg.welcomeTemplateId,
        sellers: cfg.sellersTemplateId,
        deleted: cfg.deletedTemplateId,
      },
      lists: {
        welcome: cfg.welcomeListId,
        sellers: cfg.sellersListId,
        deleted: cfg.deletedListId,
        allUsers: cfg.allUsersListId,
      },
    });
  });

  app.post('/api/email/test', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const to = String(req.body?.to || admin.email || '').trim();
    const result = await sendBrevoEmail({
      to,
      subject: 'Blaka Brevo Email Test',
      html: `<p>Your Blaka transactional email service via <strong>Brevo (brevo.com)</strong> is active for ${escapeHtml(to)}.</p>`,
      text: `Your Blaka transactional email service via Brevo (brevo.com) is active for ${to}.`,
    });
    return res.status(result.ok ? 200 : 500).json(result);
  });

  // =========================================================================
  // 13. AGORA RTC SHORT-LIVED TOKEN GENERATOR
  // =========================================================================
  app.post('/api/agora/token', agoraTokenRateLimit, async (req, res) => {
    try {
      const appId = String(process.env.AGORA_APP_ID || process.env.VITE_AGORA_APP_ID || '').trim();
      const appCertificate = String(process.env.AGORA_APP_CERTIFICATE || '').trim();

      if (!appId || !/^[0-9a-fA-F]{32}$/.test(appId)) {
        return res.status(503).json({
          ok: false,
          error:
            'Agora live streaming is not configured yet. Set AGORA_APP_ID and VITE_AGORA_APP_ID in Settings > Secrets.',
        });
      }

      const rawChannel = String(req.body?.channelName || req.body?.channel || '').trim();
      const channelName =
        rawChannel.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64) ||
        String(process.env.VITE_AGORA_CHANNEL || 'blaka-live').trim();
      const requestedRole = String(req.body?.role || 'audience').toLowerCase();
      const isHost = requestedRole === 'host' || requestedRole === 'publisher';

      if (isHost) {
        const auth = await authenticateRequest(req);
        if (!auth.ok) {
          return res.status(auth.status).json({
            ok: false,
            error: 'Sign in as a verified seller to request a live broadcast token.',
          });
        }
        if (!auth.isAdmin && !auth.isServerAdminToken) {
          const dbUser = await repo.getUserById(auth.userId);
          const role = String(dbUser?.role || '').toLowerCase();
          const canBroadcast = Boolean(
            dbUser && (dbUser.is_seller || dbUser.is_seller_verified || role === 'seller' || role === 'admin')
          );
          if (!canBroadcast) {
            return res.status(403).json({
              ok: false,
              error: 'Only approved sellers or admins can request a live broadcast token.',
            });
          }
        }
      }

      const requestedUid = Number(req.body?.uid);
      const numericUid =
        Number.isInteger(requestedUid) && requestedUid > 0 && requestedUid <= 2147483647
          ? requestedUid
          : Math.floor(100000 + Math.random() * 899999);

      if (appCertificate && /^[0-9a-fA-F]{32}$/.test(appCertificate)) {
        const expiresInSeconds = 3600;
        const rtcRole = isHost ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
        const token = RtcTokenBuilder.buildTokenWithUid(
          appId,
          appCertificate,
          channelName,
          numericUid,
          rtcRole,
          expiresInSeconds,
          expiresInSeconds
        );
        return res.json({
          ok: true,
          appId,
          channelName,
          uid: numericUid,
          role: isHost ? 'host' : 'audience',
          token,
          expiresIn: expiresInSeconds,
          expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString(),
          tokenMode: 'signed',
        });
      }

      return res.json({
        ok: true,
        appId,
        channelName,
        uid: numericUid,
        role: isHost ? 'host' : 'audience',
        token: null,
        expiresIn: 0,
        expiresAt: null,
        tokenMode: 'testing_no_cert',
      });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Agora token error.' });
    }
  });

  // =========================================================================
  // 14. SERVER-SIDE GEMINI AI SCANNER & OPS RESEARCH
  // =========================================================================
  app.post('/api/scanner/analyze', aiRateLimit, async (req, res) => {
    try {
      const ai = createServerGeminiClient();
      if (!ai) {
        return res.status(503).json({
          ok: false,
          error: 'AI Scanner requires GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const rawImage = String(req.body?.image || '').trim();
      const description = String(req.body?.description || '').trim();
      const mode: 'Collectibles' | 'Clearout' =
        req.body?.mode === 'Clearout' ? 'Clearout' : 'Collectibles';

      if (!rawImage) {
        return res.status(400).json({ ok: false, error: 'An item photo is required.' });
      }

      let mimeType = 'image/jpeg';
      let base64Data = rawImage;
      const match = rawImage.match(/^data:(.*?);base64,(.*)$/);
      if (match) {
        mimeType = match[1] || 'image/jpeg';
        base64Data = match[2];
      }

      const promptText = `You are a South African collectibles appraiser and marketplace analyst.
Analyze the attached photo. Mode: ${mode}. User notes: "${description || 'None'}".
Respond ONLY with raw JSON:
{
  "exact_item_name": "Full identified item name",
  "reference_number_found": "Reference or 'Not visible'",
  "source_data": "Brief comps summary",
  "estimated_value_zar": "R 4,500 - R 6,200",
  "clearout_auction_start": "R 450",
  "best_bundling_strategy": "Single Grail Lot",
  "confidence_score": "High",
  "market_demand": "High",
  "hype_message": "Concise factual highlight",
  "comps": [{ "title": "Comparable sale", "priceZAR": 5200, "condition": "Mint" }]
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [{ inlineData: { mimeType, data: base64Data } }, { text: promptText }],
        },
        config: { tools: [{ googleSearch: {} }] },
      });

      const rawText = String(response.text || '').trim();
      const cleanedJson = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
      const jsonMatch = cleanedJson.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return res.status(502).json({ ok: false, error: 'Could not parse AI appraisal output.' });
      }

      const parsed = JSON.parse(jsonMatch[0]);
      const exactName = String(parsed.exact_item_name || description || 'Identified Item').trim();
      const rawVal = String(parsed.estimated_value_zar || 'R 1,500 - R 2,500').trim();
      const estimatedValueZar = rawVal.includes('R') ? rawVal : `R ${rawVal}`;
      const comps = Array.isArray(parsed.comps)
        ? parsed.comps.slice(0, 5).map((c: any, idx: number) => ({
            id: `comp-${Date.now()}-${idx}`,
            title: String(c.title || exactName),
            priceZAR: Math.round(Number(c.priceZAR || 0)),
            condition: String(c.condition || 'Market comparable'),
          }))
        : [];

      const resultPayload =
        mode === 'Collectibles'
          ? {
              mode: 'Collectibles' as const,
              is_collectible: true,
              item_name: exactName,
              exact_item_name: exactName,
              reference_number_found: String(parsed.reference_number_found || 'Not visible'),
              source_data: String(parsed.source_data || 'Live ZAR market analysis'),
              estimated_value_zar: estimatedValueZar,
              estimated_value: estimatedValueZar,
              confidence_score: String(parsed.confidence_score || 'Medium'),
              market_demand: String(parsed.market_demand || 'High'),
              hype_message: String(parsed.hype_message || 'Ready for Blaka listing.'),
              upsell_cta: 'List on Blaka Now',
              imagePreview: rawImage,
              description,
              scrapedComps: comps,
            }
          : {
              mode: 'Clearout' as const,
              item_type: exactName,
              exact_item_name: exactName,
              estimated_retail_value: estimatedValueZar,
              clearout_auction_start: String(parsed.clearout_auction_start || 'R 150'),
              best_bundling_strategy: String(parsed.best_bundling_strategy || 'Single Lot'),
              hype_message: String(parsed.hype_message || 'Fast clearout candidate.'),
              upsell_cta: 'Launch Clearout Drop',
              imagePreview: rawImage,
              description,
              source_data: String(parsed.source_data || 'Live ZAR clearout comps'),
              confidence_score: String(parsed.confidence_score || 'Medium'),
              scrapedComps: comps,
            };

      return res.json({ ok: true, result: resultPayload });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'AI appraisal failed.' });
    }
  });

  app.post('/api/ops/research', aiRateLimit, async (req, res) => {
    try {
      const ai = createServerGeminiClient();
      if (!ai) {
        return res.status(503).json({
          ok: false,
          error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
        });
      }
      const query = String(req.body?.query || '').trim();
      if (!query) return res.status(400).json({ ok: false, error: 'Query is required.' });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: query,
        config: { tools: [{ googleSearch: {} }] },
      });
      return res.json({ ok: true, text: String(response.text || '') });
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err?.message || 'Research failed.' });
    }
  });

  return app;
}
