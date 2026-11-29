import * as THREE from 'three';
import { createRng } from './noise.js';

function buildBirdMesh(mat) {
  const bird = new THREE.Group();

  // Slender white body
  const bodyGeo = new THREE.ConeGeometry(0.05, 0.34, 6);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, mat);
  bird.add(body);

  // Articulated left & right curved wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.08);
  wingShape.quadraticCurveTo(0.24, 0.12, 0.48, -0.04);
  wingShape.quadraticCurveTo(0.22, -0.08, 0, -0.06);
  wingShape.closePath();

  const leftWingGeo = new THREE.ShapeGeometry(wingShape);
  leftWingGeo.rotateX(-Math.PI / 2);

  const rightWingGeo = leftWingGeo.clone();
  rightWingGeo.scale(-1, 1, 1);

  const leftWing = new THREE.Mesh(leftWingGeo, mat);
  const rightWing = new THREE.Mesh(rightWingGeo, mat);
  bird.add(leftWing, rightWing);

  return { bird, leftWing, rightWing };
}

export function createBirds() {
  const group = new THREE.Group();
  const rng = createRng(909);

  const birdMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#ccecff',
    emissiveIntensity: 0.35,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });

  const birds = [];
  const count = 14;

  // Flock soaring gracefully near the right-center waterfalls & rocky headland (matching the photo!)
  for (let i = 0; i < count; i++) {
    const { bird, leftWing, rightWing } = buildBirdMesh(birdMat);
    const scale = 0.55 + rng() * 0.45;
    bird.scale.setScalar(scale);
    group.add(bird);

    birds.push({
      bird,
      leftWing,
      rightWing,
      centerX: 8.5 + (rng() - 0.35) * 9.5,
      centerY: 4.0 + rng() * 3.8,
      centerZ: -8.5 + (rng() - 0.5) * 4.5,
      radiusX: 2.2 + rng() * 3.8,
      radiusZ: 1.6 + rng() * 2.8,
      bobAmp: 0.35 + rng() * 0.65,
      speed: 0.28 + rng() * 0.22,
      phase: rng() * Math.PI * 2,
      flapSpeed: 6.5 + rng() * 3.5,
      flapPhase: rng() * Math.PI * 2,
    });
  }

  const prevPos = new THREE.Vector3();
  const nextPos = new THREE.Vector3();

  return {
    group,
    update(time) {
      for (const b of birds) {
        const a = time * b.speed + b.phase;
        const x = b.centerX + Math.cos(a) * b.radiusX;
        const z = b.centerZ + Math.sin(a * 2.0) * b.radiusZ * 0.65;
        const y = b.centerY + Math.sin(a * 1.5 + b.phase) * b.bobAmp;

        const aNext = a + 0.04;
        nextPos.set(
          b.centerX + Math.cos(aNext) * b.radiusX,
          b.centerY + Math.sin(aNext * 1.5 + b.phase) * b.bobAmp,
          b.centerZ + Math.sin(aNext * 2.0) * b.radiusZ * 0.65
        );

        prevPos.set(x, y, z);
        b.bird.position.copy(prevPos);
        b.bird.lookAt(nextPos);

        // Smooth natural wingbeat alternating with brief glides
        const glideMask = 0.45 + 0.55 * Math.max(0, Math.sin(time * 0.7 + b.phase));
        const flap = Math.sin(time * b.flapSpeed + b.flapPhase) * 0.72 * glideMask;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      }
    },
  };
}
