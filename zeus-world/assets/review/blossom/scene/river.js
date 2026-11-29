import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createRng, fbm3D, ridged3D } from './noise.js';

// Shared winding valley river spine flowing OUT of the turquoise waterfall lagoon into a sunlit mountain valley
export const RIVER_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(6.0, 0, 2.0),     // Lagoon outflow near right-center falls
  new THREE.Vector3(14.5, 0, 14.5),   // Sweeping right past the foreground lagoon
  new THREE.Vector3(24.0, 0, 32.0),   // First scenic bend into the valley
  new THREE.Vector3(15.5, 0, 56.0),   // Graceful S-curve back toward center-right
  new THREE.Vector3(31.0, 0, 84.0),   // Broad sweeping bend between mountain flanks
  new THREE.Vector3(52.0, 0, 118.0),  // Flowing onward toward the distant valley gap
  new THREE.Vector3(68.0, 0, 155.0),  // Far valley exit
]);

export function getRiverWidth(t) {
  // Starts broad where it merges seamlessly with the lagoon, narrows into an active valley river,
  // then gently widens through the lower valley
  const lagoonFlare = 11.5 * Math.exp(-Math.pow(t / 0.14, 2));
  const baseWidth = 9.5 + Math.sin(t * Math.PI * 3.0) * 1.6 + t * 5.0;
  return baseWidth + lagoonFlare;
}

export function getRiverFrame(t) {
  const clamped = Math.max(0, Math.min(1, t));
  const point = RIVER_CURVE.getPoint(clamped);
  const tangent = RIVER_CURVE.getTangent(clamped).normalize();
  // Right-hand bank normal in XZ plane
  const right = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  return { point, tangent, right, width: getRiverWidth(clamped) };
}

// Fast lookup table for nearest river distance & parameter (used by valley terrain sculpting)
const RIVER_SAMPLES = [];
for (let i = 0; i <= 140; i++) {
  const t = i / 140;
  const f = getRiverFrame(t);
  RIVER_SAMPLES.push({ t, x: f.point.x, z: f.point.z, halfW: f.width * 0.5 });
}

export function getDistanceToRiver(x, z) {
  let minDist = Infinity;
  let nearestHalfW = 5.0;
  let nearestT = 0;
  for (let i = 0; i < RIVER_SAMPLES.length; i++) {
    const s = RIVER_SAMPLES[i];
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < minDist) {
      minDist = d;
      nearestHalfW = s.halfW;
      nearestT = s.t;
    }
  }
  return { dist: minDist, halfWidth: nearestHalfW, t: nearestT };
}

const riverVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    float t = uTime * (0.8 + uFlowSpeed * 0.45);

    // Subtle flowing wave displacement stronger in mid-channel
    float centerMask = sin(uv.x * 3.14159);
    float ripple = sin(uv.y * 55.0 - t * 4.2 + uv.x * 6.0) * 0.032
                 + cos(uv.y * 32.0 - t * 2.8 - uv.x * 8.0) * 0.024;
    worldPos.y += ripple * centerMask;

    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const riverFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyTop;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform vec4 uRiverRocks[6]; // xz = world pos, y = radius, w = wake strength

  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * vec2(2.04, 1.96) + vec2(3.7, 8.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float u = vUv.x; // 0..1 bank to bank
    float v = vUv.y; // 0..1 downstream along river
    float t = uTime * (0.7 + uFlowSpeed * 0.55);

    // Faster current in the center of the channel, slower along rocky banks
    float centerMask = sin(clamp(u, 0.0, 1.0) * 3.14159);
    float speedProfile = 0.55 + centerMask * 0.55;

    // Multi-layered directional flowing current ribbons
    vec2 flowUv1 = vec2(u * 4.5, v * 28.0 - t * 1.45 * speedProfile);
    vec2 flowUv2 = vec2(u * 9.5 + 2.3, v * 52.0 - t * 2.25 * speedProfile);
    vec2 flowUv3 = vec2(u * 18.0 - 1.4, v * 86.0 - t * 3.1 * speedProfile);

    float n1 = fbm(flowUv1);
    float n2 = fbm(flowUv2 + vec2((n1 - 0.5) * 0.45, 0.0));
    float n3 = noise(flowUv3);

    // Perturbed analytical normal from flowing current
    float dx = (fbm(flowUv1 + vec2(0.08, 0.0)) - n1) * 1.8 + (noise(flowUv3 + vec2(0.1, 0.0)) - n3) * 0.6;
    float dz = (fbm(flowUv1 + vec2(0.0, 0.08)) - n1) * 1.8 + (noise(flowUv3 + vec2(0.0, 0.1)) - n3) * 0.6;
    vec3 normal = normalize(vec3(dx, 1.0, dz));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float ndv = max(dot(normal, viewDir), 0.0);
    float fresnel = pow(1.0 - ndv, 3.4);

    // Rich turquoise center blending to luminous shallow emerald near banks
    vec3 baseCol = mix(uShallowColor, uDeepColor, clamp(centerMask * 0.78 + (1.0 - n1) * 0.2, 0.0, 1.0));
    baseCol += vec3(0.10, 0.30, 0.32) * pow(n2, 2.2) * 0.65;

    // Sky reflection + sparkling sun specular glints
    vec3 refl = reflect(-viewDir, normal);
    vec3 skyRefl = mix(uSkyHorizon, uSkyTop, clamp(refl.y * 1.45, 0.0, 1.0));
    vec3 col = mix(baseCol, skyRefl, clamp(fresnel * 0.62 + 0.08, 0.0, 0.74));

    vec3 sunDir = normalize(uSunDir);
    vec3 halfVec = normalize(sunDir + viewDir);
    float spec = pow(max(dot(normal, halfVec), 0.0), 48.0) * 0.32
               + pow(max(dot(normal, halfVec), 0.0), 210.0) * 1.1;
    col += uSunColor * spec;

    // Directional current foam streaks & frothy whitewater rapids
    float currentStreak = smoothstep(0.64, 0.88, n1 * 0.55 + n2 * 0.45) * centerMask;
    float bankDist = min(u, 1.0 - u);
    float bankFoam = smoothstep(0.15, 0.02, bankDist) * smoothstep(0.36, 0.74, n2 + n3 * 0.25);

    // Swirling white rapids & wakes around mid-river boulders
    float rockFoam = 0.0;
    for (int i = 0; i < 6; i++) {
      float d = length(vWorldPos.xz - uRiverRocks[i].xz);
      float r = uRiverRocks[i].y;
      float ring = smoothstep(r * 2.1, r * 0.75, d) * smoothstep(0.30, 0.72, n2 + 0.25);
      rockFoam = max(rockFoam, ring * uRiverRocks[i].w);
    }

    float totalFoam = clamp(currentStreak * 0.46 + bankFoam * 0.65 + rockFoam * 0.85, 0.0, 0.92);
    col = mix(col, vec3(0.95, 0.995, 1.0), totalFoam);

    // Smooth atmospheric blend into far valley mist
    float camDist = length(cameraPosition - vWorldPos);
    float fogFade = smoothstep(65.0, 210.0, camDist);
    col = mix(col, uSkyHorizon, fogFade * 0.88);

    // Seamless blend into the lagoon at v=0 and soft edge feathering at banks
    float startFade = smoothstep(0.0, 0.09, v);
    float bankAlpha = smoothstep(0.0, 0.04, bankDist);
    float alpha = clamp(startFade * bankAlpha * 0.94, 0.0, 0.96);

    gl_FragColor = vec4(col, alpha);
  }
`;

function buildRiverMesh(segV = 150, segU = 18) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array((segV + 1) * (segU + 1) * 3);
  const uvs = new Float32Array((segV + 1) * (segU + 1) * 2);
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const { point, right, width } = getRiverFrame(v);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const offset = (u - 0.5) * width;
      const idx = iv * (segU + 1) + iu;

      positions[idx * 3] = point.x + right.x * offset;
      positions[idx * 3 + 1] = 0.035; // Sits gently atop lagoon water plane without z-fighting
      positions[idx * 3 + 2] = point.z + right.z * offset;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildRiverRock(radius, scaleVec, seed) {
  let geo = new THREE.IcosahedronGeometry(radius, 3);
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo, 1e-4);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const cTop = new THREE.Color('#b6b8b2');
  const cWet = new THREE.Color('#344e52');
  const cMoss = new THREE.Color('#4a8634');
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    const n = ridged3D(dir.x * 2.1 + seed, dir.y * 2.1, dir.z * 2.1 - seed, 3);
    const d = 0.92 + (n - 0.35) * 0.32 + fbm3D(dir.x * 4, dir.y * 4, dir.z * 4, 2) * 0.1;
    v.multiplyScalar(d).multiply(scaleVec);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const ny = norm.getY(i);
    c.copy(cWet).lerp(cTop, THREE.MathUtils.clamp((py + 0.45) / 1.25, 0, 1));
    if (ny > 0.55 && py > 0.25) {
      c.lerp(cMoss, (ny - 0.55) * 0.95);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

export function createValleyRiver(rockTextures, initialMood) {
  const group = new THREE.Group();
  const rng = createRng(404);

  // Mid-river boulders creating natural eddies and whitewater wakes
  const rockPlacements = [
    { t: 0.24, side: -0.22, r: 1.35 },
    { t: 0.36, side: 0.26, r: 1.55 },
    { t: 0.48, side: -0.18, r: 1.25 },
    { t: 0.61, side: 0.14, r: 1.65 },
    { t: 0.74, side: -0.26, r: 1.5 },
    { t: 0.86, side: 0.22, r: 1.7 },
  ];

  const rockMat = new THREE.MeshStandardMaterial({
    map: rockTextures.map,
    bumpMap: rockTextures.bumpMap,
    bumpScale: 0.45,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.04,
  });

  const rockUniforms = [];
  rockPlacements.forEach((rp, idx) => {
    const { point, right, width } = getRiverFrame(rp.t);
    const rx = point.x + right.x * (rp.side * width);
    const rz = point.z + right.z * (rp.side * width);

    const geo = buildRiverRock(
      rp.r,
      new THREE.Vector3(1.25 + rng() * 0.3, 0.72 + rng() * 0.25, 1.1 + rng() * 0.3),
      310 + idx * 17
    );
    const mesh = new THREE.Mesh(geo, rockMat);
    mesh.position.set(rx, 0.1, rz);
    mesh.rotation.y = rng() * Math.PI * 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    rockUniforms.push(new THREE.Vector4(rx, rp.r * 1.15, rz, 0.95));
  });

  // Flowing river ribbon mesh
  const riverGeo = buildRiverMesh(160, 20);
  const uniforms = {
    uTime: { value: 0 },
    uFlowSpeed: { value: 1.0 },
    uShallowColor: { value: initialMood.waterShallow.clone() },
    uDeepColor: { value: initialMood.waterDeep.clone() },
    uSkyHorizon: { value: initialMood.skyHorizon.clone() },
    uSkyTop: { value: initialMood.skyTop.clone() },
    uSunColor: { value: initialMood.sunColor.clone() },
    uSunDir: { value: initialMood.sunDir.clone() },
    uRiverRocks: { value: rockUniforms },
  };

  const riverMat = new THREE.ShaderMaterial({
    vertexShader: riverVertexShader,
    fragmentShader: riverFragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
  });

  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.renderOrder = 2;
  group.add(riverMesh);

  return {
    group,
    uniforms,
    setMood(mood) {
      uniforms.uShallowColor.value.copy(mood.waterShallow);
      uniforms.uDeepColor.value.copy(mood.waterDeep);
      uniforms.uSkyHorizon.value.copy(mood.skyHorizon);
      uniforms.uSkyTop.value.copy(mood.skyTop);
      uniforms.uSunColor.value.copy(mood.sunColor);
      uniforms.uSunDir.value.copy(mood.sunDir);
    },
    update(time, flowSpeed) {
      uniforms.uTime.value = time;
      uniforms.uFlowSpeed.value = flowSpeed;
    },
  };
}
