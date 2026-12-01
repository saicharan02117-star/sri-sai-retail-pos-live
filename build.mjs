// Builds dist/index.html (React app) and dist/billing.html (billing screens).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let esbuild;
try { esbuild = require('esbuild'); } catch { esbuild = require('/opt/npm-tools/node_modules/esbuild'); }
const out = await esbuild.build({
  entryPoints: ['src/app/App.tsx'], bundle: true, minify: true, write: false, format: 'iife', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  nodePaths: (process.env.NODE_PATH ?? '').split(':').filter(Boolean),
});
const inline = s => s.replace(/<\/script/gi, '<\\/script');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sri Sai Kiranam and General Stores</title>
<style>${readFileSync('src/ui/theme.css', 'utf8')}</style></head>
<body><div id="root"></div><script>${inline(out.outputFiles[0].text)}</script></body></html>
`);
const qr = readFileSync('src/billing/qrcode.vendor.js', 'utf8');
writeFileSync('dist/billing.html', readFileSync('src/billing/billing.src.html', 'utf8').replace('/*QRLIB*/', () => qr));
console.log('Built dist/index.html and dist/billing.html');
