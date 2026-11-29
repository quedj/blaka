import nodemailer from 'nodemailer';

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
  provider: 'brevo-smtp' | 'brevo-api' | 'unconfigured';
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
  };
}

async function sendViaBrevoSmtp(
  cfg: ReturnType<typeof getBrevoConfig>,
  toList: string[],
  params: BrevoEmailParams
): Promise<BrevoEmailResult> {
  try {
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

  // Prefer Brevo SMTP relay when configured (matches user's smtp-relay.brevo.com:587 settings),
  // falling back automatically to Brevo REST API v3 if API key is also provided.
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

export async function sendWelcomeEmail(to: string, name: string, handle: string) {
  const safeName = escapeHtml(name || 'Collector');
  const safeHandle = escapeHtml(handle || '@member');
  const appUrl = escapeHtml(process.env.APP_URL || 'https://blaka.co.za');

  return sendBrevoEmail({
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
    text: `Welcome to Blaka, ${name || 'Collector'} (${handle})! Visit ${process.env.APP_URL || 'https://blaka.co.za'} to start exploring live drops.`,
  });
}

export async function sendSellerApprovalEmail(to: string, name: string, storeName?: string) {
  const safeName = escapeHtml(name || 'Seller');
  const safeStore = escapeHtml(storeName || 'Your Blaka Storefront');
  const appUrl = escapeHtml(process.env.APP_URL || 'https://blaka.co.za');

  return sendBrevoEmail({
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
    text: `Congratulations ${name || 'Seller'}! Your seller application for ${storeName || 'your storefront'} has been approved on Blaka.`,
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
