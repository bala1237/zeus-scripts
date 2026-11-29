import * as THREE from 'three';
import { fbm2D, ridged3D } from './noise.js';

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function createRockTextures(size = 512) {
  const colorCanvas = makeCanvas(size, size);
  const bumpCanvas = makeCanvas(size, size);
  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const a = u * Math.PI * 2;
      const b = v * Math.PI * 2;
      const nx = Math.cos(a) * 2.4;
      const ny = Math.sin(a) * 2.4;
      const nz = Math.cos(b) * 2.4 + Math.sin(b) * 1.6;

      const strata = Math.sin(v * Math.PI * 22 + fbm2D(nx, nz, 3) * 3.8) * 0.5 + 0.5;
      const crag = ridged3D(nx * 1.6, ny * 1.6, nz * 1.6, 4);
      const grain = fbm2D(nx * 8.0, nz * 8.0 + ny * 4.0, 4) * 0.5 + 0.5;
      const fissure = Math.pow(Math.max(0, 1 - crag), 2.5);
      const height = Math.min(1, Math.max(0, crag * 0.52 + strata * 0.24 + grain * 0.34 - fissure * 0.22));

      const idx = (y * size + x) * 4;
      const base = 132 + height * 112;
      const warmTint = strata * 16 - 5;
      cImg.data[idx] = Math.min(255, Math.max(0, base + warmTint));
      cImg.data[idx + 1] = Math.min(255, Math.max(0, base + warmTint * 0.6));
      cImg.data[idx + 2] = Math.min(255, Math.max(0, base - warmTint * 0.4));
      cImg.data[idx + 3] = 255;

      const bVal = Math.floor(height * 255);
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(4, 4);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);

  return { map, bumpMap };
}

export function createBarkTexture(size = 256) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const furrow = fbm2D(u * 14, v * 4.5, 4) * 0.5 + 0.5;
      const lenticel = Math.pow(Math.max(0, Math.sin(v * 90 + furrow * 5)), 12) * 0.25;
      const idx = (y * size + x) * 4;
      const vBase = 48 + furrow * 52 + lenticel * 55;
      img.data[idx] = Math.min(255, vBase * 1.15);
      img.data[idx + 1] = Math.min(255, vBase * 0.88);
      img.data[idx + 2] = Math.min(255, vBase * 0.72);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(2, 6);
  return tex;
}

export function createMistTexture(size = 256) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;
      const r = Math.hypot(nx, ny);
      const radial = Math.max(0, 1 - r);
      const smoothFalloff = radial * radial * (3 - 2 * radial);

      const cloud = fbm2D(nx * 2.8 + 4.1, ny * 2.8 + 1.9, 4) * 0.5 + 0.5;
      const alpha = Math.max(0, Math.min(1, smoothFalloff * (0.42 + cloud * 0.85)));

      const idx = (y * size + x) * 4;
      img.data[idx] = 242;
      img.data[idx + 1] = 252;
      img.data[idx + 2] = 255;
      img.data[idx + 3] = Math.floor(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLeafTexture(size = 256) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size * 0.5, size * 0.94);

  const grad = ctx.createLinearGradient(0, 0, 0, -size * 0.88);
  grad.addColorStop(0, '#1e6e24');
  grad.addColorStop(0.45, '#3aa832');
  grad.addColorStop(0.85, '#6cd43a');
  grad.addColorStop(1, '#9be84d');

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-size * 0.34, -size * 0.25, -size * 0.30, -size * 0.65, 0, -size * 0.90);
  ctx.bezierCurveTo(size * 0.30, -size * 0.65, size * 0.34, -size * 0.25, 0, 0);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(205, 255, 130, 0.55)';
  ctx.lineWidth = size * 0.018;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.02);
  ctx.lineTo(0, -size * 0.84);
  ctx.stroke();

  ctx.lineWidth = size * 0.009;
  ctx.strokeStyle = 'rgba(195, 250, 120, 0.38)';
  for (let i = 1; i <= 6; i++) {
    const t = i / 7.5;
    const y0 = -size * (0.1 + t * 0.7);
    const span = Math.sin(t * Math.PI) * size * 0.21;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(-span * 0.5, y0 - size * 0.03, -span, y0 - size * 0.09);
    ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(span * 0.5, y0 - size * 0.03, span, y0 - size * 0.09);
    ctx.stroke();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLilyPadTexture(size = 256) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;
  const r = size * 0.46;

  const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
  grad.addColorStop(0, '#7ae04a');
  grad.addColorStop(0.55, '#3ea832');
  grad.addColorStop(0.92, '#247a22');
  grad.addColorStop(1, '#1d621c');

  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, r, 0.16, Math.PI * 2 - 0.16);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(175, 245, 115, 0.45)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    const a = 0.28 + (i / 15) * (Math.PI * 2 - 0.56);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPetalTexture(size = 128) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size * 0.5, size * 0.9);
  const grad = ctx.createLinearGradient(0, 0, 0, -size * 0.85);
  grad.addColorStop(0, '#e81e58');
  grad.addColorStop(0.45, '#ff4d7e');
  grad.addColorStop(0.85, '#ff8eb0');
  grad.addColorStop(1, '#ffd0e0');

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-size * 0.42, -size * 0.25, -size * 0.36, -size * 0.78, -size * 0.06, -size * 0.82);
  ctx.lineTo(0, -size * 0.72);
  ctx.lineTo(size * 0.06, -size * 0.82);
  ctx.bezierCurveTo(size * 0.36, -size * 0.78, size * 0.42, -size * 0.25, 0, 0);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFoliageClusterTexture(size = 256) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Rich organic botanical leaf cluster with natural inner shadows & sunlit outer leaves
  const cx = size * 0.5;
  const cy = size * 0.52;
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const leafCount = 95;
  for (let i = 0; i < leafCount; i++) {
    const layer = i / leafCount;
    const angle = rand() * Math.PI * 2;
    const dist = Math.pow(rand(), 0.62) * size * 0.36;
    const lx = cx + Math.cos(angle) * dist;
    const ly = cy + Math.sin(angle) * dist * 0.86 - layer * size * 0.05;

    const len = size * (0.09 + rand() * 0.10);
    const wid = len * (0.38 + rand() * 0.24);
    const rot = angle + (rand() - 0.5) * 1.25;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);

    // Paint in bright neutral-green-white so Three.js instanceColor tints it richly
    const light = 0.28 + layer * 0.66 + (rand() - 0.5) * 0.14;
    const r = Math.min(255, Math.floor(185 * light + (layer > 0.7 ? 42 : 0)));
    const g = Math.min(255, Math.floor(245 * light + 16));
    const b = Math.min(255, Math.floor(155 * light));

    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.beginPath();
    ctx.moveTo(-len * 0.45, 0);
    ctx.quadraticCurveTo(0, -wid, len * 0.55, 0);
    ctx.quadraticCurveTo(0, wid, -len * 0.45, 0);
    ctx.closePath();
    ctx.fill();

    if (layer > 0.5) {
      ctx.strokeStyle = `rgba(235, 255, 195, ${0.24 * layer})`;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-len * 0.32, 0);
      ctx.lineTo(len * 0.4, 0);
      ctx.stroke();
    }

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
