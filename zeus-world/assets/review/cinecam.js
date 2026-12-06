// The camera of the open world (ZW-049): a small library of the ways a film camera moves, the newcomer's story told with them,
// and the short flight that carries the picture from one place to another.
//   const cine = createCine({ heightAt, road, riverPath, places });
//   const pose = cine.story(seconds)        -> { p: [x, y, z], t: [x, y, z], fov, roll, shake, title, cut, beat }
//   const pose = cine.place('falls', seconds)   the shots that belong to one place, round and round
//   const pose = cine.flight(fromPose, toPose, u)   u from 0 to 1
// Nothing here draws or knows about three.js: a pose is numbers, so the whole of it can be checked without a picture.
// Every pose is kept above the ground. The page adds the hand-held shake and turns the numbers into a camera.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (k) => k * k * (3 - 2 * k), easeOut = (k) => 1 - (1 - k) ** 3;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

import { falls } from './worldgen.js';
import { COURT, statueInWorld } from './royalcourt.js';

export function createCine({ heightAt, road, riverPath, places }) {
  // a line through the land, measured, so that a point any distance along it can be asked for
  // The road and the river arrive as rows of points joined by straight pieces. A camera flying along straight pieces changes heading at
  // every joint, and one that leans into bends leans in jumps: the eye sees that as jitter (it was, on the fast low flights). So each line
  // is first made into a true curve of fine steps, and a point on it is the average of a short stretch, and its direction is taken
  // across a longer stretch: both then change smoothly however fast the camera goes.
  const measured = (raw) => { const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), pts = [];
    for (let i = 0; i < raw.length - 1; i++) { const a = raw[Math.max(0, i - 1)], b = raw[i], c = raw[i + 1], d = raw[Math.min(raw.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[2] - b[2]) / 2)); for (let k = 0; k < n; k++) pts.push([0, 1, 2].map((q) => cr(a[q], b[q], c[q], d[q], k / n))); } pts.push(raw.at(-1));
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2])); const total = len.at(-1);
    // a point on the line by plain look-up (a search by halves), running on straight past either end
    const lin = (s) => { if (s <= 0) { const a = pts[0], b = pts[1], l = len[1] || 1; return [a[0] + (b[0] - a[0]) * s / l, a[1], a[2] + (b[2] - a[2]) * s / l]; } if (s >= total) { const a = pts.at(-2), b = pts.at(-1), l = total - len.at(-2) || 1, e = s - total; return [b[0] + (b[0] - a[0]) * e / l, b[1], b[2] + (b[2] - a[2]) * e / l]; }
      let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] <= s) lo = m; else hi = m; } return lerp(pts[lo], pts[hi], (s - len[lo]) / (len[hi] - len[lo] || 1)); };
    const soft = (s, w) => { const a = lin(s - w), b = lin(s - w / 2), c = lin(s), d = lin(s + w / 2), e = lin(s + w); return [(a[0] + 2 * b[0] + 2 * c[0] + 2 * d[0] + e[0]) / 8, (a[1] + 2 * b[1] + 2 * c[1] + 2 * d[1] + e[1]) / 8, (a[2] + 2 * b[2] + 2 * c[2] + 2 * d[2] + e[2]) / 8]; };
    // w: how long a stretch is averaged. A walking camera wants a short one; a fast one a long one.
    const at = (s, w = 6) => { const p = soft(s, w), a = soft(s - 12, w), b = soft(s + 12, w), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return { p, d: [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l] }; };
    const nearest = (x, z) => { let best = 0, bd = 1e9; for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - x, pts[i][2] - z); if (d < bd) { bd = d; best = i; } } return len[best]; };
    // how sharply the line bends at s, as a signed number: the turn between the directions a little behind and well ahead
    const bend = (s, w = 14) => { const a = at(s - 14, w).d, b = at(s + 34, w).d; return a[0] * b[2] - a[2] * b[0]; };
    return { at, total, nearest, bend }; };
  const R = measured(road), V = measured(riverPath);
  const up = (p, h) => [p[0], heightAt(p[0], p[2]) + h, p[2]], side = (d) => [-d[2], 0, d[0]];
  // for the fast flights: the height of the ground evened out over a stretch, so that the camera does not drop into every ditch
  const even = (p, d, h, r = 30) => { let sum = 0, n = 0; for (let k = -3; k <= 6; k++) { const w = k === 0 ? 2 : 1; sum += w * Math.max(0, heightAt(p[0] + d[0] * r * k / 6, p[2] + d[2] * r * k / 6)); n += w; } return [p[0], sum / n + h, p[2]]; };
  // never below the ground, and never skimming it closer than `min`
  const clear = (p, min = 1.5) => { const g = Math.max(heightAt(p[0], p[2]), 0) + min; return p[1] < g ? [p[0], g, p[2]] : p; };

  // ---------- the shots. Each takes where it is (a point and the way the land runs there), how far through it is (u, 0 to 1), and its own settings.
  const SHOTS = {
    // DRONE: high and behind, coming down and forward over the land. The opening of a chapter.
    drone: (a, u, o = {}) => { const k = ease(u), back = mix(o.back0 ?? 260, o.back1 ?? 70, k), h = mix(o.h0 ?? 150, o.h1 ?? 48, k), q = add(a.p, a.d, -back), p = [q[0], heightAt(a.p[0], a.p[2]) + h, q[2]], t = up(add(a.p, a.d, o.ahead ?? 160), o.th ?? 6); return { p, t, fov: mix(o.fov0 ?? 42, o.fov1 ?? 36, k), roll: 0, shake: 0.15 }; },
    // ORBIT: a slow circle round a place, looking in.
    orbit: (a, u, o = {}) => { const ang = (o.from ?? 0) + (o.sweep ?? 0.9) * ease(u), r = mix(o.r0 ?? o.r ?? 120, o.r1 ?? o.r ?? 120, u), c = up(a.p, 0), p = [c[0] + Math.cos(ang) * r, c[1] + mix(o.h0 ?? o.h ?? 55, o.h1 ?? o.h ?? 55, ease(u)), c[2] + Math.sin(ang) * r]; return { p, t: [c[0], c[1] + (o.th ?? 8), c[2]], fov: o.fov ?? 34, roll: 0, shake: 0.12 }; },
    // CRANE: starts low, rises, and what lay hidden beyond comes into view. The reveal.
    crane: (a, u, o = {}) => { const k = ease(u), s = side(a.d), base = add(add(a.p, a.d, -(o.back ?? 14) - 10 * k), s, o.side ?? 5), p = up(base, mix(o.h0 ?? 1.4, o.h1 ?? 30, k)), t = up(add(a.p, a.d, mix(o.near ?? 40, o.far ?? 420, k)), mix(2, o.th ?? 14, k)); return { p, t, fov: mix(o.fov0 ?? 40, o.fov1 ?? 32, k), roll: 0, shake: 0.2 }; },
    // TRACK: at walking height along the road, a little to one side, as if carried. Hand-held.
    track: (a, u, o = {}) => { const s0 = a.s + (o.from ?? -10), q = R.at(s0 + (o.dist ?? 22) * u, 3), sd = side(q.d), p = even(add(q.p, sd, o.side ?? 2.2), q.d, o.h ?? 1.7, 8), t = even(add(q.p, q.d, o.ahead ?? 26), q.d, o.th ?? 1.9, 8); return { p, t, fov: o.fov ?? 44, roll: 0, shake: 1 }; },
    // FPV: fast and low along the road, rising and falling with the land and leaning into the bends, like a racing drone.
    fpv: (a, u, o = {}) => { const k = (o.easeIn ?? true) ? mix(u, ease(u), 0.6) : u, s = a.s + (o.from ?? 0) + (o.dist ?? 380) * k, q = R.at(s, 16), q3 = R.at(s + 70, 16), h = mix(o.h0 ?? 9, o.h1 ?? 5, ease(u)) + 2.2 * Math.sin(u * 9.4), p = even(q.p, q.d, h), t = even(q3.p, q3.d, h * 0.55 + 1); return { p, t, fov: o.fov ?? 64, roll: clamp(-R.bend(s, 16) * 1.5, -0.45, 0.45), shake: 0.5 }; },
    // SKIM: the same flight, but along the river, close over the water.
    skim: (a, u, o = {}) => { const s0 = o.s0 ?? V.nearest(a.p[0], a.p[2]), k = mix(u, ease(u), 0.5), s = s0 + (o.from ?? -160) + (o.dist ?? 320) * k, q = V.at(s, 20), q3 = V.at(s + 80, 20), lvl = (x) => V.at(x, 60).p[1], h = mix(o.h0 ?? 3.2, o.h1 ?? 6, u), p = [q.p[0], lvl(s) + h, q.p[2]], t = [q3.p[0], lvl(s + 80) + h * 0.5 + 1 + (o.tilt ?? 0) * u, q3.p[2]]; return { p, t, fov: o.fov ?? 60, roll: clamp(-V.bend(s, 20) * 1.3, -0.4, 0.4), shake: 0.4 }; },
    // TOP: straight down from high above, drifting, the land as a map.
    top: (a, u, o = {}) => { const k = ease(u), c = add(a.p, a.d, mix(-(o.drift ?? 50), o.drift ?? 50, k)), h = mix(o.h0 ?? 190, o.h1 ?? 150, k), g = heightAt(a.p[0], a.p[2]), p = [c[0], g + h, c[2]], t = [c[0] + a.d[0] * 0.5, g, c[2] + a.d[2] * 0.5]; return { p, t, fov: o.fov ?? 30, roll: (o.turn ?? 0.35) * (k - 0.5), shake: 0.05 }; },
    // LONG: from far off through a long lens, hardly moving. The land stacks up and looks immense.
    long: (a, u, o = {}) => { const k = ease(u), from = o.from ?? [a.p[0] - a.d[0] * 700, 0, a.p[2] - a.d[2] * 700], sd = side(a.d), q = add(from, sd, mix(-8, 8, k)), p = [q[0], heightAt(from[0], from[2]) + (o.h ?? 26), q[2]], t = up(a.p, o.th ?? 18); return { p, t, fov: mix(o.fov0 ?? 15, o.fov1 ?? 13, k), roll: 0, shake: 0.35 }; },
    // HAND: standing still at eye level, looking, breathing. A person's view.
    hand: (a, u, o = {}) => { const k = ease(u), sd = side(a.d), p = up(add(add(a.p, a.d, mix(-3, 1.5, k)), sd, o.side ?? -1.2), o.h ?? 1.65), t = o.at ? up(o.at, o.th ?? 10) : up(add(a.p, a.d, 200), o.th ?? 8); return { p, t, fov: o.fov ?? 36, roll: 0, shake: 1.4 }; },
    // RISE: straight up from the ground into the sky, turning. The end of a chapter.
    rise: (a, u, o = {}) => { const k = ease(u), ang = (o.from ?? 0) + (o.sweep ?? 0.7) * k, r = mix(o.r0 ?? 30, o.r1 ?? 150, k), c = up(a.p, 0), p = [c[0] + Math.cos(ang) * r, c[1] + mix(o.h0 ?? 6, o.h1 ?? 210, k), c[2] + Math.sin(ang) * r]; return { p, t: [c[0], c[1] + mix(4, o.th ?? 10, k), c[2]], fov: mix(38, o.fov1 ?? 44, k), roll: 0, shake: 0.1 }; },
  };
  const anchor = (x, z, toward) => { const s = R.nearest(x, z), q = R.at(s); let d = q.d; if (toward) { const l = Math.hypot(toward[0] - x, toward[1] - z) || 1; d = [(toward[0] - x) / l, 0, (toward[1] - z) / l]; } return { p: [x, heightAt(x, z), z], d, s }; };
  const onRoad = (s) => { const q = R.at(s); return { p: q.p, d: q.d, s }; };
  const shoot = (b, u) => { const pose = SHOTS[b.shot](b.a, clamp(u), b.o); pose.p = clear(pose.p, b.min ?? 1.5); return pose; };

  // ---------- the story: a newcomer's road from the village to the city, told in chapters. Each line is one shot.
  // s is how far along the road the shot stands (in metres from the village); the road is about 1.7 km.
  const FW = falls(), fw = (u, v) => [FW.x + FW.fx * u + FW.nx * v, 0, FW.z + FW.fz * u + FW.nz * v], down = Math.atan2(FW.fz, FW.fx);
  const P = places, T = R.total, F = P.falls, fallsA = { p: [F.x + 150, 0, F.z + 150], d: [-0.7, 0, -0.7], s: 0 }, vill = anchor(P.village.x, P.village.z), cityA = { p: [P.city.x, 0, P.city.z], d: [1, 0, 0], s: T };
  const at = (x, z) => ({ p: [x, 0, z], d: [1, 0, 0], s: 0 }); // a place off the road, for a shot that goes round it
  const STORY = [
    { title: ['Riverbend', 'where the road begins'], shot: 'drone', a: vill, sec: 10, o: { back0: 300, back1: 90, h0: 170, h1: 46, ahead: 60 }, fade: true },
    { shot: 'hand', a: onRoad(14), sec: 6, o: { at: [P.village.x, 0, P.village.z], th: 3, fov: 40 }, who: { stand: -6 } },
    { shot: 'track', a: onRoad(60), sec: 7, o: { dist: 9.5, side: -2.4 }, who: { ahead: 7 } },
    { title: ['The Mill', 'on the river behind the village'], shot: 'orbit', a: at(P.millshelf.x, P.millshelf.z - 8), sec: 9, o: { r: 30, h0: 5, h1: 11, from: -2.5, sweep: 1.3, th: 3, fov: 44 }, min: 2.5 },
    { shot: 'fpv', a: onRoad(90), sec: 8, o: { dist: 330, h0: 12, h1: 6 } },
    { title: ['The Old Ford', 'the river comes down from the Falls of Zeus'], shot: 'top', a: anchor(P.ford.x, P.ford.z), sec: 8, o: { h0: 210, h1: 130 }, fade: true },
    { shot: 'skim', a: anchor(P.ford.x, P.ford.z), sec: 8, o: { from: -420, dist: 400 } },
    { shot: 'long', a: fallsA, sec: 7, o: { from: [P.ford.x - 320, 0, P.ford.z + 120], h: 30, th: 60, fov0: 11, fov1: 9.5 } },
    { shot: 'track', a: onRoad(R.nearest(P.ford.x, P.ford.z) + 120), sec: 7, o: { dist: 9.5, side: 2.6, ahead: 40 }, who: { ahead: 7 } },
    { title: ['The Shepherds’ Hill', ''], shot: 'orbit', a: at(P.hut1.x + 10, P.hut1.z + 8), sec: 9, o: { r: 46, h0: 9, h1: 16, from: 0.4, sweep: 1.0, th: 1.5, fov: 44 }, fade: true },
    { title: ['First Sight Hill', ''], shot: 'crane', a: onRoad(R.nearest(P.crest.x, P.crest.z) - 6), sec: 11, o: { h0: 1.3, h1: 34, near: 30, far: 560, th: 16 }, fade: true, who: { stand: 3 } },
    { shot: 'long', a: cityA, sec: 7, o: { from: [P.crest.x, 0, P.crest.z], h: 8, th: 14, fov0: 13, fov1: 10 } },
    { shot: 'fpv', a: onRoad(R.nearest(P.crest.x, P.crest.z) + 30), sec: 9, o: { dist: 470, h0: 16, h1: 5 } },
    { title: ['The Fields', 'farms between the forest and the walls'], shot: 'orbit', a: at(-334, -78), sec: 9, o: { r: 62, h0: 12, h1: 22, from: 2.2, sweep: 1.0, th: 2, fov: 44 }, fade: true },
    { title: ['Olympus', 'the city by the sea'], shot: 'track', a: onRoad(T - 60), sec: 7, o: { dist: 9.5, side: -2.8, ahead: 60, th: 6 }, fade: true, who: { ahead: 8 } },
    { shot: 'orbit', a: cityA, sec: 11, o: { r: 260, h0: 60, h1: 110, from: 2.6, sweep: 1.1, th: 12 } },
    { shot: 'rise', a: cityA, sec: 10, o: { r0: 200, r1: 430, h0: 90, h1: 380, from: 3.6, sweep: 0.8, th: 0 } },    // beyond the city: the harbour town down the coast, and the sanctuary above the falls where the river begins. Then the road again.
    { title: ['Thalassa', 'the harbour town, a day down the coast'], shot: 'orbit', a: at(P.harbour.x, P.harbour.z), sec: 10, o: { r: 150, h0: 30, h1: 60, from: 5.2, sweep: 0.9, th: 3 }, fade: true },
    { title: ['The High Sanctuary', 'above the falls, the house of Zeus'], shot: 'rise', a: at(P.sanctuary.x, P.sanctuary.z), sec: 11, o: { r0: 60, r1: 260, h0: 14, h1: 190, from: 5.9, sweep: 0.6, th: 8 }, min: 10, fade: true },
  ];
  let total = 0; for (const b of STORY) { b.t0 = total; total += b.sec; }
  // the pose of the story at a given second. cut is true on the first frame of a shot; fade is 0 to 1, the black between chapters.
  function story(seconds) { const t = ((seconds % total) + total) % total; let i = STORY.findIndex((b) => t < b.t0 + b.sec); if (i < 0) i = 0; const b = STORY[i], u = (t - b.t0) / b.sec, pose = shoot(b, u), n = STORY[(i + 1) % STORY.length];
    if (b.who) { const walking = b.who.ahead !== undefined, at = walking ? b.a.s + (b.o.from ?? -10) + (b.o.dist ?? 22) * u + b.who.ahead : b.a.s + b.who.stand, w = R.at(at, 3); pose.subject = { x: w.p[0], z: w.p[2], yaw: Math.atan2(w.d[0], w.d[2]), walking, speed: (b.o.dist ?? 22) / b.sec }; }
    pose.beat = i; pose.u = u; pose.title = b.title && t - b.t0 > 1 && t - b.t0 < 6.5 ? b.title : null; pose.fade = Math.max(b.fade ? 1 - clamp((t - b.t0) / 0.7) : 0, n.fade ? clamp((t - b.t0 - b.sec + 0.6) / 0.6) : 0); return pose; }

  // ---------- the places the director can go to. Each has a few shots that play round and round until told otherwise.
  const anc = (p, toward) => anchor(p.x, p.z, toward);
  const PLACE = {
    village: { name: ['Riverbend', 'the village on the river'], shots: [{ shot: 'orbit', a: vill, sec: 12, o: { r: 110, h: 34, sweep: 1.0, th: 3 } }, { shot: 'hand', a: onRoad(20), sec: 8, o: { at: [P.village.x, 0, P.village.z], th: 3 } }, { shot: 'rise', a: vill, sec: 10, o: { r0: 40, r1: 160, h1: 130 } }] },
    ford: { name: ['The Old Ford', ''], shots: [{ shot: 'skim', a: anc(P.ford), sec: 9, o: { from: -300, dist: 320 } }, { shot: 'orbit', a: anc(P.ford), sec: 11, o: { r: 90, h: 26, sweep: 0.9, th: 2 } }, { shot: 'top', a: anc(P.ford), sec: 9, o: {} }] },
    crest: { name: ['First Sight Hill', 'the first sight of the city'], shots: [{ shot: 'crane', a: onRoad(R.nearest(P.crest.x, P.crest.z) - 6), sec: 11, o: { h1: 34, far: 560, th: 16 } }, { shot: 'long', a: cityA, sec: 8, o: { from: [P.crest.x, 0, P.crest.z], h: 8, th: 14, fov0: 13, fov1: 10 } }] },
    /* The falls as rebuilt (ZW-081): seen low across the pool, as in the owner's picture. FW is the falls' own frame from worldgen: the middle of the
       lip, and which way the water goes; `down` is that direction as an angle, so 'from: down' puts the camera straight out in front of the wall. */
    falls: { name: ['The Falls of Zeus', 'where the river leaves the high country'], shots: [{ shot: 'orbit', a: { p: fw(8, 0), d: [1, 0, 0], s: 0 }, sec: 14, o: { r0: 84, r1: 64, h0: 11, h1: 7.5, from: down - 0.42, sweep: 0.75, th: 21, fov: 52 }, min: 2 },
      { shot: 'orbit', a: { p: fw(5, 8), d: [1, 0, 0], s: 0 }, sec: 11, o: { r0: 50, r1: 42, h0: 8, h1: 12, from: down + 1.0, sweep: -0.55, th: 17, fov: 48 }, min: 2 },
      { shot: 'rise', a: { p: fw(40, 0), d: [1, 0, 0], s: 0 }, sec: 12, o: { r0: 50, r1: 290, h0: 9, h1: 130, from: down - 0.15, sweep: 0.5, th: 12 }, min: 2 }] },
    city: { name: ['Olympus', 'the city by the sea'], shots: [{ shot: 'orbit', a: cityA, sec: 14, o: { r: 250, h0: 55, h1: 100, from: 2.4, sweep: 1.2, th: 12 } }, { shot: 'track', a: onRoad(T - 60), sec: 8, o: { dist: 18, side: -2.8, ahead: 60, th: 6 } }, { shot: 'rise', a: cityA, sec: 11, o: { r0: 180, r1: 420, h0: 80, h1: 360, from: 3.6, sweep: 0.8, th: 0 } }] },
    coast: { name: ['The Coast', 'the sea road north'], shots: [{ shot: 'orbit', a: { p: [150, 0, -900], d: [0, 0, 1], s: 0 }, sec: 13, o: { r: 300, h0: 30, h1: 80, from: 3.4, sweep: 0.8, th: 0 } }, { shot: 'long', a: cityA, sec: 9, o: { from: [120, 0, -1400], h: 40, th: 20, fov0: 12, fov1: 10 } }] },
    harbour: { name: ['Thalassa', 'the harbour town'], shots: [{ shot: 'orbit', a: anc(P.harbour), sec: 13, o: { r: 150, h0: 30, h1: 60, from: 5.2, sweep: 1.1, th: 3 } }, { shot: 'rise', a: anc(P.harbour), sec: 10, o: { r0: 70, r1: 220, h0: 12, h1: 150, from: 0.4, sweep: 0.7, th: 2 } }, { shot: 'top', a: anc(P.harbour), sec: 8, o: {} }] },
    sanctuary: { name: ['The High Sanctuary', 'above the falls, the house of Zeus'], shots: [{ shot: 'orbit', a: anc(P.sanctuary), sec: 13, o: { r: 110, h0: 22, h1: 55, from: 5.6, sweep: 1.2, th: 8 }, min: 10 }, { shot: 'rise', a: anc(P.sanctuary), sec: 11, o: { r0: 60, r1: 260, h0: 14, h1: 190, from: 5.9, sweep: 0.6, th: 8 }, min: 10 }] },
    grove: { name: ['The Olive Grove', ''], shots: [{ shot: 'orbit', a: anc(P.grove), sec: 12, o: { r: 95, h: 26, sweep: 1.0, th: 3 } }, { shot: 'top', a: anc(P.grove), sec: 8, o: {} }] },
    ruins: { name: ['The Old Stones', 'an older temple, lost in the forest'], shots: [{ shot: 'orbit', a: anc(P.ruins), sec: 13, o: { r: 25, h0: 7, h1: 13, sweep: 1.3, th: 3, fov: 46 } }, { shot: 'rise', a: anc(P.ruins), sec: 11, o: { r0: 22, r1: 120, h0: 8, h1: 110, sweep: 0.7, th: 2 } }] },
    mill: { name: ['The Mill', 'on the river behind the village'], shots: [{ shot: 'orbit', a: at(P.millshelf.x, P.millshelf.z - 8), sec: 12, o: { r: 30, h0: 5, h1: 11, from: -2.5, sweep: 1.3, th: 3, fov: 44 }, min: 2.5 }, { shot: 'rise', a: at(P.millshelf.x, P.millshelf.z - 8), sec: 10, o: { r0: 34, r1: 140, h0: 8, h1: 90, from: -2.2, sweep: 0.7, th: 2 } }] },
    hills: { name: ['The Shepherds’ Hill', 'a hut, a flock and a dog'], shots: [{ shot: 'orbit', a: { p: [P.hut1.x + 10, 0, P.hut1.z + 8], d: [1, 0, 0], s: 0 }, sec: 13, o: { r: 46, h0: 9, h1: 16, sweep: 1.2, th: 1.5, fov: 44 } }, { shot: 'rise', a: { p: [P.hut1.x + 10, 0, P.hut1.z + 8], d: [1, 0, 0], s: 0 }, sec: 10, o: { r0: 30, r1: 130, h0: 8, h1: 90, sweep: 0.7, th: 2 } }] },
    farm: { name: ['A Farm in the Fields', 'barn, threshing floor and oxen'], shots: [{ shot: 'orbit', a: { p: [-334, 0, -78], d: [1, 0, 0], s: 0 }, sec: 13, o: { r: 62, h0: 12, h1: 22, sweep: 1.2, th: 2, fov: 44 } }, { shot: 'top', a: { p: [-334, 0, -78], d: [1, 0, 0], s: 0 }, sec: 8, o: {} }] },
    /* The Royal Isle (ZW-089): the court of statues faces the city, which is to the west of it (towards smaller x). So 'from: Math.PI' puts the
       camera on the city's side, looking at the court's front. The first shot comes in low over the sea; the second goes round the court. */
    island: { name: ['The Royal Isle', 'the court of the Kings and Queens'], shots: [{ shot: 'orbit', a: { p: [P.island.x, 0, P.island.z], d: [1, 0, 0], s: 0 }, sec: 13, o: { r0: 330, r1: 120, h0: 5, h1: 13, from: Math.PI - 0.5, sweep: 0.5, th: 7, fov: 40 }, min: 2.5 },
      { shot: 'orbit', a: { p: [P.island.x + 6, 0, P.island.z], d: [1, 0, 0], s: 0 }, sec: 16, o: { r0: 46, r1: 34, h0: 9, h1: 6.5, from: Math.PI - 0.42, sweep: 0.84, th: 3, fov: 46 }, min: 2 },   /* the legends now stand in an arc at the back of the court (ZW-101), so the camera can be near: from 62 to 50 m out they were specks. It stays within 24 degrees of straight ahead, because they are pictures and thin out from the side */
      /* then each statue in turn (ZW-091): the camera goes slowly round her front, a third of a circle, and then rests on her nameplate long
         enough to read it twice. Eighteen seconds a statue. The turn keeps to her front so that the camera never passes through a neighbour. */
      ...COURT.spots.flatMap((_, i) => { const s = statueInWorld(P.island, i), a = { p: [s.x, 0, s.z], d: [1, 0, 0], s: 0 }, pY = COURT.plateY[i], fY = COURT.faceY[i];
        /* A picture standing in the world (ZW-097): three shots, as the owner asked ("zoom and top and bottom close to the statute"). The camera comes in on
           the whole of her; then close on the top, her face; then close on the bottom, her nameplate. It drifts a few degrees and never goes round. */
        if (COURT.flat.includes(i)) return [
          { shot: 'orbit', a, sec: 8, o: { r0: s.tall * 2.5, r1: s.tall * 1.55, h0: s.tall * 0.5, h1: s.tall * 0.52, from: s.front - 0.12, sweep: 0.24, th: s.tall * 0.47, fov: 38 }, min: 1.5, statue: i },
          { shot: 'orbit', a, sec: 7, o: { r0: s.tall * 0.95, r1: s.tall * 0.7, h0: fY + 0.1, h1: fY + 0.15, from: s.front + 0.08, sweep: -0.16, th: fY - 0.25, fov: 30 }, min: 1, statue: i },
          { shot: 'orbit', a, sec: 7, o: { r0: s.wide * 1.9, r1: s.wide * 1.5, h0: pY + 0.5, h1: pY + 0.2, from: s.front - 0.08, sweep: 0.16, th: pY, fov: 30 }, min: 1, statue: i, name: true }];
        /* A 3D model gets a tour in the round (ZW-103; the owner: "lets do a proper 3d tour now one by one since we build 3d"). 36 seconds a statue:
           1. the camera comes in low towards her front and rises as it comes (7 s);
           2. it goes ALL the way round her, once, climbing a little, and arrives back at her front (16 s). 9 m out: her neighbours stand 14 m away
              and are about 4.5 m wide, so it passes 3 m clear of them, and the cypress ring is far behind;
           3. close on her face, drifting across it (7 s);  4. down to her nameplate, and rest there long enough to read it (6 s). */
        return [
          { shot: 'orbit', a, sec: 7, o: { r0: s.tall * 3.2, r1: s.tall * 1.7, h0: s.tall * 0.22, h1: s.tall * 0.5, from: s.front - 0.4, sweep: 0.4, th: s.tall * 0.47, fov: 40 }, min: 1.2, statue: i },
          { shot: 'orbit', a, sec: 16, o: { r0: s.tall * 1.7, r1: s.tall * 1.5, h0: s.tall * 0.5, h1: s.tall * 0.64, from: s.front, sweep: Math.PI * 2, th: s.tall * 0.47, fov: 40 }, min: 1.5, statue: i },
          { shot: 'orbit', a, sec: 7, o: { r0: s.tall * 0.95, r1: s.tall * 0.7, h0: fY + 0.1, h1: fY + 0.15, from: s.front + 0.35, sweep: -0.7, th: fY - 0.25, fov: 30 }, min: 1, statue: i },
          { shot: 'orbit', a, sec: 6, o: { r0: s.wide * 1.9, r1: s.wide * 1.5, h0: pY + 0.5, h1: pY + 0.2, from: s.front - 0.1, sweep: 0.2, th: pY, fov: 30 }, min: 1, statue: i, name: true }]; }),
      { shot: 'rise', a: { p: [P.island.x, 0, P.island.z], d: [1, 0, 0], s: 0 }, sec: 12, o: { r0: 70, r1: 300, h0: 12, h1: 150, from: Math.PI - 0.2, sweep: 0.6, th: 6 }, min: 2 }] },
    mountains: { name: ['The High Country', 'beyond the falls, the mountains'], shots: [{ shot: 'orbit', a: { p: [-5200, 0, 600], d: [1, 0, 0], s: 0 }, sec: 14, o: { r: 900, h0: 420, h1: 520, from: 0.3, sweep: 0.7, th: 200, fov: 40 }, min: 30 }, { shot: 'long', a: { p: [-6400, 0, 0], d: [1, 0, 0], s: 0 }, sec: 9, o: { from: [-3600, 0, 500], h: 60, th: 500, fov0: 16, fov1: 13 } }] },
  };
  function place(key, seconds) { const pl = PLACE[key]; if (!pl) return null; const all = pl.shots.reduce((s, b) => s + b.sec, 0), t = ((seconds % all) + all) % all; let acc = 0, b = pl.shots[0]; for (const x of pl.shots) { if (t < acc + x.sec) { b = x; break; } acc += x.sec; }
    const pose = shoot(b, (t - acc) / b.sec); pose.title = seconds > 0.6 && seconds < 6.5 ? pl.name : null; pose.fade = 0; pose.beat = pl.shots.indexOf(b); if (b.statue != null) pose.statue = b.statue; /* which statue this shot is of, so that the page can caption it with her name (ZW-092) */ return pose; }

  // ---------- the close shot (ZW-073): the camera on one thing while Zeya talks about it. An orbit close in: a slow arc, a push in
  // (r0 to r1) or a rise (h0 to h1), whichever the settings give. s = { x, z, o: orbit's settings, min: nearest to the ground }
  function look(s, u) { const pose = SHOTS.orbit({ p: [s.x, heightAt(s.x, s.z), s.z], d: [1, 0, 0], s: 0 }, clamp(u), s.o); pose.p = clear(pose.p, s.min ?? 0.9); pose.shake = s.shake ?? 0.45; pose.fade = 0; pose.title = null; pose.beat = -1; return pose; }
  // one of a place's own shots, by its number, played once through
  function placeShot(key, n, u) { const pl = PLACE[key]; if (!pl) return null; const b = pl.shots[((n % pl.shots.length) + pl.shots.length) % pl.shots.length], pose = shoot(b, clamp(u)); pose.fade = 0; pose.title = null; pose.beat = n; return pose; }

  // ---------- the flight between two views: lift, cross the land at height so that its distance is felt, lean into the turn, and come down.
  function flight(a, b, u) { const k = ease(u), d = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]), lift = clamp(d * 0.16, 30, 420), arc = Math.sin(Math.PI * k), p = lerp(a.p, b.p, k); p[1] += lift * arc;
    // look where the flight is going while it is under way, and settle on the new view at the end
    const k2 = ease(clamp(u + 0.08)), q = lerp(a.p, b.p, k2), ahead = [q[0] + (b.p[0] - a.p[0]) * 0.12, q[1] + lift * Math.sin(Math.PI * k2) - lift * 0.5 - 20, q[2] + (b.p[2] - a.p[2]) * 0.12], w = ease(clamp((u - 0.55) / 0.45)), w0 = 1 - ease(clamp(u / 0.3));
    const t = lerp(lerp(ahead, a.t, w0), b.t, w), cross = (a.t[0] - a.p[0]) * (b.p[2] - a.p[2]) - (a.t[2] - a.p[2]) * (b.p[0] - a.p[0]);
    return { p: clear(p, 8), t, fov: mix(mix(a.fov, b.fov, k), 58, arc * 0.8), roll: Math.sign(cross || 1) * 0.3 * Math.sin(Math.PI * clamp(u * 1.25)) * clamp(d / 600), shake: 0.3, fade: 0, title: null }; }
  const flightSeconds = (a, b) => clamp(4.5 + Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]) / 900, 5, 8.5);
  return { story, place, look, placeShot, flight, flightSeconds, storyLength: total, beats: STORY, places: PLACE, SHOTS, road: R, river: V };
}
