import * as THREE from 'three';
import { fbm2D } from '../math/noise.js';

function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

// Compute seamless-ish height-based normal map from grayscale float array
function buildNormalTexture(heights, size, strength = 2.6) {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const sample = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heights[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const i = (y * size + x) * 4;
      d[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function finalizeColorTex(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createProceduralTextures() {
  // 1. Stratified cliff rock + normal map
  const rockSize = 256;
  const rockCanvas = makeCanvas(rockSize);
  const rockCtx = rockCanvas.getContext('2d');
  const rockImg = rockCtx.createImageData(rockSize, rockSize);
  const rockH = new Float32Array(rockSize * rockSize);

  for (let y = 0; y < rockSize; y++) {
    for (let x = 0; x < rockSize; x++) {
      const u = x / rockSize;
      const v = y / rockSize;
      // Tileable coordinates using circular wrap
      const a = Math.cos(u * Math.PI * 2);
      const b = Math.sin(u * Math.PI * 2);
      const strata = Math.sin(v * Math.PI * 16 + fbm2D(a * 2 + 5, b * 2 + 5, 4, 2, 0.5, 11) * 3.5);
      const fine = fbm2D(u * 14, v * 14, 4, 2.2, 0.52, 23);
      const cracks = Math.abs(fbm2D(u * 8, v * 6, 3, 2, 0.5, 97));
      const h = 0.5 + strata * 0.16 + fine * 0.25 - (cracks < 0.08 ? 0.28 : 0);
      rockH[y * rockSize + x] = h;

      // Subtle warm limestone & slate tint (multiplied with vertex colors!)
      const shade = Math.max(0.45, Math.min(1.0, 0.68 + strata * 0.1 + fine * 0.18 - (cracks < 0.08 ? 0.2 : 0)));
      const warm = strata * 0.04;
      const i = (y * rockSize + x) * 4;
      rockImg.data[i] = Math.round(Math.min(255, (shade + warm) * 240));
      rockImg.data[i + 1] = Math.round(Math.min(255, (shade + warm * 0.4) * 234));
      rockImg.data[i + 2] = Math.round(Math.min(255, (shade - warm * 0.5) * 224));
      rockImg.data[i + 3] = 255;
    }
  }
  rockCtx.putImageData(rockImg, 0, 0);
  const rockMap = finalizeColorTex(rockCanvas, 3, 2);
  const rockNormal = buildNormalTexture(rockH, rockSize, 4.2);
  rockNormal.repeat.set(3, 2);

  // 2. Weathered carved stone ruin texture + normal
  const stoneSize = 256;
  const stoneCanvas = makeCanvas(stoneSize);
  const stoneCtx = stoneCanvas.getContext('2d');
  const stoneImg = stoneCtx.createImageData(stoneSize, stoneSize);
  const stoneH = new Float32Array(stoneSize * stoneSize);

  for (let y = 0; y < stoneSize; y++) {
    for (let x = 0; x < stoneSize; x++) {
      const u = x / stoneSize;
      const v = y / stoneSize;
      const rows = 4;
      const row = Math.floor(v * rows);
      const localV = (v * rows) % 1;
      const shift = (row % 2) * 0.5;
      const localU = ((u * 2 + shift) % 1);
      const seam = localV < 0.04 || localV > 0.96 || localU < 0.025 || localU > 0.975;
      const grain = fbm2D(u * 18, v * 18, 4, 2, 0.5, 43);
      const moss = Math.max(0, fbm2D(u * 6, v * 6, 3, 2, 0.5, 71) - 0.12) * (seam ? 1.8 : 0.45);
      const h = (seam ? 0.18 : 0.65) + grain * 0.18;
      stoneH[y * stoneSize + x] = h;

      const base = seam ? 0.42 : 0.78 + grain * 0.14;
      const mr = Math.min(1, moss * 1.4);
      const r = base * 226 * (1 - mr) + 86 * mr;
      const g = base * 218 * (1 - mr) + 124 * mr;
      const b = base * 198 * (1 - mr) + 74 * mr;
      const i = (y * stoneSize + x) * 4;
      stoneImg.data[i] = Math.round(r);
      stoneImg.data[i + 1] = Math.round(g);
      stoneImg.data[i + 2] = Math.round(b);
      stoneImg.data[i + 3] = 255;
    }
  }
  stoneCtx.putImageData(stoneImg, 0, 0);
  const stoneMap = finalizeColorTex(stoneCanvas, 1, 1);
  const stoneNormal = buildNormalTexture(stoneH, stoneSize, 4.5);

  // 3. Aged timber wood planks
  const woodSize = 128;
  const woodCanvas = makeCanvas(woodSize);
  const woodCtx = woodCanvas.getContext('2d');
  const woodImg = woodCtx.createImageData(woodSize, woodSize);
  const woodH = new Float32Array(woodSize * woodSize);

  for (let y = 0; y < woodSize; y++) {
    for (let x = 0; x < woodSize; x++) {
      const u = x / woodSize;
      const v = y / woodSize;
      const plankSeam = (v * 4) % 1 < 0.05;
      const fiber = Math.sin(v * 90 + fbm2D(u * 4, v * 12, 3, 2, 0.5, 19) * 8) * 0.5 + 0.5;
      const tone = plankSeam ? 0.35 : 0.68 + fiber * 0.25 + fbm2D(u * 8, v * 4, 2, 2, 0.5, 31) * 0.12;
      woodH[y * woodSize + x] = tone;
      const i = (y * woodSize + x) * 4;
      woodImg.data[i] = Math.round(Math.min(255, tone * 158));
      woodImg.data[i + 1] = Math.round(Math.min(255, tone * 108));
      woodImg.data[i + 2] = Math.round(Math.min(255, tone * 68));
      woodImg.data[i + 3] = 255;
    }
  }
  woodCtx.putImageData(woodImg, 0, 0);
  const woodMap = finalizeColorTex(woodCanvas, 1, 1);
  const woodNormal = buildNormalTexture(woodH, woodSize, 3.0);

  // 4. Soft painterly cloud puff texture (radial feathered fBM puff)
  const cloudSize = 256;
  const cloudCanvas = makeCanvas(cloudSize);
  const cloudCtx = cloudCanvas.getContext('2d');
  const cloudImg = cloudCtx.createImageData(cloudSize, cloudSize);

  for (let y = 0; y < cloudSize; y++) {
    for (let x = 0; x < cloudSize; x++) {
      const nx = (x / cloudSize) * 2 - 1;
      const ny = (y / cloudSize) * 2 - 1;
      const dist = Math.sqrt(nx * nx + ny * ny);
      const radial = Math.max(0, 1 - Math.pow(Math.min(1, dist), 1.55));
      const n = fbm2D(nx * 2.4 + 3.1, ny * 2.4 + 1.7, 5, 2.05, 0.52, 88) * 0.5 + 0.5;
      const density = Math.max(0, Math.min(1, radial * (0.45 + n * 0.92)));
      // Subtle top-bright self-shading
      const lit = Math.max(0.66, Math.min(1.0, 0.88 - ny * 0.2 + (n - 0.5) * 0.16));
      const i = (y * cloudSize + x) * 4;
      cloudImg.data[i] = Math.round(lit * 255);
      cloudImg.data[i + 1] = Math.round(lit * 252);
      cloudImg.data[i + 2] = Math.round(Math.min(255, lit * 255 + 6));
      cloudImg.data[i + 3] = Math.round(density * density * 235);
    }
  }
  cloudCtx.putImageData(cloudImg, 0, 0);
  const cloudPuff = new THREE.CanvasTexture(cloudCanvas);
  cloudPuff.colorSpace = THREE.SRGBColorSpace;

  // 5. Soft radial glow sprite for sun halo, fireflies, crystals, beacon bloom
  const glowSize = 128;
  const glowCanvas = makeCanvas(glowSize);
  const glowCtx = glowCanvas.getContext('2d');
  const grad = glowCtx.createRadialGradient(glowSize / 2, glowSize / 2, 0, glowSize / 2, glowSize / 2, glowSize / 2);
  grad.addColorStop(0.0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.22, 'rgba(255,250,235,0.75)');
  grad.addColorStop(0.55, 'rgba(255,235,200,0.18)');
  grad.addColorStop(1.0, 'rgba(255,235,200,0.0)');
  glowCtx.fillStyle = grad;
  glowCtx.fillRect(0, 0, glowSize, glowSize);
  const glowSprite = new THREE.CanvasTexture(glowCanvas);
  glowSprite.colorSpace = THREE.SRGBColorSpace;

  // 6. Linen/canvas glider sail texture
  const sailSize = 128;
  const sailCanvas = makeCanvas(sailSize);
  const sailCtx = sailCanvas.getContext('2d');
  sailCtx.fillStyle = '#f5ecd9';
  sailCtx.fillRect(0, 0, sailSize, sailSize);
  sailCtx.strokeStyle = 'rgba(138, 92, 52, 0.22)';
  sailCtx.lineWidth = 2;
  for (let i = 0; i < sailSize; i += 8) {
    sailCtx.beginPath();
    sailCtx.moveTo(i, 0);
    sailCtx.lineTo(i, sailSize);
    sailCtx.stroke();
    sailCtx.beginPath();
    sailCtx.moveTo(0, i);
    sailCtx.lineTo(sailSize, i);
    sailCtx.stroke();
  }
  // Subtle decorative sky emblem stripe
  sailCtx.fillStyle = '#b94e36';
  sailCtx.fillRect(0, sailSize * 0.72, sailSize, 10);
  sailCtx.fillStyle = '#d4a34c';
  sailCtx.fillRect(0, sailSize * 0.67, sailSize, 4);
  const sailMap = finalizeColorTex(sailCanvas, 1, 1);

  // 7. Delicate blossom / spirit petal sprite
  const petalSize = 64;
  const petalCanvas = makeCanvas(petalSize);
  const pCtx = petalCanvas.getContext('2d');
  pCtx.save();
  pCtx.translate(32, 32);
  pCtx.rotate(-0.35);
  const pGrad = pCtx.createRadialGradient(-4, -6, 2, 0, 0, 26);
  pGrad.addColorStop(0.0, 'rgba(255, 248, 250, 1)');
  pGrad.addColorStop(0.55, 'rgba(255, 192, 206, 0.92)');
  pGrad.addColorStop(1.0, 'rgba(238, 134, 158, 0.0)');
  pCtx.fillStyle = pGrad;
  pCtx.beginPath();
  pCtx.moveTo(0, -24);
  pCtx.bezierCurveTo(18, -14, 16, 16, 0, 24);
  pCtx.bezierCurveTo(-16, 16, -18, -14, 0, -24);
  pCtx.fill();
  pCtx.restore();
  const petalSprite = new THREE.CanvasTexture(petalCanvas);
  petalSprite.colorSpace = THREE.SRGBColorSpace;

  return {
    rockMap,
    rockNormal,
    stoneMap,
    stoneNormal,
    woodMap,
    woodNormal,
    cloudPuff,
    glowSprite,
    sailMap,
    petalSprite,
  };
}
