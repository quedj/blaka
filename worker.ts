import { httpServerHandler } from 'cloudflare:node';
import { createApiApp } from './server/apiApp';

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
};
