// Draws the land of the open world (ZW-049): the ground in tiles that are fine near the camera and coarse far away, the trees, the sea, the river and the falls.
//   const land = createLand({ scene, tickers });   land.update(cameraPosition);   land.settled() is true when everything wanted is drawn
// The ground is cut as a tree of squares: a square near the camera is split into four, and those again, down to 64 m. Each square is
// made by a worker (worldworker.js), so the picture never waits for it; until a square is ready, the coarser one it replaces stays up.
import * as THREE from 'three';
import { river, falls, heightAt } from './worldgen.js';

const ROOT = 4096, MIN = 64, REACH = 3, SPLIT = 1.45;
export function createLand({ scene, tickers, trees, workers = Math.max(2, Math.min(5, (navigator.hardwareConcurrency || 4) - 2)) }) {
  // ---------- the ground's surface: the colour comes with each point; a fine grain is laid over it so that it is not flat close up
  const grain = (() => { const S = 256, d = new Uint8Array(S * S * 4); let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const v = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) v[i] = r(); // blur once so that it is grain and not static
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = (v[y * S + x] * 2 + v[y * S + (x + 1) % S] + v[((y + 1) % S) * S + x] + v[y * S + (x + S - 1) % S] + v[((y + S - 1) % S) * S + x]) / 6, k = (y * S + x) * 4, g = Math.round(255 * a); d[k] = d[k + 1] = d[k + 2] = g; d[k + 3] = 255; }
    const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; })();
  // Real surfaces, scanned (Poly Haven, CC0): meadow grass, forest floor, bare earth, rock. The colour of every point still comes from
  // the land's own design (fields, roads, sand, snow); the scans supply what a flat colour cannot: blades, leaves, stones, cracks, and
  // the small shadows between them. Each is laid at two sizes so that its repeat does not show, blended by what the ground is made of there,
  // and faded out in the distance, where it would only shimmer. On steep ground the rock is laid from the side, not from above, or it smears.
  const TL = new THREE.TextureLoader(), held = {}, loading = [], surf = (n, kind) => held[`${n}_${kind}`];
  const SURF = [['leafy_grass', [0.59, 0.51, 0.35]], ['forrest_ground_01', [0.57, 0.53, 0.36]], ['brown_mud_dry', [0.45, 0.36, 0.24]], ['rock_face_03', [0.52, 0.41, 0.32]]];
  // the pictures are fetched before anything is drawn (`ready`), or the ground is black until they arrive
  for (const [n] of SURF) for (const kind of ['diff', 'nor']) loading.push(TL.loadAsync(`./ground/${n}_${kind}.jpg`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (kind === 'diff') t.colorSpace = THREE.SRGBColorSpace; held[`${n}_${kind}`] = t; }));
  const ready = Promise.all(loading);
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
  groundMat.onBeforeCompile = (sh) => { sh.uniforms.uGrain = { value: grain }; sh.uniforms.uSea = wind; SURF.forEach(([n, avg], i) => { sh.uniforms[`uD${i}`] = { value: surf(n, 'diff') }; sh.uniforms[`uN${i}`] = { value: surf(n, 'nor') }; sh.uniforms[`uA${i}`] = { value: new THREE.Vector3(...avg.map((v) => v ** 2.2)) }; });
    sh.vertexShader = 'attribute vec3 mixw; varying vec2 vXZ; varying vec3 vMix; varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vXZ = position.xz; vMix = mixw; vWp = position; vWn = normal;');
    sh.fragmentShader = `varying vec2 vXZ; varying vec3 vMix; varying vec3 vWp; varying vec3 vWn; uniform float uSea; uniform sampler2D uGrain, uD0, uD1, uD2, uD3, uN0, uN1, uN2, uN3; uniform vec3 uA0, uA1, uA2, uA3;
      vec3 lay(sampler2D t, vec3 avg, float s1, float s2) { return mix(texture2D(t, vXZ / s1).rgb, texture2D(t, vXZ / s2 + 0.37).rgb, 0.4) / avg; }
      vec3 gSurf; vec3 gNor; float gNear;
      void surface() { float d = length(vWp - cameraPosition); gNear = 1.0 - smoothstep(180.0, 700.0, d); float wr = vMix.z, wd = vMix.y, wf = vMix.x, wg = max(0.0, 1.0 - wr - wd - wf);
        vec3 an = abs(normalize(vWn)); float side = smoothstep(0.5, 0.8, max(an.x, an.z));
        vec3 rk = mix(lay(uD3, uA3, 9.0, 41.0), mix(texture2D(uD3, vWp.zy / 11.0).rgb, texture2D(uD3, vWp.xy / 11.0).rgb, step(an.x, an.z)) / uA3, side);
        gSurf = wg * lay(uD0, uA0, 3.2, 17.0) + wf * lay(uD1, uA1, 3.6, 19.0) + wd * lay(uD2, uA2, 2.6, 13.0) + wr * rk; gSurf = mix(vec3(1.0), gSurf, gNear);
        vec3 nm = wg * texture2D(uN0, vXZ / 3.2).xyz + wf * texture2D(uN1, vXZ / 3.6).xyz + wd * texture2D(uN2, vXZ / 2.6).xyz + wr * texture2D(uN3, vXZ / 9.0).xyz; gNor = (nm * 2.0 - 1.0) * gNear; }
      ` + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n surface(); float g2 = texture2D( uGrain, vXZ / 53.0 + 0.37 ).r, g3 = texture2D( uGrain, vXZ / 410.0 + 0.11 ).r; diffuseColor.rgb *= gSurf * ( 0.74 + 0.26 * g2 + 0.26 * g3 );\n { // the shore (ZW-054): sand is dark where the sea wets it, and a line of foam runs up it and back\n float wet = ( 1.0 - smoothstep( 0.12, 0.62, vWp.y ) ) * step( -4.0, vWp.y ); diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.42, 0.47, 0.5 ), wet ); float lap = 0.3 + 0.13 * sin( uSea * 0.8 + vXZ.x * 0.045 + vXZ.y * 0.06 ) + 0.06 * sin( uSea * 1.7 + vXZ.y * 0.21 ); float foam = ( 1.0 - smoothstep( 0.0, 0.2, abs( vWp.y - lap ) ) ) * ( 0.45 + 0.55 * g2 ) * gNear; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1.25 ), foam * 0.9 * step( abs( vWp.y ), 1.2 ) ); }')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 wn = normalize( normalize( vWn ) + vec3( gNor.x, 0.0, gNor.y ) * 0.55 ); normal = normalize( ( viewMatrix * vec4( wn, 0.0 ) ).xyz ); }'); };

  const tint = (g, c, top = c, y0 = 0, y1 = 1) => { const p = g.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(c), b = new THREE.Color(top), t = new THREE.Color(); for (let i = 0; i < p.count; i++) { t.copy(a).lerp(b, THREE.MathUtils.clamp((p.getY(i) - y0) / (y1 - y0), 0, 1)); col.set([t.r, t.g, t.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const join = (parts) => { const pos = [], col = [], nor = []; for (const g of parts) { const n = g.index ? g.toNonIndexed() : g; if (!g.userData.round) n.computeVertexNormals(); pos.push(...n.attributes.position.array); col.push(...n.attributes.color.array); nor.push(...n.attributes.normal.array); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return o; };
  const lump = (r, x, y, z, sy, seed, fine = 2) => { const g = new THREE.IcosahedronGeometry(r, fine), p = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { const ox = p.getX(i), oy = p.getY(i), oz = p.getZ(i), k = 1 + 0.2 * Math.sin(ox * 3.1 + seed) * Math.cos(oz * 2.7 + seed * 2) + 0.12 * Math.sin(oy * 5 + seed * 3) + 0.07 * Math.sin(ox * 9 + oz * 7 + seed), l = Math.hypot(ox, oy, oz) || 1; nn.setXYZ(i, ox / l * 0.8, oy / l * 0.8 + 0.35, oz / l * 0.8); p.setXYZ(i, ox * k + x, oy * k * sy + y, oz * k + z); } g.userData.round = true; return g; };
  const wind = { value: 0 }; tickers.push((t) => { wind.value = t; });

  // ---------- the squares
  const tiles = new Map(), queue = [], pool = [], busy = new Map(); let serial = 0, wanted = new Set(), last = null, made = 0;
  for (let i = 0; i < workers; i++) { const w = new Worker(new URL('./worldworker.js', import.meta.url), { type: 'module' }); w.onmessage = (e) => done(w, e.data); pool.push(w); }
  const keyOf = (s, x, z) => `${s}:${x}:${z}`, cellsFor = (s) => (s >= 1024 ? 64 : 32), treesFor = (s) => (s <= 128 ? 1 : s <= 512 ? 0.6 : s <= 1024 ? 0.2 : 0);
  const arrived = []; function done(w, d) { const key = busy.get(w); busy.delete(w); arrived.push([key, d]); pump(); }
  function integrate(ms = 3.5) { const t0 = performance.now(); let any = false; while (arrived.length && (performance.now() - t0 < ms || !any)) { const [key, d] = arrived.shift(); build(key, d); any = true; } if (any) show(); }
  function build(key, d) { const t = tiles.get(key); if (t && !t.ready) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(d.col, 3)); g.setAttribute('mixw', new THREE.BufferAttribute(d.mix, 3)); g.setIndex(new THREE.BufferAttribute(d.idx, 1));
      const cy = (d.minY + d.maxY) / 2; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(t.x + t.s / 2, cy, t.z + t.s / 2), Math.hypot(t.s * 0.71, (d.maxY - d.minY) / 2 + 12));
      t.mesh = new THREE.Mesh(g, groundMat); t.mesh.receiveShadow = true; t.mesh.castShadow = false; t.mesh.matrixAutoUpdate = false; t.group = new THREE.Group(); t.group.add(t.mesh);
      const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
      t.cy = cy; t.dy = (d.maxY - d.minY) / 2; trees.addTile(t, d);
      // grass and wild flowers: cards photographed from the catalogue's own tuft and flowers. Rocks: the catalogue's two scanned rocks.
      { const G = trees.ground, split = [[], []]; for (let i = 0; i < d.grass.length; i += 6) split[d.grass[i + 5] >= 2 ? 1 : 0].push(i);
        split.forEach((idx, f) => { if (!idx.length) return; const kit = f ? G.flowers : G.grass, im = new THREE.InstancedMesh(kit.geo, kit.mat, idx.length); idx.forEach((i, j) => { const sc = d.grass[i + 3] * (f ? 1.1 : 0.95), k = f ? 1 : d.grass[i + 5]; P.set(d.grass[i], d.grass[i + 1] - 0.04, d.grass[i + 2]); Q.setFromAxisAngle(Y, d.grass[i + 4]); S.set(sc, sc * (0.8 + 0.5 * ((j * 13) % 7) / 7), sc); im.setMatrixAt(j, M.compose(P, Q, S)); im.setColorAt(j, f ? C.setRGB(1, 1, 1) : C.setRGB(0.62 * k, 0.98 * k, 0.5 * k)); });
          im.receiveShadow = true; im.boundingSphere = g.boundingSphere.clone(); t.group.add(im); });
        if (t.s <= MIN && d.rocks.length) [0, 1].forEach((v) => { const idx = []; for (let i = 0; i < d.rocks.length; i += 6) if (((i / 6) % 3 === 0 ? 0 : 1) === v) idx.push(i); if (!idx.length) return;
          for (const p of G.rocks[v]) { const im = new THREE.InstancedMesh(p.geo, p.mat, idx.length); idx.forEach((i, j) => { const sc = d.rocks[i + 3] * (v ? 0.8 : 0.55); P.set(d.rocks[i], d.rocks[i + 1] - 0.1 * sc, d.rocks[i + 2]); Q.setFromAxisAngle(Y, d.rocks[i + 4]); S.setScalar(sc); im.setMatrixAt(j, M.compose(P, Q, S)); }); im.castShadow = im.receiveShadow = true; im.boundingSphere = g.boundingSphere.clone(); t.group.add(im); } }); }
      t.ready = true; made++; scene.add(t.group); } }
  function pump() { while (queue.length && pool.some((w) => !busy.has(w))) { const key = queue.shift(), t = tiles.get(key); if (!t || t.ready || t.sent) continue; const w = pool.find((x) => !busy.has(x)); busy.set(w, key); t.sent = true; w.postMessage({ id: ++serial, x: t.x, z: t.z, size: t.s, cells: cellsFor(t.s), trees: treesFor(t.s), grass: t.s <= MIN }); } }
  const overlap = (a, b) => a.x < b.x + b.s && b.x < a.x + a.s && a.z < b.z + b.s && b.z < a.z + a.s;
  // what is shown: every wanted square that is ready, and any older square still covering ground whose wanted square is not ready yet
  function show() { const waiting = []; for (const k of wanted) { const t = tiles.get(k); if (t && !t.ready) waiting.push(t); }
    for (const [k, t] of tiles) { if (!t.ready) continue; const keep = wanted.has(k) || waiting.some((w) => overlap(w, t)); if (!keep) { scene.remove(t.group); trees.removeTile(t); t.mesh.geometry.dispose(); tiles.delete(k); } } }
  // `also` is a second place to make ready: where the camera will be after the next cut, so that the land is there when it arrives
  let lastAlso = null; function update(cam, force = false, also = null) { integrate(force ? 1e9 : 3.5); const moved = !last || Math.hypot(cam.x - last.x, cam.z - last.z) >= 10 || Math.abs(cam.y - last.y) >= 30, alsoMoved = (also && (!lastAlso || Math.hypot(also.x - lastAlso.x, also.z - lastAlso.z) > 20)) || (!also && lastAlso); if (!force && !moved && !alsoMoved) return; last = cam.clone(); lastAlso = also ? { x: also.x, y: also.y, z: also.z } : null; const want = new Set(), order = [], eyes = also ? [cam, also] : [cam];
    // seen from high up, the ground beneath is far away, so the squares need not be so fine
    const lifts = eyes.map((c) => Math.max(0, c.y - heightAt(c.x, c.z) - 40));
    const visit = (s, x, z) => { let d = 1e9; eyes.forEach((c, i) => { d = Math.min(d, Math.hypot(Math.max(x - c.x, 0, c.x - x - s), Math.max(z - c.z, 0, c.z - z - s), lifts[i])); }); if (s > MIN && d < s * SPLIT) { const h = s / 2; visit(h, x, z); visit(h, x + h, z); visit(h, x, z + h); visit(h, x + h, z + h); } else { const k = keyOf(s, x, z); want.add(k); if (!tiles.has(k)) { tiles.set(k, { s, x, z, ready: false, sent: false }); order.push([d, k]); } } };
    const rx = Math.floor(cam.x / ROOT), rz = Math.floor(cam.z / ROOT); for (let j = -REACH; j <= REACH; j++) for (let i = -REACH; i <= REACH; i++) visit(ROOT, (rx + i) * ROOT, (rz + j) * ROOT);
    wanted = want; for (const [k, t] of tiles) if (!t.ready && !t.sent && !want.has(k)) tiles.delete(k);
    for (let i = queue.length - 1; i >= 0; i--) if (!tiles.has(queue[i])) queue.splice(i, 1);
    order.sort((a, b) => a[0] - b[0]); for (const [, k] of order) queue.push(k); queue.sort((a, b) => { const ta = tiles.get(a), tb = tiles.get(b); return Math.hypot(ta.x + ta.s / 2 - cam.x, ta.z + ta.s / 2 - cam.z) - ta.s * 0.3 - (Math.hypot(tb.x + tb.s / 2 - cam.x, tb.z + tb.s / 2 - cam.z) - tb.s * 0.3); });
    show(); pump(); }
  const settled = () => { integrate(1e9); for (const k of wanted) { const t = tiles.get(k); if (!t || !t.ready) return false; } return wanted.size > 0; };
  const stats = () => { let n = 0, tris = 0; for (const t of tiles.values()) if (t.ready) { n++; tris += t.mesh.geometry.index.count / 3; } return { squares: n, wanted: wanted.size, groundTriangles: tris, made, ...trees.stats() }; };

  // ---------- water. A ripple pattern, made once, is laid over itself at three sizes moving three ways, so that it never visibly repeats.
  // The surface is a height made of some fifty small waves, long ones and short ones, running every way, with sharpened crests; the
  // picture holds its slopes. Six plain cosines, as it was, gave rings and cells that read as jelly (ZW-076). Every wave still has a whole
  // number of crests across the picture, so it tiles without a seam (ZW-054).
  const ripple = (() => { const S = 256, H = new Float32Array(S * S), d = new Uint8Array(S * S * 4); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, W = [];
    while (W.length < 52) { const k = 1 + Math.floor(rnd() ** 1.7 * 26), a = rnd() * 6.2832, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k); if (kx || ky) W.push([kx, ky, 1 / Math.hypot(kx, ky) ** 1.15, rnd() * 6.2832]); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let h = 0; for (const w of W) { const c = Math.cos(6.2832 * (w[0] * x + w[1] * y) / S + w[3]); h += w[2] * (c + 0.35 * c * Math.abs(c)); } H[y * S + x] = h; }
    const at = (x, y) => H[((y + S) % S) * S + ((x + S) % S)], K = 2.6;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = (at(x + 1, y) - at(x - 1, y)) * K, dy = (at(x, y + 1) - at(x, y - 1)) * K, l = Math.hypot(dx, dy, 1), k = (y * S + x) * 4; d[k] = 128 - 127 * dx / l; d[k + 1] = 128 - 127 * dy / l; d[k + 2] = 255 / l; d[k + 3] = 255; }
    const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; })();
  // Water (ZW-076). What makes it read as water and not as coloured glass:
  //   it is not a metal: its own colour is the deep colour seen looking down, and the sky is mirrored in it more and more towards the
  //   horizon (the material does that by itself once metalness is 0 and it is smooth);
  //   a river MOVES ONE WAY: all three layers of ripples travel downstream, at different speeds, drawn out along the current. Before,
  //   they went three different ways, which is a pond in a breeze;
  //   looking straight down into a river you see the bed; across it you see the sky.
  const time = { value: 0 }, dim = { value: 1 } /* how bright white water is: 1 by day, less at dusk and night; set by the weather through fallMat.uniforms.uDim, which is this same object */; tickers.push((t) => { time.value = t; });
  function water(color, speed, rough, ns, flow = [1, 0.6], banks = false) { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, normalMap: ripple, normalScale: new THREE.Vector2(ns, ns), envMapIntensity: 1.5, transparent: true, opacity: 0.95 });
    const u = { uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() } };
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u);
      /* Far away, a ripple is smaller than a dot of the screen: its bright side is caught in one frame and missed in the next, and the
         water flickers (ZW-077; it showed from the story's first shot, high over Riverbend). So the ripples are flattened with distance:
         full strength within 25 m, a tenth of it beyond 220 m (at 40 to 500 m the story's opening shot still showed speckle on the river). Far water should be a calm sheet with the sky in it anyway. */
      sh.fragmentShader = sh.fragmentShader.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * mix( 1.0, 0.1, smoothstep( 25.0, 220.0, length( vViewPosition ) ) );');
      sh.fragmentShader = 'uniform vec2 uA; uniform vec2 uB; uniform vec2 uC;\n' + sh.fragmentShader.replace('texture2D( normalMap, vNormalMapUv )', banks
      // the river: broad swells, the main ripples, and a fine glitter, all going the same way, each drawn out along the stream
      ? '( texture2D( normalMap, vNormalMapUv * vec2( 0.31, 0.12 ) + uA + vec2( 0.37, 0.11 ) ) * 0.5 + texture2D( normalMap, vNormalMapUv * vec2( 0.83, 0.36 ) + uC ) * 0.42 + texture2D( normalMap, vNormalMapUv * vec2( 1.5, 0.62 ) + uB + vec2( 0.13, 0.61 ) ) * 0.08 )'
      // the sea: no one direction; three sizes crossing
      : '( texture2D( normalMap, mat2( 0.92, 0.39, -0.39, 0.92 ) * vNormalMapUv + uC ) * 0.2 + texture2D( normalMap, mat2( 0.8, -0.6, 0.6, 0.8 ) * vNormalMapUv * 0.37 + uA ) * 0.3 + texture2D( normalMap, mat2( -0.28, 0.96, -0.96, -0.28 ) * vNormalMapUv * 0.113 + uB ) * 0.5 )');
      // a river (banks): `across` is 0 at a bank and 1 in midstream
      if (banks) { sh.vertexShader = 'attribute float across; varying float vAcross;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAcross = across;');
        /* The river as heavy, fast water (ZW-080; the owner's choice of look: turbulent, working water, not a calm sheet).
           What is drawn on top of the ripples, in the water's own colour so that it reads from far off:
             - turbulence: long torn streaks of aerated water, paler and greener than the deep water;
             - white water: foam where the turbulence is strongest, more of it in some stretches than others, as a real river has
               rapids and glides; and a ragged line of it along each bank;
             - it is carried downstream quicker in the middle than by the banks. A picture slid at different speeds side by side would
               shear and smear, so it is drawn twice, each copy starting over every few seconds half a beat apart, and the two are
               cross-faded: each is replaced before it has had time to stretch. (The usual way to draw flowing water.) */
        sh.uniforms.uT = time; sh.uniforms.uDim = dim;
        sh.fragmentShader = `varying float vAcross; uniform float uT; uniform float uDim; float gFoam = 0.0; float gAir = 0.0;
          float rh( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }   /* not the usual sin() one: far down the river the numbers are in the thousands, where sin() loses its fine digits and the pattern turns to blocks */
          float rn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( rh( i ), rh( i + vec2( 1.0, 0.0 ) ), f.x ), mix( rh( i + vec2( 0.0, 1.0 ) ), rh( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
          float rf( vec2 p ) { float v = 0.0, a = 0.5; for ( int i = 0; i < 4; i++ ) { v += a * rn( p ); p = p * 2.03 + vec2( 3.1, 1.7 ); a *= 0.5; } return v; }
          /* the water's surface pattern at a point that has been carried for a while: torn streaks, long in the direction of flow */
          vec2 churn( vec2 q ) { float big = clamp( ( rf( q * vec2( 2.6, 0.5 ) ) - 0.30 ) / 0.34, 0.0, 1.0 ), fine = clamp( ( rf( q * vec2( 9.0, 2.2 ) + 4.7 ) - 0.30 ) / 0.34, 0.0, 1.0 ); return vec2( big, big * 0.6 + fine * 0.4 ); }   /* this noise lies between about 0.3 and 0.64; it is stretched to 0..1 here so that the thresholds below mean what they say */
        ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          { float ed = smoothstep( 0.0, 0.55, vAcross ), spd = 0.4 + 0.6 * ed;
            const float BEAT = 5.0, RUN = 0.34;   /* each copy lives five seconds; the middle of the stream runs 0.34 of the picture's units a second, about three metres */
            float p1 = fract( uT / BEAT ), p2 = fract( uT / BEAT + 0.5 ), w1 = 1.0 - abs( 2.0 * p1 - 1.0 );
            vec2 here = vNormalMapUv, c1 = churn( here - vec2( 0.0, RUN * spd * BEAT * ( p1 - 0.5 ) ) + vec2( 0.0, floor( uT / BEAT ) * 1.73 ) ), c2 = churn( here - vec2( 0.0, RUN * spd * BEAT * ( p2 - 0.5 ) ) + vec2( 5.3, floor( uT / BEAT + 0.5 ) * 2.41 ) ), c = mix( c2, c1, w1 );
            /* rapids and glides: stretches of the river a hundred metres long that are rougher or smoother */
            float rough = smoothstep( 0.3, 0.75, rn( vec2( here.y * 0.085, 3.3 ) ) );
            /* pale and clear in the shallows by each bank */
            diffuseColor.rgb = mix( vec3( 0.30, 0.52, 0.46 ), diffuseColor.rgb, ed ); diffuseColor.a *= mix( 0.5, 1.0, ed );
            /* looking down, the water is clear and the bed shows; looking along it, it is a mirror */
            float fr = pow( 1.0 - abs( dot( normalize( vViewPosition ), normalize( vNormal ) ) ), 2.2 ); diffuseColor.a *= mix( 0.68, 1.0, fr );
/* aerated water: paler and greener where it is torn */
            gAir = smoothstep( 0.42, 0.72, c.x ) * ( 0.4 + 0.6 * rough ) * ed;
            /* white water: where the turbulence is strongest; about a third of a rough stretch, a tenth of a smooth one */
            float foam = smoothstep( 0.66 - 0.08 * rough, 0.82 - 0.08 * rough, c.y ) * ( 0.4 + 0.5 * rough );   /* at 0.64 less 0.13 the rough stretches were nearly all white */
            /* and along each bank, a ragged edge of it */
            foam = max( foam, smoothstep( 0.40, 0.56, c.y ) * ( 1.0 - smoothstep( 0.02, 0.30, vAcross ) ) * 0.9 );
            /* foam is lace, not paint: holes and threads in it, carried along with it */
            foam *= 0.5 + 0.5 * smoothstep( 0.32, 0.62, mix( rn( ( here - vec2( 0.0, RUN * spd * BEAT * ( p2 - 0.5 ) ) ) * vec2( 34.0, 9.0 ) + 9.1 ), rn( ( here - vec2( 0.0, RUN * spd * BEAT * ( p1 - 0.5 ) ) ) * vec2( 34.0, 9.0 ) ), w1 ) );
            gFoam = foam; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.5, 0.74, 0.72 ), gAir * 0.5 ); diffuseColor.a = max( diffuseColor.a, foam * 0.97 ); }`).replace('#include <opaque_fragment>', `
          { /* A smooth river's look is nearly all mirror, so what was painted into its colour hardly showed (the first try at this). Foam
               is not a mirror: it is white, lit by the sun and the sky like chalk. So it goes on top of the finished water. */
            /* its brightness is the day's (uDim), not worked out from the lights: dividing the lit colour by the water's colour to
               get the light back came out nearly black, and the foam was there but could not be seen. */
            outgoingLight = mix( outgoingLight, vec3( 0.42, 0.66, 0.64 ) * uDim, gAir * 0.32 );
            outgoingLight = mix( outgoingLight, vec3( 0.93, 0.96, 0.96 ) * uDim, gFoam ); }
          #include <opaque_fragment>`); } };
    tickers.push((t) => { const fx = t * speed * flow[0], fy = t * speed * flow[1]; u.uC.value.set(fx, fy);
      if (banks) { u.uA.value.set(fx * 0.55, fy * 0.55); u.uB.value.set(fx * 1.25 + t * 0.006, fy * 1.25); }   // all downstream: the swells slower, the glitter faster
      else { u.uA.value.set(-t * speed * 0.7, t * speed * 0.45); u.uB.value.set(t * speed * 0.3, -t * speed * 0.5); } }); return m; }
  // the sea: one great sheet at sea level that moves with the camera in whole steps of its pattern, so the pattern stays where it is
  const SEA_STEP = 96, seaGeo = new THREE.PlaneGeometry(64000, 64000).rotateX(-Math.PI / 2); { const uv = seaGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 64000 / SEA_STEP * 2, uv.getY(i) * 64000 / SEA_STEP * 2); }
  const seaMat = water(0x0f5278, 0.014, 0.2, 0.17); /* stronger than this and the picture's repeat shows as a grid of lines out to sea */ seaMat.normalMap = ripple.clone(); seaMat.normalMap.anisotropy = 1; seaMat.normalMap.needsUpdate = true; const sea = new THREE.Mesh(seaGeo, seaMat); sea.position.y = 0; sea.receiveShadow = true; sea.renderOrder = 1; scene.add(sea);
  tickers.push(() => { if (last) sea.position.set(Math.round(last.x / SEA_STEP) * SEA_STEP, 0, Math.round(last.z / SEA_STEP) * SEA_STEP); });
  // the river: a ribbon laid along its course at the water's level; where the level drops steeply it becomes white water and, at the cliff, the falls
  const R = river(), F = falls(), rp = [], ruv = [], ri = [], wp = [], wuv = [], wi = []; const steep = (i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)]; return (a[3] - b[3]) / Math.max(1, b[4] - a[4]); };
  // The ribbon is laid on a finer line than the river's own points (a point every 9 m or so, on a curve through them), three points across,
  // and lit as flat water: with a point every 60 m and normals worked out from the ribbon it showed as large facets (ZW-054, item 2).
  const cr = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t), RF = [];
  for (let i = 0; i < R.length - 1; i++) { const a = R[Math.max(0, i - 1)], b = R[i], c = R[i + 1], d = R[Math.min(R.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 9)); for (let k = 0; k < n; k++) { const t = k / n; RF.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), b[2] + (c[2] - b[2]) * t, b[3] + (c[3] - b[3]) * t, b[4] + (c[4] - b[4]) * t]); } } RF.push(R[R.length - 1]);
  const rac = [], rno = [], rta = []; // tangents are given, so the ripples are lit the same on every triangle
  for (let i = 0; i < RF.length; i++) { const p = RF[i], a = RF[Math.max(0, i - 1)], b = RF[Math.min(RF.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, w = p[2] + 2.5;
    rp.push(p[0] + nx * w, p[3], p[1] + nz * w, p[0], p[3], p[1], p[0] - nx * w, p[3], p[1] - nz * w); ruv.push(0, p[4] / 9, w / 9, p[4] / 9, w * 2 / 9, p[4] / 9); rac.push(0, 1, 0); rno.push(0, 1, 0, 0, 1, 0, 0, 1, 0); for (let q = 0; q < 3; q++) rta.push(-nx, 0, -nz, -1); if (i && !(RF[i][4] > F.along - 50 && RF[i - 1][4] < F.out - 0.5) /* not at the falls: the shelf, the veils and the pool are drawn below */) { const k = (i - 1) * 3; ri.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4, k + 2, k + 5, k + 4); } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2)); rg.setAttribute('across', new THREE.Float32BufferAttribute(rac, 1)); rg.setAttribute('normal', new THREE.Float32BufferAttribute(rno, 3)); rg.setAttribute('tangent', new THREE.Float32BufferAttribute(rta, 4)); rg.setIndex(ri);
  const rivMat = water(0x1e5d5f, 0.2, 0.18, 0.42, [0, -1], true); /* a river is smoother than a sea: at 0.55 it was a choppy lake */ rivMat.side = THREE.DoubleSide; const riv = new THREE.Mesh(rg, rivMat); riv.receiveShadow = true; riv.renderOrder = 1; scene.add(riv);
  // white water: a sheet of falling streaks over every steep stretch, strongest at the cliff
  const fallMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: wind, uFog: { value: new THREE.Color(0xa9c8e6) }, uDen: { value: 0.00013 }, uDim: dim },
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vUv; varying float vK; varying float vD; varying float vL; attribute float k; attribute float lay; void main() { vUv = uv; vK = k; vL = lay; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vD = -mv.z; gl_Position = projectionMatrix * mv;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: `#include <logdepthbuf_pars_fragment>
varying vec2 vUv; varying float vK; varying float vD; varying float vL; uniform float uT; uniform vec3 uFog; uniform float uDen; uniform float uDim;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
#include <logdepthbuf_fragment>
 // Falling water (ZW-076) is not an even sheet. It comes down in ropes and veils: thick white strands with thinner blue-grey water
        // between them, in pulses, as more and less goes over the lip; fine spray rides on it; and its edges are ragged, not ruled.
        float x = vUv.x, y = vUv.y, tm = uT * ( 1.0 + 0.24 * vL ); float xx = x * ( 1.0 + 0.3 * vL ) + vL * 3.7;   /* each sheet has its own pattern and falls at its own pace */
        float ropes = n( vec2( xx * 9.0, y * 0.55 - tm * 2.1 ) );                                   // the thick strands, slow to change across
        float veil = n( vec2( xx * 34.0 + ropes * 2.0, y * 1.5 - tm * 3.6 ) );                      // thinner threads, pushed about by the strands
        float fine = n( vec2( xx * 95.0, y * 4.2 - tm * 6.0 ) ) * 0.6 + n( vec2( xx * 210.0, y * 9.0 - tm * 9.5 ) ) * 0.4;   // spray
        float pulse = n( vec2( xx * 2.2, y * 0.22 - tm * 1.25 ) );                                  // more water, less water
        float d = ropes * 0.42 + veil * 0.3 + fine * 0.28; d = d * ( 0.72 + 0.56 * pulse );
        float rag = ( n( vec2( y * 1.3 - uT * 2.4, 3.0 ) ) - 0.5 ) * 0.12, edge = smoothstep( 0.0, 0.2, x + rag ) * smoothstep( 1.0, 0.8, x - rag );
#ifdef VEIL
        /* a veil over a wall is lace: the rock and the green show through it between the strands */
        float a = clamp( vK * edge * ( 0.2 + 1.9 * smoothstep( 0.2, 0.62, d ) ), 0.0, 0.97 );
#else
        float a = clamp( vK * edge * ( 0.42 + 1.7 * d ), 0.0, 0.985 );
#endif
        vec3 c = mix( vec3( 0.46, 0.64, 0.76 ), vec3( 0.80, 0.90, 0.95 ), smoothstep( 0.25, 0.5, d ) ); c = mix( c, vec3( 1.0 ), smoothstep( 0.46, 0.72, d ) );
        float f = 1.0 - exp(-uDen * uDen * vD * vD); gl_FragColor = vec4(mix(c * uDim, uFog, f), a); }` });
  const wk = [], wl = []; for (let L = 0; L < 3; L++) for (let i = 0; i < R.length; i++) { const p = R[i], a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, s = THREE.MathUtils.smoothstep(Math.max(steep(i), steep(Math.max(0, i - 1)), steep(Math.min(R.length - 1, i + 1))), 0.05, 0.5) * (p[4] > F.along - 90 && p[4] < F.out - 1 ? 0 : 1) /* the new falls have their own veils; this sheet is for the cliff below the pool and the rapids */, w = (p[2] + 1.5) * (1 + 0.9 * s);   // the sheet spreads to nearly twice the river's width where it falls
    /* three sheets: the one against the rock, and two in front of it, each a little further out, narrower and thinner */
    const out = 1.6 + L * 1.5, fx = dx / l * out * s, fz = dz / l * out * s, wL = w * (1 - 0.14 * L * s), kL = L && s < 0.2 ? 0 : s * (1 - 0.22 * L); wp.push(p[0] + nx * wL + fx, p[3] + 0.35 + L * 0.15, p[1] + nz * wL + fz, p[0] - nx * wL + fx, p[3] + 0.35 + L * 0.15, p[1] - nz * wL + fz); wuv.push(0, -p[4] / 9 - p[3] / 5, 1, -p[4] / 9 - p[3] / 5); /* this number must GROW downstream and downhill: the pattern travels towards larger values. It was the other way round until ZW-081, so the white water ran uphill */ wk.push(kL, kL); wl.push(L, L); if (i) { const k = (L * R.length + i - 1) * 2; wi.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(wuv, 2)); wg.setAttribute('k', new THREE.Float32BufferAttribute(wk, 1)); wg.setAttribute('lay', new THREE.Float32BufferAttribute(wl, 1)); wg.setIndex(wi);
  const white = new THREE.Mesh(wg, fallMat); white.renderOrder = 2; white.frustumCulled = false; scene.add(white);
  /* ---------- The Falls of Zeus (ZW-081), rebuilt after the owner's picture: a wide green wall, seven white veils of different widths,
     a broad calm turquoise pool. The land is shaped in worldgen.js (the lip, the 36 m wall, the pool's basin); here is the water.
     Everything is placed in the falls' own frame: u metres downstream of the lip, v metres across. */
  const fp = (u, v) => [F.x + F.fx * u + F.nx * v, F.z + F.fz * u + F.nz * v], sheet = (rows, cols, at) => { const pos = [], uv = [], col = [], idx = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const q = at(j / rows, i / cols * 2 - 1), xz = fp(q.u, q.v); pos.push(xz[0], q.y, xz[1]); uv.push(xz[0] / 14, xz[1] / 14); if (q.c) col.push(...q.c); if (j && i) { const k = (j - 1) * (cols + 1) + i - 1; idx.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  /* the shelf above the lip: the river spreads out, shallow and smooth, to the whole width of the lip */
  const shelfMat = water(0x1e5d5f, 0.02, 0.16, 0.3), shelf = new THREE.Mesh(sheet(14, 10, (a, b) => { const u = -60 + 57.2 * a; return { u, v: b * F.fanHalf(u), y: F.top + 0.04 }; }), shelfMat); shelf.renderOrder = 1; shelf.receiveShadow = true; scene.add(shelf);
  /* the pool: pale and clear over the sand at its shore, deep blue-green in the middle. The colour is given point by point, so it needs no picture */
  const poolMat = water(0xffffff, 0.011, 0.07, 0.2); poolMat.vertexColors = true; const PL = F.len * 1.035, PH = F.half * 1.035;
  const poolMesh = new THREE.Mesh(sheet(30, 22, (a, b) => { const u = -0.3 + (PL + 0.3) * a, v = b * PH * (u > 0 ? Math.sqrt(Math.max(0, 1 - (u / PL) ** 2)) : 1), e = 1 - Math.min(1, Math.hypot(Math.max(0, u) / F.len, v / F.half)), k = THREE.MathUtils.smoothstep(e, 0, 0.5), under = 1 - THREE.MathUtils.smoothstep(u, 2, 14);   /* e: 0 at the shore, 1 in the middle; under: beneath the falling water, where it is white and full of air */
    return { u, v, y: F.foot, c: [THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.20, 0.02, k), 0.5, under * 0.6), THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.66, 0.30, k), 0.8, under * 0.6), THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.56, 0.33, k), 0.78, under * 0.6), THREE.MathUtils.lerp(0.62, 0.97, THREE.MathUtils.smoothstep(e, 0, 0.3))] }; }), poolMat); poolMesh.renderOrder = 1; poolMesh.receiveShadow = true; scene.add(poolMesh);
  /* The veils (ZW-082 part 2), drawn the way the owner's own Blossom Falls scene draws them (assets/review/blossom/scene/waterfalls.js),
     which looks far more like water than the strips that were here. What it does, and so what this does:
       - each veil is a finely divided ribbon, not a strip: it rolls back over the lip, arcs outward, grows a quarter wider by the foot,
         and bulges in the middle across its width; and the ribbon itself surges in and out as it falls;
       - the streaks speed up on the way down, in three layers at three speeds, the second pushed about by the first;
       - the sides are feathered by the streaks themselves, so no veil has a straight edge;
       - it is thick in the middle of its width and thin at the sides: thin water is clear blue-green, thick water white; white where
         it rolls over the lip and whiter at the foot;
       - the big veils have a second, faster, fainter ribbon a little further out.
     Ours adds what this world needs: the far-and-near depth, the haze, and the day's brightness. */
  { const SU = 12, SV = 26, vp = [], vuv = [], vq = [], vs = [], vi = [], drop = F.top - F.foot;
    const ribbon = (v0, hw, n, layer) => { const base = vp.length / 3, launch = 3.6 + hw * 0.16 + layer * 1.1, flare = 0.24 + 0.1 * layer, wide = hw * (layer ? 1.06 : 1);
      for (let j = 0; j <= SV; j++) { const b = j / SV; for (let i = 0; i <= SU; i++) { const a = i / SU, u = -3.3 - 2.2 * (1 - b) ** 3 + launch * b ** 0.62 + Math.sin(a * Math.PI) * 0.9 * (0.3 + 0.7 * b), xz = fp(u, v0 + (a - 0.5) * 2 * wide * (1 + b * flare));
          vp.push(xz[0], F.top + 0.14 - (drop + 0.1) * b ** 1.48, xz[1]); vuv.push(a, b); vq.push(n * 3.71 + 1.2 + layer * 11.4, (0.5 + hw * 0.05) * (layer ? 0.65 : 1), (0.84 + hw * 0.014) * (layer ? 0.56 : 1), hw); vs.push((0.9 + ((n * 7) % 5) * 0.05) * (layer ? 1.28 : 1));
          if (i && j) { const k = base + (j - 1) * (SU + 1) + i - 1; vi.push(k, k + SU + 1, k + 1, k + 1, k + SU + 1, k + SU + 2); } } } };
    F.veils.forEach(([v0, hw], n) => { ribbon(v0, hw, n, 0); if (hw >= 6) ribbon(v0, hw, n, 1); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(vuv, 2)); g.setAttribute('q', new THREE.Float32BufferAttribute(vq, 4)); g.setAttribute('sp', new THREE.Float32BufferAttribute(vs, 1)); g.setIndex(vi); g.computeVertexNormals();
    /* q: x the veil's own number, y how thick it is, z how solid, w its half width (so that streaks are the same size on a wide veil as on a narrow one). sp: its own pace */
    const veilMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: wind, uFog: { value: new THREE.Color(0xa9c8e6) }, uDen: { value: 0.00013 }, uDim: dim },
      vertexShader: `#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 q; attribute float sp; uniform float uT; varying vec2 vUv; varying vec4 vQ; varying float vS; varying float vD; varying float vLit;
void main() { vUv = uv; vQ = q; vS = sp;
  /* the sheet surges in and out as it falls: most in the middle of the drop, still at the lip */
  float mid = smoothstep( 0.0, 0.25, uv.y ) * smoothstep( 1.0, 0.85, uv.y );
  vec3 pos = position + normal * ( sin( uv.y * 13.0 - uT * 5.2 * sp + uv.x * 5.0 + q.x ) * 0.42 + cos( uv.y * 23.0 - uT * 8.4 * sp - uv.x * 9.0 ) * 0.18 ) * mid;
  vLit = 0.78 + 0.22 * abs( normalize( normalMatrix * normal ).z );
  vec4 mv = modelViewMatrix * vec4( pos, 1.0 ); vD = -mv.z; gl_Position = projectionMatrix * mv;
#include <logdepthbuf_vertex>
}`,
      fragmentShader: `#include <logdepthbuf_pars_fragment>
varying vec2 vUv; varying vec4 vQ; varying float vS; varying float vD; varying float vLit; uniform float uT; uniform vec3 uFog; uniform float uDen; uniform float uDim;
float h( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h( i + vec2( 0.0, 1.0 ) ), h( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
float fb( vec2 p ) { float v = 0.0, a = 0.5; for ( int i = 0; i < 4; i++ ) { v += a * n( p ); p = p * vec2( 2.05, 1.92 ) + vec2( 3.1, 7.7 ); a *= 0.5; } return v; }
void main() {
#include <logdepthbuf_fragment>
  float u = vUv.x, v = vUv.y, seed = vQ.x, dens = vQ.y, solid = vQ.z, t = uT * vS, wd = vQ.w / 4.0;
  float acc = pow( v + 0.04, 0.82 );   /* slow as it rolls over the lip, quick below */
  /* three layers of streaks at three speeds. The numbers that multiply acc and t must keep their signs: the pattern travels DOWN (ZW-081) */
  float n1 = fb( vec2( u * 5.5 * wd + seed, acc * 6.3 - t * 2.2 ) );
  float n2 = fb( vec2( u * 13.5 * wd - seed * 1.7, acc * 10.8 - t * 3.5 ) + vec2( n1 * 0.35, 0.0 ) );
  float n3 = n( vec2( u * 28.0 * wd + seed * 2.3, acc * 15.6 - t * 4.9 ) );
  float streaks = smoothstep( 0.24, 0.82, n1 * 0.48 + n2 * 0.36 + n3 * 0.16 );
  float en = ( n1 - 0.5 ) * 0.18 + ( n2 - 0.5 ) * 0.09, edge = smoothstep( 0.0, 0.22, u + en ) * smoothstep( 1.0, 0.78, u + en );
  float top = smoothstep( 0.0, 0.07, v ), crest = smoothstep( 0.28, 0.04, v ) * 0.45, plunge = smoothstep( 0.68, 0.98, v ) * 0.75, core = sin( clamp( u, 0.0, 1.0 ) * 3.14159 );
  float foam = clamp( streaks * 0.78 + core * dens * 0.48 + crest + plunge, 0.0, 1.0 );
  float spark = pow( clamp( n2 * n3 * 1.55, 0.0, 1.0 ), 4.0 ) * 0.42;
  vec3 c = mix( vec3( 0.36, 0.85, 0.88 ), vec3( 1.0 ), smoothstep( 0.22, 0.78, foam ) ) * vLit + vec3( 1.0 ) * ( plunge * 0.32 + spark );
  float a = clamp( mix( streaks * 0.85, 1.0, dens * 0.55 * core ) * edge * top * solid, 0.0, 0.98 ); a = clamp( a + plunge * edge * 0.28 * solid, 0.0, 0.98 );
  if ( a < 0.015 ) discard;
  float f = 1.0 - exp( -uDen * uDen * vD * vD ); gl_FragColor = vec4( mix( min( c, vec3( 1.0 ) ) * uDim, uFog, f ), a ); }` });
    const m = new THREE.Mesh(g, veilMat); m.renderOrder = 2; m.frustumCulled = false; scene.add(m); }
  /* grey boulders, as in the picture: at the foot of the wall between the veils, round the shore, and standing in the pool. Made here, each a
     lumpy ball pressed flat, because the catalogue's rocks are brown. Dark and wet at the waterline. */
  { let sd = 211; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647, list = [], gaps = F.veils.map((q, i) => [q[0] + q[1], F.veils[i + 1] ? F.veils[i + 1][0] - F.veils[i + 1][1] : F.fan + 5]); gaps.unshift([-F.fan - 5, F.veils[0][0] - F.veils[0][1]]);
    for (const [a, b] of gaps) for (let k = 0; k < (b - a > 5 ? 3 : 2); k++) list.push([1.5 + rr() * 4.5, a + (b - a) * rr(), 1.6 + rr() * 2.2]);
    for (let k = 0; k < 30; k++) { const ang = (k + rr()) / 30 * 2.9 - 1.45, u = Math.cos(ang) * F.len * 0.99, v = Math.sin(ang) * F.half * 0.99; if (Math.abs(v) < 16 && u > F.len * 0.8) continue; /* the river's way out is left open */ list.push([Math.max(1, u), v, 1.2 + rr() * 2.4]); if (rr() < 0.5) list.push([Math.max(1, u * 0.96 + rr() * 3), v * 0.95 + rr() * 3, 0.8 + rr()]); }
    for (const q of [[16, -24, 2.6], [22, 30, 3.2], [34, -6, 2], [41, -38, 2.8], [52, 18, 3.6], [63, -14, 2.2], [70, 26, 1.8], [26, 6, 1.5], [47, 44, 2.1], [19, -27, 1.3], [55, 22, 1.6]]) list.push(q);
    const geo = new THREE.IcosahedronGeometry(1, 3) /* at 2 the big one in the pool showed its flat faces */, gp = geo.attributes.position, V3 = new THREE.Vector3(); for (let i = 0; i < gp.count; i++) { V3.fromBufferAttribute(gp, i); const k = 1 + 0.22 * Math.sin(V3.x * 3.1 + V3.y * 1.7) + 0.16 * Math.sin(V3.z * 4.3 - V3.x * 2.2) + 0.1 * Math.sin(V3.y * 6.1 + V3.z * 1.3); V3.multiplyScalar(k); gp.setXYZ(i, V3.x * 1.25, V3.y * 0.7, V3.z); } { /* rounded, not faceted: this ball's triangles do not share their corners, so working the normals out from the triangles gives flat faces. Each point is given the way a squashed ball faces there instead */ const gn = geo.attributes.normal; for (let i = 0; i < gp.count; i++) { V3.set(gp.getX(i) / 1.5625, gp.getY(i) / 0.49, gp.getZ(i)).normalize(); gn.setXYZ(i, V3.x, V3.y, V3.z); } }
    const mat = new THREE.MeshStandardMaterial({ color: 0x9a9c98, roughness: 0.92, metalness: 0 }), wetY = { value: F.foot }; mat.onBeforeCompile = (sh) => { sh.uniforms.uWet = wetY; sh.vertexShader = 'varying float vWy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWy = ( modelMatrix * instanceMatrix * vec4( position, 1.0 ) ).y;'); sh.fragmentShader = 'varying float vWy; uniform float uWet;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix( 0.42, 1.0, smoothstep( 0.15, 0.9, vWy - uWet ) );'); };
    const im = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(); list.forEach(([u, v, s], i) => { const xz = fp(u, v); E.set((rr() - 0.5) * 0.5, rr() * 6.28, (rr() - 0.5) * 0.5); M.compose(V3.set(xz[0], F.foot - 0.12 * s, xz[1]), Q.setFromEuler(E), new THREE.Vector3(s * (0.8 + 0.5 * rr()), s * (0.7 + 0.5 * rr()), s * (0.8 + 0.5 * rr()))); im.setMatrixAt(i, M); const g = 0.82 + 0.3 * rr(); im.setColorAt(i, C.setRGB(g, g, g * (0.96 + 0.06 * rr()))); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }
  /* where each veil lands: a patch of white, breathing, drawn out along the foot of the wall; and light mist. It is a calm fall, not a thundering one:
     the mist is thin and low, and the pool is still a few metres out. */
  const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let sd = 17; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { const a = rr() * 6.283, rad = rr() ** 0.7 * 120, px = 128 + Math.cos(a) * rad, py = 128 + Math.sin(a) * rad, sz = 4 + rr() * 14, g = x.createRadialGradient(px, py, 0, px, py, sz); g.addColorStop(0, `rgba(255,255,255,${(0.2 + rr() * 0.5) * (1 - rad / 128)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - sz, py - sz, sz * 2, sz * 2); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const lie = Math.atan2(-F.nz, F.nx), foam = []; F.veils.forEach(([v0, hw], n) => { for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0.85, depthWrite: false, color: 0xf6fbfd })), xz = fp(2.2 + i * 2.5, v0); m.rotation.x = -Math.PI / 2; m.rotation.z = lie; m.position.set(xz[0], F.foot + 0.07 + i * 0.03, xz[1]); m.renderOrder = 2; m.frustumCulled = false; scene.add(m); foam.push({ m, hw, ph: n * 1.7 + i * 2.6, i }); } });
  const mist = []; for (let i = 0; i < 36; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0, color: 0xeef6fa })); s.renderOrder = 3; scene.add(s); const q = F.veils[i % F.veils.length]; mist.push({ s, ph: (i * 0.618) % 1, v: q[0] + ((i * 37 % 19) / 9 - 1) * q[1], hw: q[1], low: i % 2 === 0 }); }
  tickers.push((t) => { for (const f of foam) { const b = 1 + 0.1 * Math.sin(t * (0.7 + 0.2 * f.i) + f.ph); f.m.scale.set(f.hw * (3.1 + 1.5 * f.i) * b, (7 + 6 * f.i) * (2 - b), 1); f.m.material.opacity = (f.i ? 0.45 : 0.85) * (0.85 + 0.15 * Math.sin(t * 1.3 + f.ph)); }
    for (const m of mist) { const u = (t * (m.low ? 0.16 : 0.09) + m.ph) % 1, xz = fp(1.5 + u * (m.low ? 5 : 10), m.v), sc = (m.low ? 5 : 8) + (m.low ? 9 : 20) * u + m.hw * 0.5; m.s.position.set(xz[0], F.foot + 1 + u * (m.low ? 5 : 17), xz[1]); m.s.scale.set(sc, sc, 1); m.s.material.opacity = (m.low ? 0.5 : 0.24) * Math.sin(Math.PI * u) ** 1.2; } });
  return { update, settled, stats, integrate, ready, groundMat, fallMat, sea, river: riv, pool: poolMesh, tiles };
}
