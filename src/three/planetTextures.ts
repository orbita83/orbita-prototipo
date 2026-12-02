import * as THREE from 'three';

/** Deterministic PRNG (Mulberry32) so planets always look intentional and consistent */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  wrap = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/** 1. Rocky Classic Planet (Observatório de Índigo) */
export function createRockyTextures(maxAnisotropy: number) {
  const rand = mulberry32(101);
  const W = 512;
  const H = 256;

  // Albedo: deep indigo-slate basalt with lighter highland plateaus & craters
  const [albedoCanvas, ctx] = makeCanvas(W, H);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#273558');
  grad.addColorStop(0.5, '#1d2948');
  grad.addColorStop(1, '#263457');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle continental highlands
  for (let i = 0; i < 42; i++) {
    const x = rand() * W;
    const y = 24 + rand() * (H - 48);
    const rx = 20 + rand() * 58;
    const ry = 10 + rand() * 28;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(71, 93, 148, 0.34)' : 'rgba(15, 23, 42, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bump + craters
  const [bumpCanvas, bCtx] = makeCanvas(W, H);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, W, H);

  for (let i = 0; i < 65; i++) {
    const x = rand() * W;
    const y = 18 + rand() * (H - 36);
    const r = 4 + rand() * 16;

    // Albedo crater shadow + bright rim
    ctx.strokeStyle = 'rgba(148, 163, 209, 0.25)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(10, 15, 30, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
    ctx.fill();

    // Bump crater rim (bright) & pit (dark)
    bCtx.strokeStyle = '#d4d4d4';
    bCtx.lineWidth = 2;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.stroke();

    bCtx.fillStyle = '#383838';
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.75, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Molten magma crack emissive map (glows during Stage 2 then cools!)
  const [magmaCanvas, mCtx] = makeCanvas(W, H);
  mCtx.fillStyle = '#000000';
  mCtx.fillRect(0, 0, W, H);
  for (let i = 0; i < 34; i++) {
    let x = rand() * W;
    let y = 20 + rand() * (H - 40);
    mCtx.strokeStyle = i % 3 === 0 ? '#fde68a' : '#f59e0b';
    mCtx.lineWidth = 1.4 + rand() * 2.2;
    mCtx.beginPath();
    mCtx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rand() - 0.5) * 44;
      y += (rand() - 0.5) * 28;
      mCtx.lineTo(x, y);
    }
    mCtx.stroke();
  }

  return {
    albedo: finalizeTexture(albedoCanvas, true, maxAnisotropy),
    bump: finalizeTexture(bumpCanvas, false, maxAnisotropy),
    magmaEmissive: finalizeTexture(magmaCanvas, true, maxAnisotropy),
  };
}

/** 2. Gas Giant with Dual Rings (Farol de Orion) */
export function createGasGiantTextures(maxAnisotropy: number) {
  const rand = mulberry32(202);
  const W = 512;
  const H = 256;

  const [albedoCanvas, ctx] = makeCanvas(W, H);
  const bands = [
    '#1e2847',
    '#344675',
    '#6366a8',
    '#d9a441',
    '#f5c451',
    '#5c6ea5',
    '#2a3963',
    '#c9963b',
    '#43558a',
    '#1d2642',
  ];
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  bands.forEach((col, i) => {
    grad.addColorStop(i / (bands.length - 1), col);
  });
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Horizontal turbulent cloud waves
  for (let i = 0; i < 60; i++) {
    const y = rand() * H;
    const thickness = 2 + rand() * 8;
    const isWarm = rand() > 0.52;
    ctx.strokeStyle = isWarm ? 'rgba(253, 224, 138, 0.24)' : 'rgba(129, 140, 248, 0.22)';
    ctx.lineWidth = thickness;
    ctx.beginPath();
    const amp = 2 + rand() * 5;
    const freq = 2 + Math.floor(rand() * 3);
    const phase = rand() * Math.PI * 2;
    for (let x = 0; x <= W; x += 12) {
      const yy = y + Math.sin((x / W) * Math.PI * 2 * freq + phase) * amp;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Signature golden oval storm eye
  const stormGrad = ctx.createRadialGradient(210, 148, 3, 210, 148, 28);
  stormGrad.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
  stormGrad.addColorStop(0.55, 'rgba(245, 196, 81, 0.55)');
  stormGrad.addColorStop(1, 'rgba(245, 196, 81, 0)');
  ctx.fillStyle = stormGrad;
  ctx.beginPath();
  ctx.ellipse(210, 148, 32, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Radial ring texture (U = 0 inner radius -> U = 1 outer radius)
  const [ringCanvas, rCtx] = makeCanvas(256, 32);
  rCtx.clearRect(0, 0, 256, 32);
  for (let x = 0; x < 256; x++) {
    const t = x / 255;
    // Two distinct rings separated by a dark Cassini-style gap around 0.56..0.64
    let alpha = 0;
    if (t > 0.08 && t < 0.54) {
      alpha = Math.sin(((t - 0.08) / 0.46) * Math.PI) * (0.45 + 0.3 * Math.sin(t * 95));
    } else if (t > 0.64 && t < 0.96) {
      alpha = Math.sin(((t - 0.64) / 0.32) * Math.PI) * (0.55 + 0.25 * Math.cos(t * 110));
    }
    const warmMix = 0.5 + 0.5 * Math.sin(t * 42);
    const r = Math.round(165 + warmMix * 85);
    const g = Math.round(160 + warmMix * 55);
    const b = Math.round(220 - warmMix * 110);
    rCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(0.85, alpha))})`;
    rCtx.fillRect(x, 0, 1, 32);
  }

  return {
    albedo: finalizeTexture(albedoCanvas, true, maxAnisotropy),
    ringMap: finalizeTexture(ringCanvas, true, maxAnisotropy, false),
  };
}

/** 3. Crystal World (Cristais de Lyra) */
export function createCrystalTextures(maxAnisotropy: number) {
  const rand = mulberry32(303);
  const W = 512;
  const H = 256;

  const [albedoCanvas, ctx] = makeCanvas(W, H);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1e3a8a');
  grad.addColorStop(0.5, '#172554');
  grad.addColorStop(1, '#1e40af');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Faceted sapphire mineral patches
  for (let i = 0; i < 75; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 10 + rand() * 32;
    ctx.fillStyle =
      rand() > 0.4 ? 'rgba(59, 130, 246, 0.26)' : 'rgba(96, 165, 250, 0.18)';
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.6);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r * 0.6);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.fill();
  }

  // Luminous golden energy veins
  const [veinCanvas, vCtx] = makeCanvas(W, H);
  vCtx.fillStyle = '#000000';
  vCtx.fillRect(0, 0, W, H);
  for (let i = 0; i < 28; i++) {
    let x = rand() * W;
    let y = 16 + rand() * (H - 32);
    vCtx.strokeStyle = i % 2 === 0 ? '#fde68a' : '#f5c451';
    vCtx.lineWidth = 1.2 + rand() * 1.4;
    vCtx.beginPath();
    vCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 58;
      y += (rand() - 0.5) * 32;
      vCtx.lineTo(x, y);
    }
    vCtx.stroke();
  }

  return {
    albedo: finalizeTexture(albedoCanvas, true, maxAnisotropy),
    veinEmissive: finalizeTexture(veinCanvas, true, maxAnisotropy),
  };
}

/** 4. Living Garden Rocky World (Jardim Orbital de Cygnus) */
export function createGardenTextures(maxAnisotropy: number) {
  const rand = mulberry32(404);
  const W = 512;
  const H = 256;

  // Deep indigo ocean base
  const [albedoCanvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#182b4d';
  ctx.fillRect(0, 0, W, H);

  // Emerald terraced continents
  const [lanternCanvas, lCtx] = makeCanvas(W, H);
  lCtx.fillStyle = '#000000';
  lCtx.fillRect(0, 0, W, H);

  for (let i = 0; i < 26; i++) {
    const cx = rand() * W;
    const cy = 28 + rand() * (H - 56);
    const rx = 24 + rand() * 52;
    const ry = 14 + rand() * 28;
    ctx.fillStyle = rand() > 0.4 ? '#2d6a5c' : '#3a8468';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright meadow terrace
    ctx.fillStyle = 'rgba(110, 231, 183, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cozy warm golden garden lantern clusters on land
    for (let j = 0; j < 4; j++) {
      const lx = cx + (rand() - 0.5) * rx * 0.9;
      const ly = cy + (rand() - 0.5) * ry * 0.9;
      const lg = lCtx.createRadialGradient(lx, ly, 0.5, lx, ly, 4.5);
      lg.addColorStop(0, '#fef08a');
      lg.addColorStop(0.5, 'rgba(245, 196, 81, 0.65)');
      lg.addColorStop(1, 'rgba(245, 196, 81, 0)');
      lCtx.fillStyle = lg;
      lCtx.beginPath();
      lCtx.arc(lx, ly, 4.5, 0, Math.PI * 2);
      lCtx.fill();
    }
  }

  return {
    albedo: finalizeTexture(albedoCanvas, true, maxAnisotropy),
    lanternEmissive: finalizeTexture(lanternCanvas, true, maxAnisotropy),
    clouds: createCloudTexture(maxAnisotropy, 444),
  };
}

/** 5. Serene Oceanic World (Mar Sereno de Vela) */
export function createOceanTextures(maxAnisotropy: number) {
  const rand = mulberry32(505);
  const W = 512;
  const H = 256;

  const [albedoCanvas, ctx] = makeCanvas(W, H);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#164e63');
  grad.addColorStop(0.5, '#0f3659');
  grad.addColorStop(1, '#155e75');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Flowing turquoise & starlight ocean currents
  const [currCanvas, cCtx] = makeCanvas(W, H);
  cCtx.fillStyle = '#000000';
  cCtx.fillRect(0, 0, W, H);

  for (let i = 0; i < 36; i++) {
    const y = 20 + rand() * (H - 40);
    const amp = 4 + rand() * 8;
    const phase = rand() * Math.PI * 2;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 3 + rand() * 5;
    ctx.beginPath();
    cCtx.strokeStyle = i % 3 === 0 ? 'rgba(253, 230, 138, 0.45)' : 'rgba(56, 189, 248, 0.35)';
    cCtx.lineWidth = 2;
    cCtx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const yy = y + Math.sin((x / W) * Math.PI * 4 + phase) * amp;
      if (x === 0) {
        ctx.moveTo(x, yy);
        cCtx.moveTo(x, yy);
      } else {
        ctx.lineTo(x, yy);
        cCtx.lineTo(x, yy);
      }
    }
    ctx.stroke();
    cCtx.stroke();
  }

  // Subtle tranquil archipelago islands
  for (let i = 0; i < 14; i++) {
    const ix = rand() * W;
    const iy = 38 + rand() * (H - 76);
    ctx.fillStyle = '#3c7a73';
    ctx.beginPath();
    ctx.ellipse(ix, iy, 6 + rand() * 14, 4 + rand() * 8, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stardust mist ring texture
  const [mistCanvas, mCtx] = makeCanvas(256, 32);
  mCtx.clearRect(0, 0, 256, 32);
  for (let x = 0; x < 256; x++) {
    const t = x / 255;
    const bell = Math.sin(t * Math.PI);
    const sparkle = 0.55 + 0.45 * Math.sin(t * 70);
    mCtx.fillStyle = `rgba(186, 230, 253, ${(bell * sparkle * 0.5).toFixed(3)})`;
    mCtx.fillRect(x, 0, 1, 32);
  }

  return {
    albedo: finalizeTexture(albedoCanvas, true, maxAnisotropy),
    currentsEmissive: finalizeTexture(currCanvas, true, maxAnisotropy),
    clouds: createCloudTexture(maxAnisotropy, 555),
    mistRing: finalizeTexture(mistCanvas, true, maxAnisotropy, false),
  };
}

export function createCloudTexture(maxAnisotropy: number, seed: number): THREE.CanvasTexture {
  const rand = mulberry32(seed);
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);

  for (let i = 0; i < 64; i++) {
    const x = rand() * 512;
    const y = 18 + rand() * 220;
    const rx = 18 + rand() * 56;
    const ry = 6 + rand() * 16;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, 'rgba(241, 245, 249, 0.55)');
    g.addColorStop(1, 'rgba(241, 245, 249, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, true, maxAnisotropy);
}

export function createMoonTexture(baseHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const rand = mulberry32(707);
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 28; i++) {
    const x = rand() * 256;
    const y = 12 + rand() * 104;
    const r = 3 + rand() * 11;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  return finalizeTexture(canvas, true, maxAnisotropy);
}
