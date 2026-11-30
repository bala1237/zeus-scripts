// Do the statues' names typed in the control room reach the picture in OBS? (ZW-092)   node namestest.mjs   (needs `npm run build` first)
// The same stand-in for OBS as livetest.mjs: it speaks OBS's remote control and hands emit_event to the page that believes it is a browser source.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { WebSocketServer } from 'ws';
import { preview } from 'vite';
const server = await preview({ root: 'review', build: { outDir: '../dist' }, preview: { port: 4189 } }), base = 'http://localhost:4189/';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const obsCtx = await browser.newContext({ viewport: { width: 640, height: 360 } }); await obsCtx.addInitScript(() => { window.obsstudio = { pluginVersion: 'stand-in' }; });
const ctl = await (await browser.newContext({ viewport: { width: 900, height: 700 } })).newPage(), src = await obsCtx.newPage(); const sent = [];
for (const [who, pg] of [['control room', ctl], ['picture', src]]) pg.on('pageerror', (e) => console.log(`PAGE ERROR in the ${who}: ${e.message.slice(0, 200)}`));
// OBS carries an order as its own kind of data, in which a list may hold only objects: plain texts and numbers in a list are dropped (ZW-092).
// The stand-in does the same, or a fault of that kind passes here and fails in the real OBS.
const asObs = (x) => (Array.isArray(x) ? x.filter((v) => v && typeof v === 'object' && !Array.isArray(v)).map(asObs) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, asObs(v)])) : x);
const wss = new WebSocketServer({ port: 4467 }); wss.on('connection', (ws) => { ws.send(JSON.stringify({ op: 0, d: { rpcVersion: 1 } }));
  ws.on('message', async (raw) => { const { op, d } = JSON.parse(raw); if (op === 1) ws.send(JSON.stringify({ op: 2, d: {} }));
    if (op === 6) { let responseData = {}; if (d.requestType === 'CallVendorRequest') { const { event_name } = d.requestData.requestData, event_data = asObs(d.requestData.requestData.event_data); sent.push(`${event_name} ${event_data?.cmd ?? ''}`); await src.evaluate(([n, x]) => dispatchEvent(new CustomEvent(n, { detail: x })), [event_name, event_data]).catch(() => {}); }
      else if (d.requestType === 'GetInputList') responseData = { inputs: [{ inputName: 'Zeus' }] }; else if (d.requestType === 'GetInputSettings') responseData = { inputSettings: { url: base + 'live.html' } };
      ws.send(JSON.stringify({ op: 7, d: { requestId: d.requestId, requestStatus: { result: true, code: 100 }, responseData } })); } }); });
const world = (pg) => pg.frames().find((f) => f.url().includes('world.html')), ready = async (pg, who) => { for (let k = 0; k < 500; k++) { const f = world(pg); if (f && await f.evaluate(() => !!(window.__world && window.__world.isle)).catch(() => false)) return true; await pg.waitForTimeout(2000); } console.log(`${who}: the world never became ready`); return false; };
const names = (pg) => world(pg).evaluate(() => ({ list: window.__world.royals.named(), plates: window.__world.isle.statues.length }));
await src.goto(base + 'live.html?studio=off', { waitUntil: 'domcontentloaded' }); await ctl.goto(base + 'live.html?obsport=4467&studio=off', { waitUntil: 'domcontentloaded' });
await ready(src, 'picture'); await ready(ctl, 'control room'); await ctl.click('#obsConnect', { timeout: 120000 }).catch((e) => console.log('could not click Connect:', e.message.slice(0, 80)));
await ctl.waitForFunction(() => /connected/.test(document.querySelector('#obsStatus').textContent), null, { timeout: 120000 }).catch(() => console.log('never connected')); console.log('control room says:', await ctl.textContent('#obsStatus'));
await world(ctl).evaluate(() => { const ins = document.querySelectorAll('#royalRows input'); ins[0].value = 'Soraya'; ins[0].dispatchEvent(new Event('change')); ins[1].value = 'Queen Aria'; ins[1].dispatchEvent(new Event('change')); });
await ctl.waitForTimeout(6000); console.log('1. typed two names. control room:', JSON.stringify((await names(ctl)).list), '| picture:', JSON.stringify((await names(src)).list)); console.log('   sent to OBS so far:', [...new Set(sent)].join(', '));
await ctl.waitForTimeout(24000); console.log('2. half a minute later. picture:', JSON.stringify((await names(src)).list), '| sent:', sent.filter((s) => s.includes('royals')).length, 'royals messages');
await src.evaluate(() => { try { document.querySelector('#view').contentWindow.localStorage.removeItem('zeus-royals'); } catch {} }); await src.reload({ waitUntil: 'domcontentloaded' }); await ready(src, 'picture, loaded afresh'); console.log('3. picture loaded afresh with nothing kept:', JSON.stringify((await names(src)).list));
await ctl.waitForTimeout(26000); console.log('4. half a minute after that. picture:', JSON.stringify((await names(src)).list));
await browser.close(); wss.close(); await server.close?.(); server.httpServer?.close(); process.exit(0);
