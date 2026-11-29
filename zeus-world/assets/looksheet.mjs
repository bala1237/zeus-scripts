// Stills of every close shot of Zeya's tour (ZW-073), to see what each line shows: node looksheet.mjs <folder> [place]
// One still a look, half way through its move, named <place>-<line>.jpg. Needs `npm run build` first. Slow without a graphics card.
import { createRequire } from 'node:module';
import { preview } from 'vite';
import { TOUR } from './review/zeyatour.js';
const { chromium } = createRequire(import.meta.url)('playwright'); const out = process.argv[2] || 'looks', only = process.argv[3];
const server = await preview({ root: 'review', build: { outDir: '../dist' }, preview: { port: 4179 } });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 640, height: 360 } });
p.on('pageerror', (e) => console.log('PAGE ERROR:', e.message.slice(0, 200)));
await p.goto('http://localhost:4179/world.html?ui=0&sound=0&tell=0', { timeout: 0 }); await p.waitForFunction('window.__world?.lookFor', null, { timeout: 900000, polling: 2000 });
for (const pl of TOUR) { if (only && pl.key !== only) continue; let first = true;
  for (const [i, L] of pl.looks.entries()) { if (!L) continue; for (const u of (process.env.BOTH ? [0.05, 0.95] : [0.5])) {
    const okay = await p.evaluate(([key, i, u]) => import('./zeyatour.js').catch(() => null).then(() => { const w = window.__world, d = w.dir, T = w.__tour; return true; }), [pl.key, i, u]).catch(() => true);
    const set = await p.evaluate(([key, L, u]) => { const w = window.__world, d = w.dir, look = w.lookFor(key, L); if (!look) return false; d.key = key; d.look = look; d.lookSec = 1e6; d.clock = u * 1e6; d.mode = 'look'; return true; }, [pl.key, L, u]);
    if (!set) { console.log('no centre for', pl.key, i + 1); continue; } await p.waitForTimeout(first ? 30000 : 9000); first = false;
    await p.screenshot({ path: `${out}/${pl.key}-${String(i + 1).padStart(2, '0')}${process.env.BOTH ? (u < 0.5 ? 'a' : 'b') : ''}.jpg`, type: 'jpeg', quality: 80, timeout: 0 }); console.log('shot', pl.key, i + 1); } } }
await b.close(); server.httpServer.close(); process.exit(0);
