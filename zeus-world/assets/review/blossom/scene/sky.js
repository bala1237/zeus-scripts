import * as THREE from 'three';

export const MOODS = {
  noon: {
    skyTop: new THREE.Color('#007be5'),
    skyMid: new THREE.Color('#24b4ff'),
    skyHorizon: new THREE.Color('#c8f4ff'),
    cloudLight: new THREE.Color('#ffffff'),
    cloudShadow: new THREE.Color('#9cd6f5'),
    sunColor: new THREE.Color('#fffbe8'),
    sunDir: new THREE.Vector3(0.45, 0.72, 0.52).normalize(),
    fogColor: new THREE.Color('#a8e9f8'),
    fogDensity: 0.0028,
    dirLightColor: new THREE.Color('#fff9ec'),
    dirLightIntensity: 2.35,
    hemiSky: new THREE.Color('#8ee0ff'),
    hemiGround: new THREE.Color('#28746e'),
    hemiIntensity: 1.05,
    waterShallow: new THREE.Color('#34c4c8'),
    waterDeep: new THREE.Color('#137a90'),
    waterfallTint: new THREE.Color('#5ce4e8'),
    mistColor: new THREE.Color('#f4fdff'),
    exposure: 1.08,
  },
  golden: {
    skyTop: new THREE.Color('#26559a'),
    skyMid: new THREE.Color('#e88a58'),
    skyHorizon: new THREE.Color('#ffe0a8'),
    cloudLight: new THREE.Color('#fff0cf'),
    cloudShadow: new THREE.Color('#c97e68'),
    sunColor: new THREE.Color('#ffd380'),
    sunDir: new THREE.Vector3(0.68, 0.28, -0.68).normalize(),
    fogColor: new THREE.Color('#f2c89c'),
    fogDensity: 0.0034,
    dirLightColor: new THREE.Color('#ffcf8a'),
    dirLightIntensity: 2.25,
    hemiSky: new THREE.Color('#ffbe88'),
    hemiGround: new THREE.Color('#3c524f'),
    hemiIntensity: 0.9,
    waterShallow: new THREE.Color('#3faea8'),
    waterDeep: new THREE.Color('#19586e'),
    waterfallTint: new THREE.Color('#8be0dc'),
    mistColor: new THREE.Color('#fff2de'),
    exposure: 1.04,
  },
  moonlit: {
    skyTop: new THREE.Color('#071329'),
    skyMid: new THREE.Color('#102e54'),
    skyHorizon: new THREE.Color('#265978'),
    cloudLight: new THREE.Color('#84b7d6'),
    cloudShadow: new THREE.Color('#16314c'),
    sunColor: new THREE.Color('#d8f0ff'),
    sunDir: new THREE.Vector3(0.35, 0.62, -0.7).normalize(),
    fogColor: new THREE.Color('#1a445e'),
    fogDensity: 0.0044,
    dirLightColor: new THREE.Color('#9ad4ff'),
    dirLightIntensity: 1.25,
    hemiSky: new THREE.Color('#427fa8'),
    hemiGround: new THREE.Color('#0c2930'),
    hemiIntensity: 0.72,
    waterShallow: new THREE.Color('#1c7d8e'),
    waterDeep: new THREE.Color('#082d40'),
    waterfallTint: new THREE.Color('#5bc9dc'),
    mistColor: new THREE.Color('#bce8f8'),
    exposure: 0.96,
  },
};

const skyVertexShader = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const skyFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyHorizon;
  uniform vec3 uCloudLight;
  uniform vec3 uCloudShadow;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;

  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(17.1, 9.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Rich azure sky gradient matching bright sunny day
    vec3 sky = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.28, h));
    sky = mix(sky, uSkyTop, smoothstep(0.24, 0.85, h));

    // Soft sun glow
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    sky += uSunColor * pow(sunDot, 220.0) * 0.85;
    sky += uSunColor * pow(sunDot, 12.0) * 0.18;

    // Volumetric-look layered cumulus clouds projected onto dome plane
    if (dir.y > 0.015) {
      vec2 cloudUV = dir.xz / (dir.y + 0.16);
      vec2 drift = vec2(uTime * 0.014, uTime * 0.005);

      float baseCloud = fbm(cloudUV * 0.95 + drift + vec2(2.3, -1.7));
      float detailCloud = fbm(cloudUV * 2.35 - drift * 1.4 + vec2(5.1, 3.4));
      float c = baseCloud * 0.72 + detailCloud * 0.28;

      // Billowy cloud density
      float density = smoothstep(0.46, 0.78, c);
      // Fade softly near the horizon so horizon stays crisp & luminous
      density *= smoothstep(0.02, 0.22, dir.y);

      // Cloud self-shadowing toward sun
      vec2 sunOffset = normalize(uSunDir.xz + vec2(0.0001)) * 0.12;
      float cSun = fbm((cloudUV + sunOffset) * 0.95 + drift + vec2(2.3, -1.7));
      float shade = smoothstep(0.35, 0.78, cSun);
      vec3 cloudCol = mix(uCloudLight, uCloudShadow, clamp((c - cSun) * 1.8 + 0.22 * (1.0 - shade), 0.0, 0.85));

      // Silver lining near sun
      cloudCol += uSunColor * pow(sunDot, 10.0) * 0.22;

      sky = mix(sky, cloudCol, density * 0.92);
    }

    // Gentle misty glow right at the horizon
    float horizonMist = pow(1.0 - h, 7.0);
    sky = mix(sky, uSkyHorizon, horizonMist * 0.55);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function createSky(initialMood = MOODS.noon) {
  const geo = new THREE.SphereGeometry(540, 48, 32);
  const uniforms = {
    uTime: { value: 0 },
    uSkyTop: { value: initialMood.skyTop.clone() },
    uSkyMid: { value: initialMood.skyMid.clone() },
    uSkyHorizon: { value: initialMood.skyHorizon.clone() },
    uCloudLight: { value: initialMood.cloudLight.clone() },
    uCloudShadow: { value: initialMood.cloudShadow.clone() },
    uSunColor: { value: initialMood.sunColor.clone() },
    uSunDir: { value: initialMood.sunDir.clone() },
  };

  const mat = new THREE.ShaderMaterial({
    vertexShader: skyVertexShader,
    fragmentShader: skyFragmentShader,
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;

  return {
    mesh,
    uniforms,
    update(time) {
      uniforms.uTime.value = time;
    },
  };
}
