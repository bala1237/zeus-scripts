// Zeya's tour (ZW-072): she takes the picture to every place in turn and talks it through, and on the way to the next one says how
// people take part. About twenty minutes, then round again, until she is stopped.
// The words are zeyatour.js; the recordings are public/zeya/tour/ (made by assets/zeyarecord.mjs); their lengths are zeyatimes.js.
//   const voice = createVoice({ go: (key, arrived) => {}, volume: () => 0.8, duck: (k) => {}, onChange: () => {} });
//   voice.begin();   voice.stop();   voice.telling;   voice.at  → { key, name, line } while telling
// How a place goes: the camera flies there (go) while she finishes what she was saying on the way; once it has arrived AND she has
// finished, she says the place's lines one after another with a breath between, the camera working through the place's own shots for
// as long as that takes. Then the next place is chosen, the camera leaves, and she says this place's "join" passage in flight.
// The picture waits for her, never the other way round: that is what keeps words and picture together.
// A line that will not play (a missing file, a browser that refuses sound) is waited out for its known length, so the tour never stalls.
import { TOUR } from './zeyatour.js';
import { TIMES } from './zeyatimes.js';
//
// One voice at a time (ZW-086). The co-host app (Creator Studio) decides who speaks, so that the tour and Zeya the co-host never talk
// together. Before EVERY line the tour asks the app, and says nothing until it answers, however long that takes (a minute or two in a
// busy room); the camera goes on circling the place meanwhile, as it does while she talks. The app's answers and orders:
//   go: true    say the line now            go: false   stop the tour (the host pressed Stop, or moved on)
//   'cut'       stop this line at once, ask for the SAME line again, and say it from its start when allowed (Zeya broke in)
//   'hush'      stop the tour
// The app being closed, or refusing this page, must never silence the tour: then the line is said as it always was.
// The orders come by two roads, as the event zeusEvent (through OBS) and on the app's own event stream; a repeat is ignored.
// What is sent: { cmd: 'line', id, seconds, place, last, canCut, role } before a line, { cmd: 'ended', id } when its sound ends,
// { cmd: 'end' } when the tour stops. role is 'obs' for the picture on the stream and 'control' for a page with controls.
// env: stand-ins for the browser's own Audio, fetch, EventSource and window, for the tests (test/worldvoice.test.mjs).
export function createVoice({ go, volume = () => 0.8, duck = () => {}, onChange = () => {}, onHush = () => {}, studio = 'http://127.0.0.1:4311', role = 'control', breath = 0.9, env = {} }) {
  const AudioEl = env.Audio || Audio, doFetch = env.fetch || ((...a) => fetch(...a)), Stream = 'EventSource' in env ? env.EventSource : (typeof EventSource !== 'undefined' ? EventSource : null), win = 'window' in env ? env.window : (typeof window !== 'undefined' ? window : null);
  const el = new AudioEl(); el.preload = 'auto'; let telling = false, i = 0, run = 0, wait = 0, failed = '', at = null;
  let now = null, asks = 0, conducted = false, stream = null, heard = '', heardAt = 0;   // now: the line in hand { id, next, meta, state: 'asking' | 'playing' | 'breath', ask }
  const BREATH = breath;   // seconds of quiet between two lines: a pause, not a silence
  const level = () => { el.volume = Math.max(0, Math.min(1, volume())); };
  // ---------- the app that decides who speaks
  const post = (body) => (studio ? doFetch(`${studio}/output/story`, { method: 'POST', headers: { 'content-type': 'text/plain' } /* text/plain on purpose: the browser then sends it without asking first */, body: JSON.stringify(body) }) : Promise.reject(new Error('no app')));
  const note = (body) => { try { post(body).catch(() => {}); } catch { /* the app is closed */ } };
  // May this line be said? No time limit: the answer comes when the room is free. Any failure counts as yes.
  async function ask(id, meta) { try { const res = await post({ cmd: 'line', id, seconds: TIMES[id] || 10, ...meta, canCut: true, role }); if (!res.ok) throw new Error(String(res.status)); const a = await res.json(); return { go: a.go !== false, conducted: a.conducted !== false }; } catch { return { go: true, conducted: false }; } }
  // say one recording, then call next. `mine` is the telling this belongs to: a telling that has been stopped says nothing more.
  function say(file, next, meta = {}) { const mine = run, n = ++asks; now = { id: file, next, meta, state: 'asking', ask: n }; onChange();
    ask(file, meta).then((a) => { if (mine !== run || !now || now.ask !== n) return;   /* stopped, or another line was asked for, while this was waiting */
      conducted = a.conducted; if (!a.go) { hushed(); return; } play(file, next, mine); }); }
  function play(file, next, mine) { now.state = 'playing'; onChange();
    const done = () => { if (mine !== run) return; clearTimeout(wait); el.onended = el.onerror = null; if (now) now.state = 'breath'; note({ cmd: 'ended', id: file }); wait = setTimeout(() => { if (mine === run) next(); }, BREATH * 1000); };
    const fallback = () => { el.onended = el.onerror = null; clearTimeout(wait); wait = setTimeout(done, (TIMES[file] || 6) * 1000); };
    el.onended = done; el.onerror = fallback; el.src = `./zeya/tour/${file}.mp3`; level();
    clearTimeout(wait); wait = setTimeout(done, ((TIMES[file] || 12) + 4) * 1000);   // if 'ended' never comes
    Promise.resolve().then(() => el.play()).catch((e) => { failed = e.message; if (mine === run && now?.state === 'playing') fallback(); onChange(); }); }
  // Zeya has broken in: this line stops at once and is NOT counted as said. It is asked for again and, when allowed, said from its start.
  function cut(id) { if (!telling || !now || now.state !== 'playing' || (id != null && id !== now.id)) return; clearTimeout(wait); el.onended = el.onerror = null; el.pause(); try { el.currentTime = 0; } catch { /* not loaded yet */ } say(now.id, now.next, now.meta); }
  // the app stopped the tour: as "Stop Zeya" does, and the page is told, so that the picture goes back to its story
  function hushed() { if (!telling) return; stop(); onHush(); }
  // an order from the app, by either road
  function hear(m) { if (!m || typeof m !== 'object' || m.type !== 'story') return; const k = JSON.stringify(m), t = Date.now(); if (k === heard && t - heardAt < 3000) return; heard = k; heardAt = t;
    if (m.cmd === 'cut') cut(m.id); else if (m.cmd === 'hush') hushed(); }
  if (win?.addEventListener) win.addEventListener('zeusEvent', (e) => hear(e.detail));
  const listen = () => { if (stream || !Stream || !studio) return; try { stream = new Stream(`${studio}/output/world`); stream.onmessage = (e) => { try { hear(JSON.parse(e.data)); } catch { /* not ours */ } }; } catch { stream = null; } };
  const deaf = () => { try { stream?.close(); } catch { /* already closed */ } stream = null; };
  function lines(p, n) { if (n >= p.lines.length) { leave(p); return; } at = { key: p.key, name: p.name, line: n + 1 }; onChange(); say(`${p.key}-${String(n + 1).padStart(2, '0')}`, () => lines(p, n + 1), { place: p.name, last: n === p.lines.length - 1 }); }
  // off to the next place, saying how to take part on the way; its lines begin when both the flight and the passage are over
  function leave(p) { i = (i + 1) % TOUR.length; const nx = TOUR[i], mine = run; let here = false, said = false; const both = () => { if (mine === run && here && said) lines(nx, 0); };
    at = { key: nx.key, name: nx.name, line: 0 }; onChange(); go(nx.key, () => { here = true; both(); }); say(`${p.key}-join`, () => { said = true; both(); }, { place: p.name, last: false, join: true }); }   /* the passage is one recording to a place, asked for as a line of its own */
  function begin(from = 0) { stop(true); telling = true; failed = ''; run++; listen(); duck(0.35);   // the world's sound stays under her for the whole telling, waiting included (Zeya may be speaking then): lifting it between lines would pump
    i = ((from % TOUR.length) + TOUR.length) % TOUR.length; const p = TOUR[i]; at = { key: p.key, name: p.name, line: 0 }; onChange(); go(p.key, () => {}); lines(p, 0); }   // the first place: she starts as soon as she may, over the flight in
  // quiet: stopped only to start again somewhere else. The app is not told the tour ended then: the next line's question tells it the host moved on.
  function stop(quiet = false) { if (!telling) return; telling = false; run++; clearTimeout(wait); el.onended = el.onerror = null; el.pause(); now = null; duck(1); at = null; if (!quiet) { note({ cmd: 'end' }); deaf(); onChange(); } }
  return { begin, stop, level, cut, hear, update() {}, get telling() { return telling; }, get failed() { return failed; }, get at() { return at; }, get waiting() { return !!now && now.state === 'asking'; }, get conducted() { return conducted; }, get line() { return now ? now.id : null; }, el, places: TOUR.map((p) => p.key) };
}
