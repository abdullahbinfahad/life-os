import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// The public Cloudflare address. Used by the `cf` build to set canonical/OG
// URLs, robots.txt and sitemap.xml to the live site (overridable via SITE_URL).
const SITE = (process.env.SITE_URL || 'https://life-os.abdullahbinfahad-abf.workers.dev').replace(/\/$/, '');

// Cloudflare serves the app at the site root, so `vite build --mode cf` rewrites
// index.html: drop the GitHub-Pages base path, point absolute URLs at SITE, make
// the landing indexable, and add canonical + structured data for SEO.
const cfBuild = (): Plugin => ({
  name: 'lifeos-cf-build',
  transformIndexHtml(html) {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebSite', name: 'Life OS', url: `${SITE}/`, description: 'A private, secure personal system for goals, projects, habits, journals and memories.' },
        { '@type': 'SoftwareApplication', name: 'Life OS', applicationCategory: 'ProductivityApplication', operatingSystem: 'Web', url: `${SITE}/`, image: `${SITE}/icon-512.png`, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: 'Plan goals and milestones, build habits, run private and shared projects, journal, and keep memories — all in one private workspace.' },
      ],
    };
    return html
      // Serve at the root.
      .replace(/<base href="\/life-os\/"\s*\/?>\s*/g, '')
      // Point absolute GitHub-Pages URLs at the live Cloudflare site.
      .replace(/https:\/\/abdullahbinfahad\.github\.io\/life-os\//g, `${SITE}/`)
      .replace(/\/life-os\//g, '/')
      // Let search engines index the public landing.
      .replace(/<meta name="robots" content="noindex,follow"\s*\/?>/g, '<meta name="robots" content="index,follow" />')
      .replace(/<meta name="twitter:card" content="summary"\s*\/?>/g, '<meta name="twitter:card" content="summary_large_image" />')
      // Canonical + og:url + JSON-LD.
      .replace('</head>', `    <link rel="canonical" href="${SITE}/" />\n    <meta property="og:url" content="${SITE}/" />\n    <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>\n  </head>`);
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n` });
    const urls = ['/', '/about', '/public'].map((path) => `  <url><loc>${SITE}${path === '/' ? '/' : path}</loc><changefreq>${path === '/public' ? 'daily' : 'weekly'}</changefreq><priority>${path === '/' ? '1.0' : '0.7'}</priority></url>`).join('\n');
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` });
  },
});

// base './' makes the build work on GitHub Pages under /<repo>/
// Public-by-design Supabase browser values (same as the GitHub Pages build and
// already shipped in every bundle; data is protected by Row Level Security).
// A dashboard build variable of the same name, when set, overrides these.
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://qzbcanzmgetdrnlijujh.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_i2kZoTcgXZK-rlWpYX5G8w_FlVI0VfP';

// The native Android (Capacitor) build serves the app from the device at the
// root, so it needs the GitHub-Pages base removed and the web manifest dropped.
const appBuild = (): Plugin => ({
  name: 'lifeos-app-build',
  transformIndexHtml(html) {
    return html
      .replace(/<base href="\/life-os\/"\s*\/?>\s*/g, '')
      .replace(/<link rel="manifest"[^>]*>\s*/g, '')
      .replace(/\/life-os\//g, '/');
  },
});

const supabaseDefine = { 'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(SUPABASE_URL), 'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(SUPABASE_ANON_KEY) };

export default defineConfig(({ mode }) => ({
  plugins: mode === 'cf' ? [react(), cfBuild()] : mode === 'app' ? [react(), appBuild()] : [react()],
  // Embed the public Supabase values at build time for the Cloudflare and app builds.
  define: mode === 'cf' ? supabaseDefine
    : mode === 'app' ? { ...supabaseDefine, 'import.meta.env.VITE_NATIVE': JSON.stringify('1') }
    : {},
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
