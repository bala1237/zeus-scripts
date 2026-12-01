// The open world (ZW-049): the page. The land is worldland.js; where the ground is and what grows there is worldgen.js;
// the built places are worldplaces.js; the camera's moves, the story and the flights are cinecam.js.
//   ?ui=0 no controls (a browser source)   ?debug=1 figures on screen   ?light=day|dusk|night|dawn|storm   ?place=falls start at a place
//   ?sharp=2 draw at the screen's full sharpness (heavier; the default is 1.25)   ?fps=30 frames a second at most (60 by default; 0 = no cap)
//   ?shot&beat=4&u=0.5   one still of a story shot, part way through      ?shot&place=falls&at=3   one still of a place, 3 s in
//   ?shot&cam=x,y,z,tx,ty,tz&fov=40   one still from a chosen camera
// From outside (a remote, later TikFinity): window.worldGo('falls'), window.worldStory()
import * as THREE from 'three';
import { createLand } from './worldland.js';
import { createTrees } from './worldtrees.js';
import { createPlaces } from './worldplaces.js';
import { createCine } from './cinecam.js';
import { createAir, AIR } from './worldair.js';
import { createAnimals } from './worldanimals.js';
import { createLife } from './worldlife.js';
import { createSound } from './worldsound.js';
import { createVoice } from './worldvoice.js';
import { royals } from './royals.js';
import { LEGENDS } from './royalstatue.js';
import { createIsle } from './royalisle.js';
import { createBus, mountBusPanel } from './studiobus.js';
import { TOUR, LOOKS_CHECKED } from './zeyatour.js';
import { TIMES } from './zeyatimes.js';
import { createPeople } from './worldpeople.js';
import { connectObs } from './obsremote.js';
import { pageQuery, host, onceOnly, sceneReady, studioAddress, sharedBus, BUILD } from './source.js';
import { heightAt, forestAt, riverNear, places, city, river, pathThrough, ROAD_PTS } from './worldgen.js';

const q = pageQuery(), $ = (id) => document.getElementById(id), SHOT = q.has('shot'); if (q.get('ui') === '0' || SHOT) document.body.classList.add('plain');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: SHOT, reversedDepthBuffer: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, Number(q.get('sharp')) || 1.25)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; document.body.prepend(renderer.domElement); renderer.domElement.style.filter = 'saturate(1.16) contrast(1.08)';
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.5, 40000), tickers = [];
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// ---------- light, sky and weather are worldair.js; it is made once the places are known, since the lamps belong to them
const focus = new THREE.Vector3(), light = AIR[q.get('light')] ? q.get('light') : 'day';

const trees = await createTrees({ renderer, scene, tickers }), land = createLand({ scene, tickers, trees }); await land.ready;
const roadPath = pathThrough(ROAD_PTS, 4), camps = [0.2, 0.6, 0.86].map((f) => { const a = roadPath[Math.floor(roadPath.length * f)], b = roadPath[Math.floor(roadPath.length * f) + 1], dx = b[0] - a[0], dz = b[b.length - 1] - a[a.length - 1], n = Math.hypot(dx, dz) || 1; return [a[0] - dz / n * 11, a[a.length - 1] + dx / n * 11]; });
const roadside = [0.42, 0.73].map((f) => { const i = Math.floor(roadPath.length * f), p = roadPath[i], n = roadPath[i + 1], dx = n[0] - p[0], dz = n[2] - p[2], l = Math.hypot(dx, dz) || 1; return [p[0] + dz / l * 8, p[2] - dx / l * 8, Math.atan2(-dz / l, dx / l)]; });
const built = await createPlaces({ scene, heightAt, places, camps, roadside, river: river(), onProgress: (a, b) => { $('load').textContent = `THE WORLD IS WAKING  ${Math.round(100 * a / b)}%`; } });
const cine = createCine({ heightAt, road: roadPath, riverPath: river().map((p) => [p[0], p[3], p[1]]), places });
const rv = river(), air = await createAir({ scene, renderer, tickers, lamps: built.lamps, mistAt: rv.filter((p, i) => i % Math.max(1, Math.floor(rv.length / 70)) === 0).map((p) => [p[0], p[3], p[1]]), start: light }), sun = air.sun, dome = air.dome, aimSun = () => air.follow(camera.position, focus);
const animals = q.get('animals') === '0' ? null : await createAnimals({ scene, heightAt, spots: built.spots, tickers });
const isle = await createIsle({ scene, place: places.island, heightAt }).catch((e) => { console.warn('the Royal Isle could not be built', e); return null; });   /* the Kings and Queens' island: the court of statues (ZW-089) */
const life = q.get('life') === '0' ? null : await createLife({ scene, built, places, heightAt, tickers, camera });
await air.set(light); // again, so that what was made after the light (smoke) takes its colours
// sound: on a page with controls it waits for the Sound button (a browser will not let a page make sound before a click); with ?ui=0, as a
// browser source in OBS, it starts by itself. ?sound=0 never; ?vol=0.5 quieter.
const sound = q.get('sound') === '0' || SHOT ? null : createSound({ heightAt, forestAt, riverNear, places, spots: built.spots, lamps: built.lamps, air, volume: q.has('vol') ? Number(q.get('vol')) || 0 : Number((() => { try { return localStorage.getItem('world-vol'); } catch { return null; } })() ?? 0.8) }); if (sound) air.onStrike = (m) => sound.thunder(m);
const people = q.get('people') === '0' ? null : await createPeople({ scene, heightAt, places, spots: built.spots, road: roadPath, hero: { man: 'char_citizen_man', woman: 'char_citizen_woman', elder: 'char_citizen_elder' }[q.get('hero')] });

// ---------- the director: the story by itself, a place held for as long as wanted, and the flight between
// mode: 'story' | 'flight' | 'place'. The story's clock stops while the director is elsewhere and picks up at the start of the shot it left.
const dir = { mode: 'story', key: null, clock: 0, storyAt: 0, from: null, to: null, sec: 0, then: null, pose: null, title: null };
const showTitle = (t) => { const k = t ? t.join('|') : ''; if (k === dir.title) return; dir.title = k; $('title').classList.toggle('on', !!t); if (t) { $('titleN').textContent = t[0]; $('titleS').textContent = t[1] || ''; } };
function fly(to, then) { dir.from = dir.pose || to; dir.to = to; dir.sec = cine.flightSeconds(dir.from, to); dir.clock = 0; dir.mode = 'flight'; dir.then = then; showTitle(null); }
function go(key) { if (!cine.places[key]) return; voice?.stop(); dir.key = key; fly(cine.place(key, 0), () => { dir.mode = 'place'; dir.clock = 0; }); mark(); }
// the tour's way to a place: as go(), but Zeya is not stopped by it, and it says when the camera has arrived
function tourGo(key, arrived) { if (!cine.places[key]) { arrived(); return; } dir.key = key; if (!dir.pose) dir.pose = cine.place(key, 0); fly(cine.place(key, 0), () => { dir.mode = 'place'; dir.clock = 0; arrived(); }); mark(); }
function backToStory() { if (dir.mode === 'story') return; const b = cine.beats[cine.story(dir.storyAt).beat]; dir.storyAt = b.t0; dir.key = null; fly(cine.story(dir.storyAt), () => { dir.mode = 'story'; }); mark(); }
function mark() { if (document.body.classList.contains('plain')) return; $('story').classList.toggle('on', !dir.key); for (const b of $('places').children) b.classList.toggle('on', b.dataset.k === dir.key); }
for (const [k, p] of Object.entries(cine.places)) { const b = document.createElement('button'); b.textContent = p.name[0]; b.dataset.k = k; b.style.marginRight = '6px'; b.title = p.name[1] || p.name[0]; b.addEventListener('click', () => { go(k); tell({ cmd: 'go', key: k }); }); $('places').append(b); }
$('story').addEventListener('click', () => { voice?.stop(); backToStory(); tell({ cmd: 'story' }); }); addEventListener('keydown', (e) => { const keys = Object.keys(cine.places), n = Number(e.key); if (e.key === '0' || e.key.toLowerCase() === 's') backToStory(); else if (n >= 1 && n <= keys.length) go(keys[n - 1]); else if (e.key.toLowerCase() === 'h' && q.get('ui') !== '0') document.body.classList.toggle('plain'); });
// the light and the weather: day, dusk, night, dawn, storm
function setAir(k) { if (!AIR[k]) return; air.set(k).then(() => { if (document.body.classList.contains('plain')) return; for (const b of $('airs').children) b.classList.toggle('on', b.dataset.k === k); }); }
for (const [k, a] of Object.entries(AIR)) { const b = document.createElement('button'); b.textContent = a.name; b.dataset.k = k; b.style.marginRight = '6px'; b.classList.toggle('on', k === light); b.addEventListener('click', () => { setAir(k); tell({ cmd: 'air', key: k }); }); $('airs').append(b); }
$('bolt').addEventListener('click', () => { air.strike(); tell({ cmd: 'bolt' }); });
/* The Sound button says what is WANTED, here and on the stream, and it is remembered (ZW-090). Before, the picture in OBS switched its
   sound on by itself when it loaded, while the button in the control room began at "Sound off": the two agreed only after a click, so
   the owner heard the world with the button saying off. Now: the control room begins at off unless it was left on; whenever it becomes
   linked to OBS, and whenever the scene is put on the stream, it tells the picture; the picture remembers what it was last told, and
   sounds by itself only if it has never been told anything. */
const soundKept = () => { try { return localStorage.getItem('world-sound'); } catch { return null; } };
let wantSound = q.get('sound') === '1' ? true : soundKept() != null ? soundKept() === '1' : q.get('ui') === '0';
function setSound(want) { if (!sound) return; wantSound = !!want; try { localStorage.setItem('world-sound', wantSound ? '1' : '0'); } catch { /* private window */ } const b = $('sound'); if (b) { b.classList.toggle('on', wantSound); b.textContent = wantSound ? 'Sound on' : 'Sound off'; }
  if (wantSound) Promise.resolve(sound.start()).catch(() => {}); else sound.stop(); }
if ($('sound')) $('sound').addEventListener('click', () => { setSound(!wantSound); tell({ cmd: 'sound', on: wantSound }); });
/* a browser will not let a page make sound before it has been clicked: if sound is wanted and could not start, the first click anywhere starts it */
addEventListener('pointerdown', () => { if (sound && wantSound && !sound.running) Promise.resolve(sound.start()).catch(() => {}); });
let voice = null;   // Zeya's narration, made further down; named here because the volume slider reaches for it
// volume (ZW-065): the slider sets this page's sound and, through the remote, the sound in OBS. It is remembered, here and in OBS.
function setVolume(v) { if (!sound) return; sound.setVolume(v); voice?.level(); try { localStorage.setItem('world-vol', String(sound.volume)); } catch { /* private window */ } const r = $('vol'); if (r) { r.value = String(Math.round(sound.volume * 100)); $('volN').textContent = r.value + '%'; } }
if ($('vol')) { if (sound) setVolume(sound.volume); else $('vol').disabled = true; $('vol').addEventListener('input', () => { setVolume(Number($('vol').value) / 100); tell({ cmd: 'volume', v: sound.volume }); }); }
// ---------- Zeya tells the story (ZW-066). One telling is one lap of the journey from its start, her nine lines falling at the places.
// The page in OBS is where she is heard. A page with controls that is linked to OBS is silent unless "Hear it here too" is ticked (see audible()).
const keepN = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : Number(v) || 0; } catch { return d; } };
let every = q.has('tell') ? Number(q.get('tell')) || 0 : 0, quiet = 0;   // ?tell=1: she starts by herself after that many minutes (for a source nobody is steering); otherwise only when asked
/* The co-host app is the sound desk (ZW-087): with its address set, it plays Zeya's recordings and this page plays none. The bus to it
   is the control room's or the picture's own (live.html) when this page is inside one; opened here when the page stands alone. */
const STUDIO = studioAddress(q), ownBus = !sharedBus() && STUDIO && !SHOT ? createBus({ studio: STUDIO, role: q.get('ui') === '0' ? 'stream' : 'control', build: BUILD }) : null, bus = SHOT ? null : sharedBus() || ownBus;
if (ownBus) { let told = false; ownBus.on((m) => { if (m.type === 'snapshot' && !told) { told = true; ownBus.send({ type: 'scene', epoch: ownBus.epoch, name: 'world', speaks: false }); } }, 'page'); if (q.get('debug') === '1') mountBusPanel(ownBus); }
/* the world's sound is lowered by two hands: the tour, for the whole of a telling, and the app, when it says so. The lower one counts. */
const dips = { tour: 1, app: 1 }, dip = (k, who = 'tour') => { dips[who] = k; sound?.duck(Math.min(dips.tour, dips.app)); };
voice = SHOT ? null : createVoice({ go: tourGo, volume: () => (audible() ? (sound ? sound.volume : 0.8) : 0), duck: dip, onChange: () => markZeya(), bus,
  onHush: () => { quiet = 0; backToStory(); markZeya(); } /* the app stopped her: the picture goes back to the journey, as with "Stop Zeya" */ });
// ---------- the close shots of the tour (ZW-073): as each of her lines begins, the camera cuts to the thing the line is about.
// Where that is comes from `looks` in zeyatour.js, in metres from the place's centre; here it becomes a point in the world.
const farm0 = built.spots.farms.reduce((b, f) => (Math.hypot(f.x + 334, f.z + 78) < Math.hypot(b.x + 334, b.z + 78) ? f : b)), CENTRE = { village: places.village, mill: built.spots.mill, jetty: built.spots.jetty, ford: places.ford, hills: places.hut1, farm: farm0, grove: places.grove, ruins: places.ruins, crest: places.crest, city: { x: 0, z: 0 }, harbour: built.spots.harbour, sanctuary: places.sanctuary };
function lookFor(key, L) { if (!L) return null; if (L.shot != null) return L; const c = CENTRE[L.o || key]; if (!c) return null;
  // the farm's metres are to its front and to its right, as it is built; everywhere else they are the world's x and z
  const pt = (a) => (key === 'farm' && !L.o ? [c.x + Math.sin(c.ry) * a[0] + Math.cos(c.ry) * a[1], c.z + Math.cos(c.ry) * a[0] - Math.sin(c.ry) * a[1]] : [c.x + a[0], c.z + a[1]]);
  const [x, z] = pt(L.at), pair = (v, d) => (Array.isArray(v) ? v : [v ?? d, v ?? d]), [r0, r1] = pair(L.r, 14), [h0, h1] = pair(L.h, 3), sweep = L.sweep ?? 0.5; let from = L.from;
  if (from == null) { let t = L.toward === 'from-city' ? [2 * x, 2 * z] : Array.isArray(L.toward) ? pt(L.toward) : [c.x, c.z]; if (Math.hypot(t[0] - x, t[1] - z) < 0.5) t = [x + 1, z + 0.6]; from = Math.atan2(t[1] - z, t[0] - x) - sweep / 2; }
  return { x, z, min: L.min, o: { r0, r1, h0, h1, th: L.th ?? 1.5, from, sweep, fov: L.fov ?? 40 } }; }
let lookKey = '';
function tourLook() { const at = voice?.telling && voice.at; if (!at || !at.line) { lookKey = ''; return; } const id = at.key + at.line; if (id === lookKey) return; lookKey = id;
  const p = TOUR.find((x) => x.key === at.key), L = LOOKS_CHECKED.includes(at.key) ? lookFor(at.key, p?.looks?.[at.line - 1]) : null, sec = (TIMES[`${at.key}-${String(at.line).padStart(2, '0')}`] || 10) + 1.0;
  dir.key = at.key; dir.clock = 0; if (L) { dir.look = L; dir.lookSec = sec; dir.mode = 'look'; } else if (dir.mode !== 'place') dir.mode = 'place'; }
function markZeya() { tourLook(); const b = $('zeya'); if (!b || !voice) return; b.classList.toggle('on', voice.telling); b.textContent = voice.telling ? 'Stop Zeya' : 'Tell the story'; const n = $('zeyaAt'); if (n) n.textContent = voice.telling && voice.at ? (voice.at.line ? `Zeya: ${voice.at.name}, ${voice.at.line}` : `Zeya: on the way to ${voice.at.name}`) + (voice.why ? ` (${voice.why})` : '') : ''; }
function tellStory() { if (!voice) return; quiet = 0; voice.begin(0); }
function hushZeya() { if (!voice?.telling) return; voice.stop(); quiet = 0; backToStory(); }   // the picture goes back to the journey
function setEvery(min) { every = Math.max(0, Number(min) || 0); quiet = 0; try { localStorage.setItem('world-tell-every', String(every)); } catch { /* private window */ } if ($('every')) $('every').value = String(every); }
const linked = () => !!(host?.connected?.() || obs);
// Heard in one place (ZW-070). A page with controls that is linked to OBS is silent, world and Zeya both, because OBS is playing the same
// thing and the two together echo. "Hear it here too" brings this page's sound back. Not linked, the page is always heard.
let hereToo = (() => { try { return localStorage.getItem('world-here') === '1'; } catch { return false; } })(), wasAudible = null;
function audible() { return hereToo || !linked(); }
tickers.push(() => { const a = audible(); if (a === wasAudible) return; wasAudible = a; sound?.mute(!a); voice?.level(); const n = $('hereNote'); if (n) n.textContent = linked() ? (a ? 'heard here and in OBS' : 'heard in OBS only') : ''; });
if ($('here')) { $('here').checked = hereToo; $('here').addEventListener('change', () => { hereToo = $('here').checked; try { localStorage.setItem('world-here', hereToo ? '1' : '0'); } catch { /* private window */ } }); }
if ($('zeya')) $('zeya').addEventListener('click', () => { if (voice?.telling) { hushZeya(); tell({ cmd: 'hush' }); } else { tellStory(); tell({ cmd: 'tell' }); } });
if ($('every')) { $('every').value = String(every); $('every').addEventListener('change', () => { setEvery($('every').value); tell({ cmd: 'every', min: every }); }); }
window.worldTell = tellStory; window.worldHush = hushZeya;
// the control room has just put this scene on the stream: tell it the sound's state, so that OBS starts as this page is set
addEventListener('zeusShown', () => { tell(royalsOrder()); if (sound) { tell({ cmd: 'volume', v: sound.volume }); tell({ cmd: 'sound', on: wantSound }); } tell({ cmd: 'every', min: every }); });
if (sound) setSound(wantSound);
/* the moment this page becomes linked to OBS, the picture there is told how the sound is set here: it may have been sounding since it loaded */
/* And the standing settings are sent AGAIN every twenty seconds while linked (ZW-092): the statues' names, the sound, the volume. The picture
   in OBS keeps its own copy of them (OBS has its own browser storage) and cannot ask for them: nothing comes back from OBS. So a picture
   that was not there when a name was typed, or that OBS has just loaded afresh, or that was showing another scene at the time, would
   never have learned it. The owner saw his names in the browser and not in OBS for this reason. Sending the same thing again changes nothing. */
if (q.get('ui') !== '0' && !SHOT) { let was = false, since = 0; const settings = () => { tell(royalsOrder(), true); tell(handOrder(), true); if (sound) { tell({ cmd: 'sound', on: wantSound }, true); tell({ cmd: 'volume', v: sound.volume }, true); } };
  setInterval(() => { const l = linked(); since += 1.5; if (l && (!was || since >= 20)) { since = 0; settings(); } was = l; }, 1500); }
window.worldGo = go; window.worldStory = backToStory; window.worldLight = setAir; window.worldSound = setSound;
// ---------- the remote (phase 4). A page without controls (a browser source in OBS) does what it is told: by OBS itself (an event OBS
// hands to every browser source) or by another tab of the same browser. The page with controls is the remote: once connected to OBS on
// this computer, Story and the place buttons steer the world in OBS as well as here.
/* The names on the island's statues (ZW-089): ten places, typed here, kept by the browser, sent to the picture in OBS. The statues are not
   in the world yet; the names are ready for them (window.__world.royals), and assets/review/statues.html shows them on its plaques. */
/* The names go to OBS as ONE PIECE OF TEXT, not as a list (ZW-092). OBS's remote control carries an order as its own kind of data, in which a
   list may hold only objects: a list of plain texts arrives EMPTY. So `list: ['Soraya', 'Aria']` reached the picture as `list: []`, the
   picture had no names, and nothing said why; a stand-in for OBS that passes the order through untouched did not show it. Anything sent
   through OBS must be text, numbers, yes/no, or objects of those: never a list of texts or numbers. */
const royalsOrder = () => ({ cmd: 'royals', names: JSON.stringify(royals.list()) });
function drawRoyals() { const box = $('royalRows'); if (!box) return; const list = royals.list(); if (!box.children.length) list.forEach((_, i) => { const l = document.createElement('label'), inp = document.createElement('input'); l.style.cssText = 'display:flex;align-items:center;gap:6px;font-weight:500'; const t = STATUES[i] ? STATUES[i].title.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : `Statue ${i + 1}`, cap = document.createElement('span'); cap.textContent = t; cap.style.cssText = 'flex:0 0 118px;opacity:.9'; l.append(cap, inp); inp.maxLength = royals.LEN; inp.placeholder = STATUES[i] ? 'her name' : 'not made yet'; inp.autocomplete = 'off'; inp.style.cssText = 'flex:1;min-width:0;font:inherit;padding:6px 8px;border-radius:6px;border:1px solid #3a4660;background:#141a26;color:#fff';
    const keep = () => { const all = [...box.querySelectorAll('input')].map((e) => e.value); if (royals.set(all)) tell(royalsOrder()); drawRoyals(); }; inp.addEventListener('change', keep); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); e.stopPropagation(); /* typing a name must not steer the world (the number keys go to places) */ }); box.append(l); });
  [...box.querySelectorAll('input')].forEach((e, i) => { if (document.activeElement !== e) e.value = list[i]; }); const n = royals.named().length; if ($('royalCount')) $('royalCount').textContent = n ? `(${n} of ${royals.MAX})` : '(none yet)'; }
drawRoyals();
const chan = 'BroadcastChannel' in window ? new BroadcastChannel('zeus-world') : null, obey = (m) => { if (!m || typeof m !== 'object') return; if (m.cmd === 'go') go(m.key); else if (m.cmd === 'story') { voice?.stop(); backToStory(); } else if (m.cmd === 'air') setAir(m.key); else if (m.cmd === 'bolt') air.strike(); else if (m.cmd === 'sound') setSound(!!m.on); else if (m.cmd === 'volume') setVolume(m.v); else if (m.cmd === 'tell') tellStory(); else if (m.cmd === 'hush') hushZeya(); else if (m.cmd === 'every') setEvery(m.min); else if (m.cmd === 'cam') { try { const h = JSON.parse(m.v); if (Array.isArray(h.p) && Array.isArray(h.t)) { hand = { p: h.p.map(Number), t: h.t.map(Number), fov: Number(h.fov) || 40 }; markHand(); } } catch { /* not a camera */ } } else if (m.cmd === 'camfree') { hand = null; markHand(); } else if (m.cmd === 'royals') { let l = m.list; if (typeof m.names === 'string') { try { l = JSON.parse(m.names); } catch { l = null; } } if (Array.isArray(l) && (typeof m.names === 'string' || l.length)) { royals.set(l); drawRoyals(); } } };   /* an order with a bare empty list and no `names` is the damaged form described at royalsOrder: it is not obeyed, or it would wipe the names */
/* A standing setting (the statues' names, sound on or off, the volume) is obeyed by EVERY copy of the world, including one that OBS shows by
   its own address and not inside live.html (ZW-092). Such a copy ignores the control room's orders, so that a film or a flight is not
   played twice (ZW-061); but that left it deaf to the names and to "Sound off" as well, and setting those twice does no harm. */
const fresh = onceOnly(), STANDING = ['royals', 'sound', 'volume', 'cam', 'camfree']; addEventListener('zeusWorld', (e) => { const m = e.detail; if (fresh(m) || (m && STANDING.includes(m.cmd))) obey(m); }); if (chan && q.get('ui') === '0') chan.onmessage = (e) => obey(e.data); sceneReady('world');
let obs = null; const tell = (m, quiet = false) => { if (q.get('ui') === '0' || SHOT) return; chan?.postMessage(m); const via = host || obs; if (via) via.emit('zeusWorld', m).then(() => { if (quiet) return; /* a setting sent again by itself: no need to say so */ $('obsStatus').textContent = m.cmd === 'go' ? `OBS: flying to ${cine.places[m.key].name[0]}` : m.cmd === 'air' ? `OBS: ${AIR[m.key].name.toLowerCase()}` : m.cmd === 'bolt' ? 'OBS: lightning' : m.cmd === 'sound' ? `OBS: sound ${m.on ? 'on' : 'off'}` : m.cmd === 'volume' ? `OBS: volume ${Math.round(m.v * 100)}%` : m.cmd === 'tell' ? 'OBS: Zeya is telling the story' : m.cmd === 'hush' ? 'OBS: Zeya stopped' : m.cmd === 'every' ? (m.min ? `OBS: Zeya tells it every ${m.min} minutes` : 'OBS: Zeya speaks only when asked') : m.cmd === 'royals' ? 'OBS: statue names sent' : m.cmd === 'cam' ? 'OBS: camera stopped, in your hands' : m.cmd === 'camfree' ? 'OBS: camera running again' : 'OBS: back to the story'; }).catch((e) => { $('obsStatus').textContent = 'OBS: ' + e.message; }); };
if (host && !document.body.classList.contains('plain')) { $('obsPass').parentElement.style.display = $('obsConnect').style.display = 'none'; $('obsStatus').textContent = 'OBS is connected from the bar at the top'; }
else if (!document.body.classList.contains('plain')) { const keep = { get: () => { try { return localStorage.getItem('world-obspass'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('world-obspass', v); } catch { /* private window */ } } }; $('obsPass').value = keep.get() || '';
  // if OBS drops the connection (it does whenever its WebSocket settings are applied, or OBS restarts), the page says why and joins again by itself
  let again = 0, tries = 0;
  const connect = async () => { clearTimeout(again); if (obs) return; $('obsStatus').textContent = 'connecting'; try { obs = await connectObs({ password: $('obsPass').value, port: Number(q.get('obsport')) || 4455, onClose: (e) => { obs = null; const why = { 4009: 'OBS refused the password', 4011: 'OBS restarted its WebSocket server', 1001: 'OBS was closed', 1006: 'OBS went away' }[e?.code] || `code ${e?.code ?? '?'}${e?.reason ? ', ' + e.reason : ''}`; $('obsStatus').textContent = `connection to OBS closed (${why}); trying again…`; clearTimeout(again); again = setTimeout(connect, 3000); } }); keep.set($('obsPass').value); const src = await obs.findBrowserSource('world.html').catch(() => null); $('obsStatus').textContent = src ? `connected · source "${src.name}": the buttons steer OBS too` : 'connected, but OBS has no browser source with world.html in its address'; tries = 0; } catch (e) { obs = null; $('obsStatus').textContent = e.message + (tries < 20 && !/password/.test(e.message) ? '; trying again…' : ''); if (tries++ < 20 && !/password/.test(e.message)) again = setTimeout(connect, 3000); } };
  $('obsConnect').addEventListener('click', () => { tries = 0; if (obs) { obs.close(); obs = null; } connect(); }); if (keep.get() != null && q.get('obs') !== '0') connect(); }
// what comes after the present shot, so that the land there can be made ready before the cut
function upcoming() { if (dir.mode === 'flight') return dir.to; if (dir.mode === 'story') { const p = cine.story(dir.storyAt), b = cine.beats[p.beat]; return dir.storyAt - b.t0 > b.sec - 5 ? cine.story(b.t0 + b.sec + 0.01) : null; } return null; }

// ---------- turning a pose into the camera, with the hand-held life added
const V = new THREE.Vector3(), T = new THREE.Vector3(), ahead = new THREE.Vector3();
function apply(pose, t) { const k = pose.shake || 0; camera.position.set(pose.p[0] + k * 0.018 * Math.sin(t * 1.9), pose.p[1] + k * (0.022 * Math.sin(t * 2.6 + 1) + 0.01 * Math.sin(t * 5.3)), pose.p[2] + k * 0.018 * Math.sin(t * 1.5 + 2)); T.set(...pose.t);
  if (camera.fov !== pose.fov) { camera.fov = pose.fov; camera.updateProjectionMatrix(); } camera.up.set(0, 1, 0); camera.lookAt(T);
  // the breath and tremor of a held camera: tiny turns, slow and quicker together, less through a long lens
  const a = k * 0.0045 * (pose.fov / 40); camera.rotateX(a * (Math.sin(t * 1.3) + 0.5 * Math.sin(t * 3.1 + 1))); camera.rotateY(a * (Math.sin(t * 1.1 + 2) + 0.5 * Math.sin(t * 2.7))); camera.rotateZ((pose.roll || 0) + a * 0.5 * Math.sin(t * 0.9));
  /* a shot of one of the island's statues is captioned with her name and her title for as long as it lasts (ZW-092): the name is on her plate too, but a plate is small on a phone */
  if (pose.statue != null && !pose.title && LEGENDS[pose.statue]) { const L = LEGENDS[pose.statue]; pose.title = [L.name.replace(/\B\w+/g, (w) => w.toLowerCase()), L.title]; }
  $('curtain').style.opacity = String(pose.fade || 0); showTitle(pose.title || null);
  // the shadows follow the ground in front of the camera
  camera.getWorldDirection(ahead); const reach = Math.min(130, Math.max(20, V.copy(T).sub(camera.position).length())); focus.copy(camera.position).addScaledVector(ahead, reach); focus.y = heightAt(focus.x, focus.z); }
// ---------- the camera by hand (ZW-102): stop it where it is, then zoom, turn and slide it; let go and the film carries on.
// hand = { p: where the camera is, t: what it looks at, fov }. The page with the controls works it out and sends it to the picture in OBS
// as one piece of text (OBS empties lists of numbers), at most twelve times a second while it is being moved, and again every twenty
// seconds with the other standing settings, so that a picture that missed a move, or the letting go, catches up.
let hand = null, handDue = 0;
const markHand = () => { const b = $('camStop'); if (b) { b.classList.toggle('on', !!hand); b.textContent = hand ? 'Resume camera' : 'Stop camera'; } const n = $('camNote'); if (n) n.textContent = hand ? 'drag to turn · Shift-drag to slide · wheel to zoom' : ''; };
const handOrder = () => (hand ? { cmd: 'cam', v: JSON.stringify({ p: hand.p.map((v) => Math.round(v * 100) / 100), t: hand.t.map((v) => Math.round(v * 100) / 100), fov: hand.fov }) } : { cmd: 'camfree' });
const sendHand = () => { if (handDue) return; handDue = setTimeout(() => { handDue = 0; tell(handOrder(), true); }, 80); };
function stopCam() { if (hand || !dir.pose) return; hand = { p: [camera.position.x, camera.position.y, camera.position.z], t: [...dir.pose.t], fov: dir.pose.fov || 40 }; markHand(); tell(handOrder()); }
function freeCam() { if (!hand) return; hand = null; markHand(); tell(handOrder()); }
/* one move of the held camera. zoom: f below 1 comes closer. turn: radians round what it looks at (a sideways, b up and over). slide: the camera
   and what it looks at move together, as parts of the distance between them (a to the right, b up): a pan in the plain sense. */
function moveCam(kind, a = 0, b = 0) { if (!hand) return; const P = new THREE.Vector3(...hand.p), Tt = new THREE.Vector3(...hand.t), d = P.clone().sub(Tt); let dist = d.length() || 1;
  if (kind === 'zoom') { dist = Math.min(4000, Math.max(1.5, dist * a)); d.setLength(dist); }
  else if (kind === 'turn') { const flat = Math.hypot(d.x, d.z), yaw = Math.atan2(d.z, d.x) + a, el = Math.min(1.45, Math.max(-0.2, Math.atan2(d.y, flat) + b)); d.set(Math.cos(yaw) * Math.cos(el), Math.sin(el), Math.sin(yaw) * Math.cos(el)).multiplyScalar(dist); }
  else if (kind === 'slide') { const right = new THREE.Vector3(-d.z, 0, d.x).normalize(); Tt.addScaledVector(right, a * dist); Tt.y += b * dist; }
  P.copy(Tt).add(d); const floor = Math.max(heightAt(P.x, P.z), 0) + 1; if (P.y < floor) P.y = floor;
  hand = { p: [P.x, P.y, P.z], t: [Tt.x, Tt.y, Tt.z], fov: hand.fov }; sendHand(); }
if (q.get('ui') !== '0' && !SHOT) { const on = (id, f) => $(id) && $(id).addEventListener('click', f);
  on('camStop', () => (hand ? freeCam() : stopCam())); on('camIn', () => { stopCam(); moveCam('zoom', 0.85); }); on('camOut', () => { stopCam(); moveCam('zoom', 1 / 0.85); });
  on('camL', () => { stopCam(); moveCam('slide', -0.08, 0); }); on('camR', () => { stopCam(); moveCam('slide', 0.08, 0); }); on('camU', () => { stopCam(); moveCam('slide', 0, 0.06); }); on('camD', () => { stopCam(); moveCam('slide', 0, -0.06); });
  on('camTL', () => { stopCam(); moveCam('turn', 0.14, 0); }); on('camTR', () => { stopCam(); moveCam('turn', -0.14, 0); });
  /* on the picture itself, once the camera is stopped: drag to turn round what it looks at, Shift-drag (or the right button) to slide, the wheel to zoom */
  const el = renderer.domElement; let drag = null; el.addEventListener('pointerdown', (e) => { if (!hand) return; drag = { x: e.clientX, y: e.clientY, slide: e.shiftKey || e.button === 2 }; el.setPointerCapture?.(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (!drag || !hand) return; const dx = (e.clientX - drag.x) / innerHeight, dy = (e.clientY - drag.y) / innerHeight; drag.x = e.clientX; drag.y = e.clientY; if (drag.slide) moveCam('slide', -dx * 0.9, dy * 0.9); else moveCam('turn', dx * 2.6, dy * 1.6); });
  addEventListener('pointerup', () => { drag = null; }); el.addEventListener('contextmenu', (e) => { if (hand) e.preventDefault(); });
  el.addEventListener('wheel', (e) => { if (!hand) return; e.preventDefault(); moveCam('zoom', Math.exp(Math.sign(e.deltaY) * 0.09)); }, { passive: false }); }
let lastT = 0;
function step(t) { const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
  /* the camera held by hand (ZW-102): the journey, the place's shots and Zeya's tour all stand still where they were, and go on from there when it is let go */
  if (hand) { apply({ p: hand.p, t: hand.t, fov: hand.fov, roll: 0, shake: 0, fade: 0, title: null }, t); people?.update(t, dt, camera.position); sound?.update(camera.position, dt); return; }
  dir.clock += dt;
  if (dir.mode === 'story') { dir.storyAt += dt; dir.pose = cine.story(dir.storyAt); }
  else if (dir.mode === 'place') dir.pose = cine.place(dir.key, dir.clock);
  else if (dir.mode === 'look') dir.pose = (dir.look.shot != null ? cine.placeShot(dir.key, dir.look.shot, dir.clock / dir.lookSec) : cine.look(dir.look, dir.clock / dir.lookSec)) || cine.place(dir.key, dir.clock);
  else { const u = Math.min(1, dir.clock / dir.sec); dir.pose = cine.flight(dir.from, dir.to, u); if (u >= 1) { const f = dir.then; dir.then = null; f && f(); } }
  // Zeya's lines, and her telling the story by herself. This must come after the three-way choice above, never inside it (ZW-067).
  if (voice && every > 0 && !voice.telling && !SHOT) { quiet += dt; if (quiet > every * 60 + (q.get('ui') === '0' ? 20 : 0)) { tellStory(); tell({ cmd: 'tell' }); } }   // a page with controls starts OBS with it, so the two stay together; the picture alone waits 20 s longer, so that it leads only when no such page is open
  apply(dir.pose, t); people?.subject(dir.mode === 'story' ? dir.pose.subject || null : null); people?.update(t, dt, camera.position); sound?.update(camera.position, dt); }
let frameNo = 0;
function frame(t) { for (const f of tickers) f(t); frameNo++; aimSun(); sun.shadow.needsUpdate = true; const nx = upcoming(); land.update(camera.position, false, nx ? { x: nx.p[0], y: nx.p[1], z: nx.p[2] } : null); trees.update(camera.position); animals?.update(camera.position); built.update(camera.position, focus); renderer.render(scene, camera);
  if (q.get('debug') === '1') { const s = land.stats(), i = renderer.info.render; $('dbg').style.display = 'block'; $('dbg').textContent = `${dir.mode}${dir.key ? ' ' + dir.key : ''}  shot ${dir.pose?.beat ?? '-'}  squares ${s.squares}/${s.wanted}  trees ${s.trees} (${s.inFull} full, ${s.inFar} close)  calls ${i.calls}  triangles ${(i.triangles / 1e6).toFixed(2)}M  fps ${fps.toFixed(0)}`; } }
let fps = 0;
window.__world = { royals, isle, air, sound, voice, lookFor, renderer, scene, camera, land, built, cine, dir, people, tickers, heightAt, places, city, go, backToStory };

if (SHOT) { // one still: a story shot, a place, or a chosen camera
  let pose; if (q.get('cam')) { const c = q.get('cam').split(',').map(Number); pose = { p: c.slice(0, 3), t: c.slice(3, 6), fov: Number(q.get('fov')) || 40, roll: 0, shake: 0 }; }
  else if (q.get('place')) pose = cine.place(q.get('place'), Number(q.get('at') || 3)); else { const b = cine.beats[Number(q.get('beat') || 0)]; pose = cine.story(b.t0 + b.sec * Number(q.get('u') ?? 0.5)); }
  pose.fade = 0; if (!q.has('title')) pose.title = null; apply(pose, 3); people?.subject(pose.subject || null); people?.update(3, 0.016, camera.position); animals?.update(camera.position, true); built.update(camera.position, focus); land.update(camera.position, true); const t0 = performance.now(); await new Promise((ok) => { const w = () => (land.settled() || performance.now() - t0 > 240000 ? ok() : setTimeout(w, 200)); w(); });
  aimSun(); for (const f of tickers) f(6); aimSun(); sun.shadow.needsUpdate = true; trees.update(camera.position); renderer.render(scene, camera); sun.shadow.needsUpdate = true; renderer.render(scene, camera); $('load').style.transition = 'none'; $('load').classList.add('gone');
  window.__stats = { ...land.stats(), built: built.triangles, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, seconds: (performance.now() - t0) / 1000 }; window.ready = true; }
else { // the land under the first shot is made ready before the story starts, so that it opens on a finished picture
  dir.pose = cine.story(0); if (q.get('place') && cine.places[q.get('place')]) { dir.key = q.get('place'); dir.mode = 'place'; dir.pose = cine.place(dir.key, 0); } apply(dir.pose, 0); mark();
  const clock = new THREE.Clock(); let warm = 0, started = false, frames = 0, acc = 0, prev = 0;
  // the picture is drawn at most CAP times a second (60 unless ?fps= says otherwise; 0 for no cap): an even 60 looks better than a rate that
  // swings, and what a fast screen would spend above it is left for OBS
  const CAP = q.has('fps') ? Number(q.get('fps')) : 60; let lastFrame = 0;
  renderer.setAnimationLoop(() => { const now = performance.now(); if (CAP > 0 && now - lastFrame < 1000 / CAP - 1.5) return; lastFrame = now; const t = clock.getElapsedTime(); frames++; acc += t - prev; prev = t; if (acc > 0.5) { fps = frames / acc; frames = 0; acc = 0; }
    if (!started) { for (const f of tickers) f(t); land.integrate(1e9); land.update(camera.position); if (warm === 1) { trees.warm(camera.position); warm = 2; } else trees.update(camera.position); aimSun(); sun.shadow.needsUpdate = true; renderer.render(scene, camera); if (warm === 0 && (land.settled() || t > 25)) { warm = 1; return; } if (warm === 2) { warm = 3; return; } if (warm === 3) { started = true; lastT = t; $('load').classList.add('gone'); renderer.compileAsync(scene, camera).catch(() => {}); } return; }
    step(t); frame(t); if (!document.body.classList.contains('plain')) $('status').textContent = dir.mode === 'flight' ? 'flying…' : dir.mode === 'place' ? cine.places[dir.key].name[0] : 'the story'; });
  window.ready = true; }
