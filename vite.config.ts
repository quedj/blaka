import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const rootDir = process.cwd();
  const fileEnv = loadEnv(mode, rootDir, '');

  // Only expose the public Clerk publishable key to the client bundle — NEVER CLERK_SECRET_KEY
  const clerkPublishableKey = (
    process.env.VITE_CLERK_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
    process.env.CLERK_PUBLISHABLE_KEY ||
    process.env.PUBLIC_CLERK_PUBLISHABLE_KEY ||
    fileEnv.VITE_CLERK_PUBLISHABLE_KEY ||
    fileEnv.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
    fileEnv.CLERK_PUBLISHABLE_KEY ||
    fileEnv.PUBLIC_CLERK_PUBLISHABLE_KEY ||
    ''
  ).trim();

  return {
    plugins: [react(), tailwindcss()],
    envPrefix: ['VITE_', 'NEXT_PUBLIC_', 'PUBLIC_'],
    define: {
      ...(clerkPublishableKey
        ? {
            'import.meta.env.VITE_CLERK_PUBLISHABLE_KEY': JSON.stringify(clerkPublishableKey),
            'import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY': JSON.stringify(clerkPublishableKey),
          }
        : {}),
    },
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (id.includes('agora-rtc-sdk-ng')) return 'vendor-agora';
            if (id.includes('@clerk')) return 'vendor-clerk';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('motion') || id.includes('framer-motion')) return 'vendor-motion';
            if (id.includes('react-dom') || id.includes('/react/')) return 'vendor-react';
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
