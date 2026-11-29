// Zeya's tour (ZW-072): she takes the picture to every place in turn and talks it through, and on the way to the next one says how
// people take part. About twenty minutes, then round again, until she is stopped.
// The words are zeyatour.js; the recordings are public/zeya/tour/ (made by assets/zeyarecord.mjs); their lengths are zeyatimes.js.
//   const voice = createVoice({ go: (key, arrived) => {}, volume: () => 0.8, duck: (k) => {}, onChange: () => {}, onHush: () => {}, bus });
//   voice.begin();   voice.stop();   voice.telling;   voice.at  → { key, name, line } while telling
// How a place goes: the camera flies there (go) while she finishes what she was saying on the way; once it has arrived AND she has
// finished, she says the place's lines one after another with a breath between, the camera working through the place's own shots for
// as long as that takes. Then the next place is chosen, the camera leaves, and she says this place's "join" passage in flight.
// The picture waits for her, never the other way round: that is what keeps words and picture together.
//
// WHO SAYS IT (ZW-087). One of two, decided once, when the voice is made:
//   with a bus (a studio address is set): the co-host app is the sound desk and plays every recording. THIS PAGE PLAYS NOTHING, ever:
//     not when the app is slow, not when it cannot be reached. (ZW-086 asked leave and then played here; a late answer meant two voices.)
//     The world says which line it wants and when the picture is ready for it; the app says when it started and how it ended; the
//     picture waits on those reports exactly as it waited on its own player. No report, no advance, however long: no time limits.
//   without a bus (?studio=off): the page plays the recordings itself, as it did before ZW-086.
// With a bus, one copy of the page DRIVES (the app names it in its snapshot) and sends the story commands; any other copy sends nothing
// and follows the same reports, which keeps the picture in OBS and the picture in the control window in step.
//   -> story.line { epoch, telling, line, clip, url, seconds, place, last }      -> story.end { epoch, telling }
//   <- story.line.accepted { line, waiting }   <- story.line.started { line, play }   <- story.line.ended { line, play, why }
//   why: finished (breathe, next line) | failed (the app has already waited its length out: next line) | cut (the co-host broke in: hold;
//        the app says the same line again by itself and reports started with the next play) | stopped (end the telling) | replaced (nothing)
// A report is acted on only if its line and play are the ones in hand. Anything else is stale or a repeat, and is logged and dropped.
import { TOUR } from './zeyatour.js';
import { TIMES } from './zeyatimes.js';

export function createVoice({ go, volume = () => 0.8, duck = () => {}, onChange = () => {}, onHush = () => {}, bus = null, base = null, breath = 0.9, env = {} }) {
  const AudioEl = env.Audio || (typeof Audio !== 'undefined' ? Audio : null), later = env.setTimeout || ((f, ms) => setTimeout(f, ms)), unlater = env.clearTimeout || ((h) => clearTimeout(h));
  let el = null, telling = false, tellingId = null, i = 0, run = 0, wait = 0, failed = '', at = null, ids = 0;
  let wasDriver = false;   // whether this copy drove at the last snapshot: a copy that has just been MADE the driver takes over the line the other one asked for
  let cur = null;   // the line in hand: { clip, next, meta, line, play, minPlay, state: 'unsent' | 'waiting' | 'playing' | 'breath', waiting, mine }
  const BREATH = breath;   // seconds of quiet between two lines: a pause, not a silence
  const level = () => { if (el) el.volume = Math.max(0, Math.min(1, volume())); };
  const id = (p) => `${p}-${Date.now().toString(36)}-${(++ids).toString(36)}`;
  const urlOf = (clip) => { const b = base || (typeof location !== 'undefined' ? location.href : 'http://localhost/'); return `${new URL(`./zeya/tour/${clip}.mp3`, b).href}?v=${String(TIMES[clip] ?? 0).replace('.', '')}`; };   /* the version is the recording's length in tenths of a second: it changes when a line is recorded again, and not from one publishing to the next */

  // ---------- without a bus: the page's own player, as before ZW-086
  function sayHere(file, next) { const mine = run; el ||= Object.assign(new AudioEl(), { preload: 'auto' }); cur = { clip: file, state: 'playing' };
    const done = () => { if (mine !== run) return; unlater(wait); el.onended = el.onerror = null; wait = later(() => { if (mine === run) next(); }, BREATH * 1000); };
    const fallback = () => { el.onended = el.onerror = null; unlater(wait); wait = later(done, (TIMES[file] || 6) * 1000); };   // a line that will not play is waited out for its known length, so the tour never stalls
    el.onended = done; el.onerror = fallback; el.src = `./zeya/tour/${file}.mp3`; level();
    unlater(wait); wait = later(done, ((TIMES[file] || 12) + 4) * 1000);   // if 'ended' never comes
    Promise.resolve().then(() => el.play()).catch((e) => { failed = e.message; if (mine === run) fallback(); onChange(); }); }

  // ---------- with a bus: the app plays it
  const WAITS = { nothing: '', 'co-host': 'waiting for the co-host', 'host-stop': 'waiting: the host has pressed Stop', desk: 'waiting for the sound desk' };
  function tellPanel() { if (!bus) return; bus.note = !telling ? 'no telling' : !cur ? 'between lines' : `line ${cur.clip} [${cur.line || 'not asked for yet'}${cur.play != null ? ` play ${cur.play}` : ''}] ${cur.state}${cur.state === 'unsent' ? (bus.connected ? (bus.driver ? '' : ': following, the other copy drives') : ': sound desk not reachable') : cur.state === 'waiting' && cur.waiting ? `: ${WAITS[cur.waiting] ?? cur.waiting}` : ''}`; }
  const touch = () => { tellPanel(); onChange(); };
  function sayThere(clip, next, meta) { cur = { clip, next, meta, line: null, play: null, minPlay: 0, state: 'unsent', waiting: null, mine: run }; pump(); touch(); }
  // send the line in hand, if this copy drives and has not sent it yet. Called whenever that might have become possible.
  function pump() { if (!telling || !cur || cur.state !== 'unsent' || !bus.connected || !bus.driver) return; const c = cur; c.line = id('ln'); c.state = 'waiting';
    bus.send({ type: 'story.line', epoch: bus.epoch, telling: tellingId, line: c.line, clip: c.clip, url: urlOf(c.clip), seconds: TIMES[c.clip] || 10, place: c.meta.place, last: !!c.meta.last, ...(c.meta.join ? { join: true } : {}) }, { while: () => cur === c && telling, done: () => { c.sent = true; } });
    const ahead = upcoming(3); if (ahead.length) bus.send({ type: 'story.preload', epoch: bus.epoch, urls: ahead.map(urlOf) }, { once: true }); }
  // the next few recordings after the one in hand, so that the app can have them ready and lines start without a gap
  function upcoming(n) { const out = []; if (!cur) return out; let p = TOUR.find((q) => cur.clip.startsWith(q.key + '-')), k = cur.clip.endsWith('-join') ? Infinity : Number(cur.clip.slice(-2)); if (!p) return out;
    while (out.length < n) { if (k < p.lines.length) { k++; out.push(`${p.key}-${String(k).padStart(2, '0')}`); } else if (k !== Infinity) { k = Infinity; out.push(`${p.key}-join`); } else { p = TOUR[(TOUR.indexOf(p) + 1) % TOUR.length]; k = 0; } } return out; }
  function advance() { const c = cur; if (!c || c.state === 'breath') return; c.state = 'breath'; unlater(wait); wait = later(() => { if (c.mine === run && cur === c) c.next(); }, BREATH * 1000); touch(); }
  const skipBreath = () => { const c = cur; if (c && c.state === 'breath') { unlater(wait); c.next(); } };
  const isMine = (m) => !!cur && cur.line != null && m.line === cur.line;
  function hear(m) { if (!bus) return;
    if (m.type === 'snapshot') { snap(m); return; }
    if (m.type === 'stop') { if (m.on && telling) { bus.say('the host pressed Stop: the telling ends'); hushed(); } return; }
    if (m.type === 'duck') { if (m.what === 'ambience' || m.what === 'all') duck(m.on ? 0.35 : 1, 'app'); return; }   /* the world has no music of its own to lower */
    if (!m.type.startsWith('story.line.')) return;   /* voice, and the ledger's messages (moment, state, board, overlay, highlight, award): not for the tour */
    if (!telling) { if (!bus.driver && m.type === 'story.line.started') follow(m.place, m.clip); if (!telling) return; }
    /* a copy that follows learns which line is meant from the report itself: it is at the same point of the same tour. If the report names the recording and it is not the one this copy is at, this copy goes to it */
    if (!bus.driver && cur && m.clip && m.clip !== cur.clip && m.type !== 'story.line.ended') { bus.say(`following: the line is ${m.clip}, not ${cur.clip}; going to it`); stop(true); follow(m.place, m.clip); }
    if (!bus.driver && cur && m.type !== 'story.line.ended') { if (cur.state === 'breath') skipBreath(); if (cur && cur.line !== m.line && (cur.line == null || m.type === 'story.line.started')) { if (cur.line != null && cur.state !== 'unsent') { bus.say(`following: line ${cur.line} ended unseen; moving on`); const c = cur; c.state = 'breath'; c.next(); } if (cur) { cur.line = m.line; cur.play = null; cur.minPlay = 0; if (cur.state === 'unsent') cur.state = 'waiting'; } } }
    if (m.type === 'story.line.accepted') { if (isMine(m)) { cur.waiting = m.waiting || null; touch(); } return; }
    if (m.type === 'story.line.started') { if (!isMine(m) || cur.state === 'breath') { bus.say(`ignored started: line ${m.line} is not the line in hand`); return; } cur.play = m.play; cur.state = 'playing'; cur.waiting = null; touch(); return; }
    if (m.type === 'story.line.ended') { const ok = isMine(m) && cur.state !== 'breath' && (m.play == null || m.play >= cur.minPlay) && (cur.play == null || m.play == null || m.play === cur.play);
      if (!ok) { bus.say(`ignored ended: line/play do not match (got ${m.line}/${m.play}, in hand ${cur ? `${cur.line}/${cur.play}` : 'nothing'})`); return; }
      if (m.why === 'finished' || m.why === 'failed') { if (m.why === 'failed') { failed = `the sound desk could not play ${cur.clip}: ${m.reason || 'no reason given'}`; bus.say(failed); } advance(); }
      else if (m.why === 'cut') { cur.minPlay = (m.play ?? cur.play ?? 0) + 1; cur.play = null; cur.state = 'waiting'; cur.waiting = 'co-host'; touch(); }   /* hold: nothing is asked for again; the app says the line again by itself */
      else if (m.why === 'stopped') hushed();
      /* 'replaced': this copy asked for another line; nothing to do */ } }
  // The snapshot is the truth. It comes on every attach, and again when who drives changes.
  function snap(s) { const st = s.story, took = bus.driver && !wasDriver; wasDriver = bus.driver;
    if (s.stopped && telling && !(st && cur && st.line === cur.line)) { bus.say('snapshot: the host has pressed Stop and the line is gone; the telling ends'); hushed(); return; }
    if (!telling) { if (st && st.line && !bus.driver) follow(st.place, st.clip, st); return; }
    if (bus.driver) { if (took && cur && st && st.line && cur.state !== 'breath') { cur.line = st.line; cur.sent = true; cur.state = st.state === 'playing' ? 'playing' : 'waiting'; cur.play = st.state === 'playing' ? st.play : null; tellingId = st.telling || tellingId; bus.say(`this copy now drives; it takes over line ${st.line}`); }   /* made the driver in mid telling: take over the line the other copy asked for */
      else if (cur && cur.state !== 'unsent' && cur.state !== 'breath') { if (st && st.line === cur.line) { cur.state = st.state === 'playing' ? 'playing' : 'waiting'; cur.play = st.state === 'playing' ? st.play ?? cur.play : null; if (st.play != null && st.state !== 'playing') cur.minPlay = Math.max(cur.minPlay, st.play); }
        else if (cur.sent) { bus.say(`snapshot: line ${cur.line} is no longer with the app; it ended while the bus was away`); advance(); } }
      tellingId ||= id('tl'); pump(); }
    else if (st && st.line && cur && cur.line !== st.line && cur.state !== 'breath') { cur.line = st.line; cur.state = st.state === 'playing' ? 'playing' : 'waiting'; cur.play = st.state === 'playing' ? st.play : null; }
    else if (!st && cur && cur.line != null && cur.state !== 'breath') advance();
    touch(); }
  // a copy that does not drive finds a telling under way: it joins it at the place the app names (or at its own first place)
  function follow(place, clip, st) { let k = TOUR.findIndex((p) => (clip && clip.startsWith(p.key + '-')) || p.name === place); if (k < 0) k = 0; bus.say(`following a telling under way, at ${TOUR[k].name}`); start(k, clip); if (st && cur) { cur.line = st.line; cur.state = st.state === 'playing' ? 'playing' : 'waiting'; cur.play = st.state === 'playing' ? st.play : null; } touch(); }
  if (bus) bus.on(hear, 'voice');

  // ---------- the tour itself, the same whoever says it
  const say = (clip, next, meta) => { if (bus) sayThere(clip, next, meta); else sayHere(clip, next); };
  function lines(p, n) { if (n >= p.lines.length) { leave(p); return; } at = { key: p.key, name: p.name, line: n + 1 }; say(`${p.key}-${String(n + 1).padStart(2, '0')}`, () => lines(p, n + 1), { place: p.name, last: n === p.lines.length - 1 }); onChange(); }
  // off to the next place, saying how to take part on the way; its lines begin when both the flight and the passage are over
  function leave(p) { i = (i + 1) % TOUR.length; const nx = TOUR[i], mine = run; let here = false, said = false; const both = () => { if (mine === run && here && said) lines(nx, 0); };
    at = { key: nx.key, name: nx.name, line: 0 }; go(nx.key, () => { here = true; both(); }); say(`${p.key}-join`, () => { said = true; both(); }, { place: p.name, last: false, join: true }); onChange(); }   /* the passage is one recording to a place, asked for as a line of its own */
  function start(from, clip) { telling = true; failed = ''; run++; duck(0.35, 'tour');   // the world's sound stays under her for the whole telling, waiting included: lifting it between lines would pump
    i = ((from % TOUR.length) + TOUR.length) % TOUR.length; const p = TOUR[i], n = clip && /-\d\d$/.test(clip) ? Math.max(0, Math.min(p.lines.length - 1, Number(clip.slice(-2)) - 1)) : 0; at = { key: p.key, name: p.name, line: 0 }; go(p.key, () => {}); lines(p, n); }   // the first place: she starts as soon as she may, over the flight in
  function begin(from = 0) { stop(true); tellingId = bus ? id('tl') : null; start(from); }
  // quiet: stopped only to start again somewhere else. The app is not told the telling ended then: the next line replaces the one before.
  function stop(quiet = false) { if (!telling) return; telling = false; run++; unlater(wait); if (el) { el.onended = el.onerror = null; el.pause(); } const was = tellingId; cur = null; duck(1, 'tour'); at = null;
    if (!quiet) { if (bus && bus.driver && was) bus.send({ type: 'story.end', epoch: bus.epoch, telling: was }, { while: () => !telling }); tellingId = null; touch(); } }
  // the app stopped the telling: as "Stop Zeya" does, and the page is told, so that the picture goes back to its story
  function hushed() { if (!telling) return; stop(); onHush(); }
  return { begin, stop, level, hear, update() {}, get telling() { return telling; }, get failed() { return failed; }, get at() { return at; },
    get waiting() { return !!cur && (cur.state === 'unsent' || cur.state === 'waiting'); }, get line() { return cur ? cur.clip : null; }, get studio() { return !!bus; },
    /* words for the control window about why she is not speaking yet, or '' */
    get why() { if (!bus || !telling || !cur) return ''; if (!bus.connected) return 'sound desk not reachable'; if (cur.state === 'unsent') return bus.driver ? '' : 'following the other copy'; if (cur.state === 'waiting') return WAITS[cur.waiting] ?? (cur.waiting ? `waiting: ${cur.waiting}` : 'waiting for the sound desk'); return ''; },
    get el() { return el; }, places: TOUR.map((p) => p.key) };
}
