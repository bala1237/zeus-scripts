// One voice at a time (ZW-086): Zeya's tour asks the co-host app before every line. Checked here with stand-ins for the browser's
// sound, its requests and the app's event stream, so no browser, no app and no recordings are needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoice } from '../review/worldvoice.js';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
// A stand-in for the page: sound that "plays" until the test ends it, an app that answers when the test says so, and both roads for its orders.
function rig({ app = 'open' } = {}) { const sent = [], waiting = [], audios = [], streams = [], listeners = {}, log = [];
  class FakeAudio { constructor() { this.paused = true; this.played = []; this.currentTime = 0; audios.push(this); } play() { this.paused = false; this.played.push(this.src.split('/').pop().replace('.mp3', '')); log.push(`play ${this.played.at(-1)}`); return Promise.resolve(); } pause() { if (!this.paused) log.push('pause'); this.paused = true; } end() { this.paused = true; this.onended?.(); } }
  class FakeStream { constructor(url) { this.url = url; this.closed = false; streams.push(this); } close() { this.closed = true; } }
  const fetch = (url, o) => { const body = JSON.parse(o.body); sent.push({ url, type: o.headers['content-type'], ...body }); if (app === 'closed') return Promise.reject(new TypeError('Failed to fetch')); if (app === 'refuses') return Promise.resolve({ ok: false, status: 403, json: async () => ({}) });
    if (body.cmd !== 'line') return Promise.resolve({ ok: true, json: async () => ({}) }); return new Promise((res) => waiting.push({ id: body.id, answer: (a) => res({ ok: true, json: async () => a }) })); };
  const window = { addEventListener: (n, f) => { (listeners[n] ||= []).push(f); } }, flown = [], hushes = [];
  const voice = createVoice({ go: (key, arrived) => { flown.push(key); arrived(); }, onHush: () => hushes.push(1), breath: 0.01, role: 'obs', env: { Audio: FakeAudio, fetch, EventSource: FakeStream, window } });
  return { voice, sent, waiting, audio: audios[0], streams, flown, hushes, log, viaObs: (d) => listeners.zeusEvent.forEach((f) => f({ detail: d })), viaStream: (d) => streams.at(-1).onmessage({ data: JSON.stringify(d) }), lines: () => sent.filter((m) => m.cmd === 'line') }; }

test('with the app running, no line is said until the app says go', async () => { const r = rig(); r.voice.begin(0); await tick();
  assert.equal(r.lines().length, 1); const q = r.lines()[0];
  assert.deepEqual({ id: q.id, place: q.place, last: q.last, canCut: q.canCut, role: q.role, type: q.type }, { id: 'village-01', place: 'Riverbend', last: false, canCut: true, role: 'obs', type: 'text/plain' }); assert.ok(q.seconds > 5); assert.ok(q.url.endsWith('/output/story'));
  await tick(150); assert.deepEqual(r.audio.played, [], 'nothing plays while the app has not answered'); assert.equal(r.voice.waiting, true); assert.equal(r.voice.telling, true);
  r.waiting[0].answer({ go: true, conducted: true }); await tick(); assert.deepEqual(r.audio.played, ['village-01']); assert.equal(r.voice.waiting, false); assert.equal(r.voice.conducted, true);
  r.audio.end(); await tick(); assert.ok(r.sent.some((m) => m.cmd === 'ended' && m.id === 'village-01'), 'the app is told the line ended');
  await tick(40); assert.equal(r.lines().at(-1).id, 'village-02', 'after the breath the next line is asked for'); assert.deepEqual(r.audio.played, ['village-01'], 'and is not said before its own go'); r.voice.stop(); });

test('the last line at a place says so, and the passage on the way is a line of its own', async () => { const r = rig(); r.voice.begin(0); await tick();
  for (let k = 0; k < 8; k++) { r.waiting.at(-1).answer({ go: true }); await tick(); r.audio.end(); await tick(40); }
  const ids = r.lines().map((m) => m.id); assert.deepEqual(ids.slice(0, 9), ['village-01', 'village-02', 'village-03', 'village-04', 'village-05', 'village-06', 'village-07', 'village-join', 'mill-01']);
  assert.equal(r.lines()[6].last, true); assert.equal(r.lines()[5].last, false); assert.equal(r.lines()[7].last, false); assert.equal(r.lines()[7].join, true); assert.deepEqual(r.flown, ['village', 'mill']); r.voice.stop(); });

test('a cut stops the line at once; the same line is asked for again and said from its start after go', async () => { for (const road of ['viaObs', 'viaStream']) { const r = rig(); r.voice.begin(0); await tick(); r.waiting[0].answer({ go: true }); await tick(); assert.equal(r.audio.paused, false);
    r.audio.currentTime = 4.2; r[road]({ type: 'story', cmd: 'cut', id: 'village-01' }); r.viaObs({ type: 'story', cmd: 'cut', id: 'village-01' }); r.viaStream({ type: 'story', cmd: 'cut', id: 'village-01' });   /* and the same order again by both roads: obeyed once */
    assert.equal(r.audio.paused, true, 'stopped at once'); assert.equal(r.audio.currentTime, 0); await tick(60);
    assert.deepEqual(r.lines().map((m) => m.id), ['village-01', 'village-01'], 'asked again, once, for the same line; not moved on'); assert.ok(!r.sent.some((m) => m.cmd === 'ended'), 'a cut line is not reported as ended'); assert.deepEqual(r.audio.played, ['village-01']);
    r.waiting[1].answer({ go: true }); await tick(); assert.deepEqual(r.audio.played, ['village-01', 'village-01'], 'said again from the start'); assert.equal(r.voice.telling, true);
    r.viaObs({ type: 'story', cmd: 'cut', id: 'mill-03' }); assert.equal(r.audio.paused, false, 'a cut for some other line is not ours'); r.voice.stop(); } });

test('hush stops the tour, and so does an answer of no', async () => { const r = rig(); r.voice.begin(0); await tick(); r.waiting[0].answer({ go: true }); await tick();
  r.viaStream({ type: 'story', cmd: 'hush' }); assert.equal(r.voice.telling, false); assert.equal(r.audio.paused, true); assert.equal(r.hushes.length, 1, 'the page is told, so the picture goes back to its story'); assert.ok(r.sent.some((m) => m.cmd === 'end')); assert.equal(r.streams[0].closed, true);
  await tick(60); assert.equal(r.lines().length, 1, 'nothing more is asked for');
  const s = rig(); s.voice.begin(0); await tick(); s.waiting[0].answer({ go: false }); await tick(); assert.equal(s.voice.telling, false); assert.deepEqual(s.audio.played, []); assert.equal(s.hushes.length, 1); });

test('stopping the tour tells the app; a line that was waiting is never said afterwards', async () => { const r = rig(); r.voice.begin(0); await tick(); r.voice.stop(); assert.equal(r.sent.at(-1).cmd, 'end'); r.waiting[0].answer({ go: true }); await tick(30); assert.deepEqual(r.audio.played, []); });

test('moving to another place while a line waits: the old answer is ignored', async () => { const r = rig(); r.voice.begin(0); await tick(); r.voice.begin(2); await tick(); assert.equal(r.lines().at(-1).id, 'ford-01'); assert.ok(!r.sent.some((m) => m.cmd === 'end'), 'the host moved on: the next question says so, not an end');
  r.waiting[0].answer({ go: true }); await tick(); assert.deepEqual(r.audio.played, []); r.waiting[1].answer({ go: true }); await tick(); assert.deepEqual(r.audio.played, ['ford-01']); r.voice.stop(); });

test('with the app closed, or refusing this page, the tour runs exactly as before', async () => { for (const app of ['closed', 'refuses']) { const r = rig({ app }); r.voice.begin(0); await tick(); assert.deepEqual(r.audio.played, ['village-01'], `${app}: the first line is said at once`); assert.equal(r.voice.conducted, false);
    r.audio.end(); await tick(40); assert.deepEqual(r.audio.played, ['village-01', 'village-02'], `${app}: and the next after the breath`); assert.equal(r.voice.telling, true); r.voice.stop(); } });
