import * as THREE from 'three';

/**
 * High-resolution procedural PBR texture suite (Diffuse + Bump + Roughness + Baked Contact AO)
 * calibrated for DentalZen's architectural travertine, fluted white oak, bouclé linen,
 * brushed champagne brass, and etched glass materials.
 */

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

// Deterministic pseudo-random hash for crisp repeatable organic stone/wood grain
function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy);
  const b = hash2d(ix + 1, iy);
  const c = hash2d(ix, iy + 1);
  const d = hash2d(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

/**
 * Honed Roman Travertine Stone PBR Set (1024x1024)
 * Generates multi-tone architectural limestone slabs, organic sedimentary strata,
 * micro mineral pores, bevel grout joints, and matching bump + roughness maps.
 */
export function createTravertinePBR(
  repeatX = 4,
  repeatY = 4,
  tileGrid: [number, number] = [2, 2],
  polished = false
): PBRTextureSet {
  const size = 512;
  const diffCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  diffCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  diffCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const dCtx = diffCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;

  const dImg = dCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  const [cols, rows] = tileGrid;
  const tileW = size / cols;
  const tileH = size / rows;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const tx = Math.floor(x / tileW);
      const ty = Math.floor(y / tileH);
      const tileSeed = hash2d(tx * 13.7, ty * 29.3);

      // Local tile coordinates for subtle chamfered grout seam
      const lx = x - tx * tileW;
      const ly = y - ty * tileH;
      const distEdge = Math.min(lx, tileW - lx, ly, tileH - ly);
      const isGrout = distEdge < 2.2;
      const isBevel = distEdge >= 2.2 && distEdge < 5.0;

      // Sedimentary horizontal travertine strata warped by fractal noise
      const warp = fbm(x * 0.014 + tileSeed * 10, y * 0.018 + tileSeed * 5, 3) * 28;
      const strata = fbm((x + warp) * 0.008 + tileSeed * 7, (y * 0.055) + warp * 0.08, 4);
      const fine = smoothNoise(x * 0.14 + tileSeed * 4, y * 0.22);
      const poreMask = smoothNoise(x * 0.085 + 17, y * 0.28 + tileSeed * 19);
      const isPore = poreMask > 0.84 && fine > 0.58;

      // Subtle per-slab tonal variation so tiles feel like genuine quarried stone
      const slabShift = (tileSeed - 0.5) * 10;
      let r = 229 + (strata - 0.5) * 32 + slabShift;
      let g = 219 + (strata - 0.5) * 30 + slabShift * 0.92;
      let b = 200 + (strata - 0.5) * 28 + slabShift * 0.82;

      let bump = 148 + (strata - 0.5) * 45 + (fine - 0.5) * 18;
      let rough = polished ? 72 + strata * 48 : 138 + strata * 52;

      if (isPore) {
        r -= 24;
        g -= 23;
        b -= 20;
        bump -= 55;
        rough += 52;
      }

      if (isBevel) {
        r -= 8;
        g -= 8;
        b -= 7;
        bump -= 18;
      }

      if (isGrout) {
        r = 166;
        g = 156;
        b = 139;
        bump = 40;
        rough = 232;
      }

      dImg.data[idx] = Math.max(0, Math.min(255, r));
      dImg.data[idx + 1] = Math.max(0, Math.min(255, g));
      dImg.data[idx + 2] = Math.max(0, Math.min(255, b));
      dImg.data[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, bump));
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;

      const rv = Math.max(0, Math.min(255, rough));
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }

  dCtx.putImageData(dImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const configure = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 8;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const map = configure(diffCanvas, true);
  const bumpMap = configure(bumpCanvas, false);
  const roughnessMap = configure(roughCanvas, false);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Architectural Fluted White Oak PBR Set
 * Deep recessed vertical wood reeds with natural oak fiber streaks, rounded reed ridges,
 * and physical bump/roughness depth so directional lighting rolls naturally over every slat.
 */
export function createFlutedOakPBR(repeatX = 3, repeatY = 1): PBRTextureSet {
  const size = 512;
  const diffCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  diffCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  diffCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const dCtx = diffCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;

  const dImg = dCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  const slats = 20;
  const slatW = size / slats;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const slatIdx = Math.floor(x / slatW);
      const localU = (x - slatIdx * slatW) / slatW; // 0..1 across one reed

      // Smooth rounded reed profile with deep crisp shadow channel between slats
      const groove = localU < 0.14 || localU > 0.86;
      const reedCurve = groove
        ? 0.08
        : Math.sin(((localU - 0.14) / 0.72) * Math.PI);

      // Authentic organic vertical oak grain per slat
      const grainNoise = fbm(
        localU * 9 + slatIdx * 3.7,
        y * 0.012 + slatIdx * 11.3,
        4
      );
      const slatTone = (hash2d(slatIdx * 5.3, 1.9) - 0.5) * 14;

      // Ambient occlusion darkened inside flute channel
      const ao = groove ? 0.38 : 0.72 + reedCurve * 0.32;
      const r = (196 + (grainNoise - 0.5) * 34 + slatTone) * ao;
      const g = (158 + (grainNoise - 0.5) * 28 + slatTone * 0.82) * ao;
      const b = (114 + (grainNoise - 0.5) * 22 + slatTone * 0.65) * ao;

      const bump = groove ? 20 : 100 + reedCurve * 140 + (grainNoise - 0.5) * 16;
      const rough = groove ? 230 : 128 + (grainNoise - 0.5) * 38;

      dImg.data[idx] = Math.max(0, Math.min(255, r));
      dImg.data[idx + 1] = Math.max(0, Math.min(255, g));
      dImg.data[idx + 2] = Math.max(0, Math.min(255, b));
      dImg.data[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, bump));
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;

      const rv = Math.max(0, Math.min(255, rough));
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }

  dCtx.putImageData(dImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const configure = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 8;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const map = configure(diffCanvas, true);
  const bumpMap = configure(bumpCanvas, false);
  const roughnessMap = configure(roughCanvas, false);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Woven Cream Bouclé Fabric Bump + Diffuse Texture for waiting lounge sofa
 */
export function createBoucleFabricTexture(repeatX = 6, repeatY = 6): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const weave =
        Math.sin(x * 0.9) * Math.sin(y * 0.9) * 0.5 +
        smoothNoise(x * 0.35, y * 0.35) * 0.5;
      const base = 224 + weave * 20;
      img.data[idx] = Math.min(255, base);
      img.data[idx + 1] = Math.min(255, base - 7);
      img.data[idx + 2] = Math.min(255, base - 19);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft Radial Contact Ambient Occlusion Decal Texture (grounds furniture physically on the floor)
 */
export function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.49
  );
  grad.addColorStop(0.0, 'rgba(20, 15, 10, 0.58)');
  grad.addColorStop(0.45, 'rgba(20, 15, 10, 0.28)');
  grad.addColorStop(0.8, 'rgba(20, 15, 10, 0.07)');
  grad.addColorStop(1.0, 'rgba(20, 15, 10, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Limewash Plaster Texture for warm sunlit studio walls & ceiling
 */
export function createLimewashPlasterTexture(repeatX = 3, repeatY = 2): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const cloud = fbm(x * 0.012, y * 0.012, 4);
      const brush = smoothNoise(x * 0.08, y * 0.02);
      const v = (cloud - 0.5) * 18 + (brush - 0.5) * 6;
      img.data[idx] = Math.max(0, Math.min(255, 241 + v));
      img.data[idx + 1] = Math.max(0, Math.min(255, 234 + v * 0.95));
      img.data[idx + 2] = Math.max(0, Math.min(255, 221 + v * 0.9));
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Transparent Architectural Glass Door Lettering Texture
 * Zero background fill — keeps the glass semi-transparent while rendering crisp,
 * strongly legible champagne-gold & ivory beveled lettering with subtle dark-bronze contour.
 */
export function createDoorEtchedGlassTexture(side: 'left' | 'right'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 1024);

  const drawEngravedText = (
    text: string,
    x: number,
    y: number,
    font: string,
    fill: string,
    strokeW: number
  ) => {
    ctx.save();
    ctx.font = font;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = 'rgba(22, 16, 10, 0.88)';
    ctx.shadowColor = 'rgba(14, 10, 6, 0.78)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 2;
    ctx.strokeText(text, x, y);

    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
    ctx.restore();
  };

  // Subtle floating hairline gold accent rule right under the main brand title (no background box)
  const drawRule = (x1: number, x2: number, y: number) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(22, 16, 10, 0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();

    ctx.strokeStyle = '#F2D27C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  };

  const baseY = 468;

  if (side === 'left') {
    ctx.textAlign = 'right';
    drawEngravedText('DENTAL', 490, baseY, '700 58px Georgia, serif', '#FCE49E', 5);
    drawRule(265, 490, baseY + 34);
    drawEngravedText('CONSULTORIO', 488, baseY + 60, '700 22px sans-serif', '#FFFFFF', 3.5);
    drawEngravedText('E.C.D. JARED E.', 488, baseY + 92, '700 21px sans-serif', '#F7DC8F', 3.5);
  } else {
    ctx.textAlign = 'left';
    drawEngravedText('ZEN', 22, baseY, '700 58px Georgia, serif', '#FCE49E', 5);
    drawRule(22, 248, baseY + 34);
    drawEngravedText('DENTAL · TUXTLA', 24, baseY + 60, '700 22px sans-serif', '#FFFFFF', 3.5);
    drawEngravedText('ZENTENO ZENTENO', 24, baseY + 92, '700 21px sans-serif', '#F7DC8F', 3.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createReceptionSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 288;
  const ctx = canvas.getContext('2d')!;

  // Rich matte obsidian-espresso architectural nameplate so text pops sharply off fluted oak
  const bg = ctx.createLinearGradient(0, 0, 1024, 288);
  bg.addColorStop(0.0, '#1C1611');
  bg.addColorStop(0.5, '#15100C');
  bg.addColorStop(1.0, '#1C1611');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 288);

  // Subtle double architectural gold hairline border
  ctx.strokeStyle = 'rgba(232, 203, 130, 0.78)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 996, 260);
  ctx.strokeStyle = 'rgba(232, 203, 130, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, 976, 240);

  // Bold luminous champagne-gold brand title
  ctx.fillStyle = '#F8E19E';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 84px Georgia, serif';
  ctx.fillText('D E N T A L Z E N', 512, 104);

  // Signature diamond rule from official DentalZen flyer
  ctx.strokeStyle = '#E5C67E';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(190, 166);
  ctx.lineTo(486, 166);
  ctx.moveTo(538, 166);
  ctx.lineTo(834, 166);
  ctx.stroke();

  ctx.fillStyle = '#F8E19E';
  ctx.save();
  ctx.translate(512, 166);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-7, -7, 14, 14);
  ctx.restore();

  // High-contrast crisp warm ivory doctor & city line
  ctx.font = '600 28px sans-serif';
  ctx.fillStyle = '#FAF6EE';
  ctx.fillText('E.C.D. JARED E. ZENTENO ZENTENO · TUXTLA GUTIÉRREZ', 512, 222);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDentinStriationTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cfa760';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 64; i++) {
    const x = i * 4;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(247, 224, 168, 0.24)' : 'rgba(138, 96, 36, 0.16)';
    ctx.fillRect(x, 0, 2, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
