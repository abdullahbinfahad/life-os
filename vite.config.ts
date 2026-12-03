import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Cloudflare Pages (and any host that serves the app at the site root) needs the
// GitHub-Pages base path removed. `vite build --mode cf` rewrites index.html so
// `./asset` URLs resolve at `/` instead of `/life-os/`.
const rootBase = (): Plugin => ({
  name: 'lifeos-root-base',
  transformIndexHtml(html) {
    return html
      .replace(/<base href="\/life-os\/"\s*\/?>\s*/g, '')
      .replace(/\/life-os\//g, '/');
  },
});

// base './' makes the build work on GitHub Pages under /<repo>/
export default defineConfig(({ mode }) => ({
  plugins: mode === 'cf' ? [react(), rootBase()] : [react()],
  base: './',
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        // Stable vendor chunks download in parallel and stay cached across app deploys.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('@supabase') || id.includes('iceberg-js') || id.includes('tslib')) return 'vendor-supabase';
          if (id.includes('react-router') || id.includes('@remix-run')) return 'vendor-router';
          if (id.includes('react-dom') || id.includes('/react/') || id.includes('scheduler')) return 'vendor-react';
          if (id.includes('lucide-react')) return 'vendor-icons';
          if (id.includes('@dnd-kit')) return 'vendor-dnd';
          return 'vendor';
        },
      },
    },
  },
}));
