import * as THREE from 'three';
import { getCliffFrame, getCliffCrestHeight } from './terrain.js';
import { createRng } from './noise.js';

const waterfallVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  uniform float uSeed;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Gentle surging undulation along the falling sheet (stronger mid-drop, pinned near top crest)
    float dropMask = smoothstep(0.0, 0.25, uv.y) * smoothstep(1.0, 0.85, uv.y);
    float surge = sin(uv.y * 13.0 - uTime * 5.2 * uFlowSpeed + uv.x * 5.0 + uSeed) * 0.14
                + cos(uv.y * 23.0 - uTime * 8.4 * uFlowSpeed - uv.x * 9.0) * 0.06;
    pos += normal * surge * dropMask;

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const waterfallFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  uniform float uOpacity;
  uniform float uSeed;
  uniform float uDensity;
  uniform vec3 uTintColor;
  uniform vec3 uFoamColor;
  uniform vec3 uSunDir;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;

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
      p = p * vec2(2.05, 1.92) + vec2(3.1, 7.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float u = vUv.x;
    float v = vUv.y; // 0 = top crest, 1 = plunge pool base
    float t = uTime * uFlowSpeed;

    // Accelerating downward flow curve (slow rollover at crest, fast plunge below)
    float accelV = pow(v + 0.04, 0.82);

    // Three layered vertical streak bands scrolling at different speeds
    vec2 uv1 = vec2(u * 5.5 + uSeed, accelV * 2.1 - t * 1.15);
    vec2 uv2 = vec2(u * 13.5 - uSeed * 1.7, accelV * 3.6 - t * 1.85);
    vec2 uv3 = vec2(u * 28.0 + uSeed * 2.3, accelV * 5.2 - t * 2.55);

    float n1 = fbm(uv1);
    float n2 = fbm(uv2 + vec2(n1 * 0.35, 0.0));
    float n3 = noise(uv3);

    // Silky vertical ribbon streaks
    float ribbons = n1 * 0.48 + n2 * 0.36 + n3 * 0.16;
    float streaks = smoothstep(0.24, 0.82, ribbons);

    // Organic feathered left/right edges so curtains never look like hard quads
    float edgeNoise = (n1 - 0.5) * 0.18 + (n2 - 0.5) * 0.09;
    float edgeMask = smoothstep(0.0, 0.22, u + edgeNoise) * smoothstep(1.0, 0.78, u + edgeNoise);

    // Soft top crest entry & luminous foamy splash near plunge base
    float topMask = smoothstep(0.0, 0.11, v);
    float crestFoam = smoothstep(0.28, 0.04, v) * 0.45;
    float plungeFoam = smoothstep(0.68, 0.98, v) * 0.75;

    // Foam intensity: dense core + bright streaks + crest rollover + bottom splash
    float centerCore = sin(clamp(u, 0.0, 1.0) * 3.14159);
    float foam = clamp(streaks * 0.78 + centerCore * uDensity * 0.48 + crestFoam + plungeFoam, 0.0, 1.0);

    // Sunlit diffuse & shimmer
    float ndl = max(dot(normalize(vNormal), normalize(uSunDir)), 0.0) * 0.45 + 0.55;
    float sparkle = pow(clamp(n2 * n3 * 1.55, 0.0, 1.0), 4.0) * 0.42;

    // Blend vibrant translucent turquoise-cyan at thinner veils with brilliant sunlit white foam in dense streams
    vec3 col = mix(uTintColor, uFoamColor, smoothstep(0.22, 0.78, foam));
    col *= (0.86 + ndl * 0.22);
    col += uFoamColor * (plungeFoam * 0.32 + sparkle);

    // Alpha sculpted by streaks, edges, and cascade thickness
    float baseAlpha = mix(streaks * 0.85, 1.0, uDensity * 0.55 * centerCore);
    float alpha = clamp(baseAlpha * edgeMask * topMask * uOpacity, 0.0, 0.98);
    // Boost alpha slightly at misty plunge base
    alpha = clamp(alpha + plungeFoam * edgeMask * 0.28 * uOpacity, 0.0, 0.98);

    if (alpha < 0.015) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Spray droplet shader
const sprayVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;

  void main() {
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (280.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const sprayFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uMistScale;
  varying float vAlpha;

  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r = length(d);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.06, r);
    gl_FragColor = vec4(uColor, soft * vAlpha * uMistScale);
  }
`;

function buildWaterfallRibbon(config) {
  const {
    uCenter,
    uSpan,
    topOffset = 0,
    outLaunch = 1.65,
    flare = 0.24,
    layerOffset = 0,
    segU = 22,
    segV = 34,
  } = config;

  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array((segU + 1) * (segV + 1) * 3);
  const uvs = new Float32Array((segU + 1) * (segV + 1) * 2);
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = top crest, 1 = water plunge
    const widthScale = 1.0 + v * flare;

    for (let iu = 0; iu <= segU; iu++) {
      const uNorm = iu / segU; // 0..1 across width
      const uCurve = uCenter + (uNorm - 0.5) * uSpan * widthScale;
      const { point, normal } = getCliffFrame(uCurve);
      const crestY = getCliffCrestHeight(uCurve) + topOffset;

      // Parabolic gravity profile: rolls smoothly over lip, accelerates downward into pool
      const y = crestY * (1.0 - Math.pow(v, 1.48)) - 0.25 * v;
      // Forward projection from cliff face as water arcs outward
      const crestRoll = -0.85 * Math.pow(1.0 - v, 3.0);
      const parabolicOut = outLaunch * Math.pow(v, 0.62) + layerOffset;
      // Subtle rounded pillow bulge across width so wide cascades feel volumetric
      const pillow = Math.sin(uNorm * Math.PI) * 0.42 * (0.3 + 0.7 * v);

      const x = point.x + normal.x * (crestRoll + parabolicOut + pillow);
      const z = point.z + normal.z * (crestRoll + parabolicOut + pillow);

      const idx = iv * (segU + 1) + iu;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = uNorm;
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

// Cascade choreography closely mirroring the uploaded photo:
// 1) Far-left cascade behind green foliage
// 2) Wide majestic Hero Main Cascade on the left-center
// 3) Slender mossy-ledge cascade in center
// 4) Iconic group of 4-5 shimmering multi-veil cascades sweeping to the right headland
const CASCADE_DEFS = [
  // Far-left cascade peeking behind foreground foliage
  { uCenter: 0.125, uSpan: 0.082, outLaunch: 1.55, flare: 0.25, density: 0.72, opacity: 0.88, speedMul: 0.94, dual: true },
  // Hero broad main cascade (thick, luminous, frothy)
  { uCenter: 0.275, uSpan: 0.148, outLaunch: 2.35, flare: 0.32, density: 0.95, opacity: 0.97, speedMul: 1.05, dual: true },
  // Slender cascade tucked beside the mossy central pillar
  { uCenter: 0.435, uSpan: 0.036, outLaunch: 1.5, flare: 0.34, density: 0.56, opacity: 0.82, speedMul: 1.12, dual: false },
  // Right-center veil 1
  { uCenter: 0.532, uSpan: 0.055, outLaunch: 1.75, flare: 0.22, density: 0.76, opacity: 0.90, speedMul: 1.02, dual: true },
  // Right-center veil 2 (prominent twin curtain)
  { uCenter: 0.614, uSpan: 0.088, outLaunch: 1.95, flare: 0.26, density: 0.88, opacity: 0.94, speedMul: 1.0, dual: true },
  // Right-center veil 3 (wide shimmering curtain)
  { uCenter: 0.706, uSpan: 0.085, outLaunch: 1.88, flare: 0.24, density: 0.82, opacity: 0.92, speedMul: 0.97, dual: true },
  // Far-right veil 4
  { uCenter: 0.785, uSpan: 0.062, outLaunch: 1.62, flare: 0.2, density: 0.64, opacity: 0.82, speedMul: 0.92, dual: false },
  // Gossamer far-right threads beside headland cliff
  { uCenter: 0.846, uSpan: 0.048, outLaunch: 1.38, flare: 0.18, density: 0.45, opacity: 0.72, speedMul: 0.88, dual: false },
];

export function createWaterfalls(mistTexture, initialMood) {
  const group = new THREE.Group();
  const rng = createRng(777);
  const materials = [];
  const plungeImpacts = [];

  CASCADE_DEFS.forEach((def, index) => {
    // Record world plunge impact center for water shader ripples & foam
    const { point, normal } = getCliffFrame(def.uCenter);
    const impactPos = point.clone().addScaledVector(normal, def.outLaunch + 0.4);
    plungeImpacts.push({
      pos: impactPos,
      radius: def.uSpan * 36.0,
      strength: def.density,
    });

    // Primary water body ribbon
    const mainGeo = buildWaterfallRibbon({
      ...def,
      layerOffset: 0,
    });
    const mainUniforms = {
      uTime: { value: 0 },
      uFlowSpeed: { value: 1.0 * def.speedMul },
      uOpacity: { value: def.opacity },
      uSeed: { value: index * 3.71 + 1.2 },
      uDensity: { value: def.density },
      uTintColor: { value: initialMood.waterfallTint.clone() },
      uFoamColor: { value: new THREE.Color('#ffffff') },
      uSunDir: { value: initialMood.sunDir.clone() },
    };
    const mainMat = new THREE.ShaderMaterial({
      vertexShader: waterfallVertexShader,
      fragmentShader: waterfallFragmentShader,
      uniforms: mainUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mainMesh = new THREE.Mesh(mainGeo, mainMat);
    mainMesh.renderOrder = 2;
    group.add(mainMesh);
    materials.push({ mat: mainMat, speedMul: def.speedMul });

    // Outer frothy veil layer for volumetric parallax on major cascades
    if (def.dual) {
      const veilGeo = buildWaterfallRibbon({
        ...def,
        uSpan: def.uSpan * 1.06,
        flare: def.flare + 0.1,
        layerOffset: 0.36,
        segU: 16,
        segV: 24,
      });
      const veilUniforms = {
        uTime: { value: 0 },
        uFlowSpeed: { value: 1.28 * def.speedMul },
        uOpacity: { value: def.opacity * 0.56 },
        uSeed: { value: index * 5.3 + 11.4 },
        uDensity: { value: def.density * 0.65 },
        uTintColor: { value: initialMood.waterfallTint.clone().lerp(new THREE.Color('#c8fbff'), 0.45) },
        uFoamColor: { value: new THREE.Color('#ffffff') },
        uSunDir: { value: initialMood.sunDir.clone() },
      };
      const veilMat = new THREE.ShaderMaterial({
        vertexShader: waterfallVertexShader,
        fragmentShader: waterfallFragmentShader,
        uniforms: veilUniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const veilMesh = new THREE.Mesh(veilGeo, veilMat);
      veilMesh.renderOrder = 3;
      group.add(veilMesh);
      materials.push({ mat: veilMat, speedMul: def.speedMul * 1.28 });
    }
  });

  // Volumetric billowing mist bank along the waterfall plunge line
  const mistGroup = new THREE.Group();
  const mistSprites = [];
  const mistCount = 92;

  for (let i = 0; i < mistCount; i++) {
    // Pick a cascade weighted toward the wide hero cascade & main right cascades
    const r = rng();
    let u;
    let baseScale;
    if (r < 0.40) {
      // Hero main cascade mist bank (luminous low horizontal mist cloud like the photo)
      u = 0.19 + rng() * 0.18;
      baseScale = 3.6 + rng() * 2.8;
    } else if (r < 0.52) {
      // Far-left cascade
      u = 0.08 + rng() * 0.10;
      baseScale = 2.6 + rng() * 2.0;
    } else {
      // Center-right to far-right cascades
      u = 0.42 + rng() * 0.44;
      baseScale = 2.4 + rng() * 2.2;
    }

    const { point, normal } = getCliffFrame(u);
    const origin = point.clone().addScaledVector(normal, 1.8 + rng() * 2.2);

    const sprMat = new THREE.SpriteMaterial({
      map: mistTexture,
      color: initialMood.mistColor.clone(),
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(sprMat);
    sprite.renderOrder = 4;

    const lifeOffset = rng();
    const speed = 0.16 + rng() * 0.16;
    const driftSpeed = 0.75 + rng() * 1.05;
    const riseHeight = 0.55 + rng() * 1.15;
    const baseOpacity = 0.22 + rng() * 0.22;

    mistSprites.push({
      sprite,
      mat: sprMat,
      origin,
      normal: normal.clone(),
      lifeOffset,
      speed,
      driftSpeed,
      riseHeight,
      baseScale,
      baseOpacity,
      sideDrift: (rng() - 0.5) * 1.4,
    });
    mistGroup.add(sprite);
  }
  group.add(mistGroup);

  // Sparkling spray droplets arcing upward from waterfall plunge zones
  const sprayCount = 260;
  const sprayPositions = new Float32Array(sprayCount * 3);
  const spraySizes = new Float32Array(sprayCount);
  const sprayAlphas = new Float32Array(sprayCount);
  const sprayData = [];

  for (let i = 0; i < sprayCount; i++) {
    const def = CASCADE_DEFS[Math.floor(rng() * CASCADE_DEFS.length)];
    const u = def.uCenter + (rng() - 0.5) * def.uSpan * 1.1;
    const { point, normal } = getCliffFrame(u);
    const origin = point.clone().addScaledVector(normal, def.outLaunch + 0.35 + (rng() - 0.5) * 0.8);

    sprayData.push({
      origin,
      normal: normal.clone(),
      phase: rng(),
      speed: 0.45 + rng() * 0.55,
      velUp: 2.2 + rng() * 3.0,
      velOut: 1.0 + rng() * 2.6,
      velSide: (rng() - 0.5) * 1.8,
    });
    spraySizes[i] = 0.18 + rng() * 0.28;
    sprayAlphas[i] = 0.5;
  }

  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPositions, 3));
  sprayGeo.setAttribute('aSize', new THREE.BufferAttribute(spraySizes, 1));
  sprayGeo.setAttribute('aAlpha', new THREE.BufferAttribute(sprayAlphas, 1));

  const sprayUniforms = {
    uColor: { value: initialMood.mistColor.clone() },
    uMistScale: { value: 1.0 },
  };
  const sprayMat = new THREE.ShaderMaterial({
    vertexShader: sprayVertexShader,
    fragmentShader: sprayFragmentShader,
    uniforms: sprayUniforms,
    transparent: true,
    depthWrite: false,
  });
  const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
  sprayPoints.renderOrder = 5;
  group.add(sprayPoints);

  return {
    group,
    plungeImpacts,
    setMood(mood) {
      for (let i = 0; i < materials.length; i++) {
        const u = materials[i].mat.uniforms;
        u.uSunDir.value.copy(mood.sunDir);
        u.uTintColor.value.copy(mood.waterfallTint);
      }
      for (const m of mistSprites) {
        m.mat.color.copy(mood.mistColor);
      }
      sprayUniforms.uColor.value.copy(mood.mistColor);
    },
    update(time, flowSpeed, mistDensity) {
      for (const item of materials) {
        item.mat.uniforms.uTime.value = time;
        item.mat.uniforms.uFlowSpeed.value = flowSpeed * item.speedMul;
      }

      // Animate billowing mist banks
      for (const m of mistSprites) {
        const life = (time * m.speed * (0.65 + flowSpeed * 0.35) + m.lifeOffset) % 1.0;
        const easeOut = 1.0 - Math.pow(1.0 - life, 2.0);
        const fade = Math.sin(life * Math.PI);

        m.sprite.position.set(
          m.origin.x + m.normal.x * easeOut * m.driftSpeed * 2.2 + m.sideDrift * life,
          0.35 + easeOut * m.riseHeight,
          m.origin.z + m.normal.z * easeOut * m.driftSpeed * 2.2
        );

        const sx = m.baseScale * (0.8 + life * 0.68);
        const sy = sx * 0.42;
        m.sprite.scale.set(sx, sy, 1);
        m.mat.opacity = Math.min(0.68, fade * m.baseOpacity * mistDensity);
      }

      // Animate sparkling spray droplets
      sprayUniforms.uMistScale.value = mistDensity;
      const posAttr = sprayGeo.attributes.position;
      const alphaAttr = sprayGeo.attributes.aAlpha;
      const tangent = new THREE.Vector3();

      for (let i = 0; i < sprayCount; i++) {
        const d = sprayData[i];
        const age = (time * d.speed * (0.6 + flowSpeed * 0.4) + d.phase) % 1.0;
        tangent.set(d.normal.z, 0, -d.normal.x);

        const y = Math.max(0.05, d.velUp * age - 3.6 * age * age);
        const x = d.origin.x + d.normal.x * d.velOut * age + tangent.x * d.velSide * age;
        const z = d.origin.z + d.normal.z * d.velOut * age + tangent.z * d.velSide * age;

        posAttr.setXYZ(i, x, y, z);
        alphaAttr.setX(i, Math.sin(age * Math.PI) * 0.75);
      }
      posAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
    },
  };
}
