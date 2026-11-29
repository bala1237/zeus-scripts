// Zeya tells the story of the journey (ZW-066): nine recorded lines, one a place, started as the story reaches each place.
// The lines are files in public/zeya/journey/; the words are in docs/NARRATION-DRAFT.md. Once started she tells it lap after lap until stopped.
//   const voice = createVoice({ beats: cine.beats, total: cine.storyLength, volume: () => 0.8, duck: (k) => {}, onChange: () => {} });
//   voice.begin({ silent });   voice.stop();   voice.update(storyAt, inStory) every frame;   voice.telling
// `at` is how many seconds into the place her line starts. Mostly at once; later where a line has to meet a cut:
// at the ford "The Falls of Zeus" should fall as the falls come on screen (16 s in), on the hill "Olympus" as the city does (11 s in).
const LINES = { 'Riverbend': ['01-riverbend', 1.4], 'The Mill': ['02-mill', 1.4], 'The Old Ford': ['03-ford', 9], 'The Shepherds’ Hill': ['04-hill', 2.5], 'First Sight Hill': ['05-first-sight', 5], 'The Fields': ['06-fields', 1.2], 'Olympus': ['07-olympus', 1.4], 'Thalassa': ['08-thalassa', 1.2], 'The High Sanctuary': ['09-sanctuary', 2] };

export function createVoice({ beats, total, volume = () => 0.8, duck = () => {}, onChange = () => {} }) {
  const cues = beats.filter((b) => b.title && LINES[b.title[0]]).map((b) => ({ at: b.t0 + LINES[b.title[0]][1], src: `./zeya/journey/${LINES[b.title[0]][0]}.mp3`, done: false, el: null }));
  let telling = false, silent = false, armed = false, last = 0, now = null, failed = '';
  // the files are fetched when a telling is first asked for, not with the page: most visits never hear her
  const ready = () => { for (const c of cues) if (!c.el) { c.el = new Audio(c.src); c.el.preload = 'auto'; c.el.addEventListener('ended', () => { if (now === c) { now = null; duck(1); } }); } };
  function say(c) { c.done = true; if (silent) return; now?.el.pause(); now = c; c.el.currentTime = 0; c.el.volume = Math.max(0, Math.min(1, volume())); duck(0.3);
    c.el.play().catch((e) => { failed = e.message; now = null; duck(1); onChange(); }); }
  // silent: the story runs here but she is heard somewhere else (in OBS), so that she is not heard twice
  function begin({ silent: s = false } = {}) { ready(); failed = ''; telling = true; silent = s; armed = false; last = 0; for (const c of cues) c.done = false; onChange(); }
  function stop() { if (!telling && !now) return; telling = false; if (now) { now.el.pause(); now = null; } duck(1); onChange(); }
  // t: where the story is, in seconds from its start.
  function update(storyAt, inStory) { if (!telling || !inStory) return; const t = ((storyAt % total) + total) % total;
    if (!armed) { if (t < 5) armed = true; else return; }
    if (t < last - 5) for (const c of cues) c.done = false;   // the lap is over: she tells it again, round and round, until she is stopped (ZW-072)
    last = t; for (const c of cues) if (!c.done && t >= c.at && t < c.at + 2.5) say(c); }
  return { begin, stop, update, level: () => { if (now) now.el.volume = Math.max(0, Math.min(1, volume())); }, get telling() { return telling; }, get silent() { return silent; }, get failed() { return failed; }, cues };
}
