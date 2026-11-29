import * as THREE from 'three';
import { createRng } from './noise.js';
import { getRiverFrame } from './river.js';

function createFishBodyGeometry(palette) {
  // Sculpted streamlined fish body oriented facing +Z, tail at -Z
  const geo = new THREE.SphereGeometry(0.18, 16, 12);
  geo.scale(0.62, 0.92, 2.55);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i); // -0.46 (tail) to +0.46 (nose)
    const t = (z + 0.46) / 0.92; // 0 = tail, 1 = nose

    // Taper smoothly toward a sleek tail peduncle & fuller head/torso
    const taper = t < 0.55
      ? 0.22 + 0.78 * Math.pow(t / 0.55, 0.75)
      : 1.0 - 0.18 * Math.pow((t - 0.55) / 0.45, 1.5);
    x *= taper;
    y *= taper;
    pos.setXYZ(i, x, y, z);

    // Rich dorsal-to-belly coloring with koi/trout spots
    const backWeight = THREE.MathUtils.clamp((y / 0.17 + 0.35), 0, 1);
    c.copy(palette.belly).lerp(palette.back, Math.pow(backWeight, 0.85));
    if (palette.accent && t > 0.25 && t < 0.78 && Math.sin(z * 16.0 + x * 12.0) > 0.35) {
      c.lerp(palette.accent, 0.85);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildFishRig(palette) {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.28,
    emissive: palette.emissive,
    emissiveIntensity: 0.18,
  });

  const finMat = new THREE.MeshStandardMaterial({
    color: palette.fin,
    roughness: 0.35,
    metalness: 0.12,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });

  const body = new THREE.Mesh(createFishBodyGeometry(palette), bodyMat);
  root.add(body);

  // Dorsal fin along top back
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.quadraticCurveTo(-0.08, 0.22, -0.24, 0.16);
  dorsalShape.lineTo(-0.30, 0);
  dorsalShape.closePath();
  const dorsalGeo = new THREE.ShapeGeometry(dorsalShape);
  dorsalGeo.rotateY(Math.PI / 2);
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.position.set(0, 0.13, 0.1);
  root.add(dorsal);

  // Left & right pectoral fins
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(0.18, -0.02, 0.24, -0.14);
  pecShape.quadraticCurveTo(0.08, -0.16, 0, -0.06);
  pecShape.closePath();
  const pecGeo = new THREE.ShapeGeometry(pecShape);
  pecGeo.rotateX(-Math.PI * 0.42);
  const leftPec = new THREE.Mesh(pecGeo, finMat);
  leftPec.position.set(0.08, -0.04, 0.14);
  const rightPec = new THREE.Mesh(pecGeo.clone().scale(-1, 1, 1), finMat);
  rightPec.position.set(-0.08, -0.04, 0.14);
  root.add(leftPec, rightPec);

  // Articulated forked caudal (tail) fin that wags rapidly during leaps & swimming!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.43);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.04);
  tailShape.quadraticCurveTo(-0.18, 0.20, -0.34, 0.25);
  tailShape.quadraticCurveTo(-0.20, 0.04, -0.16, 0);
  tailShape.quadraticCurveTo(-0.20, -0.04, -0.34, -0.25);
  tailShape.quadraticCurveTo(-0.18, -0.20, 0, -0.04);
  tailShape.closePath();
  const tailGeo = new THREE.ShapeGeometry(tailShape);
  tailGeo.rotateY(Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, finMat);
  tailPivot.add(tail);
  root.add(tailPivot);

  return { root, tailPivot };
}

const FISH_PALETTES = [
  // Luminous Golden-Orange & Pearl Koi (pops brilliantly against turquoise water!)
  {
    back: new THREE.Color('#ff5a14'),
    belly: new THREE.Color('#fff5e4'),
    accent: new THREE.Color('#ff9820'),
    fin: new THREE.Color('#ffb86c'),
    emissive: new THREE.Color('#661c00'),
  },
  // Crimson-White Kohaku Koi
  {
    back: new THREE.Color('#ff2e3b'),
    belly: new THREE.Color('#ffffff'),
    accent: new THREE.Color('#ff6e3a'),
    fin: new THREE.Color('#ffd8d8'),
    emissive: new THREE.Color('#5a0a10'),
  },
  // Gleaming Sun-Gold Koi
  {
    back: new THREE.Color('#ffbe18'),
    belly: new THREE.Color('#fff8d8'),
    accent: new THREE.Color('#ff8810'),
    fin: new THREE.Color('#ffe07a'),
    emissive: new THREE.Color('#5c3800'),
  },
  // Iridescent Silver-Aqua River Trout
  {
    back: new THREE.Color('#428cb8'),
    belly: new THREE.Color('#f4fbff'),
    accent: new THREE.Color('#9ee0ff'),
    fin: new THREE.Color('#d2eefc'),
    emissive: new THREE.Color('#123648'),
  },
];

// Splash droplet point shader
const splashVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;

  void main() {
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (260.0 / max(1.0, -mvPos.z));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const splashFragmentShader = /* glsl */ `
  varying float vAlpha;
  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r = length(d);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.08, r);
    gl_FragColor = vec4(0.95, 0.995, 1.0, soft * vAlpha);
  }
`;

export function createFishes() {
  const group = new THREE.Group();
  const rng = createRng(612);

  // Expanding splash ring geometry shared by all jumping fish launch/landing ripples
  const ringGeo = new THREE.RingGeometry(0.68, 1.0, 28);
  ringGeo.rotateX(-Math.PI / 2);

  // =========================================================================
  // 1. JUMPING FISHES (Lagoon + Winding Valley River)
  // =========================================================================
  const jumperZones = [
    // Right in the sunlit waterfall lagoon (clearly visible in Original View!)
    { start: new THREE.Vector3(2.2, 0, 7.6), dir: new THREE.Vector3(0.85, 0, -0.52).normalize(), span: 3.1, height: 2.15, scale: 1.38 },
    { start: new THREE.Vector3(5.8, 0, 4.2), dir: new THREE.Vector3(-0.72, 0, 0.68).normalize(), span: 3.4, height: 2.35, scale: 1.45 },
    { start: new THREE.Vector3(8.4, 0, 9.5), dir: new THREE.Vector3(0.65, 0, 0.76).normalize(), span: 3.0, height: 1.95, scale: 1.32 },
    { start: new THREE.Vector3(1.2, 0, 1.5), dir: new THREE.Vector3(0.9, 0, 0.42).normalize(), span: 3.3, height: 2.25, scale: 1.4 },
    { start: new THREE.Vector3(11.4, 0, 12.6), dir: new THREE.Vector3(0.5, 0, 0.86).normalize(), span: 3.2, height: 2.05, scale: 1.36 },
  ];

  // Add 9 more jumping fish distributed dynamically down the winding valley river!
  const riverTs = [0.18, 0.25, 0.33, 0.41, 0.49, 0.58, 0.66, 0.75, 0.84];
  for (const rt of riverTs) {
    const { point, tangent, right, width } = getRiverFrame(rt);
    const sideOff = (rng() - 0.5) * width * 0.42;
    const start = point.clone().addScaledVector(right, sideOff);
    // Some leap upstream (classic salmon/trout jump!), some leap diagonally downstream
    const jumpDir = tangent.clone().multiplyScalar(rng() > 0.4 ? -1 : 1)
      .addScaledVector(right, (rng() - 0.5) * 0.65)
      .normalize();

    jumperZones.push({
      start,
      dir: jumpDir,
      span: 2.8 + rng() * 1.4,
      height: 1.8 + rng() * 1.1,
      scale: 1.25 + rng() * 0.45,
    });
  }

  const jumpers = [];
  const dropletsPerFish = 16;
  const totalDroplets = jumperZones.length * dropletsPerFish;
  const dropPositions = new Float32Array(totalDroplets * 3);
  const dropSizes = new Float32Array(totalDroplets);
  const dropAlphas = new Float32Array(totalDroplets);
  const dropSeeds = [];

  for (let i = 0; i < totalDroplets; i++) {
    const a = rng() * Math.PI * 2;
    dropSeeds.push({
      vx: Math.cos(a) * (0.7 + rng() * 1.3),
      vz: Math.sin(a) * (0.7 + rng() * 1.3),
      vy: 1.9 + rng() * 2.1,
      size: 0.16 + rng() * 0.2,
    });
    dropSizes[i] = dropSeeds[i].size;
    dropAlphas[i] = 0;
  }

  jumperZones.forEach((zone, idx) => {
    const palette = FISH_PALETTES[idx % FISH_PALETTES.length];
    const { root, tailPivot } = buildFishRig(palette);
    root.scale.setScalar(zone.scale);
    group.add(root);

    // Launch & re-entry splash rings
    const launchRingMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const landRingMat = launchRingMat.clone();
    const launchRing = new THREE.Mesh(ringGeo, launchRingMat);
    const landRing = new THREE.Mesh(ringGeo, landRingMat);
    launchRing.position.set(zone.start.x, 0.06, zone.start.z);
    const endPos = zone.start.clone().addScaledVector(zone.dir, zone.span);
    landRing.position.set(endPos.x, 0.06, endPos.z);
    launchRing.renderOrder = 4;
    landRing.renderOrder = 4;
    group.add(launchRing, landRing);

    jumpers.push({
      root,
      tailPivot,
      start: zone.start,
      end: endPos,
      dir: zone.dir,
      span: zone.span,
      height: zone.height,
      cycleDuration: 4.2 + (idx % 5) * 0.65 + rng() * 0.8,
      phaseOffset: (idx / jumperZones.length) * 4.5 + rng() * 0.6,
      launchRing,
      launchRingMat,
      landRing,
      landRingMat,
      dropStartIdx: idx * dropletsPerFish,
    });
  });

  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPositions, 3));
  dropGeo.setAttribute('aSize', new THREE.BufferAttribute(dropSizes, 1));
  dropGeo.setAttribute('aAlpha', new THREE.BufferAttribute(dropAlphas, 1));
  const dropMat = new THREE.ShaderMaterial({
    vertexShader: splashVertexShader,
    fragmentShader: splashFragmentShader,
    transparent: true,
    depthWrite: false,
  });
  const splashPoints = new THREE.Points(dropGeo, dropMat);
  splashPoints.renderOrder = 5;
  group.add(splashPoints);

  // =========================================================================
  // 2. GRACEFUL SWIMMING UNDERWATER FISHES (Lagoon & Valley River)
  // =========================================================================
  const swimmers = [];
  for (let i = 0; i < 16; i++) {
    const palette = FISH_PALETTES[i % FISH_PALETTES.length];
    const { root, tailPivot } = buildFishRig(palette);
    root.scale.setScalar(0.95 + rng() * 0.5);
    group.add(root);

    let center;
    if (i < 7) {
      // Gliding gently in the clear turquoise lagoon near the boulder & lotuses
      center = new THREE.Vector3(-1.0 + rng() * 11.0, -0.34 - rng() * 0.25, 3.0 + rng() * 11.5);
    } else {
      const rt = 0.16 + ((i - 7) / 9) * 0.7;
      const { point } = getRiverFrame(rt);
      center = new THREE.Vector3(point.x, -0.35 - rng() * 0.25, point.z);
    }

    swimmers.push({
      root,
      tailPivot,
      center,
      rx: 1.8 + rng() * 2.6,
      rz: 1.5 + rng() * 2.4,
      speed: 0.35 + rng() * 0.28,
      phase: rng() * Math.PI * 2,
      dirSign: rng() > 0.5 ? 1 : -1,
    });
  }

  const curPos = new THREE.Vector3();
  const nextPos = new THREE.Vector3();

  return {
    group,
    update(time, flowSpeed) {
      const speedScale = 0.72 + flowSpeed * 0.28;
      const dPosAttr = dropGeo.attributes.position;
      const dAlphaAttr = dropGeo.attributes.aAlpha;

      // Update jumping fishes & splash bursts
      for (const j of jumpers) {
        const cycleT = ((time * speedScale + j.phaseOffset) % j.cycleDuration) / j.cycleDuration;

        // Leap spans cycleT in [0.0, 0.34]; rest of cycle fish glides underwater back to launch point
        const leapFrac = 0.34;
        if (cycleT < leapFrac) {
          const u = cycleT / leapFrac; // 0..1 across airborne parabolic arc
          const y = 4.0 * j.height * u * (1.0 - u) - 0.18;
          curPos.copy(j.start).addScaledVector(j.dir, j.span * u);
          curPos.y = y;

          const uNext = Math.min(1.02, u + 0.03);
          const yNext = 4.0 * j.height * uNext * (1.0 - uNext) - 0.18;
          nextPos.copy(j.start).addScaledVector(j.dir, j.span * uNext);
          nextPos.y = yNext;

          j.root.visible = true;
          j.root.position.copy(curPos);
          j.root.lookAt(nextPos);
          // Energetic shimmering tail wag mid-air
          j.tailPivot.rotation.y = Math.sin(time * 24.0 + j.phaseOffset) * 0.52;
        } else {
          // Gently swimming beneath the turquoise surface back toward the next jump
          const swimU = (cycleT - leapFrac) / (1.0 - leapFrac);
          const archSide = Math.sin(swimU * Math.PI) * 1.4;
          curPos.lerpVectors(j.end, j.start, swimU);
          curPos.x += -j.dir.z * archSide;
          curPos.z += j.dir.x * archSide;
          curPos.y = -0.42 - Math.sin(swimU * Math.PI) * 0.32;

          const swimNext = Math.min(1, swimU + 0.02);
          const archSideN = Math.sin(swimNext * Math.PI) * 1.4;
          nextPos.lerpVectors(j.end, j.start, swimNext);
          nextPos.x += -j.dir.z * archSideN;
          nextPos.z += j.dir.x * archSideN;
          nextPos.y = -0.42 - Math.sin(swimNext * Math.PI) * 0.32;

          j.root.visible = true;
          j.root.position.copy(curPos);
          j.root.lookAt(nextPos);
          j.tailPivot.rotation.y = Math.sin(time * 9.0 + j.phaseOffset) * 0.32;
        }

        // Launch splash ring (fires at cycleT = 0)
        const launchAge = cycleT / 0.24;
        if (launchAge < 1.0) {
          const s = 0.25 + launchAge * 1.95;
          j.launchRing.scale.setScalar(s);
          j.launchRingMat.opacity = (1.0 - launchAge) * 0.72;
        } else {
          j.launchRingMat.opacity = 0;
        }

        // Re-entry splash ring (fires at cycleT = leapFrac)
        const landAge = (cycleT - leapFrac) / 0.26;
        if (landAge >= 0 && landAge < 1.0) {
          const s = 0.25 + landAge * 2.25;
          j.landRing.scale.setScalar(s);
          j.landRingMat.opacity = (1.0 - landAge) * 0.82;
        } else {
          j.landRingMat.opacity = 0;
        }

        // Arcing splash water droplets on launch & landing!
        const launchDropAge = cycleT / 0.16;
        const landDropAge = (cycleT - leapFrac) / 0.18;
        let activeAge = -1;
        let origin = j.start;

        if (launchDropAge >= 0 && launchDropAge < 1.0) {
          activeAge = launchDropAge;
          origin = j.start;
        } else if (landDropAge >= 0 && landDropAge < 1.0) {
          activeAge = landDropAge;
          origin = j.end;
        }

        for (let k = 0; k < dropletsPerFish; k++) {
          const pIdx = j.dropStartIdx + k;
          if (activeAge >= 0) {
            const ds = dropSeeds[pIdx];
            const tSec = activeAge * 0.72;
            const dy = Math.max(0.02, ds.vy * tSec - 4.9 * tSec * tSec);
            dPosAttr.setXYZ(pIdx, origin.x + ds.vx * tSec, dy, origin.z + ds.vz * tSec);
            dAlphaAttr.setX(pIdx, Math.sin(activeAge * Math.PI) * 0.88);
          } else {
            dAlphaAttr.setX(pIdx, 0);
          }
        }
      }

      dPosAttr.needsUpdate = true;
      dAlphaAttr.needsUpdate = true;

      // Update serene underwater swimmers
      for (const s of swimmers) {
        const a = time * s.speed * s.dirSign + s.phase;
        curPos.set(
          s.center.x + Math.cos(a) * s.rx,
          s.center.y + Math.sin(a * 2.0) * 0.08,
          s.center.z + Math.sin(a) * s.rz
        );
        const aN = a + 0.04 * s.dirSign;
        nextPos.set(
          s.center.x + Math.cos(aN) * s.rx,
          s.center.y + Math.sin(aN * 2.0) * 0.08,
          s.center.z + Math.sin(aN) * s.rz
        );
        s.root.position.copy(curPos);
        s.root.lookAt(nextPos);
        s.tailPivot.rotation.y = Math.sin(time * 8.5 + s.phase) * 0.34;
      }
    },
  };
}
