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

export function createVoice({ go, volume = () => 0.8, duck = () => {}, onChange = () => {} }) {
  const el = new Audio(); el.preload = 'auto'; let telling = false, i = 0, run = 0, wait = 0, failed = '', at = null;
  const BREATH = 0.9;   // seconds of quiet between two lines: a pause, not a silence
  const level = () => { el.volume = Math.max(0, Math.min(1, volume())); };
  // say one recording, then call next. `mine` is the telling this belongs to: a telling that has been stopped says nothing more.
  function say(file, next) { const mine = run, done = () => { if (mine !== run) return; clearTimeout(wait); el.onended = el.onerror = null; wait = setTimeout(() => { if (mine === run) next(); }, BREATH * 1000); };
    const fallback = () => { el.onended = el.onerror = null; clearTimeout(wait); wait = setTimeout(done, (TIMES[file] || 6) * 1000); };
    el.onended = done; el.onerror = fallback; el.src = `./zeya/tour/${file}.mp3`; level();
    clearTimeout(wait); wait = setTimeout(done, ((TIMES[file] || 12) + 4) * 1000);   // if 'ended' never comes
    el.play().catch((e) => { failed = e.message; if (mine === run) fallback(); onChange(); }); }
  function lines(p, n) { if (n >= p.lines.length) { leave(p); return; } at = { key: p.key, name: p.name, line: n + 1 }; onChange(); say(`${p.key}-${String(n + 1).padStart(2, '0')}`, () => lines(p, n + 1)); }
  // off to the next place, saying how to take part on the way; its lines begin when both the flight and the passage are over
  function leave(p) { i = (i + 1) % TOUR.length; const nx = TOUR[i], mine = run; let here = false, said = false; const both = () => { if (mine === run && here && said) lines(nx, 0); };
    at = { key: nx.key, name: nx.name, line: 0 }; onChange(); go(nx.key, () => { here = true; both(); }); say(`${p.key}-join`, () => { said = true; both(); }); }
  function begin(from = 0) { stop(true); telling = true; failed = ''; run++; duck(0.35);   // the world's sound stays under her for the whole telling: lifting it between lines would pump
    i = ((from % TOUR.length) + TOUR.length) % TOUR.length; const p = TOUR[i]; at = { key: p.key, name: p.name, line: 0 }; onChange(); go(p.key, () => {}); lines(p, 0); }   // the first place: she starts at once, over the flight in, so that pressing the button is answered by her voice
  function stop(quiet = false) { if (!telling) return; telling = false; run++; clearTimeout(wait); el.onended = el.onerror = null; el.pause(); duck(1); at = null; if (!quiet) onChange(); }
  return { begin, stop, level, update() {}, get telling() { return telling; }, get failed() { return failed; }, get at() { return at; }, el, places: TOUR.map((p) => p.key) };
}
