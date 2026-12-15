import * as THREE from 'three';

/**
 * Generates seamless procedural architectural PBR textures on offscreen canvases
 * for DentalZen's 3D walkthrough and anatomical tooth renderer.
 */

export function createTravertineTexture(repeatX = 4, repeatY = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm porcelain travertine base
  ctx.fillStyle = '#e7decb';
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal sedimentary veins
  for (let i = 0; i < 95; i++) {
    const y = (i * 5.7 + Math.sin(i * 1.3) * 14) % 512;
    const h = 2 + (i % 7);
    const alpha = 0.04 + ((i * 17) % 10) * 0.011;
    ctx.fillStyle = i % 2 === 0 ? `rgba(196, 179, 148, ${alpha})` : `rgba(250, 246, 237, ${alpha * 1.25})`;
    ctx.fillRect(0, y, 512, h);
  }

  // Subtle architectural tile seams
  ctx.strokeStyle = 'rgba(130, 114, 88, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);
  ctx.strokeRect(256, 1, 255, 254);
  ctx.strokeRect(1, 256, 254, 255);
  ctx.strokeRect(256, 256, 255, 255);

  // Micro stone pores
  for (let i = 0; i < 600; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53 + (i % 13) * 7) % 512;
    const w = 1 + (i % 4);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(148, 129, 98, 0.14)' : 'rgba(255, 252, 245, 0.12)';
    ctx.fillRect(x, y, w, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFlutedOakTexture(repeatX = 3, repeatY = 1): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const slats = 24;
  const slatW = 512 / slats;

  for (let i = 0; i < slats; i++) {
    const x = i * slatW;
    const grad = ctx.createLinearGradient(x, 0, x + slatW, 0);
    grad.addColorStop(0.0, '#6e5235');
    grad.addColorStop(0.14, '#c49d70');
    grad.addColorStop(0.45, '#d5b184');
    grad.addColorStop(0.82, '#ad865b');
    grad.addColorStop(1.0, '#594028');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, slatW, 512);

    // Subtle wood grain vertical streaks
    ctx.fillStyle = 'rgba(90, 62, 34, 0.08)';
    ctx.fillRect(x + slatW * 0.3, 0, 1.2, 512);
    ctx.fillRect(x + slatW * 0.65, 0, 0.8, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDoorEtchedGlassTexture(side: 'left' | 'right'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Soft translucent warm champagne frosted veil
  ctx.clearRect(0, 0, 512, 1024);
  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, 'rgba(252, 248, 238, 0.22)');
  grad.addColorStop(0.5, 'rgba(248, 241, 224, 0.14)');
  grad.addColorStop(1, 'rgba(240, 230, 208, 0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle etched architectural pinstripe border
  ctx.strokeStyle = 'rgba(226, 196, 125, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 36, 456, 952);

  // Etched brand gold typography split gracefully across the double doors
  ctx.fillStyle = 'rgba(232, 206, 144, 0.92)';
  ctx.textBaseline = 'middle';

  if (side === 'left') {
    ctx.font = '600 44px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('DENTAL', 476, 430);
    ctx.font = '500 18px sans-serif';
    ctx.fillStyle = 'rgba(247, 243, 234, 0.72)';
    ctx.fillText('CONSULTORIO', 474, 480);
    ctx.fillText('E.C.D. JARED E.', 474, 514);
  } else {
    ctx.font = '600 44px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('ZEN', 36, 430);
    ctx.font = '500 18px sans-serif';
    ctx.fillStyle = 'rgba(247, 243, 234, 0.72)';
    ctx.fillText('DENTAL · TUXTLA', 38, 480);
    ctx.fillText('ZENTENO ZENTENO', 38, 514);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createReceptionSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 1024, 256);

  ctx.fillStyle = '#dfc078';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 68px Georgia, serif';
  ctx.fillText('D E N T A L Z E N', 512, 92);

  // Fine gold rule with diamond
  ctx.strokeStyle = 'rgba(223, 192, 120, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 145);
  ctx.lineTo(492, 145);
  ctx.moveTo(532, 145);
  ctx.lineTo(804, 145);
  ctx.stroke();

  ctx.fillStyle = '#dfc078';
  ctx.save();
  ctx.translate(512, 145);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();

  ctx.font = '500 26px sans-serif';
  ctx.fillStyle = '#f2eadb';
  ctx.fillText('E.C.D. JARED E. ZENTENO ZENTENO · TUXTLA GUTIÉRREZ', 512, 194);

  const tex = new THREE.CanvasTexture(canvas);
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
    ctx.fillStyle = i % 2 === 0 ? 'rgba(247, 224, 168, 0.22)' : 'rgba(138, 96, 36, 0.14)';
    ctx.fillRect(x, 0, 2, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
