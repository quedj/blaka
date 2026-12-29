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

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: any): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return (expressHandler as any).fetch(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  },

  // Automated Weekly Payout Cron Trigger:
  // "0 22 * * 0" UTC = Every Monday 00:00 AM SAST (South Africa Standard Time, UTC+2)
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
