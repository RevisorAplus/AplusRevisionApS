import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { PUBLIC_PATHS, seoFor } from './src/seo';
import { OLD_URLS } from './src/redirects';
import { EX_MOMS, fromPrice, kr } from './src/lib/pricing';

const PUBLIC_ROUTES = ['/', ...PUBLIC_PATHS.filter((p) => p !== '/')];

function escapeAttr(value: string) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function erstat(html: string, monster: RegExp, til: string) {
  if (!monster.test(html)) {
    throw new Error(`Kunne ikke finde ${monster} i index.html`);
  }
  return html.replace(monster, til);
}

function medSide(html: string, sti: string) {
  const side = seoFor(sti, 'da');
  const title = escapeAttr(side.title);
  const description = escapeAttr(side.description);
  let out = html;
  out = erstat(out, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  out = erstat(
    out,
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${description}" />`
  );
  out = erstat(
    out,
    /<meta name="robots" content="[^"]*"\s*\/?>/,
    `<meta name="robots" content="${side.robots}" />`
  );
  out = erstat(
    out,
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${side.canonical}" />`
  );
  out = erstat(
    out,
    /<meta property="og:title" content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${title}" />`
  );
  out = erstat(
    out,
    /<meta property="og:description" content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${description}" />`
  );
  out = erstat(
    out,
    /<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${side.canonical}" />`
  );
  return out;
}

function omdirigering(til: string) {
  const url = `https://www.aplusrevision.dk${til}/`;
  return `<!doctype html>
<html lang="da"><head><meta charset="utf-8"><title>Siden er flyttet | A+ Revision</title>
<meta name="robots" content="noindex, follow" />
<link rel="canonical" href="${url}" />
<meta http-equiv="refresh" content="0; url=${til}/" />
<script>location.replace(${JSON.stringify(til + '/')});</script></head>
<body><p>Siden er flyttet. <a href="${til}/">Gå til den nye side</a>.</p></body></html>
`;
}

function prisPladsholdere(): Plugin {
  return {
    name: 'pris-pladsholdere',
    transformIndexHtml(html) {
      return html
        .replaceAll('%PRICE_FROM_NUM%', String(fromPrice()))
        .replaceAll('%PRICE_FROM%', kr(fromPrice()))
        .replaceAll('%EX_MOMS%', EX_MOMS);
    },
  };
}

function githubPagesSpa(): Plugin {
  let dist = '';
  return {
    name: 'github-pages-spa',
    apply: 'build',
    configResolved(config) {
      dist = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const index = resolve(dist, 'index.html');
      if (!existsSync(index)) return;
      const kilde = readFileSync(index, 'utf8');
      for (const sti of PUBLIC_ROUTES) {
        const html = medSide(kilde, sti);
        if (sti === '/') {
          writeFileSync(index, html);
          continue;
        }
        const dir = resolve(dist, sti.slice(1));
        mkdirSync(dir, { recursive: true });
        writeFileSync(resolve(dir, 'index.html'), html);
      }
      for (const [fra, til] of Object.entries(OLD_URLS)) {
        const dir = resolve(dist, fra.slice(1));
        mkdirSync(dir, { recursive: true });
        writeFileSync(resolve(dir, 'index.html'), omdirigering(til));
      }
      const mangler = seoFor('/findes-ikke', 'da');
      let ikkeFundet = medSide(kilde, '/');
      ikkeFundet = erstat(
        ikkeFundet,
        /<title>[^<]*<\/title>/,
        `<title>${escapeAttr(mangler.title)}</title>`
      );
      ikkeFundet = erstat(
        ikkeFundet,
        /<meta name="description" content="[^"]*"\s*\/?>/,
        `<meta name="description" content="${escapeAttr(mangler.description)}" />`
      );
      ikkeFundet = erstat(
        ikkeFundet,
        /<meta name="robots" content="[^"]*"\s*\/?>/,
        `<meta name="robots" content="noindex, follow" />`
      );
      ikkeFundet = erstat(
        ikkeFundet,
        /<meta property="og:title" content="[^"]*"\s*\/?>/,
        `<meta property="og:title" content="${escapeAttr(mangler.title)}" />`
      );
      ikkeFundet = erstat(
        ikkeFundet,
        /<meta property="og:description" content="[^"]*"\s*\/?>/,
        `<meta property="og:description" content="${escapeAttr(mangler.description)}" />`
      );
      ikkeFundet = erstat(
        ikkeFundet,
        /<link rel="canonical" href="[^"]*"\s*\/?>/,
        ''
      );
      writeFileSync(resolve(dist, '404.html'), ikkeFundet);
    },
  };
}

export default defineConfig({
  plugins: [react(), prisPladsholdere(), githubPagesSpa()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'supabase/**/*.test.ts', 'tests/**/*.test.ts'],
    restoreMocks: true,
  },
  base: '/',
});
