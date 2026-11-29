import * as THREE from 'three';
import { createRng } from './noise.js';

function createTaperedBranchGeometry(curve, radiusStart, radiusEnd, tubularSegments = 22, radialSegments = 7) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    const r = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(u, 0.82));

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.x = P.x + r * normal.x;
      vertex.y = P.y + r * normal.y;
      vertex.z = P.z + r * normal.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(j / radialSegments, u * 4.0);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createBlossomFlowerGeometry() {
  // Sculpted 5-petal 3D cherry/plum blossom cup (merged into a single compact geometry for instancing!)
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const petalCount = 5;
  const cCenter = new THREE.Color('#ffd84a'); // warm yellow stamens
  const cInner = new THREE.Color('#b80e3a');  // rich crimson throat
  const cOuter = new THREE.Color('#ff6e92');  // bright luminous pink petal tip

  let vOffset = 0;

  for (let p = 0; p < petalCount; p++) {
    const angle = (p / petalCount) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // Each petal is a 6-vertex curved heart-like fan
    const localVerts = [
      [0.0, 0.0, 0.02, cInner],           // 0: base
      [-0.14, 0.14, 0.07, cOuter],        // 1: left mid
      [0.14, 0.14, 0.07, cOuter],         // 2: right mid
      [-0.12, 0.28, 0.09, cOuter],        // 3: left tip
      [0.0, 0.30, 0.08, cOuter],          // 4: center tip
      [0.12, 0.28, 0.09, cOuter],         // 5: right tip
    ];

    for (const [lx, ly, lz, col] of localVerts) {
      // Rotate petal around Z (flower faces +Z), tilt outward slightly
      const rx = lx * cosA - ly * sinA;
      const ry = lx * sinA + ly * cosA;
      const rz = lz;
      positions.push(rx, ry, rz);
      normals.push(rx * 0.5, ry * 0.5, 0.9);
      colors.push(col.r, col.g, col.b);
    }

    indices.push(
      vOffset + 0, vOffset + 1, vOffset + 2,
      vOffset + 1, vOffset + 3, vOffset + 4,
      vOffset + 1, vOffset + 4, vOffset + 2,
      vOffset + 2, vOffset + 4, vOffset + 5
    );
    vOffset += 6;
  }

  // Tiny warm yellow center disc
  positions.push(0, 0, 0.075);
  normals.push(0, 0, 1);
  colors.push(cCenter.r, cCenter.g, cCenter.b);
  const centerIdx = vOffset++;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    positions.push(Math.cos(a) * 0.065, Math.sin(a) * 0.065, 0.055);
    normals.push(0, 0, 1);
    colors.push(cCenter.r, cCenter.g, cCenter.b);
  }
  for (let i = 0; i < 6; i++) {
    indices.push(centerIdx, centerIdx + 1 + i, centerIdx + 1 + ((i + 1) % 6));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createCherryBlossoms(barkTexture, petalTexture) {
  const rootGroup = new THREE.Group();
  const rng = createRng(512);

  // Anchor the blossom tree naturally on the upper-left shore bank so 360° orbit looks grounded!
  const treeBase = new THREE.Vector3(-12.6, 2.2, 14.5);
  const canopyPivot = new THREE.Group();
  canopyPivot.position.copy(treeBase);
  rootGroup.add(canopyPivot);

  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTexture,
    color: '#5a3d34',
    roughness: 0.9,
    metalness: 0.02,
  });

  // Main gnarled cherry tree trunk curving up from the left shore bank
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.2, 0),
    new THREE.Vector3(0.4, 2.2, 0.5),
    new THREE.Vector3(1.1, 5.4, 1.0),
    new THREE.Vector3(2.2, 7.2, 1.6),
  ]);
  const trunkMesh = new THREE.Mesh(createTaperedBranchGeometry(trunkCurve, 0.58, 0.24, 20, 8), barkMat);
  trunkMesh.castShadow = true;
  canopyPivot.add(trunkMesh);

  // Sweeping overhanging blossom boughs arching gracefully across the upper-left & top-center sky
  // (treeBase is at (-12.6, 2.2, 14.5))
  const boughDefs = [
    // Highest far-reaching diagonal bough sweeping across top sky past center-right (matching photo!)
    {
      pts: [
        [2.0, 6.9, 1.2],
        [5.6, 7.6, 0.4],
        [9.8, 8.2, -0.4],
        [14.2, 8.8, -1.0],
        [18.6, 9.5, -1.5],
      ],
      r0: 0.14,
      r1: 0.02,
      blossoms: 120,
    },
    // Mid-upper graceful diagonal bough sweeping across top-left / center sky
    {
      pts: [
        [1.9, 6.6, 1.4],
        [5.2, 7.0, 0.9],
        [9.0, 7.4, 0.4],
        [12.8, 7.9, 0.0],
        [16.2, 8.4, -0.3],
      ],
      r0: 0.13,
      r1: 0.02,
      blossoms: 115,
    },
    // Lower drooping blossom branch sweeping right above the hero waterfall crest
    {
      pts: [
        [1.7, 6.1, 1.5],
        [4.8, 5.7, 1.3],
        [8.0, 5.3, 1.1],
        [10.8, 5.0, 0.9],
      ],
      r0: 0.11,
      r1: 0.018,
      blossoms: 95,
    },
    // Secondary upper-left delicate bough
    {
      pts: [
        [1.5, 6.4, 1.5],
        [4.2, 6.8, 1.9],
        [7.2, 7.1, 2.1],
        [10.0, 7.3, 2.0],
      ],
      r0: 0.10,
      r1: 0.018,
      blossoms: 85,
    },
    // Short picturesque hanging twig on the upper-left
    {
      pts: [
        [1.6, 5.7, 1.6],
        [3.9, 5.1, 2.0],
        [6.2, 4.6, 2.2],
      ],
      r0: 0.08,
      r1: 0.018,
      blossoms: 50,
    },
  ];

  const blossomTransforms = [];
  const blossomPalette = [
    new THREE.Color('#ff2258'), // Vivid ruby-pink
    new THREE.Color('#ff3d6e'), // Bright cherry magenta
    new THREE.Color('#ff5e88'), // Luminous rose-pink
    new THREE.Color('#e0184a'), // Deep plum crimson
    new THREE.Color('#ff8aa8'), // Sunlit soft pink highlights
  ];

  const blossomCurves = [];

  for (const def of boughDefs) {
    const curve = new THREE.CatmullRomCurve3(def.pts.map((p) => new THREE.Vector3(...p)));
    blossomCurves.push(curve);
    const bMesh = new THREE.Mesh(createTaperedBranchGeometry(curve, def.r0, def.r1, 24, 7), barkMat);
    canopyPivot.add(bMesh);

    // Add 3-4 delicate forked offshoot twigs per bough
    for (let k = 0; k < 4; k++) {
      const t = 0.25 + k * 0.2;
      const start = curve.getPoint(t);
      const tan = curve.getTangent(t);
      const side = (k % 2 === 0 ? 1 : -1);
      const mid = start.clone()
        .addScaledVector(tan, 1.1)
        .add(new THREE.Vector3((rng() - 0.5) * 0.4, (rng() - 0.35) * 0.9, side * (0.45 + rng() * 0.45)));
      const end = mid.clone()
        .addScaledVector(tan, 1.0)
        .add(new THREE.Vector3((rng() - 0.5) * 0.5, (rng() - 0.3) * 0.8, side * (0.35 + rng() * 0.4)));
      const twigCurve = new THREE.CatmullRomCurve3([start, mid, end]);
      const twigMesh = new THREE.Mesh(createTaperedBranchGeometry(twigCurve, def.r0 * 0.45, 0.015, 10, 5), barkMat);
      canopyPivot.add(twigMesh);

      // Cluster blossoms on the twig
      for (let m = 0; m < 10; m++) {
        const u = 0.2 + rng() * 0.8;
        const bp = twigCurve.getPoint(u);
        bp.x += (rng() - 0.5) * 0.42;
        bp.y += (rng() - 0.5) * 0.38;
        bp.z += (rng() - 0.5) * 0.42;
        blossomTransforms.push({
          pos: bp,
          scale: 0.46 + rng() * 0.40,
          rot: new THREE.Euler((rng() - 0.5) * 1.4, (rng() - 0.5) * 1.8, rng() * Math.PI * 2),
          color: blossomPalette[Math.floor(rng() * blossomPalette.length)],
        });
      }
    }

    // Lush clusters of crimson/pink blossoms along the bough itself
    for (let i = 0; i < def.blossoms; i++) {
      const t = 0.08 + Math.pow(rng(), 0.92) * 0.92;
      const p = curve.getPoint(t);
      const spread = 0.34 + (1 - t) * 0.3;
      p.x += (rng() - 0.5) * spread * 1.5;
      p.y += (rng() - 0.48) * spread * 1.35;
      p.z += (rng() - 0.45) * spread * 1.3;

      blossomTransforms.push({
        pos: p,
        scale: 0.48 + rng() * 0.46,
        rot: new THREE.Euler(
          (rng() - 0.5) * 1.6,
          (rng() - 0.5) * 1.8,
          rng() * Math.PI * 2
        ),
        color: blossomPalette[Math.floor(rng() * blossomPalette.length)],
      });
    }
  }

  // Build single high-efficiency InstancedMesh for all 3D blossoms
  const blossomGeo = createBlossomFlowerGeometry();
  const blossomMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.44,
    metalness: 0.02,
    side: THREE.DoubleSide,
    emissive: new THREE.Color('#7a0c2c'),
    emissiveIntensity: 0.3,
  });

  const blossomInst = new THREE.InstancedMesh(blossomGeo, blossomMat, blossomTransforms.length);
  const dummy = new THREE.Object3D();
  blossomTransforms.forEach((bt, idx) => {
    dummy.position.copy(bt.pos);
    dummy.rotation.copy(bt.rot);
    dummy.scale.setScalar(bt.scale);
    dummy.updateMatrix();
    blossomInst.setMatrixAt(idx, dummy.matrix);
    blossomInst.setColorAt(idx, bt.color);
  });
  blossomInst.instanceMatrix.needsUpdate = true;
  if (blossomInst.instanceColor) blossomInst.instanceColor.needsUpdate = true;
  canopyPivot.add(blossomInst);

  // =========================================================================
  // DRIFTING FALLING CHERRY BLOSSOM PETALS (Luminous Animated InstancedMesh)
  // =========================================================================
  const petalCount = 42;
  const petalGeo = new THREE.PlaneGeometry(0.14, 0.16);
  const petalMat = new THREE.MeshBasicMaterial({
    map: petalTexture,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    color: '#ff90b0',
  });
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  rootGroup.add(petalInst);

  const petals = [];
  for (let i = 0; i < petalCount; i++) {
    const curve = blossomCurves[Math.floor(rng() * blossomCurves.length)];
    const origin = curve.getPoint(0.15 + rng() * 0.85).add(treeBase);
    petals.push({
      origin,
      phase: rng(),
      fallSpeed: 0.065 + rng() * 0.06,
      driftX: 3.5 + rng() * 6.5,
      driftZ: -3.0 + rng() * 5.0,
      swirlAmp: 0.55 + rng() * 0.9,
      swirlFreq: 1.5 + rng() * 2.2,
      spinX: 1.8 + rng() * 2.8,
      spinY: 1.4 + rng() * 2.4,
      scale: 0.75 + rng() * 0.65,
    });
  }

  return {
    group: rootGroup,
    update(time, breezeStrength) {
      // Gentle breeze swaying the overhanging cherry blossom canopy
      const b = 0.25 + breezeStrength * 0.75;
      canopyPivot.rotation.z = Math.sin(time * 0.95) * 0.018 * b + Math.sin(time * 2.1) * 0.006 * b;
      canopyPivot.rotation.x = Math.cos(time * 0.78) * 0.012 * b;

      // Animate floating drifting cherry petals across the sunlit waterfall air
      const showPetals = breezeStrength > 0.02;
      petalInst.visible = showPetals;
      if (!showPetals) return;

      for (let i = 0; i < petalCount; i++) {
        const p = petals[i];
        const life = (time * p.fallSpeed * (0.55 + breezeStrength * 0.65) + p.phase) % 1.0;

        const y = THREE.MathUtils.lerp(p.origin.y, 0.15, life);
        const x = p.origin.x + life * p.driftX * (0.5 + breezeStrength * 0.6)
                + Math.sin(time * p.swirlFreq + i) * p.swirlAmp;
        const z = p.origin.z + life * p.driftZ
                + Math.cos(time * p.swirlFreq * 0.8 + i * 1.7) * p.swirlAmp * 0.7;

        // Soft scale-in/scale-out at spawn and water touch
        const fade = Math.sin(life * Math.PI);
        const s = p.scale * Math.min(1, fade * 3.5);

        dummy.position.set(x, y, z);
        dummy.rotation.set(time * p.spinX + i, time * p.spinY + i * 0.7, Math.sin(time * 2 + i));
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        petalInst.setMatrixAt(i, dummy.matrix);
      }
      petalInst.instanceMatrix.needsUpdate = true;
    },
  };
}
