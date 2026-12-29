import { httpServerHandler } from 'cloudflare:node';
import { createApiApp } from './server/apiApp';
import { repo } from './server/repository';
import { dispatchPaystackBankTransfer } from './server/paystack';

interface WorkerEnv {
  ASSETS: {
    fetch: (request: Request | string, init?: RequestInit) => Promise<Response>;
  };
}

const app = createApiApp({ enableLocalUploads: false });
app.listen(8787);

const expressHandler = httpServerHandler({ port: 8787 });

const BLOCKED_SENSITIVE_PATH =
  /^\/(\.env($|\.|\/)|\.git($|\/)|\.htaccess$|wrangler\.(jsonc?|toml)$|package(-lock)?\.json$)/i;

function applySecurityHeaders(headers: Headers, isHttps: boolean): void {
  if (isHttps && !headers.has('Strict-Transport-Security')) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  if (!headers.has('X-Content-Type-Options')) {
    headers.set('X-Content-Type-Options', 'nosniff');
  }
  if (!headers.has('X-Frame-Options')) {
    headers.set('X-Frame-Options', 'SAMEORIGIN');
  }
  if (!headers.has('Referrer-Policy')) {
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  }
  if (!headers.has('Permissions-Policy')) {
    headers.set('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
  }
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: any): Promise<Response> {
    const url = new URL(request.url);
    const isHttps = url.protocol === 'https:';

    if (BLOCKED_SENSITIVE_PATH.test(url.pathname)) {
      const headers = new Headers({
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      applySecurityHeaders(headers, isHttps);
      return new Response('Not Found', { status: 404, headers });
    }

    if (url.pathname.startsWith('/api/')) {
      return (expressHandler as any).fetch(request, env, ctx);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const headers = new Headers(assetResponse.headers);
    applySecurityHeaders(headers, isHttps);
    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  },

  // Automated Weekly Payout Cron Trigger:
  // "0 22 * * SUN" UTC = Every Monday 00:00 AM SAST (South Africa Standard Time, UTC+2)
  async scheduled(_controller: any, _env: WorkerEnv, ctx: any): Promise<void> {
    ctx.waitUntil(
      repo
        .processWeeklyMondayPayouts('cloudflare_cron', dispatchPaystackBankTransfer)
        .then((res) => {
          console.log(
            `[Blaka Monday Payout Cron] Processed ${res.processedCount} recipient(s), total R ${res.totalPaidZAR}`
          );
        })
        .catch((err) => {
          console.error('[Blaka Monday Payout Cron] Failed:', err?.message || err);
        })
    );
  },
};
