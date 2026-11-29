// One sound desk (ZW-087): the co-host app plays every voice, and the world talks to it over one bus. Checked here with stand-ins for
// the browser's sound, its requests and the app's event stream: no browser, no app and no recordings are needed.
// The eight things the brief asks to be proved are numbered as it numbers them.
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createVoice } from '../review/worldvoice.js';
import { createBus, mountBusPanel } from '../review/studiobus.js';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms)), STUDIO = 'http://127.0.0.1:4311', BASE = 'https://world.example/world.html?ui=0';
// every bus keeps trying to reach the app, so each is closed when its test is over, passed or failed, or the run would never end
const made = []; afterEach(() => { for (const r of made.splice(0)) { try { r.voice.stop(); } catch { /* already stopped */ } r.bus?.close(); } });
function rig({ studio = true, app = 'open', role = 'stream' } = {}) { const posts = [], audios = [], streams = [], flown = [], hushes = [], ducks = []; let fail = 0, seq = 100;
  class FakeAudio { constructor() { this.paused = true; this.played = []; audios.push(this); } play() { this.paused = false; this.played.push(this.src.split('/').pop().replace('.mp3', '')); return Promise.resolve(); } pause() { this.paused = true; } end() { this.paused = true; this.onended?.(); } }
  class FakeStream { constructor(url) { this.url = url; this.readyState = 0; streams.push(this); } close() { this.readyState = 2; } addEventListener() {} }
  const fetch = (url, o) => { const m = JSON.parse(o.body); posts.push({ url, type0: o.headers['content-type'], ...m }); if (app === 'closed' || fail-- > 0) return Promise.reject(new TypeError('Failed to fetch')); return Promise.resolve({ ok: true }); };
  const env = { Audio: FakeAudio, fetch, EventSource: FakeStream, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 8)), setInterval: () => 0, clearInterval: () => {} };
  const bus = studio ? createBus({ studio: STUDIO, role, build: 'test123', env }) : null;
  const voice = createVoice({ go: (key, arrived) => { flown.push(key); arrived(); }, onHush: () => hushes.push(1), duck: (k, who) => ducks.push([k, who]), breath: 0.01, bus, base: BASE, env: { Audio: FakeAudio } });   /* the voice keeps real time: its long waits (a recording that never reports its end) must not be cut short here */
  const r = { bus, voice, posts, audios, streams, flown, hushes, ducks, failNext: (n) => { fail = n; },
    open: () => { const s = streams.at(-1); s.readyState = 1; s.onopen(); }, drop: () => { const s = streams.at(-1); s.onerror(); },
    app: (m) => streams.at(-1).onmessage({ data: JSON.stringify({ seq: ++seq, ...m }) }),
    snapshot: (o = {}) => r.app({ type: 'snapshot', live: true, stopped: false, desk: 'ready', driver: { you: true, epoch: 7 }, voice: null, duck: null, story: null, ...o }),
    of: (type) => posts.filter((m) => m.type === type), lines: () => posts.filter((m) => m.type === 'story.line'), story: () => posts.filter((m) => m.type.startsWith('story.') && m.type !== 'story.preload') };
  made.push(r); return r; }
const live = async (o) => { const r = rig(o); r.open(); r.snapshot(); r.voice.begin(0); await tick(); return r; };

test('the bus: hello after opening, the address carries client and role, a ping carries the last seq', async () => { const r = rig({ role: 'control' }); assert.match(r.streams[0].url, /^http:\/\/127\.0\.0\.1:4311\/output\/bus\?client=zw-[a-z0-9-]+&role=control$/); r.open(); await tick();
  const h = r.of('hello')[0]; assert.deepEqual({ v: h.v, role: h.role, build: h.build, type0: h.type0 }, { v: 1, role: 'control', build: 'test123', type0: 'text/plain' }); assert.ok(h.cmd); assert.ok(h.url.endsWith('/output/bus')); const cid = decodeURIComponent(r.streams[0].url.match(/client=([^&]+)/)[1]); assert.equal(h.client, cid, 'hello carries the id the stream was opened with'); assert.equal(r.bus.client, cid);
  r.snapshot(); const before = r.bus.seq; r.app({ type: 'voice', speaker: 'persona', seq: 3 }); assert.equal(r.bus.seq, before, 'anything older than the snapshot is dropped'); r.app({ type: 'something.new', x: 1 }); assert.ok(r.bus.text().includes('something.new'), 'a type it does not know is logged, and nothing breaks'); r.bus.close(); });

test('1. with a studio address set, no audio element ever plays a tour recording, the app open or closed', async () => { const r = await live(); r.app({ type: 'story.line.started', line: r.lines()[0].line, play: 1 }); await tick(30); assert.equal(r.audios.length, 0, 'not even an audio element is made');
  const c = rig({ app: 'closed' }); c.voice.begin(0); await tick(60); assert.equal(c.audios.length, 0); assert.equal(c.voice.telling, true, 'the picture holds'); assert.equal(c.voice.why, 'sound desk not reachable'); assert.equal(c.lines().length, 0, 'and nothing is asked for until the desk is there');
  c.open(); c.drop(); await tick(60); assert.equal(c.audios.length, 0, 'nor after the stream is lost'); r.bus.close(); c.bus.close(); });

test('the line that is asked for: an absolute address with a version, the epoch, the telling, the place', async () => { const r = await live(); const q = r.lines()[0];
  assert.deepEqual({ v: q.v, epoch: q.epoch, clip: q.clip, url: q.url, seconds: q.seconds, place: q.place, last: q.last }, { v: 1, epoch: 7, clip: 'village-01', url: 'https://world.example/zeya/tour/village-01.mp3?v=115', seconds: 11.5, place: 'Riverbend', last: false }); assert.ok(q.telling && q.line && q.cmd); assert.equal(r.of('story.preload')[0].urls.length, 3); assert.ok(r.posts.length >= 3 && r.posts.every((m) => m.client === r.bus.client), 'every message sent carries the same client id (ZW-088)');
  r.app({ type: 'story.line.accepted', line: q.line, waiting: 'co-host' }); assert.equal(r.voice.why, 'waiting for the co-host'); r.bus.close(); });

test('2. it advances only on an ended that is finished or failed and whose line and play match; a stale or repeated one does nothing', async () => { const r = await live(); const L = r.lines()[0].line;
  r.app({ type: 'story.line.ended', line: 'someone-elses', play: 1, why: 'finished' }); r.app({ type: 'story.line.started', line: L, play: 1 }); r.app({ type: 'story.line.ended', line: L, play: 2, why: 'finished' }); await tick(40); assert.equal(r.lines().length, 1, 'wrong line, then wrong play: nothing');
  const e = { type: 'story.line.ended', line: L, play: 1, why: 'finished', seq: 500 }; r.app(e); r.app(e); r.app({ ...e, seq: 501 }); await tick(40); assert.equal(r.lines().length, 2, 'one advance, however often it is reported'); assert.equal(r.lines()[1].clip, 'village-02'); assert.notEqual(r.lines()[1].line, L);
  r.app({ type: 'story.line.ended', line: L, play: 1, why: 'finished', seq: 600 }); await tick(40); assert.equal(r.lines().length, 2, 'the old line reported again while the new one waits: nothing');
  r.app({ type: 'story.line.ended', line: r.lines()[1].line, play: 1, why: 'failed', reason: 'load', seq: 601 }); await tick(40); assert.equal(r.lines().at(-1).clip, 'village-03', 'a line that never started and failed is moved past'); assert.ok(r.bus.text().includes('ignored ended: line/play do not match')); r.bus.close(); });

test('3. cut: the picture holds, nothing is asked for again, and the telling goes on after started with play 2', async () => { const r = await live(); const L = r.lines()[0].line; r.app({ type: 'story.line.started', line: L, play: 1 });
  r.app({ type: 'story.line.ended', line: L, play: 1, why: 'cut' }); await tick(60); assert.equal(r.story().length, 1, 'no second story command'); assert.equal(r.voice.telling, true); assert.equal(r.voice.at.line, 1, 'still at the same line'); assert.equal(r.voice.why, 'waiting for the co-host');
  r.app({ type: 'story.line.ended', line: L, play: 1, why: 'finished' }); await tick(40); assert.equal(r.lines().length, 1, 'a late ended of the play that was cut is not an end');
  r.app({ type: 'story.line.started', line: L, play: 2, again: true }); r.app({ type: 'story.line.ended', line: L, play: 2, why: 'finished' }); await tick(40); assert.equal(r.lines().at(-1).clip, 'village-02'); r.bus.close(); });

test('4. stopped ends the telling; so does stop; a copy that does not drive never sends a story command', async () => { const r = await live(); const L = r.lines()[0].line; r.app({ type: 'story.line.started', line: L, play: 1 }); r.app({ type: 'story.line.ended', line: L, play: 1, why: 'stopped' }); assert.equal(r.voice.telling, false); assert.equal(r.hushes.length, 1);
  const s = await live(); s.app({ type: 'stop', on: true, generation: 3 }); assert.equal(s.voice.telling, false); assert.equal(s.hushes.length, 1);
  const f = rig({ role: 'control' }); f.open(); f.snapshot({ driver: { you: false, epoch: 7 } }); f.voice.begin(0); await tick(30); assert.equal(f.voice.why, 'following the other copy');
  f.app({ type: 'story.line.accepted', line: 'x1', waiting: 'nothing' }); f.app({ type: 'story.line.started', line: 'x1', play: 1 }); f.app({ type: 'story.line.ended', line: 'x1', play: 1, why: 'finished' }); await tick(40); assert.equal(f.voice.at.line, 2, 'it follows the same reports, in step');
  f.app({ type: 'story.line.started', line: 'x2', play: 1 }); f.app({ type: 'story.line.ended', line: 'x2', play: 1, why: 'cut' }); await tick(30); assert.equal(f.voice.at.line, 2); f.voice.stop(); await tick(30);
  assert.equal(f.story().length + f.of('story.preload').length, 0, 'and sends nothing about the story, not even when it stops'); r.bus.close(); s.bus.close(); f.bus.close(); });

test('5. a command whose POST failed is sent again with the same cmd', async () => { const r = rig(); r.open(); r.snapshot(); await tick(); r.failNext(3); r.voice.begin(0); await tick(80);   /* the line, the list of what comes next, then the line again: all refused; then the line gets through */
  const sent = r.lines(); assert.equal(sent.length, 3, 'twice refused, then through'); assert.equal(new Set(sent.map((m) => m.cmd)).size, 1, 'the same cmd each time'); assert.equal(new Set(sent.map((m) => m.line)).size, 1); assert.ok(r.bus.text().includes('POST failed: Failed to fetch')); r.bus.close(); });

test('6. the bus drops in mid telling and comes back: right again from the snapshot alone', async () => { const r = await live(); const L = r.lines()[0].line; r.app({ type: 'story.line.started', line: L, play: 1 }); r.drop(); assert.equal(r.voice.why, 'sound desk not reachable'); r.open();
  r.snapshot({ story: { telling: r.lines()[0].telling, line: L, play: 1, state: 'playing', place: 'Riverbend' } }); await tick(30); assert.equal(r.lines().length, 1, 'still playing over there: nothing is asked for again'); assert.equal(r.voice.why, '');
  r.app({ type: 'story.line.ended', line: L, play: 1, why: 'finished' }); await tick(40); assert.equal(r.lines().at(-1).clip, 'village-02');
  r.drop(); r.open(); r.snapshot({ story: null }); await tick(40); assert.equal(r.lines().at(-1).clip, 'village-03', 'the line ended while the bus was away: on to the next');
  r.drop(); r.open(); r.snapshot({ stopped: true, story: null }); assert.equal(r.voice.telling, false, 'the host pressed Stop while the bus was away');
  const t = rig({ role: 'control' }); t.open(); t.snapshot({ driver: { you: false, epoch: 7 }, story: { telling: 'tl-9', line: 'q5', play: 1, state: 'playing', place: 'The Old Ford' } }); await tick(20); assert.equal(t.voice.telling, true, 'a copy opened in mid telling joins it'); assert.equal(t.voice.at.key, 'ford'); assert.deepEqual(t.flown, ['ford']);
  t.snapshot({ driver: { you: true, epoch: 8 }, story: { telling: 'tl-9', line: 'q5', play: 1, state: 'playing', place: 'The Old Ford' } }); await tick(20); assert.equal(t.lines().length, 0, 'made the driver: it takes the line over, it does not ask for it again');
  t.app({ type: 'story.line.ended', line: 'q5', play: 1, why: 'finished' }); await tick(40); assert.deepEqual({ clip: t.lines()[0].clip, epoch: t.lines()[0].epoch, telling: t.lines()[0].telling }, { clip: 'ford-02', epoch: 8, telling: 'tl-9' }); r.bus.close(); t.bus.close(); });

test('stopping tells the app the telling ended; starting somewhere else just asks for the new line', async () => { const r = await live(); r.voice.begin(2); await tick(20); assert.equal(r.lines().at(-1).clip, 'ford-01'); assert.equal(r.of('story.end').length, 0); r.voice.stop(); await tick(20); const e = r.of('story.end')[0]; assert.deepEqual({ epoch: e.epoch, telling: e.telling }, { epoch: 7, telling: r.lines().at(-1).telling }); r.bus.close(); });

test('the app lowers and restores the world\'s own sound', async () => { const r = await live(); r.app({ type: 'duck', what: 'ambience', on: true }); r.app({ type: 'duck', what: 'music', on: true }); r.app({ type: 'duck', what: 'all', on: false }); assert.deepEqual(r.ducks.filter((d) => d[1] === 'app'), [[0.35, 'app'], [1, 'app']]); r.bus.close(); });

test('7. with ?studio=off the tour plays here, exactly as before ZW-086', async () => { const r = rig({ studio: false }); r.voice.begin(0); await tick(); assert.deepEqual(r.audios[0].played, ['village-01']); assert.equal(r.posts.length, 0, 'nothing is sent anywhere'); assert.equal(r.voice.why, '');
  for (let k = 0; k < 7; k++) { r.audios[0].end(); await tick(40); } assert.deepEqual(r.audios[0].played, ['village-01', 'village-02', 'village-03', 'village-04', 'village-05', 'village-06', 'village-07', 'village-join']); assert.deepEqual(r.flown, ['village', 'mill']);
  r.audios[0].end(); await tick(40); assert.equal(r.audios[0].played.at(-1), 'mill-01'); r.voice.stop(); assert.equal(r.audios[0].paused, true); });

test('8. the debug panel shows every message and copies them all', async () => { const r = await live(); const L = r.lines()[0].line; r.app({ type: 'story.line.accepted', line: L, waiting: 'co-host' }); r.app({ type: 'story.line.started', line: L, play: 1 }); r.app({ type: 'story.line.ended', line: L, play: 9, why: 'finished' });
  const els = [], el = () => { const e = { style: {}, children: [], listeners: {}, append(...c) { e.children.push(...c); }, appendChild(c) { e.children.push(c); }, addEventListener(n, f) { e.listeners[n] = f; }, remove() {}, select() {}, textContent: '', value: '' }; els.push(e); return e; };
  let copied = null; const doc = { createElement: el, body: el(), execCommand: () => { copied = els.at(-1).value; return true; } }; const box = mountBusPanel(r.bus, doc), [top, list, btn] = box.children; await tick(200);
  for (const w of ['studio http://127.0.0.1:4311', 'role stream', 'client zw-', 'build test123', 'bus connected', 'driver yes', 'epoch 7', 'desk ready', 'village-01']) assert.ok(top.textContent.includes(w), `the top shows: ${w}`);
  for (const w of ['-> app', 'hello', 'story.line', '<- app', 'snapshot', 'story.line.accepted', 'waiting=co-host', 'story.line.started', 'play=1', 'ignored ended: line/play do not match']) assert.ok(list.textContent.includes(w), `the list shows: ${w}`);
  await btn.listeners.click(); assert.equal(copied, r.bus.text(), 'Copy log copies the whole of it'); assert.ok(copied.split('\n').length >= 8);
  for (let k = 0; k < 400; k++) r.bus.say(`filler ${k}`); assert.equal(r.bus.log.length, 300, 'the last 300 are kept'); r.bus.close(); });
