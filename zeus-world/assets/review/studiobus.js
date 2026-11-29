// The bus to the co-host app (Creator Studio) (ZW-087): the one road by which the world and the app talk.
// The app is the sound desk: it plays every voice. The world tells it what it wants said and when the picture is ready; the app says
// when it is said and reports what happened. Nothing here knows about the tour; worldvoice.js uses it.
//   const bus = createBus({ studio: 'http://127.0.0.1:4311', role: 'stream' | 'control', build: 'abc123' });
//   bus.on((m) => {}, 'tag')      every message from the app, snapshots included; bus.off('tag') drops those listeners
//   bus.send({ type: 'story.line', ... }, { while: () => stillWanted })   -> the cmd it was given
//   bus.state 'connecting' | 'connected' | 'lost'    bus.snapshot    bus.driver    bus.epoch    bus.log    bus.note = 'words for the panel'
// How it works:
//   in:  an event stream at <studio>/output/bus?client=<id>&role=<role>. On every attach the app sends ONE 'snapshot' first, then only
//        newer events. A snapshot is the truth: whatever was believed before it is dropped. Anything with a seq at or below the last one
//        seen is a repeat or older than the snapshot, and is ignored.
//   out: a POST of one JSON message as text/plain (so the browser sends it without asking the app first). Every message has v: 1, a type
//        a cmd, and client (the id the stream was opened with). A send that fails is sent again WITH THE SAME cmd, never a new one, so the app can tell a repeat from a second order.
//   hello after every opening of the stream; ping every 5 s with the last seq received.
// env: stand-ins for the browser's fetch, EventSource and timers, for the tests (test/studiobus.test.mjs).
export function createBus({ studio, role = 'control', build = 'dev', env = {} }) {
  const doFetch = env.fetch || ((...a) => fetch(...a)), Stream = 'EventSource' in env ? env.EventSource : (typeof EventSource !== 'undefined' ? EventSource : null);
  const later = env.setTimeout || ((f, ms) => setTimeout(f, ms)), every = env.setInterval || ((f, ms) => setInterval(f, ms)), unevery = env.clearInterval || ((h) => clearInterval(h)), clock = env.now || (() => Date.now());
  const rnd = () => Math.random().toString(36).slice(2, 8), client = `zw-${clock().toString(36)}-${rnd()}`;
  const listeners = [], log = []; let state = 'connecting', since = clock(), snapshot = null, lastSeq = -1, stream = null, pinger = 0, n = 0, closed = false, note = '', changed = () => {};
  // ---------- the record of everything sent and received (the debug panel shows it)
  const KEYS = ['line', 'play', 'why', 'reason', 'waiting', 'clip', 'place', 'last', 'epoch', 'telling', 'what', 'on', 'speaker', 'name', 'desk', 'live', 'stopped'];
  const brief = (m) => { const out = []; for (const k of KEYS) if (m[k] != null && typeof m[k] !== 'object') out.push(`${k}=${m[k]}`); if (m.type === 'snapshot') { out.push(`driver=${m.driver?.you ? 'you' : 'other'}/${m.driver?.epoch}`); if (m.story) out.push(`story=${m.story.line}/${m.story.play}/${m.story.state}`); } return out.join(' '); };
  function record(dir, m, words) { log.push({ t: clock(), dir, id: dir === '<-' ? (m?.seq != null ? `seq ${m.seq}` : '') : (m?.cmd || ''), type: m?.type || '', text: words || (m ? brief(m) : '') }); if (log.length > 300) log.splice(0, log.length - 300); changed(); }
  const say = (words) => record('!', null, words);
  const setState = (s) => { if (s !== state) { state = s; since = clock(); changed(); } };
  // ---------- out
  const cmd = () => `${client}-${(++n).toString(36)}`;
  // opts.while: sent again after a failure only while this is true (a line that has been replaced is not worth sending). opts.once: never sent again (a ping).
  function send(msg, opts = {}) { const m = { v: 1, ...msg, cmd: msg.cmd || cmd(), client }; let tries = 0;   /* client: the id the stream was opened with, so that the app can set every message against this connection (ZW-088) */
    const attempt = () => { if (closed) return; if (tries && opts.while && !opts.while()) { say(`gave up ${m.type} ${m.cmd}: no longer wanted`); return; } tries++; if (m.type !== 'ping') record('->', m, tries > 1 ? `again (try ${tries}) ${brief(m)}` : '');
      let p; try { p = doFetch(`${studio}/output/bus`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(m) }); } catch (e) { p = Promise.reject(e); }
      Promise.resolve(p).then((res) => { if (res && res.ok === false) throw new Error(`the app answered ${res.status}`); opts.done?.(); }).catch((e) => { if (m.type !== 'ping') say(`POST failed: ${e?.message || e} (${m.type} ${m.cmd})`); if (!opts.once && !closed) later(attempt, Math.min(5000, 600 * 2 ** Math.min(tries - 1, 4))); }); };
    attempt(); return m.cmd; }
  // ---------- in
  function take(m) { if (!m || typeof m !== 'object' || !m.type) return;
    if (m.type === 'snapshot') { snapshot = m; if (m.seq != null) lastSeq = m.seq; record('<-', m); }
    else { if (m.seq != null) { if (m.seq <= lastSeq) return; lastSeq = m.seq; } record('<-', m); }
    for (const l of [...listeners]) { try { l.fn(m); } catch (e) { say(`a listener failed on ${m.type}: ${e?.message || e}`); } } }
  const parse = (e) => { try { take(JSON.parse(e.data)); } catch { say('a message that is not JSON was ignored'); } };
  function open() { if (closed || !Stream) { if (!Stream) say('this browser has no event stream'); return; }
    try { stream = new Stream(`${studio}/output/bus?client=${encodeURIComponent(client)}&role=${encodeURIComponent(role)}`); } catch (e) { say(`stream error: ${e?.message || e}`); setState('lost'); later(open, 3000); return; }
    stream.onopen = () => { setState('connected'); say('stream open'); send({ type: 'hello', role, build }); };
    stream.onmessage = parse;
    /* the app may name its events; a named event does not reach onmessage, so the names in use are listened for as well (a repeat is dropped by its seq) */
    if (stream.addEventListener) for (const t of ['snapshot', 'story.line.accepted', 'story.line.started', 'story.line.ended', 'duck', 'stop', 'voice', 'moment', 'state', 'board', 'overlay']) stream.addEventListener(t, parse);
    stream.onerror = () => { say('stream error'); setState('lost');
      /* the browser reconnects by itself unless the stream was closed for good; then it is opened anew */
      if (stream && stream.readyState === 2) { try { stream.close(); } catch { /* closed */ } stream = null; later(open, 3000); } }; }
  if (studio) { open(); pinger = every(() => { if (state === 'connected') send({ type: 'ping', seq: lastSeq }, { once: true }); }, 5000); }
  return { send, client, role, build, studio, log,
    on(fn, tag = '') { listeners.push({ fn, tag }); return () => { const i = listeners.findIndex((l) => l.fn === fn); if (i >= 0) listeners.splice(i, 1); }; },
    off(tag) { for (let i = listeners.length - 1; i >= 0; i--) if (listeners[i].tag === tag) listeners.splice(i, 1); },
    say, close() { closed = true; unevery(pinger); try { stream?.close(); } catch { /* closed */ } stream = null; },
    get state() { return state; }, get since() { return since; }, get connected() { return state === 'connected'; }, get snapshot() { return snapshot; },
    get driver() { return !!snapshot?.driver?.you; }, get epoch() { return snapshot?.driver?.epoch ?? null; }, get seq() { return lastSeq; },
    get note() { return note; }, set note(v) { if (v !== note) { note = v; changed(); } }, set onLog(f) { changed = f || (() => {}); },
    text() { const hh = (t) => new Date(t).toISOString().slice(11, 23); return [head(), ...log.map((e) => `${hh(e.t)} ${e.dir === '->' ? '-> app' : e.dir === '<-' ? '<- app' : '   !  '} ${e.id} ${e.type} ${e.text}`.replace(/\s+/g, ' ').trim())].join('\n'); } };
  function head() { const s = snapshot; return `studio ${studio} | role ${role} | client ${client} | build ${build} | bus ${state} since ${new Date(since).toISOString().slice(11, 19)} | driver ${s ? (s.driver?.you ? 'yes' : 'no') : '?'} epoch ${s?.driver?.epoch ?? '?'} | desk ${s?.desk ?? '?'}${s ? ` live ${!!s.live} stopped ${!!s.stopped}` : ''} | ${note || 'no line in hand'}`; }
}

// The debug panel (?debug=1): everything the bus sent and received, newest last, with the state of things always current at the top,
// and a button that copies the whole of it as plain text. It is drawn over the picture, so it can be read in OBS too.
export function mountBusPanel(bus, doc = document) { const box = doc.createElement('div'); box.id = 'busPanel';
  box.style.cssText = 'position:fixed;left:8px;bottom:8px;width:min(720px,calc(100vw - 16px));max-height:46vh;z-index:99999;display:flex;flex-direction:column;background:rgba(8,12,20,.88);color:#dfe8f2;font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;border:1px solid rgba(255,255,255,.18);border-radius:8px;overflow:hidden';
  const top = doc.createElement('div'), list = doc.createElement('pre'), btn = doc.createElement('button'); top.style.cssText = 'padding:6px 8px;border-bottom:1px solid rgba(255,255,255,.15);white-space:pre-wrap;color:#9fe3c1'; list.style.cssText = 'margin:0;padding:6px 8px;overflow:auto;flex:1;white-space:pre-wrap'; btn.textContent = 'Copy log'; btn.style.cssText = 'margin:6px 8px;align-self:flex-start;font:inherit;padding:3px 10px;border-radius:6px;border:1px solid rgba(255,255,255,.3);background:#1d2a3d;color:#fff;cursor:pointer';
  btn.addEventListener('click', async () => { const t = bus.text(); try { await navigator.clipboard.writeText(t); btn.textContent = 'Copied'; } catch { const a = doc.createElement('textarea'); a.value = t; doc.body.appendChild(a); a.select(); try { doc.execCommand('copy'); btn.textContent = 'Copied'; } catch { btn.textContent = 'Could not copy'; } a.remove(); } setTimeout(() => { btn.textContent = 'Copy log'; }, 1500); });
  box.append(top, list, btn); doc.body.appendChild(box); let due = false;
  const draw = () => { due = false; const all = bus.text().split('\n'); top.textContent = all[0].split(' | ').join('\n'); const stick = list.scrollTop + list.clientHeight >= list.scrollHeight - 30; list.textContent = all.slice(1).join('\n'); if (stick) list.scrollTop = list.scrollHeight; };
  bus.onLog = () => { if (!due) { due = true; setTimeout(draw, 120); } }; const tick = setInterval(draw, 1000); tick?.unref?.(); draw(); return box; }
