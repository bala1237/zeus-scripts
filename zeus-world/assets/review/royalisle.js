// The Royal Isle (ZW-089): the Kings and Queens' island. The land is in worldgen.js (a level top, a beach all round, in the sea east of
// the city). Here is what stands on it: the court of statues, facing the city, with cypress behind and two great houses as the first of
// the palaces. The statues carry the names the owner types (royals.js) and change the moment a name does.
//   const isle = await createIsle({ scene, place: places.island, heightAt });   isle.statues -> [{ def, group, setName }]
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { STATUES, royalStatue, LEGENDS, legendStatue } from './royalstatue.js';
import { royals } from './royals.js';
import { COURT } from './royalcourt.js';

export async function createIsle({ scene, place, heightAt }) { const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); const y = heightAt(place.x, place.z), g = new THREE.Group();
  /* the court's own directions: +z is its front, which is turned to face the city in the west; +x is to its right as you face it from the city */
  g.position.set(place.x, y, place.z); g.rotation.y = COURT.turn; scene.add(g);
  const shadow = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); return o; };
  // the paving: a round court of pale stone with a darker border and a gold line, a wide way leading to its front
  const pave = (geo, color, h) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0 })); m.rotation.x = -Math.PI / 2; m.position.y = h; m.receiveShadow = true; g.add(m); return m; };
  pave(new THREE.CircleGeometry(47, 72), 0x9c8e74, 0.05); pave(new THREE.CircleGeometry(44, 72), 0xd9cfb9, 0.08); const line = pave(new THREE.RingGeometry(40.6, 41.2, 72), 0xc9a44a, 0.1); line.material.metalness = 0.9; line.material.roughness = 0.35;
  const way = pave(new THREE.PlaneGeometry(14, 62), 0xd9cfb9, 0.07); way.position.z = 72;
  // the five, the empress in the middle and furthest back, the others either side of her, turned a little inwards
  const SPOTS = COURT.spots, names = royals.list(), statues = [];   /* where each stands is in royalcourt.js, which the camera reads too */
  await Promise.all(STATUES.map(async (def, i) => { const s = await royalStatue(loader, def, names[i]); s.group.position.set(SPOTS[i][0], 0.08, SPOTS[i][1]); s.group.rotation.y = SPOTS[i][2]; g.add(s.group); statues[i] = s; }));
  royals.on((list) => statues.forEach((s, i) => s && s.setName && s.setName(list[i])));
  /* the legends (ZW-094): statues made from a picture of the person, on their own bases, standing after the five in the court's list of places */
  await Promise.all(LEGENDS.map(async (def, k) => { const i = STATUES.length + k, s = await legendStatue(loader, def).catch((e) => { console.warn('a legend could not be built', def.key, e); return null; }); if (!s || !SPOTS[i]) return; s.group.position.set(SPOTS[i][0], 0.08, SPOTS[i][1]); s.group.rotation.y = SPOTS[i][2]; g.add(s.group); statues[i] = s; }));
  // behind the court: a half ring of cypress, and two great houses, the first of the palaces (stand-ins from the catalogue until the palaces are designed)
  const [cypress, villa, tholos] = await Promise.all(['nature_cypress_t1', 'home_grand-villa_t4', 'civic_tholos'].map((n) => loader.loadAsync(`./models/${n}.glb`).then((m) => m.scene).catch(() => null)));
  if (cypress) for (let i = 0; i < 17; i++) { const a = Math.PI * (0.02 + 0.96 * i / 16), t = shadow(cypress.clone(true)); t.position.set(Math.cos(a) * 52, 0, -Math.sin(a) * 52 + 6); t.scale.setScalar(2.2 + (i % 3) * 0.25); g.add(t); }
  if (villa) for (const sx of [-1, 1]) { const v = shadow(villa.clone(true)); v.position.set(sx * 74, 0, -18); v.rotation.y = -sx * 0.5; v.scale.setScalar(1.5); g.add(v); }
  if (tholos) { const t = shadow(tholos.clone(true)); t.position.set(0, 0, -78); t.scale.setScalar(1.8); g.add(t); }
  return { group: g, statues, y }; }
