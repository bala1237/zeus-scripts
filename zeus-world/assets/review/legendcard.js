// A legend as her own picture, standing in the world (ZW-097, the owner's idea: "can't we use the high quality image in the 3d world? like a hybrid?").
// A 3D maker cannot carry a likeness: her face is a few dozen dots of the picture and it repaints them. So the approved picture itself is
// the statue: cut out of its grey background and pressed into gentle relief, like a carved and painted panel, so that it has some body
// when the camera drifts across its front. It has no back: the camera must stay in front of it (within about 25 degrees either side).
//   const card = await legendCard(url, { tall: 6 })   -> { group, width, height }   group: stands on y = 0, faces +z, centred on x
// How: the background colour is read from the picture's corners and made clear; the statue's box in the picture is measured; a grid of
// 160 x 160 points is laid over that box and each point is pushed towards the viewer by how deep inside the cut-out it is (a soft pillow:
// the middle of the statue comes forward, its edges stay back), which is what gives the parallax. The picture keeps its own light
// entirely: it is drawn as it is, unlit, so that nothing here washes it out.
import * as THREE from 'three';

export async function legendCard(url, { tall = 6, depth = 0.38, base = 0.24 } = {}) {
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }), W = img.width, H = img.height;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, W, H), px = d.data;
  const bg = [0, 0, 0]; for (const [cx, cy] of [[4, 4], [W - 5, 4], [4, H - 5], [W - 5, H - 5]]) { const k = (cy * W + cx) * 4; for (let j = 0; j < 3; j++) bg[j] += px[k + j] / 4; }
  /* The background is found by flooding in from the picture's edges, not by colour alone: pale marble in shade is nearly the background's
     grey, and a plain colour test ate holes in the base. A point belongs to the background if it can be reached from the edge through points
     that are neutral grey (the studio grey has no colour; marble is warm) and near the background's brightness; darker neutral grey counts too,
     which takes the soft shadow on the studio floor with it. Then the edge is softened by two dots so that it is not a staircase. */
  const isBg = (k) => { const r = px[k], g = px[k + 1], b = px[k + 2], lum = (r + g + b) / 3 - (bg[0] + bg[1] + bg[2]) / 3, chroma = Math.abs((r - b) - (bg[0] - bg[2])) + Math.abs((r - g) - (bg[0] - bg[1])); return chroma < 9 && lum < 22 && lum > -75; };
  const out = new Uint8Array(W * H), stack = []; const push = (xx, yy) => { if (xx < 0 || yy < 0 || xx >= W || yy >= H) return; const i = yy * W + xx; if (out[i] || !isBg(i * 4)) return; out[i] = 1; stack.push(i); };
  for (let xx = 0; xx < W; xx++) { push(xx, 0); push(xx, H - 1); } for (let yy = 0; yy < H; yy++) { push(0, yy); push(W - 1, yy); }
  while (stack.length) { const i = stack.pop(), xx = i % W, yy = (i - xx) / W; push(xx + 1, yy); push(xx - 1, yy); push(xx, yy + 1); push(xx, yy - 1); }
  /* the foot of the base: where it meets the studio floor its shaded underside is neutral grey too, and the flood left it ragged. So the statue
     ends on a straight line: the lowest row that is still nearly as wide as the base, and everything under that row is cleared. */
  { const rows = new Int32Array(H); let most = 0; for (let yy = 0; yy < H; yy++) { let n = 0; for (let xx = 0; xx < W; xx++) if (!out[yy * W + xx]) n++; rows[yy] = n; if (yy > H * 0.8 && n > most) most = n; }
    let foot = H - 1; while (foot > H * 0.8 && rows[foot] < most * 0.93) foot--; for (let yy = foot + 1; yy < H; yy++) for (let xx = 0; xx < W; xx++) out[yy * W + xx] = 1; }
  let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) { let s = 0, n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const a = xx + dx, b = yy + dy; n++; if (a < 0 || b < 0 || a >= W || b >= H || out[b * W + a]) s++; }
    const a = 1 - s / n; px[(yy * W + xx) * 4 + 3] = Math.round(Math.max(0, Math.min(1, (a - 0.25) / 0.5)) * 255); if (a > 0.6) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; } }
  x.putImageData(d, 0, 0); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  // how deep inside the cut-out each point is: the mask made small, then smoothed many times, so that it falls away gently towards every edge
  const N = 160, bw = x1 - x0 + 1, bh = y1 - y0 + 1; let m = new Float32Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const sx = Math.min(W - 1, Math.round(x0 + i / N * bw)), sy = Math.min(H - 1, Math.round(y0 + j / N * bh)); m[j * (N + 1) + i] = px[(sy * W + sx) * 4 + 3] > 128 ? 1 : 0; }
  const solid = m.slice(); for (let pass = 0; pass < 60; pass++) { const n = new Float32Array(m.length); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { let s = 0, k = 0; for (const [di, dj] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; k++; if (a >= 0 && a <= N && b >= 0 && b <= N) s += m[b * (N + 1) + a]; } n[j * (N + 1) + i] = solid[j * (N + 1) + i] ? s / k : 0; } m = n; }
  const wide = tall * bw / bh, geo = new THREE.PlaneGeometry(wide, tall, N, N), pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i; /* the plane's rows run from the top down, as the picture's do */ { /* the round base (the lowest part, 'base' of the height) is a straight thing: bulged like the figure it looked bent from the side, so it is one flat face standing a little forward, and the bulge fades in above it */
      const up = 1 - j / N, f = Math.max(0, Math.min(1, (up - base) / 0.1)), e = f * f * (3 - 2 * f); pos.setZ(k, (m[k] * e + 0.55 * (1 - e) * (solid[k] ? 1 : 0)) * depth); }   /* a gentle, even swell: with a square root and 0.6 m the edges rose so steeply that from the side the far half of her head hid behind the near half and looked cut off */ uv.setXY(k, (x0 + i / N * bw) / W, 1 - (y0 + j / N * bh) / H); }
  geo.translate(0, tall / 2, 0); geo.computeVertexNormals();
  /* The picture is shown exactly as it is: its own contrast, shadows and detail, with none of the scene's light on it and no tone mapping.
     Lit by the scene (even at 20%) and passed through the film curve, it came out pale and flat beside the owner's picture (ZW-097). */
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; const g = new THREE.Group(); g.add(mesh); return { group: g, width: wide, height: tall, mesh }; }
