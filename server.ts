import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import https from 'https';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createApiApp } from './server/apiApp';
import { isNeonConfigured, ensureNeonSchema } from './server/neonDb';
import { isR2Configured } from './server/r2Upload';
import { getBrevoConfig } from './server/brevoEmail';

async function startServer() {
  const app = createApiApp({ enableLocalUploads: true });
  const PORT = Number(process.env.PORT || 3000);

  if (isNeonConfigured()) {
    await ensureNeonSchema().catch((err) => {
      console.error('[Neon] Startup schema push error:', err?.message || err);
    });
  }

  // =========================================================================
  // VITE DEV MIDDLEWARE / PRODUCTION STATIC DIST
  // =========================================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpsKeyPath = String(process.env.HTTPS_KEY_PATH || '').trim();
  const httpsCertPath = String(process.env.HTTPS_CERT_PATH || '').trim();
  const hasNativeTls = Boolean(
    httpsKeyPath &&
      httpsCertPath &&
      fs.existsSync(httpsKeyPath) &&
      fs.existsSync(httpsCertPath)
  );

  const onListening = () => {
    const brevo = getBrevoConfig();
    const protocol = hasNativeTls ? 'https' : 'http';
    console.log(
      `[Blaka] Server listening on ${protocol}://localhost:${PORT} (TLS: ${
        hasNativeTls ? 'Native HTTPS' : 'Proxy-terminated'
      }, DB: ${isNeonConfigured() ? 'Neon PostgreSQL' : 'Local Preview'}, Storage: ${
        isR2Configured() ? 'Cloudflare R2' : 'Local Uploads'
      }, Email: ${brevo.configured ? `Brevo (${brevo.mode})` : 'Unconfigured'})`
    );
  };

  if (hasNativeTls) {
    https
      .createServer(
        {
          key: fs.readFileSync(httpsKeyPath),
          cert: fs.readFileSync(httpsCertPath),
        },
        app
      )
      .listen(PORT, '0.0.0.0', onListening);
  } else {
    app.listen(PORT, '0.0.0.0', onListening);
  }
}

startServer().catch((err) => {
  console.error('[Blaka] Failed to start server:', err);
  process.exit(1);
});
