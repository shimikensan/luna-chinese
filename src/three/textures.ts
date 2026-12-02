import * as THREE from 'three';
import { VocabItem } from '../types/curriculum';

// Deterministic pseudo-random helper for repeatable procedural textures
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates a paired Imperial Jade albedo (SRGB) and bump/roughness (linear) CanvasTexture.
 */
export function createJadeStoneTextures(maxAnisotropy: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Rich celadon-emerald base gradient
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#1C6E5B');
  grad.addColorStop(0.45, '#278A71');
  grad.addColorStop(0.8, '#1A6252');
  grad.addColorStop(1, '#144D40');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRandom(4021);

  // Soft cloudy nephrite inclusions
  for (let i = 0; i < 60; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 88;
    const rad = ctx.createRadialGradient(x, y, 2, x, y, r);
    const isLight = rand() > 0.35;
    rad.addColorStop(0, isLight ? 'rgba(130, 224, 194, 0.14)' : 'rgba(9, 46, 38, 0.18)');
    rad.addColorStop(1, 'rgba(28, 110, 91, 0)');
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bRad = bCtx.createRadialGradient(x, y, 2, x, y, r);
    bRad.addColorStop(0, isLight ? 'rgba(185, 185, 185, 0.14)' : 'rgba(80, 80, 80, 0.16)');
    bRad.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bCtx.fillStyle = bRad;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Delicate mineral veins
  for (let v = 0; v < 24; v++) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(176, 240, 219, 0.16)' : 'rgba(11, 56, 46, 0.18)';
    ctx.lineWidth = 0.8 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);

    bCtx.strokeStyle = 'rgba(210, 210, 210, 0.16)';
    bCtx.lineWidth = ctx.lineWidth;
    bCtx.beginPath();
    bCtx.moveTo(x, y);

    for (let step = 0; step < 9; step++) {
      x += (rand() - 0.45) * 44;
      y += (rand() - 0.45) * 44;
      ctx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    ctx.stroke();
    bCtx.stroke();
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { colorMap, bumpMap };
}

/**
 * Generates celadon stone floor tile texture with subtle radial & octagonal joints.
 */
export function createCourtyardStoneTexture(maxAnisotropy: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = '#203B36';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRandom(8891);

  // Fine mineral grain
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 48;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(95, 148, 134, 0.08)' : 'rgba(12, 26, 23, 0.14)');
    g.addColorStop(1, 'rgba(32, 59, 54, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concentric courtyard stone inlay lines
  const cx = size / 2;
  const cy = size / 2;
  const rings = [65, 130, 195, 246];
  ctx.strokeStyle = 'rgba(138, 196, 179, 0.16)';
  ctx.lineWidth = 2;
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 3;

  rings.forEach((radius) => {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    bCtx.stroke();
  });

  // Radial masonry spokes
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 65, cy + Math.sin(angle) * 65);
    ctx.lineTo(cx + Math.cos(angle) * 246, cy + Math.sin(angle) * 246);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(cx + Math.cos(angle) * 65, cy + Math.sin(angle) * 65);
    bCtx.lineTo(cx + Math.cos(angle) * 246, cy + Math.sin(angle) * 246);
    bCtx.stroke();
  }

  // Subtle gold lotus compass ring in center
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.stroke();

  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;

  return { colorMap, bumpMap };
}

/**
 * Soft radial contact shadow texture placed beneath grounded props and the central stele.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(3, 12, 10, 0.68)');
  grad.addColorStop(0.55, 'rgba(4, 15, 13, 0.30)');
  grad.addColorStop(1, 'rgba(4, 15, 13, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Draws a high-resolution carved gold-inlaid Hanzi calligraphy face onto the Central Jade Stele.
 */
export function drawJadeSteleCanvas(
  canvas: HTMLCanvasElement,
  word: VocabItem,
  themeTitle: string
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;

  // Deep luminous imperial jade background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#134A3E');
  bg.addColorStop(0.45, '#1D6B59');
  bg.addColorStop(0.85, '#155446');
  bg.addColorStop(1, '#0F3D33');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle jade mist clouds
  const rand = seededRandom(word.id.charCodeAt(word.id.length - 1) * 97 + 13);
  for (let i = 0; i < 28; i++) {
    const cx = rand() * w;
    const cy = rand() * h;
    const r = 40 + rand() * 140;
    const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    rg.addColorStop(0, 'rgba(134, 232, 200, 0.10)');
    rg.addColorStop(1, 'rgba(20, 82, 68, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Carved double gold border with traditional corner frets
  ctx.strokeStyle = 'rgba(227, 194, 108, 0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  ctx.strokeStyle = 'rgba(227, 194, 108, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, w - 84, h - 84);

  // Corner cloud-fret ornaments
  const corners = [
    [42, 42, 1, 1],
    [w - 42, 42, -1, 1],
    [42, h - 42, 1, -1],
    [w - 42, h - 42, -1, -1],
  ];
  ctx.strokeStyle = '#E5C675';
  ctx.lineWidth = 3;
  corners.forEach(([x, y, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * 36);
    ctx.lineTo(x + dx * 22, y + dy * 36);
    ctx.lineTo(x + dx * 22, y + dy * 18);
    ctx.lineTo(x + dx * 12, y + dy * 18);
    ctx.moveTo(x + dx * 36, y);
    ctx.lineTo(x + dx * 36, y + dy * 22);
    ctx.stroke();
  });

  // Top quiet theme header
  ctx.fillStyle = 'rgba(229, 212, 168, 0.85)';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(themeTitle, w / 2, 92);

  // Subtle divider line
  ctx.strokeStyle = 'rgba(227, 194, 108, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.28, 122);
  ctx.lineTo(w * 0.72, 122);
  ctx.stroke();

  // Subtle Tianzige (rice grid) hairline behind main Hanzi
  const gridSize = 270;
  const gx = (w - gridSize) / 2;
  const gy = 165;
  ctx.save();
  ctx.strokeStyle = 'rgba(182, 234, 217, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(gx, gy, gridSize, gridSize);
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(gx, gy + gridSize / 2);
  ctx.lineTo(gx + gridSize, gy + gridSize / 2);
  ctx.moveTo(gx + gridSize / 2, gy);
  ctx.lineTo(gx + gridSize / 2, gy + gridSize);
  ctx.stroke();
  ctx.restore();

  // Giant engraved gold-leaf Hanzi
  const hanziLen = word.hanzi.length;
  const hanziSize = hanziLen <= 1 ? 196 : hanziLen === 2 ? 156 : hanziLen === 3 ? 112 : 88;
  ctx.font = `600 ${hanziSize}px "Songti SC", "Kaiti SC", "Noto Serif SC", "STSong", "PingFang SC", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Engraved shadow recess
  ctx.fillStyle = 'rgba(7, 29, 24, 0.72)';
  ctx.fillText(word.hanzi, w / 2 + 4, 304);

  // Gold leaf fill gradient
  const goldGrad = ctx.createLinearGradient(0, 210, 0, 390);
  goldGrad.addColorStop(0, '#FFF2C6');
  goldGrad.addColorStop(0.5, '#E7C164');
  goldGrad.addColorStop(1, '#C59A3B');
  ctx.fillStyle = goldGrad;
  ctx.fillText(word.hanzi, w / 2, 300);

  // Pinyin
  ctx.fillStyle = '#B8F0DC';
  ctx.font = '500 38px "JetBrains Mono", monospace';
  ctx.fillText(word.pinyin, w / 2, 488);

  // Vietnamese Meaning
  ctx.fillStyle = '#F7FBF9';
  ctx.font = '600 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(word.vietnamese, w / 2, 558);

  // HSK & part of speech quiet footer line
  ctx.fillStyle = 'rgba(196, 232, 220, 0.78)';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`HSK ${word.hsk}  ·  ${word.partOfSpeech}`, w / 2, 622);

  // Traditional Cinnabar Red Scholar Seal (LUNA) bottom-right inside border
  const sealSize = 54;
  const sx = w - 118;
  const sy = h - 122;
  ctx.fillStyle = '#A83228';
  ctx.fillRect(sx, sy, sealSize, sealSize);
  ctx.strokeStyle = '#E58A7E';
  ctx.lineWidth = 2;
  ctx.strokeRect(sx + 4, sy + 4, sealSize - 8, sealSize - 8);
  ctx.fillStyle = '#FCEAE6';
  ctx.font = '700 17px "Playfair Display", Georgia, serif';
  ctx.fillText('LU', sx + sealSize / 2, sy + 19);
  ctx.fillText('NA', sx + sealSize / 2, sy + 38);
}
