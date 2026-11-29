import * as THREE from 'three';

const waterVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;

  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);

    // Gentle physical surface swell
    float t = uTime * (0.7 + uFlowSpeed * 0.3);
    float swell = sin(worldPos.x * 0.35 + t * 1.4) * 0.045
                + cos(worldPos.z * 0.42 - t * 1.7) * 0.04
                + sin((worldPos.x + worldPos.z) * 0.65 + t * 2.1) * 0.02;
    worldPos.y += swell;

    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const waterFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uFlowSpeed;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyTop;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform vec3 uBoulderPos;
  uniform vec4 uImpacts[8]; // xyz = world pos, w = radius

  varying vec3 vWorldPos;
  varying vec2 vUv;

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
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(4.2, 1.9);
      a *= 0.5;
    }
    return v;
  }

  // Analytical wave height for crisp water normals
  float waveHeight(vec2 p, float t) {
    float w1 = fbm(p * 0.28 + vec2(t * 0.12, -t * 0.34));
    float w2 = fbm(p * 0.68 - vec2(t * 0.22, t * 0.26) + vec2(w1 * 0.7, -w1 * 0.5));
    float w3 = noise(p * 2.15 + vec2(t * 0.45, -t * 0.62)) * 0.28;

    // Concentric expanding ripples from waterfall plunges & boulder
    float rings = 0.0;
    for (int i = 0; i < 8; i++) {
      vec2 d = p - uImpacts[i].xz;
      float dist = length(d);
      float rad = uImpacts[i].w;
      float env = exp(-dist / (rad * 2.1 + 4.0));
      rings += sin(dist * 2.4 - t * 4.2 + float(i)) * 0.12 * env;
    }

    float bDist = length(p - uBoulderPos.xz);
    float bEnv = exp(-max(0.0, bDist - 1.5) * 0.45);
    rings += sin(bDist * 4.6 - t * 2.8) * 0.085 * bEnv;

    return w1 * 0.55 + w2 * 0.35 + w3 + rings;
  }

  void main() {
    float t = uTime * (0.65 + uFlowSpeed * 0.35);
    vec2 p = vWorldPos.xz;

    // Finite-difference normal from multi-octave ripples
    float eps = 0.14;
    float hC = waveHeight(p, t);
    float hX = waveHeight(p + vec2(eps, 0.0), t);
    float hZ = waveHeight(p + vec2(0.0, eps), t);
    vec3 normal = normalize(vec3((hC - hX) * 2.2, 1.0, (hC - hZ) * 2.2));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float ndv = max(dot(normal, viewDir), 0.0);
    float fresnel = pow(1.0 - ndv, 3.6);

    // Turquoise lagoon depth & vibrant cyan sheen
    float distFromFalls = smoothstep(4.0, 48.0, length(p - vec2(-2.0, -7.0)));
    vec3 waterBase = mix(uShallowColor, uDeepColor, clamp(distFromFalls * 0.72 + (1.0 - hC) * 0.25, 0.0, 1.0));

    // Subtle sunlit underwater caustic shimmer in shallower turquoise zone
    float caustic = pow(clamp(fbm(p * 0.75 + vec2(t * 0.18, t * 0.28)), 0.0, 1.0), 2.4);
    waterBase += vec3(0.12, 0.34, 0.36) * caustic * (1.0 - distFromFalls * 0.65);

    // Sky reflection
    vec3 reflDir = reflect(-viewDir, normal);
    vec3 skyRefl = mix(uSkyHorizon, uSkyTop, clamp(reflDir.y * 1.4, 0.0, 1.0));
    vec3 col = mix(waterBase, skyRefl, clamp(fresnel * 0.64 + 0.08, 0.0, 0.75));

    // Crisp sun sparkle speculars dancing on ripples
    vec3 sunDir = normalize(uSunDir);
    vec3 halfVec = normalize(sunDir + viewDir);
    float specBroad = pow(max(dot(normal, halfVec), 0.0), 42.0) * 0.32;
    float specSharp = pow(max(dot(normal, halfVec), 0.0), 220.0) * 1.15;
    col += uSunColor * (specBroad + specSharp);

    // White aerated plunge-zone foam around every waterfall base
    float foam = 0.0;
    float foamNoise = fbm(p * 0.85 - vec2(0.0, t * 0.55));
    for (int i = 0; i < 8; i++) {
      float dist = length(p - uImpacts[i].xz);
      float rad = uImpacts[i].w;
      float core = smoothstep(rad * 1.45, rad * 0.22, dist);
      float trail = smoothstep(rad * 2.6, rad * 0.6, dist) * smoothstep(0.38, 0.75, foamNoise);
      foam = max(foam, core * 0.92 + trail * 0.42);
    }

    // Subtle foamy collar lapping around the foreground gray boulder
    float bDist = length((p - uBoulderPos.xz) * vec2(0.76, 0.96));
    float boulderRing = smoothstep(2.45, 1.55, bDist) * smoothstep(0.32, 0.72, foamNoise + sin(bDist * 6.0 - t * 3.0) * 0.15);
    foam = max(foam, boulderRing * 0.58);

    // Subtle light shore ripples along foreground left rocky bank
    float shoreDist = length((p - vec2(-6.5, 15.8)) * vec2(0.52, 0.75));
    float shoreFoam = smoothstep(4.2, 2.4, shoreDist) * smoothstep(0.45, 0.76, foamNoise);
    foam = max(foam, shoreFoam * 0.36);

    vec3 foamCol = mix(vec3(0.84, 0.98, 1.0), vec3(1.0), 0.78);
    col = mix(col, foamCol, clamp(foam, 0.0, 0.94));

    // Smooth atmospheric blend into distant horizon sky
    float camDist = length(cameraPosition - vWorldPos);
    float horizonFade = smoothstep(95.0, 260.0, camDist);
    col = mix(col, uSkyHorizon, horizonFade * 0.90);

    gl_FragColor = vec4(col, 0.94);
  }
`;

export function createWater(plungeImpacts, waterBoulderPos, initialMood) {
  const geo = new THREE.PlaneGeometry(320, 320, 140, 140);
  geo.rotateX(-Math.PI / 2);

  // Pack up to 8 waterfall plunge impact coordinates into uniform vec4 array
  const impactsVec4 = [];
  for (let i = 0; i < 8; i++) {
    const imp = plungeImpacts[i];
    if (imp) {
      impactsVec4.push(new THREE.Vector4(imp.pos.x, imp.pos.y, imp.pos.z, Math.max(1.2, imp.radius * 0.9)));
    } else {
      impactsVec4.push(new THREE.Vector4(999, 0, 999, 0.1));
    }
  }

  const uniforms = {
    uTime: { value: 0 },
    uFlowSpeed: { value: 1.0 },
    uShallowColor: { value: initialMood.waterShallow.clone() },
    uDeepColor: { value: initialMood.waterDeep.clone() },
    uSkyHorizon: { value: initialMood.skyHorizon.clone() },
    uSkyTop: { value: initialMood.skyTop.clone() },
    uSunColor: { value: initialMood.sunColor.clone() },
    uSunDir: { value: initialMood.sunDir.clone() },
    uBoulderPos: { value: waterBoulderPos.clone() },
    uImpacts: { value: impactsVec4 },
  };

  const mat = new THREE.ShaderMaterial({
    vertexShader: waterVertexShader,
    fragmentShader: waterFragmentShader,
    uniforms,
    transparent: true,
    depthWrite: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(10, 0, 10);
  mesh.renderOrder = 1;

  return {
    mesh,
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
