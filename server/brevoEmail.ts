// Note: nodemailer is loaded lazily inside sendViaBrevoSmtp so edge runtimes (Cloudflare Workers)
// can use Brevo's HTTPS REST API v3 directly without bundling Node TCP SMTP transports.
const IS_EDGE_WORKER = typeof (globalThis as any).WebSocketPair !== 'undefined';

export interface BrevoEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export interface BrevoEmailResult {
  ok: boolean;
  id?: string;
  provider: 'brevo-smtp' | 'brevo-api' | 'brevo-automation' | 'unconfigured';
  templateId?: number;
  listSynced?: boolean;
  listSyncError?: string;
  error?: string;
}

export interface BrevoContactSyncResult {
  ok: boolean;
  listIds: number[];
  unlinkedListIds?: number[];
  error?: string;
}

export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseOptionalPositiveInt(value: unknown): number | null {
  const num = Number(String(value ?? '').trim());
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function splitFullName(fullName?: string): { firstName: string; lastName: string } {
  const cleaned = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return { firstName: '', lastName: '' };
  const parts = cleaned.split(' ');
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' '),
  };
}

function parseFromHeader(rawFrom: string): { name: string; email: string } {
  const cleaned = String(rawFrom || '').trim();
  const match = cleaned.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].replace(/^["']|["']$/g, '').trim() || 'Blaka',
      email: match[2].trim(),
    };
  }
  return {
    name: 'Blaka',
    email: cleaned.includes('@') ? cleaned : 'noreply@blaka.co.za',
  };
}

export function getBrevoConfig() {
  const rawApiKey = String(process.env.BREVO_API_KEY || '').trim();
  // Brevo SMTP keys begin with xsmtpsib-, whereas Transactional API keys begin with xkeysib-
  const apiKey = rawApiKey && !rawApiKey.startsWith('xsmtpsib-') ? rawApiKey : '';

  const smtpHost = String(
    process.env.BREVO_SMTP_HOST || process.env.SMTP_HOST || 'smtp-relay.brevo.com'
  ).trim();
  const smtpPort = Number(process.env.BREVO_SMTP_PORT || process.env.SMTP_PORT || 587) || 587;
  const smtpUser = String(
    process.env.BREVO_SMTP_USER ||
      process.env.BREVO_SMTP_LOGIN ||
      process.env.SMTP_USER ||
      'c2d8c3001@smtp-brevo.com'
  ).trim();
  const smtpPass = String(
    process.env.BREVO_SMTP_PASS ||
      process.env.BREVO_SMTP_KEY ||
      process.env.SMTP_PASS ||
      process.env.SMTP_PASSWORD ||
      (rawApiKey.startsWith('xsmtpsib-') ? rawApiKey : '')
  ).trim();

  const from = String(
    process.env.BREVO_FROM_EMAIL ||
      process.env.SMTP_FROM ||
      'Blaka <noreply@blaka.co.za>'
  ).trim();

  // Brevo lifecycle lists & templates
  const welcomeListId =
    parseOptionalPositiveInt(process.env.BREVO_WELCOME_LIST_ID) ??
    parseOptionalPositiveInt(process.env.BREVO_NEW_ACCOUNTS_LIST_ID);
  const welcomeTemplateId = parseOptionalPositiveInt(process.env.BREVO_WELCOME_TEMPLATE_ID);

  const sellersListId = parseOptionalPositiveInt(process.env.BREVO_SELLERS_LIST_ID);
  const sellersTemplateId = parseOptionalPositiveInt(process.env.BREVO_SELLERS_TEMPLATE_ID);

  const deletedListId = parseOptionalPositiveInt(process.env.BREVO_DELETED_LIST_ID);
  const deletedTemplateId = parseOptionalPositiveInt(process.env.BREVO_DELETED_TEMPLATE_ID);

  const allUsersListId = parseOptionalPositiveInt(process.env.BREVO_ALL_USERS_LIST_ID);

  const listAutomationsOnly =
    String(process.env.BREVO_LIST_AUTOMATIONS_ONLY || '')
      .trim()
      .toLowerCase() === 'true';

  const smtpConfigured = Boolean(smtpHost && smtpUser && smtpPass.length > 5);
  const apiConfigured = apiKey.length > 5;
  const configured = smtpConfigured || apiConfigured;
  const mode: 'smtp' | 'api' | 'unconfigured' = smtpConfigured
    ? 'smtp'
    : apiConfigured
    ? 'api'
    : 'unconfigured';

  return {
    configured,
    mode,
    smtpConfigured,
    apiConfigured,
    smtpHost,
    smtpPort,
    smtpUser,
    smtpPass,
    apiKey,
    from,
    welcomeListId,
    welcomeTemplateId,
    sellersListId,
    sellersTemplateId,
    deletedListId,
    deletedTemplateId,
    allUsersListId,
    listAutomationsOnly,
  };
}

async function sendViaBrevoSmtp(
  cfg: ReturnType<typeof getBrevoConfig>,
  toList: string[],
  params: BrevoEmailParams
): Promise<BrevoEmailResult> {
  try {
    const mod = await import('nodemailer');
    const nodemailer = (mod as any).default || mod;
    const transporter = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      secure: cfg.smtpPort === 465,
      requireTLS: cfg.smtpPort === 587,
      auth: {
        user: cfg.smtpUser,
        pass: cfg.smtpPass,
      },
      connectionTimeout: 12000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    const info = await transporter.sendMail({
      from: cfg.from,
      to: toList.join(', '),
      subject: params.subject,
      html: params.html,
      text: params.text,
      ...(params.replyTo ? { replyTo: params.replyTo } : {}),
    });

    return {
      ok: true,
      id: info?.messageId ? String(info.messageId) : undefined,
      provider: 'brevo-smtp',
    };
  } catch (err: any) {
    return {
      ok: false,
      provider: 'brevo-smtp',
      error: err?.message || 'Brevo SMTP relay error.',
    };
  }
}

async function sendViaBrevoApi(
  cfg: ReturnType<typeof getBrevoConfig>,
  toList: string[],
  params: BrevoEmailParams
): Promise<BrevoEmailResult> {
  try {
    const sender = parseFromHeader(cfg.from);
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': cfg.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: toList.map((email) => ({ email })),
        subject: params.subject,
        htmlContent: params.html,
        ...(params.text ? { textContent: params.text } : {}),
        ...(params.replyTo ? { replyTo: { email: params.replyTo } } : {}),
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        provider: 'brevo-api',
        error: data?.message || data?.code || `Brevo API returned HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      id: data?.messageId ? String(data.messageId) : undefined,
      provider: 'brevo-api',
    };
  } catch (err: any) {
    return {
      ok: false,
      provider: 'brevo-api',
      error: err?.message || 'Network error while calling Brevo API.',
    };
  }
}

export async function syncBrevoContact(params: {
  email: string;
  name?: string;
  listIds?: Array<number | null | undefined>;
  unlinkListIds?: Array<number | null | undefined>;
  attributes?: Record<string, string | number | boolean>;
}): Promise<BrevoContactSyncResult> {
  const cfg = getBrevoConfig();
  const cleanEmail = String(params.email || '').trim().toLowerCase();
  const listIds = Array.from(
    new Set((params.listIds || []).filter((id): id is number => typeof id === 'number' && id > 0))
  );
  const unlinkListIds = Array.from(
    new Set(
      (params.unlinkListIds || []).filter(
        (id): id is number => typeof id === 'number' && id > 0 && !listIds.includes(id)
      )
    )
  );

  if (!cfg.apiConfigured) {
    return {
      ok: false,
      listIds,
      error: 'BREVO_API_KEY is not configured; contact list sync skipped.',
    };
  }
  if (!cleanEmail) {
    return { ok: false, listIds, error: 'Contact email is required.' };
  }

  const { firstName, lastName } = splitFullName(params.name);
  const attributes: Record<string, string | number | boolean> = {
    ...(firstName ? { FIRSTNAME: firstName } : {}),
    ...(lastName ? { LASTNAME: lastName } : {}),
    ...(params.attributes || {}),
  };

  let addOk = listIds.length === 0;
  let addError: string | undefined;

  if (listIds.length > 0 || Object.keys(attributes).length > 0) {
    try {
      const res = await fetch('https://api.brevo.com/v3/contacts', {
        method: 'POST',
        headers: {
          'api-key': cfg.apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          email: cleanEmail,
          updateEnabled: true,
          ...(Object.keys(attributes).length > 0 ? { attributes } : {}),
          ...(listIds.length > 0 ? { listIds } : {}),
        }),
      });

      if (res.ok || res.status === 204) {
        addOk = true;
      } else {
        const data = await res.json().catch(() => ({}));
        addOk = false;
        addError = data?.message || data?.code || `Brevo Contacts API returned HTTP ${res.status}`;
      }
    } catch (err: any) {
      addOk = false;
      addError = err?.message || 'Network error while syncing Brevo contact.';
    }
  }

  const unlinked: number[] = [];
  if (unlinkListIds.length > 0) {
    try {
      const res = await fetch(
        `https://api.brevo.com/v3/contacts/${encodeURIComponent(cleanEmail)}`,
        {
          method: 'PUT',
          headers: {
            'api-key': cfg.apiKey,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            ...(Object.keys(attributes).length > 0 ? { attributes } : {}),
            unlinkListIds,
          }),
        }
      );
      if (res.ok || res.status === 204) {
        unlinked.push(...unlinkListIds);
      }
    } catch {
      // Non-fatal: contact may not exist yet in Brevo
    }
  }

  return {
    ok: addOk,
    listIds,
    ...(unlinked.length > 0 ? { unlinkedListIds: unlinked } : {}),
    ...(addError ? { error: addError } : {}),
  };
}

export async function sendBrevoTemplateEmail(params: {
  to: string;
  name?: string;
  templateId: number;
  params?: Record<string, unknown>;
  replyTo?: string;
}): Promise<BrevoEmailResult> {
  const cfg = getBrevoConfig();
  if (!cfg.apiConfigured) {
    return {
      ok: false,
      provider: 'unconfigured',
      templateId: params.templateId,
      error: 'BREVO_API_KEY is required to send Brevo template emails.',
    };
  }

  const cleanTo = String(params.to || '').trim();
  if (!cleanTo) {
    return {
      ok: false,
      provider: 'brevo-api',
      templateId: params.templateId,
      error: 'Recipient email address is required.',
    };
  }

  try {
    const sender = parseFromHeader(cfg.from);
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': cfg.apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: cleanTo, ...(params.name ? { name: params.name } : {}) }],
        templateId: params.templateId,
        ...(params.params && Object.keys(params.params).length > 0
          ? { params: params.params }
          : {}),
        ...(params.replyTo ? { replyTo: { email: params.replyTo } } : {}),
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        provider: 'brevo-api',
        templateId: params.templateId,
        error: data?.message || data?.code || `Brevo Template API returned HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      id: data?.messageId ? String(data.messageId) : undefined,
      provider: 'brevo-api',
      templateId: params.templateId,
    };
  } catch (err: any) {
    return {
      ok: false,
      provider: 'brevo-api',
      templateId: params.templateId,
      error: err?.message || 'Network error while calling Brevo Template API.',
    };
  }
}

export async function sendBrevoEmail(params: BrevoEmailParams): Promise<BrevoEmailResult> {
  const cfg = getBrevoConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      provider: 'unconfigured',
      error:
        'Brevo email credentials are not configured. Set BREVO_SMTP_PASS (for smtp-relay.brevo.com:587) or BREVO_API_KEY in Settings > Secrets.',
    };
  }

  const toList = Array.isArray(params.to)
    ? params.to.map((e) => String(e || '').trim()).filter(Boolean)
    : [String(params.to || '').trim()].filter(Boolean);

  if (toList.length === 0) {
    return {
      ok: false,
      provider: cfg.smtpConfigured ? 'brevo-smtp' : 'brevo-api',
      error: 'Recipient email address is required.',
    };
  }

  // On Cloudflare Workers, prefer Brevo HTTPS REST API v3 (outbound TCP SMTP is unavailable).
  if (IS_EDGE_WORKER && cfg.apiConfigured) {
    return sendViaBrevoApi(cfg, toList, params);
  }

  // On Node.js, prefer Brevo SMTP relay when configured, falling back to Brevo REST API v3.
  if (cfg.smtpConfigured) {
    const smtpResult = await sendViaBrevoSmtp(cfg, toList, params);
    if (smtpResult.ok || !cfg.apiConfigured) {
      return smtpResult;
    }
  }

  if (cfg.apiConfigured) {
    return sendViaBrevoApi(cfg, toList, params);
  }

  return {
    ok: false,
    provider: 'unconfigured',
    error: 'No active Brevo transport available.',
  };
}

async function dispatchLifecycleAutomation(options: {
  to: string;
  name?: string;
  listIds: Array<number | null | undefined>;
  unlinkListIds?: Array<number | null | undefined>;
  templateId: number | null;
  templateParams: Record<string, unknown>;
  fallbackEmail: BrevoEmailParams;
}): Promise<BrevoEmailResult> {
  const cfg = getBrevoConfig();
  const hasListTargets = options.listIds.some((id) => typeof id === 'number' && id > 0);
  const hasUnlinkTargets = (options.unlinkListIds || []).some(
    (id) => typeof id === 'number' && id > 0
  );

  let listSync: BrevoContactSyncResult | null = null;
  if (cfg.apiConfigured && (hasListTargets || hasUnlinkTargets)) {
    listSync = await syncBrevoContact({
      email: options.to,
      name: options.name,
      listIds: options.listIds,
      unlinkListIds: options.unlinkListIds,
    });
  }

  // When Brevo list-entry automations already send the email and the contact was added to the list,
  // skip sending a second direct transactional email to prevent duplicates.
  if (cfg.listAutomationsOnly && hasListTargets && listSync?.ok) {
    return {
      ok: true,
      provider: 'brevo-automation',
      listSynced: true,
    };
  }

  // Prefer the configured Brevo Template ID via Transactional API v3
  if (cfg.apiConfigured && options.templateId) {
    const tplRes = await sendBrevoTemplateEmail({
      to: options.to,
      name: options.name,
      templateId: options.templateId,
      params: options.templateParams,
    });
    if (tplRes.ok) {
      return {
        ...tplRes,
        listSynced: listSync?.ok,
        ...(listSync && !listSync.ok ? { listSyncError: listSync.error } : {}),
      };
    }
  }

  // Fallback to Brevo SMTP relay / inline HTML if template ID is unset or API call fails
  const fallbackRes = await sendBrevoEmail(options.fallbackEmail);
  return {
    ...fallbackRes,
    listSynced: listSync?.ok,
    ...(listSync && !listSync.ok ? { listSyncError: listSync.error } : {}),
  };
}

export async function sendWelcomeEmail(to: string, name: string, handle: string) {
  const cfg = getBrevoConfig();
  const displayName = name || 'Collector';
  const { firstName } = splitFullName(displayName);
  const safeName = escapeHtml(displayName);
  const safeHandle = escapeHtml(handle || '@member');
  const rawAppUrl = process.env.APP_URL || 'https://blaka.co.za';
  const appUrl = escapeHtml(rawAppUrl);

  return dispatchLifecycleAutomation({
    to,
    name: displayName,
    listIds: [cfg.welcomeListId, cfg.allUsersListId],
    templateId: cfg.welcomeTemplateId,
    templateParams: {
      name: displayName,
      firstName: firstName || displayName,
      handle: handle || '@member',
      appUrl: rawAppUrl,
      url: rawAppUrl,
    },
    fallbackEmail: {
      to,
      subject: 'Welcome to Blaka — Your Account is Ready',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0a0a0a;">
          <h2 style="color: #14532D; margin-bottom: 12px;">Welcome to Blaka, ${safeName}!</h2>
          <p style="font-size: 14px; line-height: 1.6;">
            Your buyer profile <strong>${safeHandle}</strong> is active. You can now watch live South African drops, place escrow-protected bids in ZAR, and explore seller storefronts.
          </p>
          <p style="margin-top: 20px;">
            <a href="${appUrl}" style="display:inline-block;background:#14532D;color:#ffffff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold;">
              Open Blaka Marketplace
            </a>
          </p>
        </div>
      `,
      text: `Welcome to Blaka, ${displayName} (${handle})! Visit ${rawAppUrl} to start exploring live drops.`,
    },
  });
}

export async function sendSellerApprovalEmail(to: string, name: string, storeName?: string) {
  const cfg = getBrevoConfig();
  const displayName = name || 'Seller';
  const { firstName } = splitFullName(displayName);
  const safeName = escapeHtml(displayName);
  const safeStore = escapeHtml(storeName || 'Your Blaka Storefront');
  const rawAppUrl = process.env.APP_URL || 'https://blaka.co.za';
  const appUrl = escapeHtml(rawAppUrl);

  return dispatchLifecycleAutomation({
    to,
    name: displayName,
    listIds: [cfg.sellersListId],
    templateId: cfg.sellersTemplateId,
    templateParams: {
      name: displayName,
      firstName: firstName || displayName,
      storeName: storeName || 'Your Blaka Storefront',
      appUrl: rawAppUrl,
      url: rawAppUrl,
    },
    fallbackEmail: {
      to,
      subject: 'You are Approved to Sell on Blaka!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0a0a0a;">
          <h2 style="color: #14532D; margin-bottom: 12px;">Congratulations, ${safeName}!</h2>
          <p style="font-size: 14px; line-height: 1.6;">
            Your seller application for <strong>${safeStore}</strong> has been approved by the Blaka verification team.
          </p>
          <p style="font-size: 14px; line-height: 1.6;">
            You now have full access to <strong>Seller Studio</strong>, custom storefront templates, live auction scheduling, and instant ZAR catalog listings.
          </p>
          <p style="margin-top: 20px;">
            <a href="${appUrl}" style="display:inline-block;background:#14532D;color:#ffffff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold;">
              Launch Seller Studio
            </a>
          </p>
        </div>
      `,
      text: `Congratulations ${displayName}! Your seller application for ${storeName || 'your storefront'} has been approved on Blaka.`,
    },
  });
}

export async function sendAccountDeletedEmail(to: string, name?: string, handle?: string) {
  const cfg = getBrevoConfig();
  const displayName = name || 'Member';
  const { firstName } = splitFullName(displayName);
  const safeName = escapeHtml(displayName);
  const rawAppUrl = process.env.APP_URL || 'https://blaka.co.za';

  return dispatchLifecycleAutomation({
    to,
    name: displayName,
    listIds: [cfg.deletedListId],
    unlinkListIds: [cfg.welcomeListId, cfg.sellersListId, cfg.allUsersListId],
    templateId: cfg.deletedTemplateId,
    templateParams: {
      name: displayName,
      firstName: firstName || displayName,
      handle: handle || '',
      appUrl: rawAppUrl,
      url: rawAppUrl,
    },
    fallbackEmail: {
      to,
      subject: 'Sad to see you leave Blaka',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0a0a0a;">
          <h2 style="color: #0a0a0a; margin-bottom: 12px;">Goodbye, ${safeName}</h2>
          <p style="font-size: 14px; line-height: 1.6;">
            Your Blaka account has been deleted as requested. We're sad to see you go — you're always welcome back anytime.
          </p>
        </div>
      `,
      text: `Goodbye ${displayName}. Your Blaka account has been deleted. You're always welcome back anytime.`,
    },
  });
}

export async function sendSellerRejectionEmail(to: string, name: string, reason?: string) {
  const safeName = escapeHtml(name || 'Applicant');
  const safeReason = escapeHtml(
    reason || 'Please review your verification documents and store details before re-applying.'
  );

  return sendBrevoEmail({
    to,
    subject: 'Update on Your Blaka Seller Application',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0a0a0a;">
        <h2 style="color: #0a0a0a; margin-bottom: 12px;">Hi ${safeName},</h2>
        <p style="font-size: 14px; line-height: 1.6;">
          Thank you for applying to sell on Blaka. At this time we could not approve your seller application.
        </p>
        <p style="font-size: 14px; line-height: 1.6; background: #f5f5f5; padding: 12px; border-radius: 8px;">
          <strong>Note:</strong> ${safeReason}
        </p>
        <p style="font-size: 13px; color: #525252;">
          You can continue shopping as a verified buyer and submit an updated application from your account whenever ready.
        </p>
      </div>
    `,
    text: `Hi ${name || 'Applicant'}, we could not approve your Blaka seller application right now. Note: ${reason || 'Please review your details and re-apply.'}`,
  });
}

export async function sendContactNotificationEmail(params: {
  name: string;
  email: string;
  subject: string;
  category: string;
  message: string;
}) {
  const adminTo = String(
    process.env.ADMIN_EMAIL || process.env.BREVO_FROM_EMAIL || 'tr16945@gmail.com'
  ).trim();
  const safeName = escapeHtml(params.name);
  const safeEmail = escapeHtml(params.email);
  const safeSubject = escapeHtml(params.subject);
  const safeCategory = escapeHtml(params.category);
  const safeMessage = escapeHtml(params.message).replace(/\n/g, '<br/>');

  if (!adminTo) {
    return { ok: false, provider: 'unconfigured' as const, error: 'No admin email configured.' };
  }

  return sendBrevoEmail({
    to: adminTo,
    replyTo: params.email,
    subject: `[Blaka Contact · ${params.category}] ${params.subject}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; padding: 20px; color: #0a0a0a;">
        <h3>New Contact Message on Blaka</h3>
        <p><strong>From:</strong> ${safeName} (${safeEmail})</p>
        <p><strong>Category:</strong> ${safeCategory}</p>
        <p><strong>Subject:</strong> ${safeSubject}</p>
        <hr style="border:none;border-top:1px solid #e5e5e5;margin:16px 0;" />
        <p style="font-size:14px;line-height:1.6;">${safeMessage}</p>
      </div>
    `,
    text: `From: ${params.name} (${params.email})\nCategory: ${params.category}\nSubject: ${params.subject}\n\n${params.message}`,
  });
}
