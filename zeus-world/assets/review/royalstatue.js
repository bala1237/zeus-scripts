// The statues of the Kings and Queens' island (ZW-089): which they are, the base each stands on, and its nameplate.
// Each statue is made to order (assets/PROMPTS.md) in its own colours. There is NO ranking on show (the owner: "we don't have to have
// ranking"): a statue has a title taken from its colour, and the name the owner types (royals.js). The base and the nameplate follow a
// picture the owner sent: a stepped stone base with gold bands, a coloured disc with a gold rim under the figure, and a black plate with
// a gold double border: the title in gold, the name large in white, a line beneath.
//   const s = await royalStatue(loader, STATUES[0], 'Soraya');  scene.add(s.group);  s.setName('New name');
import * as THREE from 'three';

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
