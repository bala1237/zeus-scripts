// What moves in the open world besides people and animals (ZW-054, item 1): the mill wheel turns, boats ride the water, cloth
// stirs in the wind, smoke rises from the huts and the fires, gulls wheel over the harbour and the city's shore.
//   const life = await createLife({ scene, built, places, heightAt, tickers });
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { river, falls } from './worldgen.js';

export async function createLife({ scene, built, places, heightAt, tickers, camera = null }) {
  const time = { value: 0 }, spots = built.spots, UP = new THREE.Vector3(0, 1, 0);

  // ---------- cloth: banners, awnings and sails ripple. Done in the vertex shader, in the world's own space, so all cloth moves alike.
  // The models are drawn in batches, so the place of each copy (instanceMatrix) comes into it.
  const seen = new Set(); built.root.traverse((o) => { const m = o.isMesh && o.material; if (!m || !m.name?.startsWith('cloth_') || seen.has(m)) return; seen.add(m);
    m.onBeforeCompile = (sh) => { sh.uniforms.uTime = time; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      mat4 wm = modelMatrix;
      #ifdef USE_INSTANCING
        wm = modelMatrix * instanceMatrix;
      #endif
      vec4 wp = wm * vec4( transformed, 1.0 ); vec3 wn = normalize( mat3( wm ) * objectNormal ); if ( dot( wn, vec3( 0.37, 0.11, 0.92 ) ) < 0.0 ) wn = -wn;
      wp.xyz += wn * ( sin( uTime * 2.1 + wp.y * 2.4 + wp.x * 1.3 + wp.z * 1.1 ) * 0.03 + sin( uTime * 3.5 + wp.y * 4.6 - wp.x * 2.1 ) * 0.012 );
      vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`); }; m.needsUpdate = true; });

  // ---------- boats ride the water: each rises, rolls and pitches a little on its own beat
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), boats = built.batchesOf('country_boat_fishing');
  tickers.push((t) => { for (const g of boats) { const ims = g.near ? g.full : g.far; g.list.forEach(([x, y, z, ry, s], i) => { const ph = x * 0.37 + z * 0.21; E.set(0.022 * Math.sin(t * 0.9 + ph), ry, 0.04 * Math.sin(t * 1.25 + ph * 1.7), 'YXZ'); M.compose(P.set(x, y + 0.05 * Math.sin(t * 1.1 + ph), z), Q.setFromEuler(E), S.setScalar(s)); for (const im of ims) im.setMatrixAt(i, M); }); for (const im of ims) im.instanceMatrix.needsUpdate = true; } });

  // ---------- the mill wheel: its own model, hung where the mill's frame expects it, turning with the stream
  if (spots.mill) { const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); const g = await loader.loadAsync('./models/country_mill-wheel.glb').catch(() => null);
    if (g) { const m = spots.mill, hang = new THREE.Group(), wheel = g.scene; wheel.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); wheel.position.y = -2.0; const axle = new THREE.Group(); axle.add(wheel); hang.add(axle);
      hang.position.copy(P.set(2.59, 1.99, 0.4).applyAxisAngle(UP, m.ry)).add(new THREE.Vector3(m.x, m.y, m.z)); hang.rotation.y = m.ry; scene.add(hang); tickers.push((t) => { axle.rotation.x = -t * 0.55; });
      millWater(hang, wheel); } }
  // ---------- rocks in the river (ZW-080). Fast water with nothing in it has nothing to break on. Boulders stand in the stream every
  // forty metres or so, wet and dark at the waterline; behind each a wake of foam is drawn out downstream, and round each a collar of
  // white where the water piles against it. Kept clear of the ford, the mill, the jetty and the boats.
  { const RV = river(), down = RV[0][3] >= RV[RV.length - 1][3] ? 1 : -1; let sd = 61; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const keep = [[places.ford.x, places.ford.z, 46]]; for (const k of ['mill', 'jetty', 'harbour']) if (spots[k]) keep.push([spots[k].x, spots[k].z, k === 'harbour' ? 160 : 34]); for (const g of boats) for (const b of g.list) keep.push([b[0], b[2], 16]); { const F = falls(); keep.push([F.x + F.fx * F.len / 2, F.z + F.fz * F.len / 2, F.len * 0.75 + 20]); } /* nor in the pool of the falls, which is still water with its own boulders */
    const list = []; for (let i = 0; i < RV.length - 1; i++) { const a = RV[i], b = RV[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; if (Math.abs(a[3] - b[3]) / l > 0.03 || a[3] < 0.6) continue;   /* not on the falls and rapids, which have their own white water, nor in the tidal mouth */
      const n = Math.floor(l / 40); for (let k = 0; k < n; k++) { const u = (k + 0.2 + r() * 0.6) / n, cluster = 1 + Math.floor(r() * 2.4), ac0 = (r() * 2 - 1) * 0.7; for (let c = 0; c < cluster; c++) { const ac = Math.max(-0.85, Math.min(0.85, ac0 + (r() - 0.5) * 0.35)), w = (a[2] + (b[2] - a[2]) * u) * 0.8, uu = u + (r() - 0.5) * 4 / l, x = a[0] + dx * uu - dz / l * w * ac, z = a[1] + dz * uu + dx / l * w * ac;
          if (keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr)) continue; list.push({ x, z, y: a[3] + (b[3] - a[3]) * uu, fx: dx / l * down, fz: dz / l * down, size: (c ? 0.5 : 0.8) + r() * (c ? 0.6 : 1.3), turn: r() * 6.28 }); } } }
    if (list.length) { const geo = new THREE.IcosahedronGeometry(1, 2), gp = geo.attributes.position, V3 = new THREE.Vector3(); for (let i = 0; i < gp.count; i++) { V3.fromBufferAttribute(gp, i); const k = 1 + 0.22 * Math.sin(V3.x * 3.1 + V3.y * 1.7) + 0.16 * Math.sin(V3.z * 4.3 - V3.x * 2.2) + 0.1 * Math.sin(V3.y * 6.1 + V3.z * 1.3); V3.multiplyScalar(k); gp.setXYZ(i, V3.x * 1.25, V3.y * 0.72, V3.z); } geo.computeVertexNormals();
      const rockTex = new THREE.TextureLoader().load('./ground/rock_face_03_diff.jpg'); rockTex.colorSpace = THREE.SRGBColorSpace; rockTex.wrapS = rockTex.wrapT = THREE.RepeatWrapping;
      const rockMat = new THREE.MeshStandardMaterial({ map: rockTex, color: 0x9a968d, roughness: 0.82, metalness: 0 });
      /* wet below, dry above: darker and shinier near the waterline */
      rockMat.onBeforeCompile = (sh) => { sh.vertexShader = 'varying float vUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vUp = position.y;'); sh.fragmentShader = 'varying float vUp;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix( 0.42, 1.0, smoothstep( -0.05, 0.42, vUp ) );').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( 0.25, roughnessFactor, smoothstep( -0.05, 0.42, vUp ) );'); };
      const rocks = new THREE.InstancedMesh(geo, rockMat, list.length); rocks.castShadow = true; rocks.receiveShadow = true; rocks.frustumCulled = false; scene.add(rocks);
      /* foam: a blotchy white picture that is slid along, shown through a shape */
      const blot = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 260; i++) { const px = r() * 128, py = r() * 128, sz = 3 + r() * 11; for (const [ox, oy] of [[0, 0], [128, 0], [-128, 0], [0, 128], [0, -128]]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, sz); g.addColorStop(0, `rgba(255,255,255,${0.35 + r() * 0.6})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px + ox - sz, py + oy - sz, sz * 2, sz * 2); } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
      const shape = (draw) => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 64, 128); draw(x); return new THREE.CanvasTexture(c); };
      /* the wake: narrow and strong at the rock (the top of the picture), spreading and fading downstream */
      const wakeShape = shape((x) => { for (let y = 0; y < 128; y++) { const u = y / 127, half = 6 + 24 * u ** 0.8, a = (1 - u) ** 1.15; const g = x.createLinearGradient(32 - half, 0, 32 + half, 0); const v = Math.round(255 * a), dim = Math.round(255 * a * 0.45); g.addColorStop(0, '#000'); g.addColorStop(0.2, `rgb(${v},${v},${v})`); g.addColorStop(0.5, `rgb(${dim},${dim},${dim})`); g.addColorStop(0.8, `rgb(${v},${v},${v})`); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, y, 64, 1); } });
      const wakeMap = blot.clone(); wakeMap.needsUpdate = true; wakeMap.repeat.set(1, 2.4);
      const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);   /* lying flat; the top of its picture towards -z */
      const wakes = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: wakeMap, alphaMap: wakeShape, color: 0xf4fafb, transparent: true, opacity: 0.92, depthWrite: false }), list.length); wakes.renderOrder = 3; wakes.frustumCulled = false; scene.add(wakes);
      /* the collar: a ring of foam hugging the rock */
      const ringShape = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64); const g = x.createRadialGradient(32, 32, 12, 32, 32, 31); g.addColorStop(0, '#000'); g.addColorStop(0.45, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
      const collarMap = blot.clone(); collarMap.needsUpdate = true; collarMap.repeat.set(1.6, 1.6);
      const collars = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: collarMap, alphaMap: ringShape, color: 0xf6fbfc, transparent: true, opacity: 0.9, depthWrite: false }), list.length); collars.renderOrder = 3; collars.frustumCulled = false; scene.add(collars);
      const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), PP = new THREE.Vector3(), SS = new THREE.Vector3();
      list.forEach((k, i) => { E.set((r() - 0.5) * 0.5, k.turn, (r() - 0.5) * 0.5); M.compose(PP.set(k.x, k.y - k.size * 0.22, k.z), Q.setFromEuler(E), SS.setScalar(k.size)); rocks.setMatrixAt(i, M);
        const yaw = Math.atan2(k.fx, k.fz), len = 5.5 * k.size + 2; E.set(0, yaw, 0); Q.setFromEuler(E);   /* the picture's top (-z) turned upstream, so that the wake runs downstream from the rock */
        M.compose(PP.set(k.x + k.fx * len * 0.5, k.y + 0.05, k.z + k.fz * len * 0.5), Q, SS.set(2.6 * k.size, 1, len)); wakes.setMatrixAt(i, M);
        M.compose(PP.set(k.x - k.fx * 0.25 * k.size, k.y + 0.06, k.z - k.fz * 0.25 * k.size), Q, SS.set(3.6 * k.size, 1, 3.6 * k.size)); collars.setMatrixAt(i, M); });
      tickers.push((t) => { wakeMap.offset.y = t * 0.5; collarMap.offset.y = t * 0.22; collarMap.offset.x = Math.sin(t * 0.3) * 0.05; }); } }

  // ---------- fish in the river (ZW-079): a shoal holding against the current under the surface near the camera, and now and then one
  // that jumps clear and falls back, with a ring where it left and where it lands. They keep to the stretch of river near the camera,
  // so there are only ever a few dozen however long the river is.
  if (camera) { const RV = river(), down = RV[0][3] >= RV[RV.length - 1][3] ? 1 : -1 /* which way along the list is downstream */; let sd = 23; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    /* a fish, half a metre long, lying along x with its nose at +x: a body, a tail and a back fin */
    const fishGeo = (() => { const body = new THREE.SphereGeometry(1, 10, 7); body.scale(0.25, 0.075, 0.045); const tail = new THREE.ConeGeometry(0.085, 0.16, 4); tail.rotateZ(-Math.PI / 2); tail.scale(1, 1, 0.18); tail.translate(-0.3, 0, 0); const fin = new THREE.ConeGeometry(0.05, 0.1, 3); fin.scale(1.6, 1, 0.15); fin.translate(0.02, 0.09, 0); return mergeGeometries([body, tail, fin].map((g) => g.toNonIndexed())); })();
    /* a place on the river: s is how far along the list of its points; across is -1 to 1 from bank to bank */
    /* Where the river drops between two of its points there is no level water to be in: the list's levels slope across the gap, but the
       water does not (ZW-085: fish hung in mid air in front of the new falls, half way between the lip and the pool). At the lip of the
       falls the water below is the pool, at the pool's level. On any other steep stretch (the cliff, rapids) the fish is moved
       downstream to the next level water. */
    const FL = falls(), at = (s, across, out, tries = 0) => { const i = Math.max(0, Math.min(RV.length - 2, Math.floor(s))), k = s - i, a = RV[i], b = RV[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, w = (a[2] + (b[2] - a[2]) * k) * 0.8, lip = Math.abs(a[4] - FL.along) < 1 || Math.abs(b[4] - FL.along) < 1;
      if (!lip && Math.abs(a[3] - b[3]) / l > 0.03 && tries < 8) return at(i + (down > 0 ? 1.05 : -0.05), across, out, tries + 1);
      out.x = a[0] + dx * k - dz / l * w * across; out.z = a[1] + dz * k + dx / l * w * across; out.y = lip ? Math.min(a[3], b[3]) : a[3] + (b[3] - a[3]) * k; out.fx = dx / l * down; out.fz = dz / l * down; out.seg = l; return out; };
    const nearest = () => { let best = 0, bd = 1e12; for (let i = 0; i < RV.length; i++) { const d = (RV[i][0] - camera.position.x) ** 2 + (RV[i][1] - camera.position.z) ** 2; if (d < bd) { bd = d; best = i; } } return [best, Math.sqrt(bd)]; };
    /* the shoal: dark shapes under the surface, facing upstream, drifting a little and flicking */
    const N = 110, shoal = new THREE.InstancedMesh(fishGeo, new THREE.MeshStandardMaterial({ color: 0x4d666c, roughness: 0.4, metalness: 0.25 }), N);   /* thirty-six dark ones could hardly be found (the owner: "hardly any") */ shoal.frustumCulled = false; shoal.castShadow = false; scene.add(shoal);
    const fish = Array.from({ length: N }, () => ({ ds: (r() * 2 - 1) * 1.2, across: (r() * 2 - 1) * 0.8, deep: 0.08 + r() * 0.22, ph: r() * 6.28, size: 1.0 + r() * 1.3, rate: 0.5 + r() * 0.9 }));
    /* the jumpers: silver, one at a time or two */
    const jumpMat = new THREE.MeshStandardMaterial({ color: 0xb9c7cd, roughness: 0.28, metalness: 0.55 }), ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 14, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.55, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const ring = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0, depthWrite: false, color: 0xf4fbff })); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; m.visible = false; scene.add(m); return m; };
    const jumpers = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(fishGeo, jumpMat); m.visible = false; m.castShadow = true; scene.add(m); return { m, out: ring(), back: ring(), wait: 0.5 + i * 0.9 + r() * 2, t: -1, p: {}, len: 0.9, high: 0.8, far: 1.2, size: 1 }; });
    const look = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), P4 = new THREE.Vector3(), S4 = new THREE.Vector3(), o = {}; let last = 0;
    tickers.push((t) => { const dt = Math.min(0.1, Math.max(0, t - last)); last = t; const [ni, nd] = nearest(); const show = nd < 420; shoal.visible = show; if (!show) { for (const j of jumpers) { j.m.visible = j.out.visible = j.back.visible = false; j.t = -1; } return; }
      for (let i = 0; i < N; i++) { const f = fish[i]; at(ni + f.ds + 0.04 * Math.sin(t * 0.21 * f.rate + f.ph), f.across + 0.12 * Math.sin(t * 0.33 * f.rate + f.ph * 2), o);
        E4.set(0, Math.atan2(o.fz, -o.fx) + 0.22 * Math.sin(t * 5.2 * f.rate + f.ph), 0); M4.compose(P4.set(o.x, o.y - f.deep, o.z), Q4.setFromEuler(E4), S4.setScalar(f.size)); shoal.setMatrixAt(i, M4); }   /* nose upstream: a fish holds its place against the current */
      shoal.instanceMatrix.needsUpdate = true;
      for (const j of jumpers) { if (j.t < 0) { j.wait -= dt; if (j.wait > 0) continue; camera.getWorldDirection(look); let found = false; for (let tries = 0; tries < 10 && !found; tries++) { at(ni + (r() * 2 - 1) * 1.1, (r() * 2 - 1) * 0.6, j.p); const dx = j.p.x - camera.position.x, dz = j.p.z - camera.position.z, dist = Math.hypot(dx, dz) || 1; found = dist > 6 && dist < 90 && (dx * look.x + dz * look.z) / dist > 0.72; }   /* in front of the camera and near enough to be seen, if the river is there; otherwise wherever the last try fell */ j.px = j.p.x; j.py = j.p.y; j.pz = j.p.z; j.fx = j.p.fx; j.fz = j.p.fz; if (r() < 0.5) { j.fx = -j.fx; j.fz = -j.fz; } j.t = 0; j.len = 0.8 + r() * 0.45; j.high = 0.7 + r() * 0.9; j.far = 1.1 + r() * 1.3; j.size = 1.3 + r() * 1.3; j.m.visible = true; }
        j.t += dt; const u = j.t / j.len, k = Math.min(1, u), y = j.py + j.high * 4 * k * (1 - k) - 0.05, x = j.px + j.fx * j.far * k, z = j.pz + j.fz * j.far * k;
        if (u <= 1) { E4.set(0, Math.atan2(-j.fz, j.fx), Math.atan2(j.high * 4 * (1 - 2 * k), j.far), 'YZX'); j.m.position.set(x, y, z); j.m.quaternion.setFromEuler(E4); j.m.scale.setScalar(j.size); } else j.m.visible = false;
        /* the rings: one where it broke the surface, one where it fell back, each opening and fading over a second and a half */
        for (const [rg, t0, rx, rz] of [[j.out, 0, j.px, j.pz], [j.back, j.len, j.px + j.fx * j.far, j.pz + j.fz * j.far]]) { const a = (j.t - t0) / 1.5; rg.visible = a > 0 && a < 1; if (rg.visible) { const sc = 0.3 + 2.2 * a * j.size; rg.position.set(rx, j.py + 0.03, rz); rg.scale.set(sc, sc, 1); rg.material.opacity = 0.85 * (1 - a) ** 1.4; } }
        if (j.t > j.len + 1.5) { j.t = -1; j.wait = 0.8 + r() * 3.2; } } }); }

  // ---------- the water that drives the mill wheel (ZW-078). The mill has a trough on posts that ends over the wheel. Water runs along
  // it, pours off its end onto the wheel, rides down in the paddles and is shed into the river, where it churns. The wheel's wood is wet.
  // Everything here hangs from the wheel's frame: its middle is the axle; y is up; the trough lies along -z, ending at z = -1.0, its
  // water 2.16 m above the axle; the river's surface is 1.84 m below the axle; the wheel is 1.9 m in radius and turns so that the side
  // under the trough goes down (as the axle's turning above, -0.55 a second).
  function millWater(hang, wheel) { const R = 1.9, HW = 0.28 /* half the width of the water on the wheel */, LIP = [2.2, -1.0], RIVER = -1.84, SPIN = 0.55;
    /* wet wood: darker, and with a sheen */
    wheel.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.7); o.material.roughness = Math.min(o.material.roughness ?? 1, 0.38); } });
    let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    /* a picture of falling water: a thin veil with many bright streaks in it. It tiles top to bottom, and is slid along to make the water run. */
    const streaks = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.fillStyle = 'rgba(255,255,255,0.2)'; x.fillRect(0, 0, 64, 256);
      for (let i = 0; i < 170; i++) { const px = r() * 64, len = 30 + r() * 130, py = r() * 256, a = 0.3 + r() * 0.7, w = 1 + r() * 4; for (const oy of [0, -256, 256]) { const g = x.createLinearGradient(0, py + oy, 0, py + oy + len); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px, py + oy, w, len); } }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const runs = [], water = (rep, speed, opacity, alphaMap = null) => { const map = streaks.clone(); map.needsUpdate = true; map.repeat.set(1, rep); runs.push([map, speed]); return new THREE.MeshBasicMaterial({ map, alphaMap, color: 0xeaf6fb, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }); };
    /* a band of water between two lines of points, its picture running from the first points to the last */
    const band = (A, B, mat, order = 4) => { const n = A.length, pos = [], uv = [], idx = []; for (let k = 0; k < n; k++) { pos.push(...A[k], ...B[k]); uv.push(0, 1 - k / (n - 1), 1, 1 - k / (n - 1)); if (k) { const q = (k - 1) * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.renderOrder = order; m.frustumCulled = false; hang.add(m); return m; };
    /* 1. the water in the trough, running towards the wheel */
    { const body = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 3.2), new THREE.MeshStandardMaterial({ color: 0x2f6f7c, roughness: 0.15, metalness: 0 })), run = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 3.2), water(1.6, 0.6, 0.8));
      for (const [o, dy] of [[body, 0], [run, 0.008]]) { o.rotation.x = -Math.PI / 2; o.position.set(0, LIP[0] + dy, LIP[1] - 1.6); hang.add(o); } run.renderOrder = 3;
      /* the model's own strip of water in the trough is a flat bright blue; its two ends showed under ours, so each is covered */
      for (const z of [LIP[1] + 0.01, LIP[1] - 3.21]) { const cap = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.12), new THREE.MeshStandardMaterial({ color: 0x2f6f7c, roughness: 0.2, metalness: 0, side: THREE.DoubleSide })); cap.position.set(0, LIP[0] - 0.05, z); hang.add(cap); } }
    /* 2. the pour: off the trough's end along the curve of falling water, onto the wheel. It has a front, a back and two sides, so that it has body from every side. */
    { const N = 9, V0 = 0.95, FALL = 0.34, path = (k, off) => { const tt = k / N * FALL; return [LIP[0] + 0.02 - 4.9 * tt * tt, LIP[1] - 0.05 + V0 * tt + off]; }, line = (x, off) => Array.from({ length: N + 1 }, (_, k) => { const [y, z] = path(k, off); return [x, y, z]; }), m = water(0.45, 2.0, 0.95);
      band(line(-HW, 0.07), line(HW, 0.07), m); band(line(-HW, -0.07), line(HW, -0.07), m); band(line(-HW, -0.07), line(-HW, 0.07), m); band(line(HW, -0.07), line(HW, 0.07), m); }
    /* 3. the water riding down on the wheel: a skin over the paddles on the side that goes down, and along both of its edges */
    { const N = 22, arc = (rad, x, t0, t1) => Array.from({ length: N + 1 }, (_, k) => { const th = t0 + (t1 - t0) * k / N; return [x, rad * Math.cos(th), -rad * Math.sin(th)]; });
      const up = water(1.2, 0.5, 0.75), low = water(1.0, 0.5, 0.4);
      band(arc(R + 0.03, -HW, 0.42, 1.75), arc(R + 0.03, HW, 0.42, 1.75), up); band(arc(R + 0.03, -HW, 1.75, 2.75), arc(R + 0.03, HW, 1.75, 2.75), low);
      for (const x of [-HW - 0.06, HW + 0.06]) { band(arc(R - 0.3, x, 0.42, 1.75), arc(R + 0.03, x, 0.42, 1.75), up); band(arc(R - 0.3, x, 1.75, 2.75), arc(R + 0.03, x, 1.75, 2.75), low); } }
    /* 4. the water leaving the wheel: curtains falling from the lower paddles to the river, fading in from above so that they have no top edge */
    { const fade = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#000'); g.addColorStop(0.55, '#aaa'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(0, 0, 8, 64); return new THREE.CanvasTexture(c); })();
      const m = water(0.8, 2.4, 0.85, fade), col = (x0, z0, x1, z1, top) => band([[x0, top, z0], [x0, RIVER, z0]], [[x1, top, z1], [x1, RIVER, z1]], m);
      for (const x of [-HW, 0, HW]) col(x, -1.95, x, -0.7, -0.35);   /* seen from the side */
      for (const z of [-1.75, -1.3, -0.9]) col(-HW - 0.05, z, HW + 0.05, z, -0.6); }   /* seen from the front */
    /* 5. drops: they leave the paddles on the side going down, keep the rim's speed, and fall to the river */
    const DROPS = 420, pos = new Float32Array(DROPS * 3), d = []; for (let i = 0; i < DROPS; i++) d.push({ t: Infinity });
    const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const drops = new THREE.Points(dg, new THREE.PointsMaterial({ map: dotTex, color: 0xf2fbff, size: 0.15, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false })); drops.frustumCulled = false; drops.renderOrder = 5; hang.add(drops);
    /* th: how far round from the top, towards the trough's side (0 the top, 1.57 the side, 3.14 the bottom). Some splash where the pour lands; most leave between the side and the bottom. */
    const born = (q) => { const th = r() < 0.3 ? 0.35 + r() * 0.5 : 0.9 + r() * 2.0, rr = R - r() * 0.3, sp = SPIN * rr; q.x = (r() * 2 - 1) * (HW + 0.05); q.y = rr * Math.cos(th); q.z = -rr * Math.sin(th); q.vy = -Math.sin(th) * sp + (th < 0.9 ? r() * 1.1 : -r() * 0.3); q.vz = -Math.cos(th) * sp + (r() - 0.5) * 0.5; q.vx = (r() - 0.5) * 0.5; q.t = 0; };
    /* 6. where it lands: flat rings of foam on the river under the wheel, opening and fading one after another */
    const foamTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 300; i++) { const a = r() * 6.283, rad = 10 + r() * 46, px = 64 + Math.cos(a) * rad, py = 64 + Math.sin(a) * rad, sz = 3 + r() * 8, g = x.createRadialGradient(px, py, 0, px, py, sz); g.addColorStop(0, `rgba(255,255,255,${0.35 + r() * 0.6})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - sz, py - sz, sz * 2, sz * 2); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const foam = []; for (let i = 0; i < 8; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0, depthWrite: false, color: 0xf6fcff })); f.rotation.x = -Math.PI / 2; f.position.set((i % 3 - 1) * 0.3, RIVER + 0.04 + i * 0.002, -0.5 - (i % 4) * 0.45); f.renderOrder = 3; hang.add(f); foam.push({ f, ph: i / 8, turn: i * 1.3 }); }
    let last = 0;
    tickers.push((t) => { const dt = Math.min(0.05, Math.max(0, t - last)); last = t; for (const [map, speed] of runs) map.offset.y = t * speed;
      for (let i = 0; i < DROPS; i++) { const q = d[i]; if (q.t === Infinity) { if (r() < dt * 1.8) born(q); else { pos[i * 3 + 1] = -99; continue; } }
        q.t += dt; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < RIVER) { q.t = Infinity; pos[i * 3 + 1] = -99; continue; } pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z; }
      dg.attributes.position.needsUpdate = true;
      for (const o of foam) { const u = (t * 0.33 + o.ph) % 1, sc = 1.0 + 2.6 * u; o.f.scale.set(sc, sc, 1); o.f.rotation.z = o.turn + t * 0.15; o.f.material.opacity = 0.9 * Math.sin(Math.PI * u) ** 1.3; } }); }

  // ---------- smoke: one cloud of points for every hearth. Each puff's place is worked out in the shader from its hearth and its age.
  const hearths = [...spots.huts.map((h) => [h.x, heightAt(h.x, h.z) + 3.95, h.z, 1]), ...built.lamps.filter((l) => l.kind === 'fire' && l.size).map((l) => [l.x, l.y + 0.6, l.z, 0.8])];
  if (hearths.length) { const PER = 16, n = hearths.length * PER, pos = new Float32Array(n * 3), seed = new Float32Array(n * 2); hearths.forEach((h, i) => { for (let k = 0; k < PER; k++) { pos.set(h.slice(0, 3), (i * PER + k) * 3); seed.set([(k + (i * 0.37) % 1) / PER, h[3] * (0.8 + 0.4 * ((k * 7 + i * 3) % 5) / 5)], (i * PER + k) * 2); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seed, 2));
    const smoke = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time, uScale: { value: 900 }, uDim: { value: 1 }, uFog: { value: new THREE.Color(0xa9c8e6) }, uDen: { value: 0.00013 } },
      vertexShader: `attribute vec2 seed; uniform float uT; uniform float uScale; varying float vA; varying float vD; void main(){ float age = fract(uT * 0.07 + seed.x); vec3 p = position; float h = age * 14.0 * seed.y; p.y += h; p.x += h * 0.32 + sin(uT * 0.6 + seed.x * 40.0) * (0.15 + age * 0.9); p.z += cos(uT * 0.5 + seed.x * 31.0) * (0.15 + age * 0.8); vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; vD = -mv.z; gl_PointSize = uScale * (0.9 + 3.2 * age) * seed.y / max(1.0, -mv.z); vA = smoothstep(0.0, 0.08, age) * (1.0 - age) * 0.85; }`,
      fragmentShader: `uniform float uDim; uniform vec3 uFog; uniform float uDen; varying float vA; varying float vD; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = vA * smoothstep(1.0, 0.25, r); if (a < 0.004) discard; float f = 1.0 - exp(-uDen * uDen * vD * vD); gl_FragColor = vec4(mix(vec3(0.78, 0.76, 0.74) * uDim, uFog, f), a); }` }));
    smoke.frustumCulled = false; smoke.renderOrder = 3; scene.add(smoke); }

  // ---------- gulls: small white birds that circle over the water, wings beating. One instanced draw.
  const homes = []; if (spots.harbour) for (let i = 0; i < 14; i++) homes.push([spots.harbour.x + 30, spots.harbour.z, 20 + i * 5, 12 + (i * 7) % 22]); for (let i = 0; i < 10; i++) homes.push([112, 4, 18 + i * 6, 14 + (i * 5) % 18]); if (spots.jetty) for (let i = 0; i < 4; i++) homes.push([spots.jetty.x, spots.jetty.z - 8, 10 + i * 5, 8 + i * 3 + (heightAt(spots.jetty.x, spots.jetty.z) || 0)]);
  { const g = new THREE.BufferGeometry(), v = [0, 0, 0.16, -0.62, 0, 0, 0, 0, -0.14, 0, 0, 0.16, 0, 0, -0.14, 0.62, 0, 0, 0, 0.02, 0.2, -0.05, 0, -0.2, 0.05, 0, -0.2]; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('tip', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 0, 1, 0, 0, 0]), 1)); g.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({ color: 0xf4f6f8, side: THREE.DoubleSide }); mat.onBeforeCompile = (sh) => { sh.uniforms.uTime = time; sh.vertexShader = 'uniform float uTime; attribute float tip;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed.y += tip * 0.3 * sin( uTime * 7.0 + instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2] );`); };
    const im = new THREE.InstancedMesh(g, mat, homes.length); im.frustumCulled = false; scene.add(im);
    tickers.push((t) => { time.value = t; homes.forEach(([x, z, r, h], i) => { const w = (i % 2 ? -1 : 1) * 7 / r, a = i * 1.9 + t * w; E.set(0, -a + (w > 0 ? Math.PI : 0), (w > 0 ? -1 : 1) * 0.35, 'YXZ'); M.compose(P.set(x + Math.cos(a) * r, h + 3 * Math.sin(t * 0.3 + i), z + Math.sin(a) * r * 0.8), Q.setFromEuler(E), S.setScalar(1.1)); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; }); }
  return { hearths: hearths.length, gulls: homes.length, boats: boats.reduce((n, g) => n + g.list.length, 0) };
}
