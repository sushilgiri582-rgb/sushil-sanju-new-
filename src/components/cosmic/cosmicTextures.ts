import * as THREE from 'three';

/** Deterministic PRNG so procedural planetary textures look consistently rich */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/** Realistic turbulent gas giant (Saturn / Jupiter golden-amber atmospheric bands + Great Storm) */
export function createGasGiantTexture(
  maxAnisotropy: number,
  seed = 17,
  palette: [string, string, string, string, string] = [
    '#241510',
    '#7c4a2e',
    '#c89058',
    '#e8cca0',
    '#9d5248',
  ]
): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(seed);

  if (ctx) {
    // Base polar gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, palette[0]);
    bg.addColorStop(0.18, palette[1]);
    bg.addColorStop(0.36, palette[3]);
    bg.addColorStop(0.5, palette[2]);
    bg.addColorStop(0.68, palette[4]);
    bg.addColorStop(0.84, palette[1]);
    bg.addColorStop(1.0, palette[0]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Rich zonal jet-stream bands with turbulence
    for (let i = 0; i < 64; i++) {
      const y = (i / 64) * h;
      const bandH = 3 + rng() * 14;
      const color = palette[Math.floor(rng() * palette.length)];
      ctx.globalAlpha = 0.14 + rng() * 0.28;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, y);
      const amp = 2 + rng() * 7;
      const freq = 1 + Math.floor(rng() * 5);
      const phase = rng() * Math.PI * 2;
      for (let x = 0; x <= w; x += 24) {
        const wy = y + Math.sin((x / w) * Math.PI * 2 * freq + phase) * amp;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(w, y + bandH);
      for (let x = w; x >= 0; x -= 24) {
        const wy =
          y + bandH + Math.sin((x / w) * Math.PI * 2 * freq + phase + 0.6) * amp;
        ctx.lineTo(x, wy);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Swirled atmospheric ovals (mini-storms & one hero anticyclone)
    for (let i = 0; i < 22; i++) {
      const sx = rng() * w;
      const sy = h * (0.2 + rng() * 0.6);
      const rx = i === 0 ? 58 : 14 + rng() * 28;
      const ry = i === 0 ? 28 : 5 + rng() * 12;
      const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rx);
      grad.addColorStop(0, i === 0 ? '#ffd2b2' : palette[3]);
      grad.addColorStop(0.55, i === 0 ? '#b24b3a' : palette[4]);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = i === 0 ? 0.72 : 0.24 + rng() * 0.2;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, (rng() - 0.5) * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return finalizeColorTexture(canvas, maxAnisotropy);
}

/** Realistic oceanic / terrestrial exoplanet + night-side amber city-light map */
export function createTerranPlanetTextures(maxAnisotropy: number): {
  dayMap: THREE.CanvasTexture;
  nightMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;
  const dayCanvas = document.createElement('canvas');
  dayCanvas.width = w;
  dayCanvas.height = h;
  const dCtx = dayCanvas.getContext('2d');

  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = w;
  nightCanvas.height = h;
  const nCtx = nightCanvas.getContext('2d');

  const rng = mulberry32(4207);

  if (dCtx && nCtx) {
    // Deep sapphire oceans
    const ocean = dCtx.createLinearGradient(0, 0, 0, h);
    ocean.addColorStop(0.0, '#cfe0f0');
    ocean.addColorStop(0.09, '#193b6b');
    ocean.addColorStop(0.5, '#0b2248');
    ocean.addColorStop(0.91, '#193b6b');
    ocean.addColorStop(1.0, '#cfe0f0');
    dCtx.fillStyle = ocean;
    dCtx.fillRect(0, 0, w, h);

    nCtx.fillStyle = '#000000';
    nCtx.fillRect(0, 0, w, h);

    // Sculpted continents with coastal teal shelves and desert/alpine interior
    const continents = [
      { cx: 195, cy: 175, rx: 105, ry: 68 },
      { cx: 280, cy: 315, rx: 60, ry: 95 },
      { cx: 525, cy: 158, rx: 118, ry: 64 },
      { cx: 550, cy: 295, rx: 74, ry: 92 },
      { cx: 745, cy: 185, rx: 145, ry: 72 },
      { cx: 850, cy: 348, rx: 56, ry: 40 },
    ];

    for (const c of continents) {
      for (let k = 0; k < 28; k++) {
        const ox = c.cx + (rng() - 0.5) * c.rx * 1.45;
        const oy = c.cy + (rng() - 0.5) * c.ry * 1.3;
        const rx = 18 + rng() * (c.rx * 0.42);
        const ry = 12 + rng() * (c.ry * 0.38);
        const rot = rng() * Math.PI;

        // Shallow turquoise continental shelf
        dCtx.save();
        dCtx.translate(ox, oy);
        dCtx.rotate(rot);
        dCtx.fillStyle = 'rgba(42, 134, 168, 0.25)';
        dCtx.beginPath();
        dCtx.ellipse(0, 0, rx * 1.15, ry * 1.15, 0, 0, Math.PI * 2);
        dCtx.fill();

        // Landmass tone (emerald/olive/amber blend)
        const arid = rng();
        dCtx.fillStyle =
          arid > 0.68
            ? 'rgba(148, 120, 82, 0.72)'
            : arid > 0.32
              ? 'rgba(54, 92, 68, 0.78)'
              : 'rgba(84, 108, 76, 0.76)';
        dCtx.beginPath();
        dCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        dCtx.fill();
        dCtx.restore();

        // Night-side warm champagne city-light constellations near coasts
        const dots = 9 + Math.floor(rng() * 14);
        for (let m = 0; m < dots; m++) {
          const ang = rng() * Math.PI * 2;
          const dist = Math.pow(rng(), 0.75);
          const lx = ox + Math.cos(ang) * rx * dist;
          const ly = oy + Math.sin(ang) * ry * dist;
          const lr = 0.8 + rng() * 2.2;
          const glow = nCtx.createRadialGradient(lx, ly, 0.1, lx, ly, lr * 2.2);
          glow.addColorStop(0, 'rgba(255, 224, 150, 0.95)');
          glow.addColorStop(0.5, 'rgba(255, 162, 82, 0.48)');
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          nCtx.fillStyle = glow;
          nCtx.beginPath();
          nCtx.arc(lx, ly, lr * 2.2, 0, Math.PI * 2);
          nCtx.fill();
        }
      }
    }

    // Swirling realistic cloud deck
    for (let i = 0; i < 88; i++) {
      const cx = rng() * w;
      const cy = 28 + rng() * (h - 56);
      const rx = 28 + rng() * 92;
      const ry = 5 + rng() * 14;
      dCtx.save();
      dCtx.translate(cx, cy);
      dCtx.rotate((rng() - 0.5) * 0.25);
      const cGrad = dCtx.createRadialGradient(0, 0, 2, 0, 0, rx);
      cGrad.addColorStop(0, 'rgba(255, 248, 246, 0.46)');
      cGrad.addColorStop(0.65, 'rgba(220, 232, 248, 0.18)');
      cGrad.addColorStop(1, 'rgba(255,255,255,0)');
      dCtx.fillStyle = cGrad;
      dCtx.beginPath();
      dCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      dCtx.fill();
      dCtx.restore();
    }
  }

  return {
    dayMap: finalizeColorTexture(dayCanvas, maxAnisotropy),
    nightMap: finalizeColorTexture(nightCanvas, maxAnisotropy),
  };
}

/** Velvety deep-crimson & blush-pink rose petal with delicate veins */
export function createVelvetRosePetalTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size / 2);

    ctx.beginPath();
    ctx.moveTo(0, 96);
    ctx.bezierCurveTo(-76, 62, -104, -30, -44, -86);
    ctx.bezierCurveTo(-18, -110, -4, -76, 0, -58);
    ctx.bezierCurveTo(4, -76, 18, -110, 44, -86);
    ctx.bezierCurveTo(104, -30, 76, 62, 0, 96);
    ctx.closePath();

    const grad = ctx.createRadialGradient(-12, -26, 8, 0, 18, 118);
    grad.addColorStop(0.0, 'rgba(255, 214, 230, 0.99)');
    grad.addColorStop(0.28, 'rgba(242, 92, 144, 0.98)');
    grad.addColorStop(0.7, 'rgba(176, 22, 68, 0.96)');
    grad.addColorStop(1.0, 'rgba(84, 8, 32, 0.88)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle sunlit rim
    ctx.strokeStyle = 'rgba(255, 232, 240, 0.5)';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Delicate radial petal veins
    ctx.strokeStyle = 'rgba(255, 206, 224, 0.22)';
    ctx.lineWidth = 1.6;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 78);
      ctx.quadraticCurveTo(i * 14, 6, i * 22, -62 + Math.abs(i) * 8);
      ctx.stroke();
    }

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}
