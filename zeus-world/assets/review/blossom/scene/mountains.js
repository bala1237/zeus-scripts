import * as THREE from 'three';
import { createRng, fbm2D, ridged3D } from './noise.js';
import { getDistanceToRiver, getRiverFrame } from './river.js';

// Shared exact height sampler for valley hills so terrain AND trees always align 100% with zero floating trees!
const VALLEY_WIDTH = 230;
const VALLEY_DEPTH = 170;
const VALLEY_OFFSET_X = 22;
const VALLEY_OFFSET_Z = 90;

function sampleValleyHeight(wx, wz) {
  const lx = wx - VALLEY_OFFSET_X;
  const lz = wz - VALLEY_OFFSET_Z;

  const { dist, halfWidth } = getDistanceToRiver(wx, wz);

  // Keep the waterfall lagoon & foreground shore zone submerged & completely open
  const lagoonClear = THREE.MathUtils.smoothstep(wz, 21.0, 36.0);
  const eastBankStart = THREE.MathUtils.smoothstep(wx, 24.0, 38.0) * THREE.MathUtils.smoothstep(wz, 10.0, 28.0);
  const westBankStart = THREE.MathUtils.smoothstep(-wx, 10.0, 24.0) * THREE.MathUtils.smoothstep(wz, 18.0, 34.0);
  const valleyMask = Math.max(lagoonClear, eastBankStart, westBankStart);

  const bankDist = dist - halfWidth * 0.94;
  let height;
  if (bankDist < 0) {
    const bedDepth = Math.min(1, -bankDist / (halfWidth * 0.7));
    height = -0.35 - bedDepth * 2.2;
  } else {
    const gentleRise = Math.pow(Math.min(1, bankDist / 28.0), 1.35) * 9.0;
    const mountainWall = Math.pow(Math.max(0, (bankDist - 20.0) / 56.0), 1.6) * 26.0;
    const hillNoise = (fbm2D(wx * 0.024 + 3.1, wz * 0.024 - 1.7, 4) * 0.5 + 0.5) * 6.8;
    const cragNoise = ridged3D(wx * 0.02, 0.5, wz * 0.02, 4) * (mountainWall * 0.45 + 1.8);

    const rawHill = 0.25 + gentleRise + mountainWall + hillNoise * THREE.MathUtils.smoothstep(bankDist, 1.5, 16.0) + cragNoise;
    height = THREE.MathUtils.lerp(-3.5, rawHill, valleyMask);
  }

  // Keep Original View camera vantage point clear & open
  const camClearDist = Math.hypot(wx - (-0.5), wz - 27.4);
  if (camClearDist < 15.0) {
    const clearT = THREE.MathUtils.smoothstep(camClearDist, 6.5, 15.0);
    height = THREE.MathUtils.lerp(-2.8, height, clearT);
  }

  // Soft perimeter taper below waterline
  const edgeX = Math.abs(lx) / (VALLEY_WIDTH * 0.5);
  const edgeZ = Math.abs(lz) / (VALLEY_DEPTH * 0.5);
  const borderFade = THREE.MathUtils.smoothstep(Math.max(edgeX, edgeZ), 0.86, 1.0);
  return THREE.MathUtils.lerp(height, -4.0, borderFade);
}

function buildDistantMountainPeak(options) {
  const {
    radiusX,
    radiusZ,
    peakHeight,
    seed,
    segR = 46,
    segA = 46,
    baseColor,
    midColor,
    ridgeColor,
    snowTint = 0,
  } = options;

  const geo = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2, segR, segA);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const cSnow = new THREE.Color('#e4f4fc');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / radiusX;
    const nz = z / radiusZ;
    const r = Math.hypot(nx, nz);

    const env = Math.max(0, 1.0 - r * r);
    const smoothEnv = env * env * (3 - 2 * env);

    // Natural broad alpine ridge silhouette (smooth sweeping shoulders, never needle-spiky)
    const ridge1 = ridged3D(nx * 1.45 + seed, 0.35, nz * 1.45 - seed * 0.7, 4);
    const ridge2 = ridged3D(nx * 3.1 - seed, 1.2, nz * 3.1 + seed, 3);
    const warp = fbm2D(nx * 1.4 + seed, nz * 1.4, 3) * 0.25;

    const h = -3.4 + smoothEnv * peakHeight * (0.48 + ridge1 * 0.56 + ridge2 * 0.16 + warp * 0.2);
    pos.setY(i, h);

    const hNorm = THREE.MathUtils.clamp((h + 1.0) / (peakHeight * 1.02), 0, 1);

    c.copy(baseColor).lerp(midColor, THREE.MathUtils.smoothstep(hNorm, 0.08, 0.55));
    c.lerp(ridgeColor, THREE.MathUtils.smoothstep(hNorm, 0.48, 0.90));
    if (snowTint > 0 && hNorm > 0.72) {
      c.lerp(cSnow, THREE.MathUtils.smoothstep(hNorm, 0.72, 0.98) * snowTint);
    }

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildValleyTerrain(valleyMat) {
  const segX = 115;
  const segZ = 100;

  const geo = new THREE.PlaneGeometry(VALLEY_WIDTH, VALLEY_DEPTH, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cSandWet = new THREE.Color('#5a6d56');
  const cLushMeadow = new THREE.Color('#48aa34');
  const cDeepForest = new THREE.Color('#1f6e30');
  const cSunlitGrass = new THREE.Color('#80ce38');
  const cHighRock = new THREE.Color('#7a8278');
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + VALLEY_OFFSET_X;
    const wz = pos.getZ(i) + VALLEY_OFFSET_Z;
    const height = sampleValleyHeight(wx, wz);

    pos.setXYZ(i, wx, height, wz);

    const nCol = fbm2D(wx * 0.055, wz * 0.055, 3) * 0.5 + 0.5;
    if (height < 0.7) {
      c.copy(cSandWet).lerp(cLushMeadow, THREE.MathUtils.clamp((height + 0.4) / 1.1, 0, 1));
    } else if (height < 9.5) {
      c.copy(cLushMeadow).lerp(cSunlitGrass, nCol * 0.65);
      c.lerp(cDeepForest, THREE.MathUtils.smoothstep(height, 3.5, 9.5) * 0.52);
    } else {
      c.copy(cDeepForest).lerp(cLushMeadow, nCol * 0.35);
      c.lerp(cHighRock, THREE.MathUtils.smoothstep(height, 14.0, 28.0) * 0.72);
    }

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, valleyMat);
  mesh.receiveShadow = true;
  return mesh;
}

function createCrossedTreeGeometry() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const planes = [
    { rotY: 0, rotX: 0.12, scale: 1.0 },
    { rotY: Math.PI / 3, rotX: -0.12, scale: 0.96 },
    { rotY: (2 * Math.PI) / 3, rotX: 0.1, scale: 0.94 },
  ];
  const baseQuad = [
    [-0.5, -0.45, 0, 0, 0],
    [0.5, -0.45, 0, 1, 0],
    [0.5, 0.55, 0, 1, 1],
    [-0.5, 0.55, 0, 0, 1],
  ];

  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();

  let vIdx = 0;
  for (const p of planes) {
    euler.set(p.rotX, p.rotY, 0, 'YXZ');
    quat.setFromEuler(euler);
    for (const [qx, qy, qz, u, tv] of baseQuad) {
      v.set(qx * p.scale, qy * p.scale, qz * p.scale).applyQuaternion(quat);
      n.copy(v).add(new THREE.Vector3(0, 0.4, 0)).normalize();
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(u, tv);
    }
    indices.push(vIdx, vIdx + 1, vIdx + 2, vIdx, vIdx + 2, vIdx + 3);
    vIdx += 4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function createMountainsAndValley(rockTextures, foliageClusterTexture) {
  const group = new THREE.Group();
  const rng = createRng(824);

  // Clean atmospheric material for distant mountains (avoids stretched stripe artifacts on tall peaks)
  const distantMountainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
  });

  const valleyMat = new THREE.MeshStandardMaterial({
    map: rockTextures.map,
    bumpMap: rockTextures.bumpMap,
    bumpScale: 0.25,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.01,
  });

  // =========================================================================
  // 1. MAJESTIC SURROUNDING MOUNTAIN RANGES (Balanced to leave bright sky & clouds!)
  // =========================================================================
  const peakSpecs = [
    // Layered misty mountain peaks rising gracefully behind the left/center waterfall ridge
    {
      pos: [-58, 0, -96],
      radiusX: 56,
      radiusZ: 46,
      peakHeight: 44,
      seed: 1.4,
      baseColor: new THREE.Color('#226d42'),
      midColor: new THREE.Color('#3f846e'),
      ridgeColor: new THREE.Color('#7ca6bc'),
      snowTint: 0.35,
    },
    {
      pos: [-8, 0, -118],
      radiusX: 64,
      radiusZ: 48,
      peakHeight: 46,
      seed: 4.8,
      baseColor: new THREE.Color('#287252'),
      midColor: new THREE.Color('#4a8e84'),
      ridgeColor: new THREE.Color('#86b0c8'),
      snowTint: 0.42,
    },
    // Gentler far-right misty horizon mountains leaving lots of vivid blue sky & clouds!
    {
      pos: [64, 0, -132],
      radiusX: 62,
      radiusZ: 46,
      peakHeight: 34,
      seed: 9.2,
      baseColor: new THREE.Color('#327d64'),
      midColor: new THREE.Color('#5a9aa0'),
      ridgeColor: new THREE.Color('#96bed4'),
      snowTint: 0.25,
    },
    {
      pos: [128, 0, -96],
      radiusX: 56,
      radiusZ: 48,
      peakHeight: 32,
      seed: 13.7,
      baseColor: new THREE.Color('#327e66'),
      midColor: new THREE.Color('#5c9ca4'),
      ridgeColor: new THREE.Color('#9ac0d6'),
      snowTint: 0.2,
    },
    // Western flank mountain range framing left side of valley
    {
      pos: [-82, 0, -10],
      radiusX: 48,
      radiusZ: 54,
      peakHeight: 42,
      seed: 18.1,
      baseColor: new THREE.Color('#1f6c38'),
      midColor: new THREE.Color('#3a8056'),
      ridgeColor: new THREE.Color('#74969a'),
      snowTint: 0.2,
    },
    {
      pos: [-66, 0, 68],
      radiusX: 52,
      radiusZ: 58,
      peakHeight: 46,
      seed: 22.5,
      baseColor: new THREE.Color('#207038'),
      midColor: new THREE.Color('#3d8456'),
      ridgeColor: new THREE.Color('#789896'),
      snowTint: 0.25,
    },
    // Eastern mountain ridge framing right side of winding valley river
    {
      pos: [104, 0, 48],
      radiusX: 54,
      radiusZ: 56,
      peakHeight: 46,
      seed: 27.3,
      baseColor: new THREE.Color('#247440'),
      midColor: new THREE.Color('#428a62'),
      ridgeColor: new THREE.Color('#7ea2ac'),
      snowTint: 0.3,
    },
    {
      pos: [118, 0, 132],
      radiusX: 58,
      radiusZ: 54,
      peakHeight: 50,
      seed: 31.9,
      baseColor: new THREE.Color('#26724c'),
      midColor: new THREE.Color('#488c7a'),
      ridgeColor: new THREE.Color('#86acc0'),
      snowTint: 0.38,
    },
    // Distant southern range closing far end of valley
    {
      pos: [10, 0, 162],
      radiusX: 66,
      radiusZ: 48,
      peakHeight: 48,
      seed: 37.4,
      baseColor: new THREE.Color('#247046'),
      midColor: new THREE.Color('#468a72'),
      ridgeColor: new THREE.Color('#84a8bc'),
      snowTint: 0.35,
    },
  ];

  for (const spec of peakSpecs) {
    const geo = buildDistantMountainPeak(spec);
    const mesh = new THREE.Mesh(geo, distantMountainMat);
    mesh.position.set(...spec.pos);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // =========================================================================
  // 2. SCULPTED LUSH VALLEY TERRAIN ALONG THE WINDING RIVER
  // =========================================================================
  const valleyMesh = buildValleyTerrain(valleyMat);
  group.add(valleyMesh);

  // =========================================================================
  // 3. LUSH VALLEY TREES & RIVERSIDE GROVES (100% Grounded via sampleValleyHeight!)
  // =========================================================================
  const treeGeo = createCrossedTreeGeometry();
  const treeMat = new THREE.MeshStandardMaterial({
    map: foliageClusterTexture,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.74,
    metalness: 0.02,
  });

  const treePalette = [
    new THREE.Color('#1e7c30'),
    new THREE.Color('#2e9c34'),
    new THREE.Color('#4ab836'),
    new THREE.Color('#74ce38'),
    new THREE.Color('#218c4a'),
    new THREE.Color('#9ad83c'),
  ];

  const treeInstances = [];
  for (let i = 0; i < 420; i++) {
    const t = 0.20 + rng() * 0.78;
    const { point, right, width } = getRiverFrame(t);
    const side = rng() > 0.5 ? 1 : -1;
    const distFromBank = width * 0.5 + 2.4 + Math.pow(rng(), 0.78) * 34.0;

    const tx = point.x + right.x * side * distFromBank + (rng() - 0.5) * 4.5;
    const tz = point.z + right.z * side * distFromBank + (rng() - 0.5) * 4.5;

    // Sample EXACT terrain height — skip any point underwater or right on the wet shoreline!
    const ty = sampleValleyHeight(tx, tz);
    if (ty < 0.85) continue;

    // Keep Valley River camera sightline clean
    if (Math.hypot(tx - 26.5, tz - 78.0) < 10.5) continue;

    const s = 3.2 + rng() * 3.8;
    const col = treePalette[Math.floor(rng() * treePalette.length)].clone();
    col.offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.45) * 0.08);
    treeInstances.push({
      pos: new THREE.Vector3(tx, ty + s * 0.32, tz),
      scale: new THREE.Vector3(s * (0.9 + rng() * 0.35), s * (0.85 + rng() * 0.45), s * (0.9 + rng() * 0.35)),
      rotY: rng() * Math.PI * 2,
      color: col,
    });
  }

  const treeInst = new THREE.InstancedMesh(treeGeo, treeMat, treeInstances.length);
  treeInst.castShadow = true;
  treeInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  treeInstances.forEach((tr, idx) => {
    dummy.position.copy(tr.pos);
    dummy.rotation.set(0, tr.rotY, 0);
    dummy.scale.copy(tr.scale);
    dummy.updateMatrix();
    treeInst.setMatrixAt(idx, dummy.matrix);
    treeInst.setColorAt(idx, tr.color);
  });
  treeInst.instanceMatrix.needsUpdate = true;
  if (treeInst.instanceColor) treeInst.instanceColor.needsUpdate = true;
  group.add(treeInst);

  return { group };
}
