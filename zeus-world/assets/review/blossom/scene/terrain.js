import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createRng, fbm3D, ridged3D } from './noise.js';

// Shared curved cliff spine from far-left (u=0) to far-right rocky headland (u=1)
export const CLIFF_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-19.5, 0, 1.5),
  new THREE.Vector3(-14.2, 0, -3.2),
  new THREE.Vector3(-8.4, 0, -7.2),
  new THREE.Vector3(-1.8, 0, -10.4),
  new THREE.Vector3(5.6, 0, -12.1),
  new THREE.Vector3(12.6, 0, -13.1),
  new THREE.Vector3(18.6, 0, -13.4),
]);

export function getCliffFrame(u) {
  const clamped = Math.max(0, Math.min(1, u));
  const point = CLIFF_CURVE.getPoint(clamped);
  const tangent = CLIFF_CURVE.getTangent(clamped).normalize();
  // Outward normal pointing toward the lagoon (+Z / camera side)
  const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  return { point, tangent, normal };
}

export function getCliffCrestHeight(u) {
  // Smooth organic silhouette matching the reference image:
  // Tall on left (~10.2), slight bulge at mossy pillar (u~0.42),
  // gently stepping down to right cascades (~8.2 -> 7.3) and rocky headland (~6.4)
  const base = 10.3 - u * 3.4;
  const heroDip = -0.35 * Math.exp(-Math.pow((u - 0.27) / 0.1, 2));
  const mossyPillar = 1.05 * Math.exp(-Math.pow((u - 0.42) / 0.08, 2));
  const rightShelf = 0.4 * Math.exp(-Math.pow((u - 0.68) / 0.12, 2));
  const headlandDrop = u > 0.92 ? -Math.pow((u - 0.92) / 0.08, 2) * 3.2 : 0;
  return Math.max(2.0, base + heroDip + mossyPillar + rightShelf + headlandDrop);
}

// Waterfall zones along u (used for wet dark rock & mossy edge coloring)
export const WATERFALL_ZONES = [
  { u: 0.125, halfWidth: 0.042, strength: 0.72 }, // Far-left partial fall
  { u: 0.275, halfWidth: 0.082, strength: 1.0 },  // Hero broad main cascade
  { u: 0.435, halfWidth: 0.022, strength: 0.58 }, // Slender inner veil
  { u: 0.535, halfWidth: 0.032, strength: 0.78 }, // Right-center veil 1
  { u: 0.615, halfWidth: 0.048, strength: 0.92 }, // Right-center veil 2
  { u: 0.705, halfWidth: 0.046, strength: 0.88 }, // Right-center veil 3
  { u: 0.785, halfWidth: 0.036, strength: 0.72 }, // Far-right veil 4
  { u: 0.848, halfWidth: 0.028, strength: 0.56 }, // Gossamer rightmost veil
];

function getWaterfallProximity(u) {
  let maxP = 0;
  for (const z of WATERFALL_ZONES) {
    const d = Math.abs(u - z.u) / z.halfWidth;
    if (d < 1.5) {
      const p = Math.exp(-d * d * 1.1) * z.strength;
      if (p > maxP) maxP = p;
    }
  }
  return maxP;
}

function buildSculptedRock(radius, detail, scaleVec, seed, options = {}) {
  const {
    cragStrength = 0.28,
    flatBottom = false,
    wetHeight = null,
    worldY = 0,
    topColor = new THREE.Color('#b6b8b6'),
    midColor = new THREE.Color('#7c7d78'),
    mossColor = new THREE.Color('#4a7c34'),
    wetColor = new THREE.Color('#34484b'),
    mossAmount = 0.35,
  } = options;

  let geo = new THREE.IcosahedronGeometry(radius, detail);
  // IcosahedronGeometry is non-indexed by default; merge vertices for smooth organic rock normals!
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo, 1e-4);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();

    const n1 = ridged3D(dir.x * 2.2 + seed, dir.y * 2.2 + seed * 0.7, dir.z * 2.2 - seed, 4);
    const n2 = fbm3D(dir.x * 5.2 - seed, dir.y * 5.2, dir.z * 5.2 + seed, 4);
    const disp = 1 + (n1 - 0.35) * cragStrength + n2 * (cragStrength * 0.5);

    v.multiplyScalar(disp);
    v.multiply(scaleVec);

    if (flatBottom && v.y < -radius * scaleVec.y * 0.35) {
      v.y = -radius * scaleVec.y * 0.35 + (v.y + radius * scaleVec.y * 0.35) * 0.2;
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  const norm = geo.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ny = norm.getY(i);
    const wy = v.y + worldY;

    const shadeNoise = fbm3D(v.x * 1.4 + seed, v.y * 1.4, v.z * 1.4, 3) * 0.5 + 0.5;
    c.copy(midColor).lerp(topColor, Math.max(0, Math.min(1, ny * 0.65 + 0.35 + (shadeNoise - 0.5) * 0.25)));

    // Subtle moss on upper-facing ledges
    if (ny > 0.45 && mossAmount > 0) {
      const mNoise = fbm3D(v.x * 1.9 + 5, v.y * 1.9, v.z * 1.9 - 3, 3) * 0.5 + 0.5;
      const mFactor = Math.max(0, (ny - 0.45) / 0.55) * mossAmount * (0.4 + mNoise * 0.9);
      c.lerp(mossColor, Math.min(0.85, mFactor));
    }

    // Darkened wet rock near waterline
    if (wetHeight !== null && wy < wetHeight) {
      const wetT = Math.max(0, Math.min(1, (wetHeight - wy) / 0.95));
      c.lerp(wetColor, wetT * 0.72);
    }

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function buildMainCliffMesh(rockMat) {
  const segU = 140;
  const segV = 42;
  const geo = new THREE.BufferGeometry();

  const positions = new Float32Array((segU + 1) * (segV + 1) * 3);
  const uvs = new Float32Array((segU + 1) * (segV + 1) * 2);
  const colors = new Float32Array((segU + 1) * (segV + 1) * 3);
  const indices = [];

  const colorDryRock = new THREE.Color('#968b7c');
  const colorWarmOchre = new THREE.Color('#b89b78');
  const colorWetSlate = new THREE.Color('#1c4c52');
  const colorEmeraldMoss = new THREE.Color('#228436');
  const colorBrightMoss = new THREE.Color('#4eb43c');
  const colorDarkCrevice = new THREE.Color('#233834');
  const tmpColor = new THREE.Color();

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    const { point, normal } = getCliffFrame(u);
    const crestY = getCliffCrestHeight(u);
    const wfProx = getWaterfallProximity(u);

    // Mountain ridge behind the cliff rises higher on the left and slopes down toward the right headland
    const mountainExtra = Math.max(0, (1 - u * 1.05)) * 10.5 + 1.8;

    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = underwater toe, 0.55 = cliff rim, 1.0 = back mountain slope

      let height;
      let backOffset;

      if (v <= 0.56) {
        // Steep cliff face from y=-2.8 up to crestY
        const t = v / 0.56;
        height = -2.8 + t * (crestY + 2.8);
        // Subtle inward recess behind waterfalls, jutting outward at the bottom toe and mossy pillars
        const toeFlare = (1 - t) * (1 - t) * 1.4;
        const crestCurve = Math.pow(t, 3.2) * 1.65;
        const wfRecess = wfProx * Math.sin(t * Math.PI) * 1.15;
        backOffset = -toeFlare + crestCurve + wfRecess;
      } else {
        // Upper wooded mountain slope rising behind the cliff crest
        const t = (v - 0.56) / 0.44;
        const ridgeCurve = Math.sin(t * Math.PI * 0.72);
        height = crestY + ridgeCurve * mountainExtra;
        backOffset = 1.65 + t * 22.0;
      }

      // Fade right end steeply into the lake beyond u > 0.94
      if (u > 0.93) {
        const endT = (u - 0.93) / 0.07;
        height = height * (1 - endT * endT * 0.9) - endT * 2.4;
        backOffset += endT * 2.2;
      }

      // Compute base world position
      let x = point.x - normal.x * backOffset;
      let y = height;
      let z = point.z - normal.z * backOffset;

      // Sculpt craggy organic rock displacement
      const crag = ridged3D(x * 0.16, y * 0.22, z * 0.16, 4);
      const strata = Math.sin(y * 1.65 + fbm3D(x * 0.18, y * 0.18, z * 0.18, 2) * 2.2);
      const detail = fbm3D(x * 0.45, y * 0.45, z * 0.45, 3);

      const faceMask = v < 0.62 ? 1.0 : 0.65;
      const dispOut = ((crag - 0.38) * 1.85 + strata * 0.24 + detail * 0.55) * faceMask;
      // Reduce displacement directly under the main waterfall crest for clean sheet flow
      const cleanCrest = 1.0 - wfProx * (v > 0.44 && v < 0.62 ? 0.55 : 0.25);

      x += normal.x * dispOut * cleanCrest;
      z += normal.z * dispOut * cleanCrest;
      y += detail * 0.55;

      const idx = (iu * (segV + 1) + iv);
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = u * 10;
      uvs[idx * 2 + 1] = v * 5;

      // Rich painterly vertex coloring matching reference image:
      // - Lush emerald/teal moss & wet dark stone across the waterfall cliff face
      // - Warm weathered rocky gray/ochre on the right headland cliff (u > 0.84)
      // - Deep lush forest greens on the upper mountain slope
      const headlandWeight = THREE.MathUtils.smoothstep(u, 0.81, 0.94);
      const mossNoise = fbm3D(x * 0.32 + 2.5, y * 0.28, z * 0.32, 3) * 0.5 + 0.5;

      tmpColor.copy(colorDryRock).lerp(colorWarmOchre, Math.max(0, Math.min(1, strata * 0.45 + 0.45)));

      if (v <= 0.60) {
        // Cliff face: blend emerald moss & wet teal rock behind waterfalls
        const mossMask = (1.0 - headlandWeight * 0.78) * Math.max(0.18, mossNoise * 1.15);
        tmpColor.lerp(colorEmeraldMoss, Math.min(0.82, mossMask * 0.75));
        tmpColor.lerp(colorBrightMoss, Math.max(0, (mossNoise - 0.55) * 1.2) * (1 - headlandWeight * 0.7));

        // Wet dark teal-slate directly behind falling water
        tmpColor.lerp(colorWetSlate, Math.min(0.88, wfProx * 0.85));

        // Darken crevices and waterline base
        if (crag < 0.32) {
          tmpColor.lerp(colorDarkCrevice, (0.32 - crag) * 1.4);
        }
        if (y < 1.2) {
          tmpColor.lerp(colorWetSlate, THREE.MathUtils.clamp((1.2 - y) / 2.2, 0, 0.65));
        }
      } else {
        // Upper wooded mountain slope
        tmpColor.copy(colorEmeraldMoss).lerp(colorBrightMoss, mossNoise * 0.75);
        if (headlandWeight > 0.2) {
          tmpColor.lerp(colorDryRock, headlandWeight * 0.28);
        }
      }

      colors[idx * 3] = tmpColor.r;
      colors[idx * 3 + 1] = tmpColor.g;
      colors[idx * 3 + 2] = tmpColor.b;
    }
  }

  for (let iu = 0; iu < segU; iu++) {
    for (let iv = 0; iv < segV; iv++) {
      const a = iu * (segV + 1) + iv;
      const b = (iu + 1) * (segV + 1) + iv;
      const c = (iu + 1) * (segV + 1) + (iv + 1);
      const d = iu * (segV + 1) + (iv + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, rockMat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

export function createTerrain(rockTextures) {
  const group = new THREE.Group();
  const rng = createRng(108);

  const cliffMat = new THREE.MeshStandardMaterial({
    map: rockTextures.map,
    bumpMap: rockTextures.bumpMap,
    bumpScale: 0.58,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.04,
  });

  const boulderMat = new THREE.MeshStandardMaterial({
    map: rockTextures.map,
    bumpMap: rockTextures.bumpMap,
    bumpScale: 0.52,
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.04,
  });

  // 1. Sculpted curved waterfall cliff & wooded mountain backdrop
  const mainCliff = buildMainCliffMesh(cliffMat);
  group.add(mainCliff);

  // 2. Dramatic craggy rocky headland buttresses on the far right (matching photo right cliff)
  const headlandRocks = [
    { pos: [15.4, 2.2, -12.8], r: 2.8, scale: [1.15, 1.45, 0.95], seed: 11 },
    { pos: [17.4, 2.5, -13.1], r: 2.9, scale: [1.2, 1.55, 1.05], seed: 23 },
    { pos: [19.2, 1.8, -13.2], r: 2.3, scale: [1.05, 1.35, 0.95], seed: 37 },
    { pos: [16.5, 0.4, -11.9], r: 1.9, scale: [1.2, 0.85, 0.85], seed: 47 },
  ];
  for (const hr of headlandRocks) {
    const geo = buildSculptedRock(hr.r, 3, new THREE.Vector3(...hr.scale), hr.seed, {
      cragStrength: 0.34,
      worldY: hr.pos[1],
      wetHeight: 0.9,
      topColor: new THREE.Color('#b6a48e'),
      midColor: new THREE.Color('#776c60'),
      mossColor: new THREE.Color('#3f7a2c'),
      wetColor: new THREE.Color('#2c3c3e'),
      mossAmount: 0.55,
    });
    const m = new THREE.Mesh(geo, boulderMat);
    m.position.set(...hr.pos);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // 3. Craggy mossy rock outcrops jutting between the waterfall curtains for extra 3D depth
  const cliffRibs = [
    { u: 0.19, y: 3.1, r: 1.45, scale: [0.95, 1.85, 0.9] },
    { u: 0.38, y: 3.8, r: 1.9, scale: [1.25, 2.05, 1.05] },
    { u: 0.48, y: 2.6, r: 1.35, scale: [0.9, 1.65, 0.9] },
    { u: 0.66, y: 2.3, r: 1.1, scale: [0.7, 1.45, 0.75] },
    { u: 0.82, y: 2.0, r: 1.2, scale: [0.75, 1.5, 0.8] },
  ];
  cliffRibs.forEach((rib, idx) => {
    const { point, normal } = getCliffFrame(rib.u);
    const geo = buildSculptedRock(rib.r, 4, new THREE.Vector3(...rib.scale), 70 + idx * 13, {
      cragStrength: 0.52,
      worldY: rib.y,
      wetHeight: 1.6,
      topColor: new THREE.Color('#42a638'),
      midColor: new THREE.Color('#285e3c'),
      mossColor: new THREE.Color('#56c83e'),
      wetColor: new THREE.Color('#1d4c50'),
      mossAmount: 0.78,
    });
    const m = new THREE.Mesh(geo, boulderMat);
    m.position.set(point.x + normal.x * 0.25, rib.y, point.z + normal.z * 0.25);
    m.rotation.set(0.08 * (idx % 2 ? 1 : -1), idx * 0.9, 0.06);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });

  // 4. Iconic foreground gray water boulder sitting out in the turquoise lagoon
  const waterBoulderPos = new THREE.Vector3(-2.3, 0.32, 9.2);
  const waterBoulderGeo = buildSculptedRock(1.85, 4, new THREE.Vector3(1.28, 0.86, 1.04), 19, {
    cragStrength: 0.32,
    flatBottom: true,
    worldY: waterBoulderPos.y,
    wetHeight: 0.55,
    topColor: new THREE.Color('#cfd3d2'),
    midColor: new THREE.Color('#868a88'),
    mossColor: new THREE.Color('#5a7a4a'),
    wetColor: new THREE.Color('#3d5458'),
    mossAmount: 0.16,
  });
  const waterBoulder = new THREE.Mesh(waterBoulderGeo, boulderMat);
  waterBoulder.position.copy(waterBoulderPos);
  waterBoulder.rotation.y = 0.42;
  waterBoulder.castShadow = true;
  waterBoulder.receiveShadow = true;
  group.add(waterBoulder);

  // 5. Bottom-left foreground rocky shore & mossy bank (framing the bottom-left like the photo)
  const shoreRocks = [
    // Main stepped rocky bank on bottom-left
    { pos: [-7.6, 1.25, 16.4], r: 2.9, scale: [1.55, 0.95, 1.25], rot: [0.1, 0.4, -0.15], seed: 101 },
    { pos: [-5.5, 0.55, 15.6], r: 2.1, scale: [1.35, 0.78, 1.15], rot: [0.05, -0.3, -0.1], seed: 112 },
    { pos: [-9.8, 2.3, 14.8], r: 3.3, scale: [1.4, 1.25, 1.3], rot: [0.12, 0.8, 0.08], seed: 125 },
    { pos: [-11.5, 1.4, 11.2], r: 3.4, scale: [1.5, 1.1, 1.4], rot: [0, 0.2, 0], seed: 138 },
    // Lower front-left flat-ish pale stone right next to the lotuses
    { pos: [-5.2, -0.1, 18.8], r: 1.55, scale: [1.35, 0.62, 1.15], rot: [0.08, 0.5, 0.04], seed: 149 },
    { pos: [-6.8, 0.45, 19.4], r: 1.35, scale: [1.1, 0.75, 1.05], rot: [-0.05, 0.2, 0.1], seed: 157 },
    // Mid-left shoreline stepping stones toward the water boulder
    { pos: [-6.4, 0.15, 12.2], r: 1.9, scale: [1.3, 0.65, 1.1], rot: [0, 0.7, 0], seed: 163 },
    { pos: [-8.4, 0.5, 8.6], r: 2.3, scale: [1.25, 0.85, 1.2], rot: [0.05, -0.5, 0], seed: 171 },
    // Left flank bank supporting the overhanging cherry blossom tree
    { pos: [-13.6, 2.6, 13.8], r: 4.2, scale: [1.35, 1.15, 1.5], rot: [0, 0.3, 0], seed: 189 },
  ];

  for (const sr of shoreRocks) {
    const geo = buildSculptedRock(sr.r, 4, new THREE.Vector3(...sr.scale), sr.seed, {
      cragStrength: 0.32,
      flatBottom: true,
      worldY: sr.pos[1],
      wetHeight: 0.45,
      topColor: new THREE.Color('#c2bdb2'),
      midColor: new THREE.Color('#7f786b'),
      mossColor: new THREE.Color('#5a8634'),
      wetColor: new THREE.Color('#3b4e4c'),
      mossAmount: 0.38,
    });
    const m = new THREE.Mesh(geo, boulderMat);
    m.position.set(...sr.pos);
    m.rotation.set(...sr.rot);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // Scattered smaller shore stones for natural grounding
  for (let i = 0; i < 14; i++) {
    const sx = -4.2 - rng() * 5.8;
    const sz = 13.2 + rng() * 6.5;
    const sy = -0.15 + rng() * 0.55;
    const r = 0.32 + rng() * 0.48;
    const geo = buildSculptedRock(r, 2, new THREE.Vector3(1.1 + rng() * 0.4, 0.65 + rng() * 0.3, 1.0 + rng() * 0.3), 210 + i * 7, {
      cragStrength: 0.25,
      worldY: sy,
      wetHeight: 0.3,
      topColor: new THREE.Color('#b6b2a8'),
      midColor: new THREE.Color('#757168'),
      mossColor: new THREE.Color('#4f7e32'),
      mossAmount: 0.3,
    });
    const m = new THREE.Mesh(geo, boulderMat);
    m.position.set(sx, sy, sz);
    m.rotation.set(rng() * 0.5, rng() * Math.PI * 2, rng() * 0.5);
    m.receiveShadow = true;
    group.add(m);
  }

  // 6. Submerged turquoise lagoon floor
  const bedGeo = new THREE.PlaneGeometry(180, 180, 32, 32);
  bedGeo.rotateX(-Math.PI / 2);
  const bedPos = bedGeo.attributes.position;
  for (let i = 0; i < bedPos.count; i++) {
    const bx = bedPos.getX(i);
    const bz = bedPos.getZ(i);
    const undulation = fbm3D(bx * 0.04, 0, bz * 0.04, 3) * 1.4;
    bedPos.setY(i, -3.2 + undulation);
  }
  bedGeo.computeVertexNormals();
  const bedMat = new THREE.MeshStandardMaterial({
    color: '#116c7a',
    roughness: 0.95,
    metalness: 0.0,
  });
  const bedMesh = new THREE.Mesh(bedGeo, bedMat);
  group.add(bedMesh);

  return {
    group,
    waterBoulderPos,
  };
}
