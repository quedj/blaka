import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB
const UPLOADS_ROOT = path.resolve(process.cwd(), 'public', 'uploads');

export interface R2UploadServerResult {
  ok: boolean;
  url?: string;
  key?: string;
  storage?: 'r2' | 'local-preview';
  error?: string;
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function getR2Config() {
  const accountId = String(process.env.R2_ACCOUNT_ID || '').trim();
  const accessKeyId = String(process.env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = String(process.env.R2_SECRET_ACCESS_KEY || '').trim();
  const bucketName = String(process.env.R2_BUCKET_NAME || '').trim();
  const rawEndpoint = String(process.env.R2_ENDPOINT || '').trim().replace(/\/+$/, '');
  const rawPublicUrl = String(process.env.R2_PUBLIC_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const publicUrl = rawPublicUrl
    ? /^https?:\/\//i.test(rawPublicUrl)
      ? rawPublicUrl
      : `https://${rawPublicUrl}`
    : '';

  const configured = Boolean(accountId && accessKeyId && secretAccessKey && bucketName);
  return {
    configured,
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    endpoint: rawEndpoint,
    publicUrl,
  };
}

export function isR2Configured(): boolean {
  return getR2Config().configured;
}

async function putObjectToR2(
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<R2UploadServerResult> {
  const cfg = getR2Config();
  let host = `${cfg.accountId}.r2.cloudflarestorage.com`;
  if (/^https?:\/\//i.test(cfg.accountId) || cfg.accountId.includes('.r2.cloudflarestorage.com')) {
    try {
      const parsedAcc = new URL(
        /^https?:\/\//i.test(cfg.accountId) ? cfg.accountId : `https://${cfg.accountId}`
      );
      if (parsedAcc.hostname.endsWith('.r2.cloudflarestorage.com')) {
        host = parsedAcc.hostname;
      }
    } catch {
      // fall back to default R2 host
    }
  }
  if (cfg.endpoint) {
    try {
      const parsed = new URL(
        /^https?:\/\//i.test(cfg.endpoint) ? cfg.endpoint : `https://${cfg.endpoint}`
      );
      if (parsed.hostname.endsWith('.r2.cloudflarestorage.com')) {
        host = parsed.hostname;
      }
    } catch {
      // fall back to default R2 host
    }
  }
  const encodedKey = key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const canonicalUri = `/${encodeURIComponent(cfg.bucketName)}/${encodedKey}`;
  const endpointUrl = `https://${host}${canonicalUri}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const region = 'auto';
  const service = 's3';
  const payloadHash = sha256Hex(buffer);

  const canonicalHeaders =
    `content-type:${contentType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto
    .createHmac('sha256', kSigning)
    .update(stringToSign, 'utf8')
    .digest('hex');

  const authorization = `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(endpointUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': contentType,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: authorization,
    },
    body: new Uint8Array(buffer),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    return {
      ok: false,
      error: `Cloudflare R2 upload failed (HTTP ${res.status}): ${errBody.slice(0, 160)}`,
    };
  }

  const finalUrl = cfg.publicUrl
    ? `${cfg.publicUrl}/${encodedKey}`
    : `https://${host}${canonicalUri}`;

  return {
    ok: true,
    url: finalUrl,
    key,
    storage: 'r2',
  };
}

export async function uploadBase64ImageToR2(params: {
  dataUrl: string;
  folder?: string;
}): Promise<R2UploadServerResult> {
  const raw = String(params.dataUrl || '').trim();
  const match = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) {
    return { ok: false, error: 'Invalid image data URL.' };
  }

  const mimeType = match[1].toLowerCase();
  const ext = ALLOWED_MIME_TO_EXT[mimeType];
  if (!ext) {
    return { ok: false, error: 'Unsupported image type. Use JPEG, PNG, WEBP, or GIF.' };
  }

  const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  if (!buffer.length || buffer.length > MAX_BYTES) {
    return { ok: false, error: 'Image must be between 1 byte and 8MB.' };
  }

  const safeFolder = String(params.folder || 'items')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32) || 'items';

  const fileName = `${crypto.randomUUID()}.${ext}`;
  const objectKey = `${safeFolder}/${fileName}`;

  if (isR2Configured()) {
    return putObjectToR2(objectKey, buffer, mimeType);
  }

  // Local preview storage fallback with strict path confinement
  fs.mkdirSync(UPLOADS_ROOT, { recursive: true });
  const localFilename = `${safeFolder}-${fileName}`;
  const resolved = path.resolve(UPLOADS_ROOT, localFilename);
  if (!resolved.startsWith(UPLOADS_ROOT + path.sep)) {
    return { ok: false, error: 'Invalid upload path.' };
  }

  fs.writeFileSync(resolved, buffer);
  return {
    ok: true,
    url: `/uploads/${localFilename}`,
    key: localFilename,
    storage: 'local-preview',
  };
}

export function listLocalUploads(): Array<{
  name: string;
  url: string;
  size: number;
  updatedAt: string;
}> {
  try {
    if (!fs.existsSync(UPLOADS_ROOT)) return [];
    return fs
      .readdirSync(UPLOADS_ROOT)
      .filter((name) => !name.startsWith('.'))
      .map((name) => {
        const resolved = path.resolve(UPLOADS_ROOT, name);
        if (!resolved.startsWith(UPLOADS_ROOT + path.sep)) return null;
        const stat = fs.statSync(resolved);
        return {
          name,
          url: `/uploads/${encodeURIComponent(name)}`,
          size: stat.size,
          updatedAt: stat.mtime.toISOString(),
        };
      })
      .filter(Boolean) as Array<{ name: string; url: string; size: number; updatedAt: string }>;
  } catch {
    return [];
  }
}

export function removeLocalUpload(name: string): boolean {
  const safeName = path.basename(String(name || ''));
  if (!safeName || safeName.startsWith('.')) return false;
  const resolved = path.resolve(UPLOADS_ROOT, safeName);
  if (!resolved.startsWith(UPLOADS_ROOT + path.sep)) return false;
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
    return true;
  }
  return false;
}
