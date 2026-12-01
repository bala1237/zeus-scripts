// A study of the statues for the level 50s of the owner's room (ZW-089), made from what the catalogue already has: the citizen woman,
// the plinth with its bronze plaque, the victory column, cypress. Nothing here is in the world yet; it is for choosing the look.
// A statue is the woman's own figure held in a pose and given one material (marble, bronze or gold), on a plinth with her name on it.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { royals } from './royals.js';
import { STATUES, royalStatue, LEGENDS, legendStatue } from './royalstatue.js';
import { legendCard } from './legendcard.js';

const q = new URLSearchParams(location.search), SET = q.get('set') || 'styles', DUSK = q.get('light') === 'dusk';
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = DUSK ? 0.95 : 1.05; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(DUSK ? 0xf0b98a : 0x9cc8ee); scene.fog = new THREE.Fog(scene.background, 90, 260);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.75;   /* something for bronze and gold to mirror: without it metal is nearly black */
const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 600);
scene.add(new THREE.HemisphereLight(DUSK ? 0xffd9b0 : 0xdcecff, 0x6f8a52, DUSK ? 0.9 : 1.15));
const sun = new THREE.DirectionalLight(DUSK ? 0xffb070 : 0xfff2dc, DUSK ? 2.6 : 3.0); sun.position.set(DUSK ? -40 : -26, DUSK ? 18 : 46, 34); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 40, bottom: -40, near: 1, far: 200 }); sun.shadow.bias = -0.0004; scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0x86a85a, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); const load = (n) => loader.loadAsync(`./models/${n}.glb`);

// the three ways of making one
const MAKES = {
  marble: { name: 'White marble', mat: () => new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.42, metalness: 0 }) },
  bronze: { name: 'Bronze', mat: () => new THREE.MeshStandardMaterial({ color: 0x8a5a2c, roughness: 0.38, metalness: 0.85 }) },
  gold: { name: 'Gold', mat: () => new THREE.MeshStandardMaterial({ color: 0xe2b84a, roughness: 0.24, metalness: 1 }) },
};
// her name on the plaque: raised letters, with "LEVEL 50" under it. A picture drawn here, so any name can be shown the moment it is given.
function plaque(name, w, h, gold) { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, gold ? '#fbf7ee' : '#7a4f27'); g.addColorStop(1, gold ? '#e9e2d2' : '#5c3a1b'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = gold ? '#c9a23c' : '#d9b56a'; x.lineWidth = 14; x.strokeRect(18, 18, c.width - 36, c.height - 36);
  x.textAlign = 'center'; x.textBaseline = 'middle'; let size = Math.round(c.height * 0.42); x.font = `700 ${size}px Cinzel, "Trajan Pro", Georgia, serif`; while (x.measureText(name).width > c.width - 120 && size > 30) { size -= 6; x.font = `700 ${size}px Cinzel, "Trajan Pro", Georgia, serif`; }
  x.fillStyle = 'rgba(0,0,0,.35)'; x.fillText(name, c.width / 2 + 4, c.height * 0.42 + 5); x.fillStyle = gold ? '#b98a1e' : '#f1d58c'; x.fillText(name, c.width / 2, c.height * 0.42);
  x.font = `600 ${Math.round(c.height * 0.16)}px Cinzel, Georgia, serif`; x.fillStyle = gold ? '#8a7a55' : '#d9b56a'; x.fillText('✦  LEVEL 50  ✦', c.width / 2, c.height * 0.8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: gold ? 0 : 0.4 })); }

const [woman, plinth, column, cypress] = await Promise.all([load('char_citizen_woman'), load('decor_statue-plinth_t1'), load('decor_victory-column'), load('nature_cypress_t1')]);
const boxOf = (o) => new THREE.Box3().setFromObject(o), PB = boxOf(plinth.scene), CB = boxOf(column.scene);
// one statue. make: marble | bronze | gold. on: 'plinth' | 'tall' (a plinth half as high again) | 'column'. pose: which moment of which movement she is held in
function statue({ name, make = 'marble', on = 'plinth', clip = 'Stand', at = 0, size = 1.75, turn = 0 }) { const g = new THREE.Group();
  const base = (on === 'column' ? column.scene : plinth.scene).clone(true), k = on === 'column' ? 1 : 1.55, ky = on === 'tall' ? 1.5 : 1; base.scale.set(k, k * ky, k); base.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); g.add(base);
  const B = on === 'column' ? CB : PB, top = B.max.y * k * ky, fig = SkeletonUtils.clone(woman.scene), mat = MAKES[make].mat(); fig.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = true; o.frustumCulled = false; } });
  const a = woman.animations.find((c) => c.name === clip) || woman.animations[0]; if (a) { const mix = new THREE.AnimationMixer(fig); mix.clipAction(a).play(); mix.setTime(at * a.duration); } fig.scale.setScalar(size); fig.position.y = top; fig.rotation.y = turn; g.add(fig);
  /* the name: on the plinth's front, over its own blank plaque; on a column, on the front of its base */
  const front = B.max.z * k, w = (B.max.x - B.min.x) * k * (on === 'column' ? 0.5 : 0.66), h = w * 0.42, p = plaque(name, w, h, false);   /* always the bronze plaque with pale raised letters: gold letters on a pale plaque could not be read from any distance */ p.position.set((B.min.x + B.max.x) / 2 * k, on === 'column' ? (B.max.y * k) * 0.085 : top * 0.56, front + 0.03); g.add(p);
  return g; }
const tree = (x, z, s = 1) => { const t = cypress.scene.clone(true); t.scale.setScalar(s); t.position.set(x, 0, z); t.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(t); };
const EXAMPLES = ['HER NAME', 'QUEEN ARIA', 'LADY SELENE', 'MAYA ROSE', 'NOVA', 'ISABELLA', 'ZARA K', 'LUNA BELLE', 'SOPHIA', 'AMARA'], typed = royals.list();
const NAMES = EXAMPLES.map((e, i) => (typed.some(Boolean) ? typed[i] || '—' : e));   /* the names the owner has typed in the control room (Statue names), if any; else made-up ones, to show how a short and a long one sit */
const POSES = [['Stand', 0.2], ['Cheer', 0.45], ['Clap', 0.3], ['Idle', 0.5], ['Cheer', 0.7], ['Stand', 0.6], ['Clap', 0.7], ['Idle', 0.1], ['Cheer', 0.3], ['Stand', 0.9]];
let tag = '';
if (SET === 'styles') { tag = 'Three ways to make one   ·   A  white marble      B  bronze      C  gold, on a taller plinth';
  const A = statue({ name: NAMES[1], make: 'marble', on: 'plinth', clip: 'Stand', at: 0.2, size: 2 }); A.position.set(-7.5, 0, 0); A.rotation.y = 0.22; scene.add(A);
  const B2 = statue({ name: NAMES[2], make: 'bronze', on: 'plinth', clip: 'Cheer', at: 0.45, size: 2 }); B2.position.set(0, 0, 0); scene.add(B2);
  const C = statue({ name: NAMES[3], make: 'gold', on: 'tall', clip: 'Clap', at: 0.3, size: 2 }); C.position.set(7.5, 0, 0); C.rotation.y = -0.22; scene.add(C);
  const live = SkeletonUtils.clone(woman.scene); live.position.set(-3.7, 0, 2.6); live.rotation.y = 0.5; live.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); scene.add(live);   /* a living person, for size */
  for (let i = -3; i <= 3; i++) tree(i * 6.5 + 2, -10 - (i % 2) * 2, 1.5 + (i % 2) * 0.2);
  camera.position.set(0, 4.4, 19); camera.lookAt(0, 3.5, 0);
} else if (SET === 'court') { tag = 'The five statues, each in her own colours  ·  no ranking shown  ·  the names are examples until yours are typed';
  /* the statues made to order (30 Nov 2026), each on its base with its nameplate. ?one=crimson|amethyst|emerald|sapphire|rose shows one close; &cam=plate its plate */
  const typedAny = typed.some(Boolean), EX = ['SORAYA', 'QUEEN ARIA', 'LADY SELENE', 'MAYA ROSE', 'NOVA'], one = q.get('one'), list = STATUES.filter((d) => !one || d.key === one), made = [];
  for (const d of list) made.push(await royalStatue(loader, d, typedAny ? typed[STATUES.indexOf(d)] : EX[STATUES.indexOf(d)]));
  const court = new THREE.Mesh(new THREE.CircleGeometry(60, 72), new THREE.MeshStandardMaterial({ color: 0xb9ad94, roughness: 0.95 })); court.rotation.x = -Math.PI / 2; court.position.y = 0.03; court.receiveShadow = true; scene.add(court);
  if (one) { const m = made[0]; scene.add(m.group); const live = SkeletonUtils.clone(woman.scene); live.position.set(-m.width * 0.75, 0, m.width * 0.5); live.rotation.y = 0.6; live.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); scene.add(live);
    for (let i = -3; i <= 3; i++) tree(i * 7 + 3, -13 - (i % 2) * 2, 1.9);
    if (q.get('cam') === 'plate') { camera.fov = 30; camera.updateProjectionMatrix(); camera.position.set(m.width * 0.5, 2.1, m.width * 1.6); camera.lookAt(0, 1.7, 0); } else { camera.position.set(m.width * 0.55, m.height * 0.62, m.height * 2.3 + m.width); camera.lookAt(0, m.height * 0.5, 0); } }
  else { /* the empress in the middle and furthest back, the others either side of her, turned a little inwards */
    const spots = [[0, -8, 0], [-8.5, -3.5, 0.3], [8.5, -3.5, -0.3], [-14.5, 2.5, 0.5], [14.5, 2.5, -0.5]]; made.forEach((m, i) => { m.group.position.set(spots[i][0], 0, spots[i][1]); m.group.rotation.y = spots[i][2]; scene.add(m.group); });
    for (let i = -5; i <= 5; i++) tree(i * 7, -22 - (i % 2) * 2, 2.1); const live = SkeletonUtils.clone(woman.scene); live.position.set(-4, 0, 6); live.rotation.y = 0.4; live.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); scene.add(live);
    camera.fov = 34; camera.updateProjectionMatrix(); camera.position.set(0, 6.5, 33); camera.lookAt(0, 4.4, -3); }
} else if (SET === 'legend') { const ang = Number(q.get('ang') || 0) * Math.PI / 180; tag = 'A statue of a legend, with its lettering made sharp';
  const L = await legendStatue(loader, { ...(LEGENDS.find((d) => d.key === q.get('who')) || LEGENDS[0]), ...(q.get('model') ? { model: q.get('model'), card: null, plate: { half: 0.8, y0: 0.2, y1: 1.1 } } : {}) } /* &model=royal_x_v2: another model in her place, to try one before it is put in the list */, Object.fromEntries(['shade', 'gamma', 'sat', 'env'].filter((k) => q.has(k)).map((k) => [k, Number(q.get(k))])));   /* &shade=0.5&gamma=1.3&sat=1.15&env=0.4: her look (LOOK in royalstatue.js); &shade=0&gamma=1&sat=1&env=1 is the model as it came */   /* &who=bonnie */ scene.add(L.group); const h = L.height, live = SkeletonUtils.clone(woman.scene); live.position.set(-L.width / 2 - 1.4, 0, L.width / 2); live.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); scene.add(live);
  if (q.get('cam') === 'face') { camera.fov = 22; camera.updateProjectionMatrix(); camera.position.set(Math.sin(ang) * h * 1.3, h * 0.86, Math.cos(ang) * h * 1.3); camera.lookAt(0, h * 0.8, 0); } else if (q.get('cam') === 'plate') { camera.fov = 26; camera.updateProjectionMatrix(); camera.position.set(Math.sin(ang) * h * 1.5, 1.5, Math.cos(ang) * h * 1.5); camera.lookAt(0, 0.8, 0); } else { camera.position.set(Math.sin(ang) * h * 2.3, h * 0.6, Math.cos(ang) * h * 2.3); camera.lookAt(0, h * 0.47, 0); }
} else if (SET === 'card') { const ang = Number(q.get('ang') || 0) * Math.PI / 180, who = q.get('who') || 'wanda'; tag = `${who}: her picture standing in the world, seen from ${q.get('ang') || 0}°`;
  /* a legend as her own picture in relief (legendcard.js): ?set=card&who=wanda&ang=20; &cam=face for the head */
  const C = await legendCard(`./models/${(LEGENDS.find((d) => d.key === who) || {}).card || `royal_${who}_pic.webp`}`, { tall: 6 }); scene.add(C.group); const h = C.height, live = SkeletonUtils.clone(woman.scene); live.position.set(-C.width / 2 - 1.4, 0, 1); live.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); scene.add(live);
  if (q.get('cam') === 'face') { camera.fov = 22; camera.updateProjectionMatrix(); camera.position.set(Math.sin(ang) * h * 1.3, h * 0.86, Math.cos(ang) * h * 1.3); camera.lookAt(0, h * 0.8, 0.4); } else { camera.position.set(Math.sin(ang) * h * 2.3, h * 0.6, Math.cos(ang) * h * 2.3); camera.lookAt(0, h * 0.47, 0); }
} else if (SET === 'model') { const name = q.get('m') || 'royal_andie', ang = Number(q.get('ang') || 0) * Math.PI / 180; tag = `${name}  ·  seen from ${q.get('ang') || 0}°`;
  /* one made-to-order model by itself, from any side: ?set=model&m=royal_andie&ang=0 (0 its front, 90 its left side, 180 its back); &cam=face for the head */
  const m = (await load(name)).scene; m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (q.get('unlit')) o.material = new THREE.MeshBasicMaterial({ map: o.material.map }); /* &unlit=1: the model's own colours with no light of ours on them, to tell the model's fault from the lighting's (ZW-097) */ } }); scene.add(m); const b = boxOf(m), h = b.max.y, live = SkeletonUtils.clone(woman.scene); live.position.set(b.min.x - 1.4, 0, b.max.z + 0.6); live.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); scene.add(live);
  if (q.get('cam') === 'face') { camera.fov = 22; camera.updateProjectionMatrix(); camera.position.set(Math.sin(ang) * h * 1.3, h * 0.86, Math.cos(ang) * h * 1.3); camera.lookAt(0, h * 0.8, 0); } else { camera.position.set(Math.sin(ang) * h * 2.3, h * 0.6, Math.cos(ang) * h * 2.3); camera.lookAt(0, h * 0.47, 0); }
} else if (SET === 'walk') { tag = 'The ten along a walk  ·  five each side of a paved way, names facing in';
  const way = new THREE.Mesh(new THREE.PlaneGeometry(9, 76), new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.9 })); way.rotation.x = -Math.PI / 2; way.position.set(0, 0.03, -26); way.receiveShadow = true; scene.add(way);
  for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), s = statue({ name: NAMES[i], make: q.get('make') || 'marble', on: 'plinth', clip: POSES[i][0], at: POSES[i][1] }); s.position.set(side * 8.2, 0, -row * 14); s.rotation.y = -side * 0.5; scene.add(s); tree(side * 13.5, -row * 14 - 7, 1.5); }
  const end = statue({ name: 'ZEUS WORLD', make: 'gold', on: 'column', size: 2.3 }); end.position.set(0, 0, -74); scene.add(end);
  camera.position.set(0, 4.4, 22); camera.lookAt(0, 4.2, -30);
} else { tag = 'The ten in a half ring  ·  round an open court, all seen at once';
  const court = new THREE.Mesh(new THREE.CircleGeometry(24, 64), new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.9 })); court.rotation.x = -Math.PI / 2; court.position.y = 0.03; court.receiveShadow = true; scene.add(court);
  for (let i = 0; i < 10; i++) { const a = Math.PI * (0.08 + 0.84 * i / 9), r = 21, s = statue({ name: NAMES[i], make: q.get('make') || 'gold', on: 'tall', clip: POSES[i][0], at: POSES[i][1] }); s.position.set(Math.cos(a) * r, 0, -Math.sin(a) * r); s.rotation.y = Math.atan2(-s.position.x, -s.position.z + 6); /* each faces the middle of the court, a little towards the way in */ scene.add(s); tree(Math.cos(a) * (r + 6.5), -Math.sin(a) * (r + 6.5), 1.6); }
  camera.fov = 40; camera.updateProjectionMatrix(); camera.position.set(0, 7.5, 21); camera.lookAt(0, 3.4, -10);
}
document.getElementById('tag').textContent = tag;
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
try { await document.fonts.load('700 40px Cinzel'); } catch { /* the page's own serif will do */ }
renderer.render(scene, camera); requestAnimationFrame(() => { renderer.render(scene, camera); window.ready = true; });
