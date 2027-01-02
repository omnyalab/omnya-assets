// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

/** Local preview only: serves the Vercel functions in /api (slots, book) from the dev server. */
const devApi = () => ({
  name: 'omnya-dev-api',
  /** @param {import('vite').ViteDevServer} server */
  configureServer(server) {
    for (const [k, v] of Object.entries(loadEnv('development', server.config.root, ''))) process.env[k] ??= v;
    // same as the vercel.json rewrite: /city/@username is the one house page
    server.middlewares.use((req, _res, next) => {
      const p = decodeURIComponent((req.url || '').split('?')[0]);
      if (/^\/city\/(yacht|island)\/?$/.test(p)) { req.url = '/city/auction/'; return next(); } // 7/11: the two auctions
      if (/^\/contract\/[a-z0-9-]+\/?$/.test(p) && !/^\/contract\/view\/?$/.test(p)) { req.url = '/contract/view/'; return next(); } // 19/11: private contracts
      if (/^\/city\/[^/]+\/?$/.test(p) && !/^\/city\/house\/?$/.test(p) && !/^\/city\/auction\/?$/.test(p) && !existsSync(`${server.config.root}/public${p}`)) req.url = '/city/house/';
      next();
    });
    server.middlewares.use('/api', async (req, res, next) => {
      // /api/city/link → api/city.js (the function reads the action from the path); 20/11: /api/club/seats → api/club.js
      const name = (req.url || '').split('?')[0].replace(/^\/+|\/+$/g, '').replace(/^(city|club)\/[a-z]+$/, '$1');
      if (!/^[a-z]+$/.test(name)) return next();
      try {
        const mod = await server.ssrLoadModule(`/api/${name}.js`);
        const fn = mod[req.method || 'GET'];
        if (!fn) return next();
        const chunks = [];
        for await (const c of req) chunks.push(c);
        const body = chunks.length ? Buffer.concat(chunks) : undefined;
        const r = await fn(new Request(`http://localhost${req.originalUrl}`, { method: req.method, headers: /** @type {any} */ (req.headers), body }));
        res.statusCode = r.status;
        r.headers.forEach((v, k) => res.setHeader(k, v));
        res.end(Buffer.from(await r.arrayBuffer()));
      } catch (e) {
        next(e);
      }
    });
  },
});

/** 2/1/2027 (Nico: nobody waits): on the Studio pages the scripts and the rough 3D start to download together, as soon as
 * the style is there (a script after the style waits for it), so they never slow down the first picture. */
const scriptsAtOnce = () => ({
  name: 'omnya-scripts-at-once',
  hooks: {
    /** @param {{ dir: URL }} o */
    'astro:build:done': ({ dir }) => {
      for (const p of ['studio', 'it/studio', 'ar/studio']) {
        const f = new URL(`${p}/index.html`, dir);
        if (!existsSync(f)) continue;
        const html = readFileSync(f, 'utf8'), seen = new Set();
        const walk = (/** @type {string} */ name) => {
          if (seen.has(name)) return;
          const js = new URL(`_astro/${name}`, dir);
          if (!existsSync(js)) return;
          seen.add(name);
          for (const m of readFileSync(js, 'utf8').matchAll(/(?:^|[;}\s])(?:import|export)\s*(?:[\w$*{][^"'()]*?from\s*)?["']\.\/([\w.-]+\.js)["']/g)) walk(m[1]);
        };
        const own = [...html.matchAll(/<script type="module" src="\/_astro\/([\w.-]+\.js)"/g)].map((m) => m[1]);
        own.forEach(walk);
        const mods = [...seen].filter((n) => !own.includes(n)).map((n) => `/_astro/${n}`);
        writeFileSync(f, html.replace('</head>', () => `<script>(function(){${JSON.stringify(mods)}.forEach(function(h){var l=document.createElement('link');l.rel='modulepreload';l.href=h;document.head.appendChild(l)});if(!matchMedia('(prefers-reduced-motion: reduce)').matches){var q=window.__spq={};['stanza.json','stanza.glb'].forEach(function(h){q[h]=fetch('/studio27/pianta/'+h).catch(function(){})})}})()</script></head>`));
      }
    },
  },
});

export default defineConfig({
  integrations: [scriptsAtOnce()],
  site: 'https://www.omnyalab.com',
  server: { port: 5173, host: true },
  devToolbar: { enabled: false },
  // Corfu Resort is now Hygeia Grove. Real 301s live in vercel.json; these pages
  // are the fallback for any other static host and for the local preview.
  redirects: {
    '/work/corfu-resort': { status: 301, destination: '/work/hygeia-grove' },
    '/it/work/corfu-resort': { status: 301, destination: '/it/work/hygeia-grove' },
  },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // three.js is a separate chunk, loaded only on desktop for the home WebGL
  vite: { build: { chunkSizeWarningLimit: 600 }, plugins: [devApi()] },
});
