// The statues of the Kings and Queens' island (ZW-089): which they are, the base each stands on, and its nameplate.
// Each statue is made to order (assets/PROMPTS.md) in its own colours. There is NO ranking on show (the owner: "we don't have to have
// ranking"): a statue has a title taken from its colour, and the name the owner types (royals.js). The base and the nameplate follow a
// picture the owner sent: a stepped stone base with gold bands, a coloured disc with a gold rim under the figure, and a black plate with
// a gold double border: the title in gold, the name large in white, a line beneath.
//   const s = await royalStatue(loader, STATUES[0], 'Soraya');  scene.add(s.group);  s.setName('New name');
import * as THREE from 'three';
import { legendCard } from './legendcard.js';

// in the order of the names in the control room's "Statue names". colour: the disc under the figure and the tint of her title
export const STATUES = [
  { key: 'crimson', model: 'royal_crimson', title: 'CRIMSON EMPRESS', colour: 0x8f1f2b },
  { key: 'amethyst', model: 'royal_amethyst', title: 'AMETHYST QUEEN', colour: 0x4b2a86 },
  { key: 'emerald', model: 'royal_emerald', title: 'EMERALD QUEEN', colour: 0x17694a },
  { key: 'sapphire', model: 'royal_sapphire', title: 'SAPPHIRE QUEEN', colour: 0x16307a },
  { key: 'rose', model: 'royal_rose', title: 'ROSE QUEEN', colour: 0x9c4a5a },
];
export const SUBLINE = 'ROYAL SUPPORTER · ZEUS WORLD';
const FONT = 'Cinzel, "Trajan Pro", Georgia, serif', GOLD = '#e7c873';
// the plate, drawn as a picture so that any name can be put on it the moment it is given. An empty name leaves the middle line bare.
export function nameplate(title, name, sub = SUBLINE) { const c = document.createElement('canvas'); c.width = 1024; c.height = 400; const x = c.getContext('2d');
  const draw = (n) => { x.fillStyle = '#0b0d14'; x.fillRect(0, 0, 1024, 400); x.strokeStyle = GOLD; x.lineWidth = 7; x.strokeRect(20, 20, 984, 360); x.lineWidth = 2.5; x.strokeRect(36, 36, 952, 328);
    x.fillStyle = GOLD; for (const [px, py] of [[58, 96], [966, 96]]) { x.beginPath(); x.moveTo(px, py - 15); x.lineTo(px + 9, py); x.lineTo(px, py + 15); x.lineTo(px - 9, py); x.fill(); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 44px ${FONT}`; x.fillStyle = GOLD; x.fillText(title, 512, 96);
    let size = 112; x.font = `700 ${size}px ${FONT}`; while (x.measureText(n).width > 880 && size > 44) { size -= 4; x.font = `700 ${size}px ${FONT}`; } x.fillStyle = '#ffffff'; x.fillText(n, 512, 204);
    x.fillStyle = GOLD; x.fillRect(332, 272, 360, 2); x.font = `600 36px ${FONT}`; x.fillStyle = '#e9e2cf'; x.fillText(sub, 512, 318); };
  draw(name); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { tex, set(n) { draw(n); tex.needsUpdate = true; } }; }
// cut stone: courses of pale blocks with fine joints, drawn once. Plain white stone vanished against a pale court.
const blocks = (() => { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let row = 0; row < 8; row++) { let px = row % 2 ? -40 : 0; while (px < 512) { const w = 90 + r() * 70, v = 205 + r() * 26; x.fillStyle = `rgb(${v},${v - 9},${v - 30})`; x.fillRect(px, row * 64, w, 64); x.strokeStyle = 'rgba(120,104,78,.55)'; x.lineWidth = 2; x.strokeRect(px + 1, row * 64 + 1, w - 2, 62); px += w; } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1); t.anisotropy = 8; return t; })();
const stone = new THREE.MeshStandardMaterial({ color: 0xffffff, map: blocks, roughness: 0.7, metalness: 0 }), gold = new THREE.MeshStandardMaterial({ color: 0xd9ad4a, roughness: 0.28, metalness: 1 });
// the base for a figure whose foot is `w` wide and `d` deep. Returns the group and how high the figure's feet stand.
export function royalBase(w, d, colour, plateTex) { const g = new THREE.Group(), r = Math.max(w, d) * 0.5 * 1.1, W = r * 2.25, D = r * 2.25, add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  let y = 0; const tier = (k, h, mat) => { add(new THREE.BoxGeometry(W * k, h, D * k), mat, 0, y + h / 2, 0); y += h; };
  tier(1.16, 0.34, stone); tier(1.06, 0.3, stone); tier(1.09, 0.08, gold); const bodyY = y, bodyH = Math.max(1.5, W * 0.36); tier(0.94, bodyH, stone); tier(1.1, 0.1, gold); tier(1.06, 0.26, stone);
  add(new THREE.CylinderGeometry(r, r * 1.06, 0.3, 48), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.55, metalness: 0.1 }), 0, y + 0.15, 0); const rim = add(new THREE.TorusGeometry(r, 0.07, 12, 64), gold, 0, y + 0.3, 0); rim.rotation.x = Math.PI / 2; y += 0.3;
  /* the plate on the front, with a gold scroll at each end */
  const pw = W * 0.94 * 0.86, ph = pw * 400 / 1024, pz = D * 0.94 / 2 + 0.05, py = bodyY + bodyH / 2; add(new THREE.BoxGeometry(pw + 0.16, ph + 0.16, 0.08), gold, 0, py, pz - 0.03);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45, metalness: 0.2 })); plate.position.set(0, py, pz + 0.02); g.add(plate);
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.11, 0.11, ph + 0.3, 16), gold, sx * (pw / 2 + 0.16), py, pz);
  return { group: g, top: y, width: W * 1.16 }; }
// one whole statue: the base, the figure on it, the plate with her name
export async function royalStatue(loader, def, name = '') { const gltf = await loader.loadAsync(`./models/${def.model}.glb`), fig = gltf.scene; fig.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  const b = new THREE.Box3().setFromObject(fig), plate = nameplate(def.title, name), base = royalBase(b.max.x - b.min.x, b.max.z - b.min.z, def.colour, plate.tex); fig.position.set(-(b.min.x + b.max.x) / 2, base.top - b.min.y, -(b.min.z + b.max.z) / 2); base.group.add(fig);
  return { group: base.group, def, width: base.width, height: base.top + (b.max.y - b.min.y), setName: (n) => plate.set(n) }; }

// ---------- a statue of a legend (ZW-094): made from the owner's own picture of the person, base and all, so it has no base of ours.
// The lettering the 3D service makes is blurred and misspelt in the small lines, so the plate on the round base is laid over with real
// lettering, on a band curved to the base. plate: where that band is on the model, measured from stills (radius, half its angle, bottom and top).
/* How a legend's 3D model is shaded (ZW-099). The 3D maker hands back paint with the light taken out of it: flat, pale colour. Under this world's
   sun and bright sky that reads as a pale face with no modelling, and the nose most of all has nothing to shape it. The pictures the owner
   approved are studio pictures: a key light from the front and above on one side, deep colour, real shadow. So each legend carries that light
   with her, in her own material, whatever the hour:
     shade: how dark the side turned away from her key light goes (0 none, 1 black);  gamma: above 1 deepens the middle tones (contrast);
     sat: above 1 makes colour richer;  env: how much of the sky's fill light she takes (1 all of it: flat). */
export const LOOK = { shade: 0.35, gamma: 1.15, sat: 1.08, env: 0.5 };   /* gentler since the owner's own models came in (5 Dec): their paint already carries more depth, and at 0.5 / 1.3 / 1.15 skin went too dark and orange */
const KEY = new THREE.Vector3(-0.55, 0.5, 0.67).normalize();   /* her key light, in her own directions: from her front, above, towards her right hand */
/* The legends are the owner's OWN 3D models (5 Dec 2026): he made each at the 3D service from his own picture, in one style (throne, lion,
   LEVEL 50 shield, a plate with her name, HALL OF LEGENDS, ZEUS WORLD and a line of words, a lightning medallion and a Greek key band), and
   brought them in from his computer. They replace both this session's models, whose faces he turned down, and the pictures-in-relief that
   stood in for them (legendcard.js, still here: an entry with `card: '<file>'` instead of `model` is built that way).
   name and title are what the caption on screen says. `plate` (see legendStatue) lays sharp lettering over a model's own plate: none needs it. */
export const LEGENDS = [
  { key: 'andie', model: 'royal_andie', name: 'ANDIE', title: 'HALL OF LEGENDS' },
  { key: 'bonnie', model: 'royal_bonnie', name: 'BONNIE', title: 'HALL OF LEGENDS' },
  { key: 'sensational', model: 'royal_sensational', name: 'SENSATIONAL', title: 'HALL OF LEGENDS' },
  { key: 'peace', model: 'royal_peace', name: 'PEACE OF MIND', title: 'HALL OF LEGENDS' },
  { key: 'edith', model: 'royal_edith', name: 'EDITH', title: 'HALL OF LEGENDS' },
  { key: 'wanda', model: 'royal_wanda', name: 'WANDA', title: 'HALL OF LEGENDS' },
];
export async function legendStatue(loader, def, look = LOOK) { if (def.card) { const C = await legendCard(`./models/${def.card}`, { tall: 6 }); return { group: C.group, def, width: C.width, height: C.height, flat: true }; }
  const gltf = await loader.loadAsync(`./models/${def.model}.glb`), fig = gltf.scene, g = new THREE.Group(), L = { ...LOOK, ...look };
  /* her own key light and contrast (see LOOK). The key's direction is kept in the camera's space, where the shader has its normals, and set afresh before every draw. */
  const keyView = { value: new THREE.Vector3(0, 0, 1) }, rot = new THREE.Matrix3(), nm = new THREE.Matrix4();
  fig.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; m.envMapIntensity = L.env;
    o.onBeforeRender = (r, sc, cam) => { nm.multiplyMatrices(cam.matrixWorldInverse, g.matrixWorld); rot.setFromMatrix4(nm); keyView.value.copy(KEY).applyMatrix3(rot).normalize(); };
    m.onBeforeCompile = (sh) => { sh.uniforms.lgKey = keyView; sh.uniforms.lgLook = { value: new THREE.Vector3(L.shade, L.gamma, L.sat) };
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 lgKey; uniform vec3 lgLook;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 c = pow(diffuseColor.rgb, vec3(lgLook.y)); float l = dot(c, vec3(0.299, 0.587, 0.114)); c = max(mix(vec3(l), c, lgLook.z), 0.0);
          c *= mix(1.0 - lgLook.x, 1.06, smoothstep(-0.3, 0.7, dot(normal, lgKey))); diffuseColor.rgb = c; }`); };
    m.customProgramCacheKey = () => 'legend-look'; m.needsUpdate = true; });
  g.add(fig);
  if (def.plate) { /* sharp lettering laid over the model's own plate, for a model whose text came out smeared */
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const x = c.getContext('2d'), grd = x.createLinearGradient(0, 0, 0, 512); grd.addColorStop(0, '#1a1410'); grd.addColorStop(0.5, '#0d0b0a'); grd.addColorStop(1, '#17110c'); x.fillStyle = grd; x.fillRect(0, 0, 2048, 512);
  x.strokeStyle = '#e2b860'; x.lineWidth = 9; x.strokeRect(26, 24, 1996, 464); x.lineWidth = 3; x.strokeRect(46, 44, 1956, 424); x.textAlign = 'center'; x.textBaseline = 'middle';
  const gold = x.createLinearGradient(0, 80, 0, 260); gold.addColorStop(0, '#fff0b8'); gold.addColorStop(0.5, '#e9b84c'); gold.addColorStop(1, '#b07a1e'); x.fillStyle = gold; let px = 190; x.font = `700 ${px}px ${FONT}`; while (px > 90 && x.measureText(def.name).width > 1380) { px -= 6; x.font = `700 ${px}px ${FONT}`; }   /* a long name is set smaller so that it and its laurels stay on the plate */
  const low = def.line ? 0 : 36; /* with no line of words under it, the name and the title sit lower, in the middle of the plate */ x.fillText(def.name, 1024, 160 + low);
  /* a sprig of laurel either side of the name */
  for (const sx of [-1, 1]) { const w = x.measureText(def.name).width, cx = 1024 + sx * (w / 2 + 120); x.save(); x.translate(cx, 165 + low); x.scale(sx, 1); x.strokeStyle = '#e2b860'; x.fillStyle = '#e2b860'; x.lineWidth = 5; x.beginPath(); x.arc(40, 0, 78, Math.PI * 0.62, Math.PI * 1.38); x.stroke(); for (let i = 0; i < 7; i++) { const a = Math.PI * (0.66 + 0.11 * i), px = 40 + Math.cos(a) * 78, py = Math.sin(a) * 78; x.save(); x.translate(px, py); x.rotate(a + 0.9); x.beginPath(); x.ellipse(-14, 0, 26, 9, 0, 0, 6.3); x.fill(); x.restore(); } x.restore(); }
  x.fillStyle = '#e9d6a0'; x.font = `600 62px ${FONT}`; const sp = def.title.split('').join('  '); x.fillText(sp, 1024, 300 + low * 1.6);
  if (def.line) { x.fillStyle = '#e2b860'; x.fillRect(724, 352, 600, 3); x.font = `italic 600 64px Georgia, serif`; x.fillStyle = '#f0c96a'; x.fillText(def.line, 1024, 412); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const p = { ...def.plate };
  /* how far out the band must stand: with no r given, just clear of the model's own plate, which is measured from the model (the furthest point of it within the band's height and width). Andie's was found by trial; the others' are measured (ZW-096) */
  if (!p.r) { fig.updateMatrixWorld(true); const v = new THREE.Vector3(); let far = 0; fig.traverse((o) => { if (!o.isMesh) return; const at = o.geometry.attributes.position; for (let i = 0; i < at.count; i++) { v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld); if (v.y < p.y0 || v.y > p.y1 || v.z <= 0 || Math.abs(Math.atan2(v.x, v.z)) > p.half) continue; const d = Math.hypot(v.x, v.z); if (d > far) far = d; } }); p.r = far + 0.03; }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, p.y1 - p.y0, 48, 1, true, -p.half, p.half * 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.25 })); band.position.y = (p.y0 + p.y1) / 2; g.add(band); }
  const b = new THREE.Box3().setFromObject(fig); return { group: g, def, width: b.max.x - b.min.x, height: b.max.y }; }

