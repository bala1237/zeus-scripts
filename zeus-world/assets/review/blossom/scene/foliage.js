import * as THREE from 'three';
import { getCliffFrame, getCliffCrestHeight } from './terrain.js';
import { createRng } from './noise.js';

function createCrossedFoliageClusterGeometry() {
  // 3 intersecting planes at 0°, 60°, 120° + a slight domed top card so foliage looks feathery & full from every angle
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const planes = [
    { rotY: 0, rotX: 0.14, scale: 1.0, yOff: 0 },
    { rotY: Math.PI / 3, rotX: -0.14, scale: 0.96, yOff: 0.05 },
    { rotY: (2 * Math.PI) / 3, rotX: 0.12, scale: 0.94, yOff: -0.04 },
    { rotY: Math.PI / 6, rotX: Math.PI * 0.42, scale: 0.88, yOff: 0.12 },
  ];

  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const euler = new THREE.Euler();
  const quat = new THREE.Quaternion();

  const baseQuad = [
    [-0.5, -0.5, 0, 0, 0],
    [0.5, -0.5, 0, 1, 0],
    [0.5, 0.5, 0, 1, 1],
    [-0.5, 0.5, 0, 0, 1],
  ];

  let vIdx = 0;
  for (const p of planes) {
    euler.set(p.rotX, p.rotY, 0, 'YXZ');
    quat.setFromEuler(euler);
    for (const [qx, qy, qz, u, tv] of baseQuad) {
      v.set(qx * p.scale, qy * p.scale + p.yOff, qz * p.scale).applyQuaternion(quat);
      // Outward spherical normal so lighting wraps softly across the bush instead of harsh flat shading
      n.copy(v).add(new THREE.Vector3(0, 0.35, 0)).normalize();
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

function createLotusPetalGeometry() {
  const geo = new THREE.PlaneGeometry(0.36, 0.78, 6, 10);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cBase = new THREE.Color('#fff8fa');
  const cMid = new THREE.Color('#ff8ec0');
  const cTip = new THREE.Color('#e6206c');
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = (y + 0.39) / 0.78;

    const profile = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const nx = x * (0.24 + profile * 1.15);
    const ny = t * 0.78;
    const cup = (1.0 - (x / 0.18) * (x / 0.18)) * 0.09 * profile;
    const arch = Math.sin(t * Math.PI * 0.9) * 0.15 - t * t * 0.12;
    const nz = cup + arch;

    pos.setXYZ(i, nx, ny, nz);

    if (t < 0.45) {
      c.copy(cBase).lerp(cMid, t / 0.45);
    } else {
      c.copy(cMid).lerp(cTip, (t - 0.45) / 0.55);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildLotusFlower(petalGeo, scale = 1.0, isBud = false) {
  const flower = new THREE.Group();

  const petalMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.4,
    metalness: 0.02,
    side: THREE.DoubleSide,
    emissive: new THREE.Color('#6a0f32'),
    emissiveIntensity: 0.22,
  });

  if (isBud) {
    const budCount = 6;
    for (let i = 0; i < budCount; i++) {
      const m = new THREE.Mesh(petalGeo, petalMat);
      const a = (i / budCount) * Math.PI * 2;
      m.rotation.order = 'YXZ';
      m.rotation.y = a;
      m.rotation.x = 0.22;
      m.scale.set(0.75, 0.72, 0.75);
      flower.add(m);
    }
  } else {
    const rings = [
      { count: 7, tilt: 1.18, sy: 1.06, sx: 1.06, offset: 0.0 },
      { count: 7, tilt: 0.80, sy: 0.94, sx: 0.95, offset: 0.45 },
      { count: 6, tilt: 0.44, sy: 0.76, sx: 0.82, offset: 0.2 },
    ];
    for (const ring of rings) {
      for (let i = 0; i < ring.count; i++) {
        const m = new THREE.Mesh(petalGeo, petalMat);
        const a = (i / ring.count) * Math.PI * 2 + ring.offset;
        m.rotation.order = 'YXZ';
        m.rotation.y = a;
        m.rotation.x = ring.tilt;
        m.scale.set(ring.sx, ring.sy, 1.0);
        flower.add(m);
      }
    }

    const coreGeo = new THREE.SphereGeometry(0.15, 12, 10);
    coreGeo.scale(1.0, 0.65, 1.0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: '#ffe040',
      emissive: '#b87400',
      emissiveIntensity: 0.3,
      roughness: 0.5,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = 0.14;
    flower.add(core);
  }

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.05, -0.45, 0.04),
    new THREE.Vector3(-0.04, -1.25, -0.02),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 10, 0.032, 6, false);
  const stemMat = new THREE.MeshStandardMaterial({ color: '#2b7a2a', roughness: 0.65 });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  flower.add(stem);

  flower.scale.setScalar(scale);
  return flower;
}

export function createFoliage(leafTexture, lilyPadTexture, barkTexture, foliageClusterTexture) {
  const group = new THREE.Group();
  const rng = createRng(303);

  // =========================================================================
  // 1. LUSH BOTANICAL CLIFF-TOP TREES, BAMBOO & MOUNTAIN JUNGLE
  // =========================================================================
  const clusterGeo = createCrossedFoliageClusterGeometry();
  const canopyMat = new THREE.MeshStandardMaterial({
    map: foliageClusterTexture,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.02,
  });

  const palette = [
    new THREE.Color('#1f8232'), // Rich emerald
    new THREE.Color('#2fa434'), // Lush tropical green
    new THREE.Color('#48be36'), // Vibrant sunlit leaf green
    new THREE.Color('#74d436'), // Sunlit bright green
    new THREE.Color('#aee440'), // Warm chartreuse canopy tips
    new THREE.Color('#209e58'), // Vibrant bamboo emerald
  ];

  const instances = [];

  // A. Dense feathery foliage lining the cliff crest & mossy pillars between cascades
  for (let i = 0; i < 245; i++) {
    const u = -0.03 + rng() * 1.02;
    const { point, normal } = getCliffFrame(u);
    const crestY = getCliffCrestHeight(u);

    // Keep the lip right over the Hero Main Cascade (u ~ 0.21..0.33) slightly set back so the bright waterfall crest shines cleanly!
    const overHero = u > 0.20 && u < 0.34;
    const isPillar = u > 0.34 && u < 0.50;
    const backDist = overHero
      ? (2.2 + rng() * 4.5)
      : isPillar
        ? (rng() * 3.4 - 0.3)
        : (1.0 + rng() * 4.8);
    const yOff = (rng() - 0.25) * (isPillar ? 2.4 : 1.8) + (overHero ? 0.6 : 0.15);

    const pos = new THREE.Vector3(
      point.x - normal.x * backDist + (rng() - 0.5) * 1.5,
      crestY + 0.55 + yOff,
      point.z - normal.z * backDist + (rng() - 0.5) * 1.5
    );

    const s = (isPillar ? 2.8 : 2.2) + rng() * 2.1;
    const scale = new THREE.Vector3(s * (0.95 + rng() * 0.35), s * (0.8 + rng() * 0.35), s * (0.95 + rng() * 0.35));
    const col = palette[Math.floor(rng() * palette.length)].clone();
    if (isPillar) {
      col.lerp(new THREE.Color('#189c46'), 0.45);
    } else if (yOff > 0.5 || u > 0.62) {
      col.lerp(new THREE.Color('#a4dc3e'), rng() * 0.45);
    }
    instances.push({ pos, scale, rotY: rng() * Math.PI * 2, color: col });
  }

  // B. Upper forested mountain ridge rising behind left falls and sloping naturally to right headland
  for (let i = 0; i < 220; i++) {
    const u = -0.05 + rng() * 0.98;
    const { point, normal } = getCliffFrame(u);
    const crestY = getCliffCrestHeight(u);
    const depth = 4.2 + rng() * 14.5;
    const ridgeRise = Math.max(0, 1.0 - u * 1.04) * (depth * 0.55) + Math.sin(depth * 0.15) * 1.8;

    const pos = new THREE.Vector3(
      point.x - normal.x * depth + (rng() - 0.5) * 2.4,
      crestY + ridgeRise + rng() * 1.4,
      point.z - normal.z * depth + (rng() - 0.5) * 2.4
    );
    const s = 3.2 + rng() * 3.0;
    const scale = new THREE.Vector3(s * (1.0 + rng() * 0.3), s * (0.85 + rng() * 0.3), s * (1.0 + rng() * 0.3));
    const col = palette[Math.floor(rng() * palette.length)].clone();
    col.offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.45) * 0.1);
    instances.push({ pos, scale, rotY: rng() * Math.PI * 2, color: col });
  }

  // C. Feathery moss & bushes clinging to the headland cliff top & wet cliff ribs between cascades
  const headlandAndRibs = [
    [15.3, 5.2, -12.6, 2.8],
    [16.8, 5.6, -12.9, 3.0],
    [18.3, 5.1, -13.1, 2.7],
    [19.5, 4.1, -13.2, 2.2],
    [16.0, 4.4, -12.1, 2.2],
    // Lush emerald greenery draping the wet cliff outcrops between falls
    [-11.8, 5.4, -4.2, 2.6],
    [-11.6, 3.0, -4.1, 2.1],
    [-4.8, 6.4, -8.3, 3.1],
    [-4.6, 4.1, -8.0, 2.7],
    [-4.5, 2.1, -7.9, 2.2],
    [-1.4, 4.8, -9.6, 2.4],
    [-1.3, 2.6, -9.5, 2.0],
    [4.4, 4.2, -11.3, 1.8],
  ];
  for (const [hx, hy, hz, hs] of headlandAndRibs) {
    for (let k = 0; k < 4; k++) {
      const pos = new THREE.Vector3(hx + (rng() - 0.5) * 1.4, hy + (rng() - 0.5) * 0.85, hz + (rng() - 0.5) * 1.1);
      const s = hs * (0.7 + rng() * 0.45);
      const col = palette[Math.floor(rng() * 5)].clone();
      instances.push({ pos, scale: new THREE.Vector3(s, s * 0.88, s), rotY: rng() * Math.PI * 2, color: col });
    }
  }

  // D. Bright sunlit chartreuse-green shore shrubs nestled right beside the foreground rocks & lotuses!
  const shoreShrubs = [
    [-5.6, 0.95, 13.8, 1.55],
    [-4.8, 0.78, 14.0, 1.45],
    [-4.1, 0.62, 14.3, 1.35],
    [-3.5, 0.52, 14.8, 1.25],
    [-6.2, 1.25, 14.6, 1.65],
    [-4.7, 0.58, 15.1, 1.35],
    [-5.8, 0.85, 15.6, 1.4],
    [-7.1, 1.65, 13.4, 1.6],
  ];
  for (const [sx, sy, sz, ss] of shoreShrubs) {
    for (let k = 0; k < 4; k++) {
      const pos = new THREE.Vector3(sx + (rng() - 0.5) * 0.7, sy + (rng() - 0.4) * 0.35, sz + (rng() - 0.5) * 0.7);
      const s = ss * (0.65 + rng() * 0.5);
      const col = new THREE.Color('#a8e832').lerp(new THREE.Color('#58be2e'), rng() * 0.5);
      instances.push({ pos, scale: new THREE.Vector3(s * 0.9, s * 1.05, s * 0.9), rotY: rng() * Math.PI * 2, color: col });
    }
  }

  const canopyInst = new THREE.InstancedMesh(clusterGeo, canopyMat, instances.length);
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  instances.forEach((inst, idx) => {
    dummy.position.copy(inst.pos);
    dummy.rotation.set(0, inst.rotY, 0);
    dummy.scale.copy(inst.scale);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(idx, dummy.matrix);
    canopyInst.setColorAt(idx, inst.color);
  });
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  group.add(canopyInst);

  // =========================================================================
  // 2. MID-LEFT FOREGROUND LUSH GREEN LEAFY BRANCHES (framing mid-left edge)
  // =========================================================================
  const fgLeafGroup = new THREE.Group();
  const twigMat = new THREE.MeshStandardMaterial({
    map: barkTexture,
    color: '#4c722a',
    roughness: 0.75,
  });

  const leafGeo = new THREE.PlaneGeometry(0.62, 1.24, 2, 4);
  const lPos = leafGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const ly = lPos.getY(i);
    const t = (ly + 0.62) / 1.24;
    lPos.setY(i, t * 1.24);
    lPos.setZ(i, Math.sin(t * Math.PI) * 0.14 - t * t * 0.15);
  }
  leafGeo.computeVertexNormals();

  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTexture,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.4,
    metalness: 0.02,
  });

  const fgBranches = [];
  const branchSpecs = [
    // Mid-left lush rising leafy branch framing the left edge of the waterfall
    [
      new THREE.Vector3(-10.2, 3.3, 16.2),
      new THREE.Vector3(-7.6, 3.8, 17.1),
      new THREE.Vector3(-5.6, 4.1, 17.6),
      new THREE.Vector3(-4.2, 4.0, 17.9),
    ],
    // Upper-mid-left lush green leafy spray
    [
      new THREE.Vector3(-10.4, 4.2, 16.0),
      new THREE.Vector3(-8.0, 5.1, 16.9),
      new THREE.Vector3(-6.2, 5.8, 17.4),
      new THREE.Vector3(-5.0, 6.2, 17.6),
    ],
    // Lower mid-left graceful green branch hovering above foreground rocks
    [
      new THREE.Vector3(-9.8, 2.5, 16.5),
      new THREE.Vector3(-7.4, 2.75, 17.4),
      new THREE.Vector3(-5.6, 2.9, 17.9),
      new THREE.Vector3(-4.5, 2.7, 18.1),
    ],
  ];

  branchSpecs.forEach((pts, bIdx) => {
    const bPivot = new THREE.Group();
    bPivot.position.copy(pts[0]);

    const localPts = pts.map((p) => p.clone().sub(pts[0]));
    const curve = new THREE.CatmullRomCurve3(localPts);
    const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.036, 6, false);
    const tubeMesh = new THREE.Mesh(tubeGeo, twigMat);
    bPivot.add(tubeMesh);

    const leafCount = 34;
    for (let i = 0; i < leafCount; i++) {
      const t = 0.14 + (i / (leafCount - 1)) * 0.86;
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t);

      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.copy(p);
      const side = i % 2 === 0 ? 1 : -1;
      leaf.rotation.set(
        -0.45 + (rng() - 0.5) * 0.75,
        Math.atan2(tan.x, tan.z) + side * (0.65 + rng() * 0.75),
        side * (0.35 + rng() * 0.55)
      );
      const ls = (0.48 + rng() * 0.42) * (1.1 - t * 0.26);
      leaf.scale.setScalar(ls);
      bPivot.add(leaf);
    }

    fgBranches.push({ pivot: bPivot, phase: bIdx * 1.4 });
    fgLeafGroup.add(bPivot);
  });
  group.add(fgLeafGroup);

  // =========================================================================
  // 3. PINK LOTUS FLOWERS, BUD & FLOATING LILY PADS (Clearly Framed Bottom-Left!)
  // =========================================================================
  const lotusGroup = new THREE.Group();
  const petalGeo = createLotusPetalGeometry();
  const lotusItems = [];

  // Placed cleanly in the calm turquoise cove right beside the shore rocks & shrubs (clearly visible above bottom dock!)
  const lotusSpecs = [
    { pos: [-2.25, 1.05, 13.45], scale: 1.22, bud: false, tilt: [0.22, 0.25, -0.05] }, // Tall hero pink lotus
    { pos: [-1.25, 0.88, 13.75], scale: 0.78, bud: true, tilt: [0.14, -0.2, -0.14] },  // Pink closed bud to right
    { pos: [-3.25, 0.45, 14.35], scale: 1.26, bud: false, tilt: [0.28, 0.45, 0.08] },  // Lower-left open lotus
    { pos: [-1.85, 0.40, 14.45], scale: 1.02, bud: false, tilt: [0.26, -0.35, -0.06] }, // Lower-right open lotus
  ];

  lotusSpecs.forEach((spec, idx) => {
    const f = buildLotusFlower(petalGeo, spec.scale, spec.bud);
    f.position.set(...spec.pos);
    f.rotation.set(...spec.tilt);
    lotusGroup.add(f);
    lotusItems.push({
      obj: f,
      baseY: spec.pos[1],
      baseRotX: spec.tilt[0],
      baseRotZ: spec.tilt[2],
      phase: idx * 1.35,
    });
  });

  const padGeo = new THREE.CircleGeometry(0.92, 24);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshStandardMaterial({
    map: lilyPadTexture,
    alphaTest: 0.3,
    roughness: 0.48,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const padSpecs = [
    { pos: [-1.52, 0.26, 14.05], scale: 1.32, rotY: 2.3, tilt: 0.22 },
    { pos: [-2.65, 0.05, 14.05], scale: 1.04, rotY: 0.7, tilt: 0.04 },
    { pos: [-3.15, 0.045, 13.45], scale: 0.94, rotY: 4.1, tilt: 0.03 },
    { pos: [-0.95, 0.045, 14.35], scale: 0.96, rotY: 1.5, tilt: 0.03 },
    { pos: [-2.35, 0.045, 14.85], scale: 0.92, rotY: 5.2, tilt: 0.02 },
    { pos: [-3.65, 0.05, 14.75], scale: 0.85, rotY: 3.0, tilt: 0.03 },
    { pos: [-1.35, 0.045, 13.05], scale: 0.86, rotY: 0.2, tilt: 0.02 },
  ];

  const lilyPads = [];
  padSpecs.forEach((ps, idx) => {
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(...ps.pos);
    pad.scale.setScalar(ps.scale);
    pad.rotation.set(ps.tilt, ps.rotY, 0);
    pad.receiveShadow = true;
    lotusGroup.add(pad);
    lilyPads.push({
      mesh: pad,
      baseY: ps.pos[1],
      baseTilt: ps.tilt,
      phase: idx * 0.95 + 0.5,
    });
  });

  group.add(lotusGroup);

  return {
    group,
    update(time, breezeStrength) {
      for (const b of fgBranches) {
        const sway = Math.sin(time * 1.45 + b.phase) * 0.032 * breezeStrength
                   + Math.sin(time * 2.9 + b.phase * 1.7) * 0.011 * breezeStrength;
        b.pivot.rotation.z = sway;
        b.pivot.rotation.y = Math.cos(time * 1.1 + b.phase) * 0.02 * breezeStrength;
      }

      for (const l of lotusItems) {
        const bob = Math.sin(time * 1.5 + l.phase) * 0.026;
        l.obj.position.y = l.baseY + bob;
        l.obj.rotation.x = l.baseRotX + Math.sin(time * 1.2 + l.phase) * 0.032 * (0.4 + breezeStrength * 0.6);
        l.obj.rotation.z = l.baseRotZ + Math.cos(time * 1.35 + l.phase) * 0.032 * (0.4 + breezeStrength * 0.6);
      }

      for (const p of lilyPads) {
        p.mesh.position.y = p.baseY + Math.sin(time * 1.65 + p.phase) * 0.016;
        p.mesh.rotation.x = p.baseTilt + Math.sin(time * 1.4 + p.phase) * 0.022;
        p.mesh.rotation.z = Math.cos(time * 1.25 + p.phase) * 0.022;
      }
    },
  };
}
