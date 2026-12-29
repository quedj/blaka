import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import fs from 'fs';
import path from 'path';

export type NeonSql = NeonQueryFunction<false, false>;

let sqlClient: NeonSql | null = null;
let sqlClientUrl = '';
let schemaInitialized = false;
let schemaInitPromise: Promise<boolean> | null = null;
let lastSchemaError: string | null = null;
let schemaAppliedStatements = 0;

function getDatabaseUrl(): string {
  return String(process.env.DATABASE_URL || '').trim();
}

export function isNeonConfigured(): boolean {
  const url = getDatabaseUrl();
  return (
    url.length > 12 &&
    (url.startsWith('postgres://') || url.startsWith('postgresql://'))
  );
}

export function getNeonSql(): NeonSql | null {
  const url = getDatabaseUrl();
  if (!isNeonConfigured()) return null;
  if (!sqlClient || sqlClientUrl !== url) {
    sqlClient = neon(url);
    sqlClientUrl = url;
  }
  return sqlClient;
}

export function getNeonSchemaStatus() {
  return {
    configured: isNeonConfigured(),
    initialized: schemaInitialized,
    statementsApplied: schemaAppliedStatements,
    lastError: lastSchemaError,
  };
}

/**
 * Splits a PostgreSQL DDL file into clean executable statements.
 * Strips single-line `--` comments BEFORE splitting so leading comment blocks
 * never cause the first CREATE TABLE statement (`users`) to be skipped.
 */
export function parseSqlStatements(ddl: string): string[] {
  const withoutLineComments = ddl
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('--')) return '';
      return line;
    })
    .join('\n');

  return withoutLineComments
    .split(';')
    .map((stmt) => stmt.trim())
    .filter((stmt) => stmt.length > 0);
}

async function bootstrapPrimaryAdmin(sql: NeonSql): Promise<void> {
  const adminEmail = String(process.env.ADMIN_EMAIL || 'tr16945@gmail.com')
    .trim()
    .toLowerCase();
  const adminHandle = normalizeHandle(process.env.ADMIN_HANDLE || '@tr16945');
  const bareAdminHandle = adminHandle.replace(/^@/, '');

  // 1. Promote any existing user matching @tr16945 or tr16945@gmail.com to full Admin
  const updated = await sql`
    UPDATE users
    SET
      role = 'admin',
      handle = CASE WHEN LOWER(handle) IN (${adminHandle}, ${bareAdminHandle}) THEN ${adminHandle} ELSE handle END,
      is_seller = TRUE,
      is_seller_verified = TRUE,
      email_verified = TRUE,
      buyer_onboarding_completed = TRUE,
      seller_onboarding_completed = TRUE,
      seller_application_status = 'active_seller',
      verification_badge = 'Blaka Admin',
      account_status = 'Active',
      updated_at = NOW()
    WHERE LOWER(handle) IN (${adminHandle}, ${bareAdminHandle})
       OR LOWER(email) = ${adminEmail}
    RETURNING id
  `;

  // 2. If @tr16945 does not have a row yet in Neon, create the admin profile so it is
  // immediately active in the database and ready to bind when @tr16945 signs in via Clerk.
  if (updated.length === 0) {
    await sql`
      INSERT INTO users (
        id, clerk_user_id, email, full_name, handle, role, account_status,
        is_seller, is_seller_verified, email_verified,
        buyer_onboarding_completed, seller_onboarding_completed,
        seller_application_status, verification_badge, location
      ) VALUES (
        'admin-tr16945', NULL, ${adminEmail}, 'Blaka Admin', ${adminHandle}, 'admin', 'Active',
        TRUE, TRUE, TRUE,
        TRUE, TRUE,
        'active_seller', 'Blaka Admin', 'Johannesburg, ZA'
      )
      ON CONFLICT (id) DO UPDATE SET
        role = 'admin',
        handle = EXCLUDED.handle,
        email = EXCLUDED.email,
        is_seller = TRUE,
        is_seller_verified = TRUE,
        buyer_onboarding_completed = TRUE,
        seller_onboarding_completed = TRUE,
        seller_application_status = 'active_seller',
        verification_badge = 'Blaka Admin',
        updated_at = NOW()
    `;
  }
}

export async function pushNeonSchema(options?: { force?: boolean }): Promise<{
  ok: boolean;
  statementsApplied: number;
  error?: string;
}> {
  const sql = getNeonSql();
  if (!sql) {
    return { ok: false, statementsApplied: 0, error: 'DATABASE_URL is not configured.' };
  }

  if (options?.force) {
    schemaInitialized = false;
    schemaInitPromise = null;
  }

  const schemaPath = path.resolve(process.cwd(), 'neon-schema.sql');
  let schemaExists = false;
  try {
    schemaExists = fs.existsSync(schemaPath);
  } catch {
    schemaExists = false;
  }
  if (!schemaExists) {
    // Running inside a serverless/edge bundle (e.g. Cloudflare Workers) where tables are already provisioned
    schemaInitialized = true;
    lastSchemaError = null;
    return { ok: true, statementsApplied: 0 };
  }

  try {
    const ddl = fs.readFileSync(schemaPath, 'utf8');
    const statements = parseSqlStatements(ddl);
    let count = 0;

    for (const stmt of statements) {
      await (sql as any).query(stmt);
      count += 1;
    }

    await bootstrapPrimaryAdmin(sql);

    schemaAppliedStatements = count;
    schemaInitialized = true;
    lastSchemaError = null;
    console.log(
      `[Neon] Schema pushed successfully (${count} DDL statements applied, @tr16945 admin verified).`
    );
    return { ok: true, statementsApplied: count };
  } catch (err: any) {
    const msg = err?.message || String(err);
    lastSchemaError = msg;
    schemaInitialized = false;
    console.error('[Neon] Schema push failed:', msg);
    return { ok: false, statementsApplied: 0, error: msg };
  }
}

export async function ensureNeonSchema(): Promise<boolean> {
  if (!isNeonConfigured()) return false;
  if (schemaInitialized) return true;

  if (!schemaInitPromise) {
    schemaInitPromise = pushNeonSchema()
      .then((res) => {
        if (!res.ok) {
          schemaInitPromise = null;
        }
        return res.ok;
      })
      .catch(() => {
        schemaInitPromise = null;
        return false;
      });
  }

  return schemaInitPromise;
}

// =========================================================================
// CLEAN LOCAL JSON PERSISTENCE STORE (Fallback when DATABASE_URL is unset)
// Zero mock/seeded placeholder data — strictly starts empty and persists real records.
// =========================================================================

export interface LocalStoreState {
  users: Record<string, any>;
  inventory_items: Record<string, any>;
  live_streams: Record<string, any>;
  timed_auctions: Record<string, any>;
  bids: any[];
  orders: Record<string, any>;
  stream_chats: any[];
  direct_messages: any[];
  escrow_disputes: Record<string, any>;
  item_analytics: Record<string, any>;
  platform_reviews: any[];
  careers: Record<string, any>;
  help_faqs: Record<string, any>;
  press_articles: Record<string, any>;
  contact_messages: Record<string, any>;
  paystack_transactions: Record<string, any>;
  wallet_ledger: Record<string, any>;
  payout_batches: Record<string, any>;
}

const DATA_DIR = path.resolve(process.cwd(), '.blaka-data');
const DATA_FILE = path.resolve(DATA_DIR, 'store.json');

function createEmptyStore(): LocalStoreState {
  return {
    users: {},
    inventory_items: {},
    live_streams: {},
    timed_auctions: {},
    bids: [],
    orders: {},
    stream_chats: [],
    direct_messages: [],
    escrow_disputes: {},
    item_analytics: {},
    platform_reviews: [],
    careers: {},
    help_faqs: {},
    press_articles: {},
    contact_messages: {},
    paystack_transactions: {},
    wallet_ledger: {},
    payout_batches: {},
  };
}

let cachedStore: LocalStoreState | null = null;

export function readLocalStore(): LocalStoreState {
  if (cachedStore) return cachedStore;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      cachedStore = { ...createEmptyStore(), ...raw };
      return cachedStore!;
    }
  } catch {
    // start clean if corrupted
  }
  cachedStore = createEmptyStore();
  return cachedStore;
}

export function writeLocalStore(next: LocalStoreState): void {
  cachedStore = next;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(next, null, 2), 'utf8');
  } catch (err) {
    console.warn('[LocalStore] Could not write store.json:', err);
  }
}

export function normalizeHandle(handle?: string): string {
  const clean = String(handle || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_.-]/g, '')
    .toLowerCase();
  return `@${clean || 'member'}`;
}
