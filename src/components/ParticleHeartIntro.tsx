import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Heart, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Language } from '../types/story';

interface ParticleHeartIntroProps {
  language: Language;
  onComplete: () => void;
}

const INTRO_TIMELINE = {
  formStart: 0.15,
  formEnd: 2.55,
  burstStart: 5.55,
  burstEnd: 7.7,
  bgFadeStart: 6.45,
  totalDuration: 8.15,
} as const;

const CINEMA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Classic parametric heart curve scaled to world units (~[-1.6, 1.6] wide) */
function sampleHeartPoint(t: number): { x: number; y: number } {
  const s = Math.sin(t);
  const x = 16 * s * s * s;
  const y =
    13 * Math.cos(t) -
    5 * Math.cos(2 * t) -
    2 * Math.cos(3 * t) -
    Math.cos(4 * t);
  // Shift slightly up so heart centers nicely above typography
  return { x: x * 0.096, y: (y + 2.2) * 0.096 };
}

/** Smooth cardiac double-pulse envelope ("lub-dub") */
function computeHeartbeat(elapsed: number): number {
  if (elapsed < 2.2 || elapsed > INTRO_TIMELINE.burstStart + 0.15) return 0;
  const period = 1.18;
  const phase = ((elapsed - 2.2) % period) / period;
  const lub = Math.exp(-Math.pow((phase - 0.14) / 0.068, 2));
  const dub = 0.62 * Math.exp(-Math.pow((phase - 0.33) / 0.056, 2));
  return lub + dub;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/** Detect software WebGL strictly from renderer string (never UA) */
function detectWebGLProfile(): { supported: boolean; isSoftwareGl: boolean } {
  if (typeof document === 'undefined') {
    return { supported: false, isSoftwareGl: true };
  }
  try {
    const probe = document.createElement('canvas');
    const gl =
      probe.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      probe.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

/** Generate a velvety procedural rose-petal CanvasTexture (zero external 404s) */
function createRosePetalTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size / 2);

    // Organic sculpted rose-petal silhouette
    ctx.beginPath();
    ctx.moveTo(0, 44);
    ctx.bezierCurveTo(-34, 30, -48, -14, -22, -40);
    ctx.bezierCurveTo(-10, -52, -3, -36, 0, -28);
    ctx.bezierCurveTo(3, -36, 10, -52, 22, -40);
    ctx.bezierCurveTo(48, -14, 34, 30, 0, 44);
    ctx.closePath();

    const grad = ctx.createRadialGradient(-6, -12, 4, 0, 8, 56);
    grad.addColorStop(0, 'rgba(255, 198, 218, 0.98)');
    grad.addColorStop(0.32, 'rgba(244, 92, 140, 0.96)');
    grad.addColorStop(0.75, 'rgba(182, 24, 72, 0.92)');
    grad.addColorStop(1, 'rgba(108, 12, 42, 0.0)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Soft silk edge highlight
    ctx.strokeStyle = 'rgba(255, 226, 238, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Delicate inner vein sheen
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.quadraticCurveTo(-4, 0, -10, -26);
    ctx.moveTo(0, 34);
    ctx.quadraticCurveTo(5, 2, 11, -24);
    ctx.strokeStyle = 'rgba(255, 214, 230, 0.25)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Build asymmetric dual-character heart particle geometry:
 *  - Left half: radiant glowing particle outline + rim filament
 *  - Right half: lush shimmering volumetric fill of pink & rose stardust
 */
function buildHeartParticleGeometry(
  particleCount: number
): THREE.BufferGeometry {
  const positions = new Float32Array(particleCount * 3); // Initial dispersed positions
  const targets = new Float32Array(particleCount * 3); // Heart positions
  const burstDirs = new Float32Array(particleCount * 3); // Outward burst directions
  const colors = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);
  const seeds = new Float32Array(particleCount);
  const kinds = new Float32Array(particleCount); // 0 = outline, 1 = fill, 2 = ambient sparkle

  const outlineColorHot = new THREE.Color('#ffdce9');
  const outlineColorRose = new THREE.Color('#ff4f93');
  const fillColorDeep = new THREE.Color('#d92464');
  const fillColorPink = new THREE.Color('#ff7fb2');
  const fillColorBlush = new THREE.Color('#ffc4dc');
  const goldSparkle = new THREE.Color('#f2d18a');
  const tmpColor = new THREE.Color();

  // Proportions tuned to match asymmetric glowing outline + shimmering fill
  const outlineCount = Math.floor(particleCount * 0.44);
  const seamCount = Math.floor(particleCount * 0.04);
  const sparkleCount = Math.floor(particleCount * 0.11);
  const fillCount = particleCount - outlineCount - seamCount - sparkleCount;

  let idx = 0;

  // 1. Crisp Luminous Outline (strongly concentrated on LEFT lobe, delicate rim trace on right)
  for (let i = 0; i < outlineCount; i++) {
    // Parametric t: [pi, 2*pi] maps to left side (x <= 0), [0, pi] maps to right side (x >= 0)
    const onLeft = Math.random() < 0.78;
    const t = onLeft
      ? Math.PI + Math.random() * Math.PI
      : Math.random() * Math.PI;
    const pt = sampleHeartPoint(t);

    // Double-filament luminous ribbon with subtle feathering
    const rimSpread = (Math.random() - 0.5) * (Math.random() < 0.7 ? 0.032 : 0.11);
    const nx = pt.x;
    const ny = pt.y - 0.12;
    const nLen = Math.hypot(nx, ny) || 1;
    const tx = pt.x + (nx / nLen) * rimSpread;
    const ty = pt.y + (ny / nLen) * rimSpread;
    const tz = (Math.random() - 0.5) * 0.14;

    // Dispersed start sphere / drifting nebula
    const startAngle = Math.random() * Math.PI * 2;
    const startPhi = Math.acos(2 * Math.random() - 1);
    const startR = 2.6 + Math.random() * 2.8;

    positions[idx * 3] = startR * Math.sin(startPhi) * Math.cos(startAngle);
    positions[idx * 3 + 1] = startR * Math.sin(startPhi) * Math.sin(startAngle);
    positions[idx * 3 + 2] = startR * Math.cos(startPhi) * 0.65;

    targets[idx * 3] = tx;
    targets[idx * 3 + 1] = ty;
    targets[idx * 3 + 2] = tz;

    const dirLen = Math.hypot(tx, ty - 0.12) || 1;
    const speed = 1.45 + Math.random() * 2.1;
    burstDirs[idx * 3] = (tx / dirLen) * speed + (Math.random() - 0.5) * 0.55;
    burstDirs[idx * 3 + 1] =
      ((ty - 0.12) / dirLen) * speed + 0.15 + (Math.random() - 0.5) * 0.5;
    burstDirs[idx * 3 + 2] = (Math.random() - 0.35) * 1.9;

    const hotMix = Math.random();
    tmpColor.copy(outlineColorRose).lerp(outlineColorHot, hotMix * 0.82);
    colors[idx * 3] = tmpColor.r;
    colors[idx * 3 + 1] = tmpColor.g;
    colors[idx * 3 + 2] = tmpColor.b;

    sizes[idx] = onLeft
      ? 2.2 + Math.random() * 2.8
      : 1.5 + Math.random() * 2.0;
    seeds[idx] = Math.random();
    kinds[idx] = 0.0;
    idx++;
  }

  // 2. Lush Shimmering Interior Fill (RIGHT half of the heart!)
  for (let i = 0; i < fillCount; i++) {
    const t = Math.random() * Math.PI; // Right half: x >= 0
    const edge = sampleHeartPoint(t);
    // Radial distribution slightly fuller near outer rim while remaining rich inside
    const u = Math.random();
    const r = Math.pow(u, 0.56);
    const centerX = 0.02;
    const centerY = 0.12;
    const tx = centerX + (edge.x - centerX) * r + (Math.random() - 0.5) * 0.04;
    const ty = centerY + (edge.y - centerY) * r + (Math.random() - 0.5) * 0.04;
    // Soft plump 3D pillow volume
    const tz =
      (Math.random() - 0.5) * (0.2 + 0.42 * Math.sqrt(Math.max(0, 1 - r * r)));

    const startAngle = Math.random() * Math.PI * 2;
    const startPhi = Math.acos(2 * Math.random() - 1);
    const startR = 2.4 + Math.random() * 3.1;

    positions[idx * 3] = startR * Math.sin(startPhi) * Math.cos(startAngle);
    positions[idx * 3 + 1] = startR * Math.sin(startPhi) * Math.sin(startAngle);
    positions[idx * 3 + 2] = startR * Math.cos(startPhi) * 0.72;

    targets[idx * 3] = tx;
    targets[idx * 3 + 1] = ty;
    targets[idx * 3 + 2] = tz;

    const dirLen = Math.hypot(tx, ty - 0.12) || 1;
    const speed = 1.2 + Math.random() * 2.4;
    burstDirs[idx * 3] = (tx / dirLen) * speed + (Math.random() - 0.5) * 0.7;
    burstDirs[idx * 3 + 1] =
      ((ty - 0.12) / dirLen) * speed + 0.1 + (Math.random() - 0.5) * 0.65;
    burstDirs[idx * 3 + 2] = (Math.random() - 0.35) * 2.2;

    const mix = Math.random();
    if (mix < 0.28) {
      tmpColor.copy(fillColorDeep).lerp(fillColorPink, Math.random() * 0.5);
    } else if (mix < 0.8) {
      tmpColor.copy(fillColorPink).lerp(fillColorBlush, Math.random() * 0.55);
    } else {
      tmpColor.copy(fillColorBlush).lerp(goldSparkle, Math.random() * 0.35);
    }
    colors[idx * 3] = tmpColor.r;
    colors[idx * 3 + 1] = tmpColor.g;
    colors[idx * 3 + 2] = tmpColor.b;

    sizes[idx] = 1.7 + Math.random() * 2.7;
    seeds[idx] = Math.random();
    kinds[idx] = 1.0;
    idx++;
  }

  // 3. Delicate Luminous Center Seam joining the outlined half and filled half
  for (let i = 0; i < seamCount; i++) {
    const f = Math.random();
    // Curve from lower apex (~-1.45) to upper cleft (~0.75)
    const ty = -1.42 + f * 2.15;
    const tx = Math.sin(f * Math.PI * 1.4) * 0.03 + (Math.random() - 0.5) * 0.055;
    const tz = (Math.random() - 0.5) * 0.14;

    const startR = 2.0 + Math.random() * 2.4;
    const sa = Math.random() * Math.PI * 2;
    positions[idx * 3] = Math.cos(sa) * startR;
    positions[idx * 3 + 1] = (Math.random() - 0.5) * 3.0;
    positions[idx * 3 + 2] = Math.sin(sa) * startR * 0.5;

    targets[idx * 3] = tx;
    targets[idx * 3 + 1] = ty;
    targets[idx * 3 + 2] = tz;

    burstDirs[idx * 3] = (Math.random() - 0.5) * 1.6;
    burstDirs[idx * 3 + 1] = (ty + 0.2) * 0.9 + (Math.random() - 0.5) * 0.8;
    burstDirs[idx * 3 + 2] = (Math.random() - 0.4) * 1.8;

    tmpColor.copy(outlineColorHot).lerp(outlineColorRose, Math.random() * 0.45);
    colors[idx * 3] = tmpColor.r;
    colors[idx * 3 + 1] = tmpColor.g;
    colors[idx * 3 + 2] = tmpColor.b;

    sizes[idx] = 1.6 + Math.random() * 1.8;
    seeds[idx] = Math.random();
    kinds[idx] = 0.0;
    idx++;
  }

  // 4. Subtle Ambient Sparkling Particles floating gracefully around the heart
  for (let i = 0; i < sparkleCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const radius = 1.55 + Math.random() * 2.35;
    const tx = Math.cos(a) * radius * 1.15;
    const ty = Math.sin(a) * radius * 0.92 + 0.12;
    const tz = (Math.random() - 0.5) * 2.2;

    positions[idx * 3] = tx * 1.3;
    positions[idx * 3 + 1] = ty * 1.2;
    positions[idx * 3 + 2] = tz;

    targets[idx * 3] = tx;
    targets[idx * 3 + 1] = ty;
    targets[idx * 3 + 2] = tz;

    burstDirs[idx * 3] = Math.cos(a) * (1.2 + Math.random() * 1.4);
    burstDirs[idx * 3 + 1] = Math.sin(a) * (1.1 + Math.random() * 1.3);
    burstDirs[idx * 3 + 2] = (Math.random() - 0.5) * 1.4;

    tmpColor.copy(Math.random() < 0.42 ? goldSparkle : fillColorBlush);
    colors[idx * 3] = tmpColor.r;
    colors[idx * 3 + 1] = tmpColor.g;
    colors[idx * 3 + 2] = tmpColor.b;

    sizes[idx] = 1.1 + Math.random() * 2.2;
    seeds[idx] = Math.random();
    kinds[idx] = 2.0;
    idx++;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aTarget', new THREE.BufferAttribute(targets, 3));
  geometry.setAttribute('aBurst', new THREE.BufferAttribute(burstDirs, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
  return geometry;
}

const HEART_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uForm;
  uniform float uBeat;
  uniform float uBurst;
  uniform float uPixelRatio;

  attribute vec3 aTarget;
  attribute vec3 aBurst;
  attribute vec3 color;
  attribute float aSize;
  attribute float aSeed;
  attribute float aKind;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float appear = smoothstep(aSeed * 0.35, aSeed * 0.35 + 0.5, uForm + 0.08);
    // Smooth swirling vortex convergence toward the heart
    float swirlAngle = (1.0 - uForm) * (1.8 + aSeed * 2.2);
    float c = cos(swirlAngle);
    float s = sin(swirlAngle);
    vec3 startPos = vec3(
      position.x * c - position.y * s,
      position.x * s + position.y * c,
      position.z
    );

    float localForm = smoothstep(aSeed * 0.24, aSeed * 0.24 + 0.76, uForm);
    vec3 pos = mix(startPos, aTarget, localForm);

    // Living shimmer & gentle orbital drift
    float driftAmp = aKind > 1.5 ? 0.14 : (aKind > 0.5 ? 0.028 : 0.012);
    pos.x += sin(uTime * (0.9 + aSeed * 1.1) + aSeed * 28.0) * driftAmp;
    pos.y += cos(uTime * (0.75 + aSeed * 1.0) + aSeed * 19.0) * driftAmp;
    pos.z += sin(uTime * (0.65 + aSeed * 0.8) + aSeed * 11.0) * (driftAmp * 0.9);

    // Heartbeat pulse ("lub-dub") on outline and fill
    if (aKind < 1.5) {
      float pulseScale = 1.0 + uBeat * (aKind < 0.5 ? 0.095 : 0.075);
      pos.xy = (pos.xy - vec2(0.0, 0.12)) * pulseScale + vec2(0.0, 0.12);
      pos.z *= 1.0 + uBeat * 0.12;
    }

    // Gentle outward burst morphing into floating rose petals
    if (uBurst > 0.001) {
      float b = pow(uBurst, 0.85);
      pos += aBurst * (b * 2.35);
      // Soft upward curl after bursting
      pos.y += sin(uBurst * 3.14159 + aSeed * 6.28318) * 0.28 * uBurst;
      pos.x += cos(uBurst * 2.6 + aSeed * 9.0) * 0.22 * uBurst;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.65 + 0.35 * sin(uTime * (2.6 + aSeed * 4.2) + aSeed * 51.0);
    float beatGlow = aKind < 1.5 ? (1.0 + uBeat * 0.42) : 1.0;

    float pointScale = aSize * uPixelRatio * (12.5 / max(1.8, -mvPosition.z));
    gl_PointSize = clamp(pointScale * beatGlow * (0.85 + 0.3 * twinkle), 1.0, 42.0);

    // Brighten outline slightly on beat
    vec3 brightTint = mix(color, vec3(1.0, 0.92, 0.96), uBeat * (aKind < 0.5 ? 0.45 : 0.22));
    vColor = brightTint;

    float baseAlpha = aKind < 0.5 ? 0.96 : (aKind < 1.5 ? 0.78 : 0.58);
    float burstFade = 1.0 - smoothstep(0.18, 0.95, uBurst);
    vAlpha = baseAlpha * appear * twinkle * burstFade;
  }
`;

const HEART_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    // Hot luminous core + velvety soft radial halo
    float core = smoothstep(0.5, 0.0, dist);
    float hot = pow(core, 3.0);
    vec3 finalColor = mix(vColor, vec3(1.0, 0.96, 0.98), hot * 0.62);
    float alpha = (core * 0.55 + hot * 0.65) * vAlpha;

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

/** Canvas 2D fallback used ONLY when WebGL is unavailable */
function FallbackHeartCanvas({
  active,
  onTimelineProgress,
}: {
  active: boolean;
  onTimelineProgress: (elapsed: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(onTimelineProgress);
  progressRef.current = onTimelineProgress;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const count = width < 640 ? 680 : 1200;
    const particles = Array.from({ length: count }, (_, i) => {
      const isOutline = i < count * 0.48;
      const onLeft = Math.random() < 0.8;
      const t = isOutline
        ? (onLeft ? Math.PI : 0) + Math.random() * Math.PI
        : Math.random() * Math.PI;
      const pt = sampleHeartPoint(t);
      const r = isOutline ? 1 + (Math.random() - 0.5) * 0.04 : Math.pow(Math.random(), 0.56);
      const tx = pt.x * r;
      const ty = (pt.y - 0.12) * r + 0.12;
      const sa = Math.random() * Math.PI * 2;
      const sr = 2.4 + Math.random() * 2.2;
      const len = Math.hypot(tx, ty) || 1;
      return {
        sx: Math.cos(sa) * sr,
        sy: Math.sin(sa) * sr,
        tx,
        ty,
        bx: (tx / len) * (1.5 + Math.random() * 2.1),
        by: (ty / len) * (1.5 + Math.random() * 2.1),
        size: isOutline ? 1.5 + Math.random() * 1.9 : 1.3 + Math.random() * 2.2,
        seed: Math.random(),
        color: isOutline
          ? Math.random() < 0.45
            ? '#ffd9ea'
            : '#ff4f93'
          : Math.random() < 0.3
          ? '#ff85b5'
          : '#e82d6b',
      };
    });

    const startTime = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      progressRef.current(elapsed);

      const form = easeOutCubic(
        (elapsed - INTRO_TIMELINE.formStart) /
          (INTRO_TIMELINE.formEnd - INTRO_TIMELINE.formStart)
      );
      const burst = easeInOutCubic(
        (elapsed - INTRO_TIMELINE.burstStart) /
          (INTRO_TIMELINE.burstEnd - INTRO_TIMELINE.burstStart)
      );
      const beat = computeHeartbeat(elapsed);
      const scale = Math.min(width, height) * (width < 640 ? 0.21 : 0.24);
      const cx = width / 2;
      const cy = height * 0.44;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (const p of particles) {
        const px = p.sx + (p.tx - p.sx) * form;
        const py = p.sy + (p.ty - p.sy) * form;
        const x = cx + (px * (1 + beat * 0.08) + p.bx * burst * 2.1) * scale;
        const y = cy - (py * (1 + beat * 0.08) + p.by * burst * 2.1) * scale;
        const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 4 + p.seed * 40);
        const alpha = form * (1 - burst * 0.92) * twinkle;
        if (alpha <= 0.02) continue;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.size * (1 + beat * 0.2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      // Soft floating rose petals emerging during burst (2D fallback)
      if (burst > 0.01) {
        const dtBurst = Math.max(0, elapsed - INTRO_TIMELINE.burstStart);
        const petalAlpha =
          Math.min(1, burst * 2.2) * (1 - Math.max(0, (elapsed - 7.1) / 1.0));
        ctx.fillStyle = '#f45c8c';
        for (let i = 0; i < 42; i++) {
          const ang = (i / 42) * Math.PI * 2;
          const dist = dtBurst * (42 + (i % 5) * 18);
          const x = cx + Math.cos(ang) * dist + Math.sin(dtBurst * 2 + i) * 16;
          const y = cy + Math.sin(ang) * dist * 0.72 + dtBurst * 18;
          ctx.save();
          ctx.globalAlpha = Math.max(0, petalAlpha * 0.85);
          ctx.translate(x, y);
          ctx.rotate(ang + dtBurst * (i % 2 === 0 ? 1.4 : -1.2));
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.5, 3.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (elapsed < INTRO_TIMELINE.totalDuration) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

/** Main Three.js + WebGL Particle Heart & Floating Rose Petals Intro */
export function ParticleHeartIntro({
  language,
  onComplete,
}: ParticleHeartIntroProps) {
  const prefersReducedMotion = useReducedMotion();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const finishedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [useFallback2D, setUseFallback2D] = useState(false);
  const [showText, setShowText] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [exited, setExited] = useState(false);

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFadingOut(true);
    window.setTimeout(() => {
      setExited(true);
      onCompleteRef.current();
    }, 520);
  }, []);

  // Escape key immediately skips intro
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finishIntro();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishIntro]);

  // Respect prefers-reduced-motion: gentle static title card, zero heavy bursts
  useEffect(() => {
    if (!prefersReducedMotion) return;
    setShowText(true);
    const t = window.setTimeout(() => finishIntro(), 1600);
    return () => window.clearTimeout(t);
  }, [prefersReducedMotion, finishIntro]);

  // Three.js WebGL Particle Heart + Burst Into 3D Tumbling Rose Petals
  useEffect(() => {
    if (prefersReducedMotion || useFallback2D) return;
    const container = mountRef.current;
    if (!container) return;

    const { supported, isSoftwareGl } = detectWebGLProfile();
    if (!supported) {
      setUseFallback2D(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setUseFallback2D(true);
      return;
    }

    const isMobile = window.innerWidth < 640;
    const pixelRatio = isSoftwareGl
      ? 1
      : Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      40
    );
    const updateCameraDistance = () => {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      // Keep the entire glowing heart comfortably framed on narrow iPhone/Android screens
      camera.position.z = aspect < 0.72 ? 8.2 : aspect < 1.0 ? 6.9 : 5.75;
      camera.position.y = -0.18;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    };
    updateCameraDistance();

    // 1. Primary Particle Heart (thousands of glowing pink & rose particles)
    const particleCount = isMobile ? 4200 : 7500;
    const heartGeometry = buildHeartParticleGeometry(particleCount);
    const heartUniforms = {
      uTime: { value: 0 },
      uForm: { value: 0 },
      uBeat: { value: 0 },
      uBurst: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    };
    const heartMaterial = new THREE.ShaderMaterial({
      uniforms: heartUniforms,
      vertexShader: HEART_VERTEX_SHADER,
      fragmentShader: HEART_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const heartPoints = new THREE.Points(heartGeometry, heartMaterial);
    heartPoints.frustumCulled = false;
    scene.add(heartPoints);

    // 2. Soft Procedural Rose Petals InstancedMesh that blooms out during the burst
    const petalCount = isMobile ? 95 : 145;
    const petalTexture = createRosePetalTexture();
    const petalGeo = new THREE.PlaneGeometry(0.16, 0.2);
    const petalMat = new THREE.MeshBasicMaterial({
      map: petalTexture,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    petalMesh.frustumCulled = false;
    scene.add(petalMesh);

    const petalData = Array.from({ length: petalCount }, () => {
      const t = Math.random() * Math.PI * 2;
      const edge = sampleHeartPoint(t);
      const r = 0.28 + Math.random() * 0.78;
      const sx = edge.x * r;
      const sy = (edge.y - 0.12) * r + 0.12;
      const sz = (Math.random() - 0.5) * 0.4;
      const len = Math.hypot(sx, sy - 0.12) || 1;
      const speed = 0.65 + Math.random() * 1.45;
      return {
        sx,
        sy,
        sz,
        vx: (sx / len) * speed + (Math.random() - 0.5) * 0.55,
        vy: ((sy - 0.12) / len) * speed + 0.35 + (Math.random() - 0.5) * 0.4,
        vz: (Math.random() - 0.25) * 1.4,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() - 0.5) * 2.4,
        vry: (Math.random() - 0.5) * 2.2,
        vrz: (Math.random() - 0.5) * 1.8,
        scale: 0.65 + Math.random() * 0.95,
        swaySeed: Math.random() * Math.PI * 2,
      };
    });

    // Pre-allocated math helpers outside the render loop (zero GC)
    const dummy = new THREE.Object3D();
    const onResize = () => {
      const nextPR = isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, window.innerWidth < 640 ? 1.75 : 2);
      renderer.setPixelRatio(nextPR);
      renderer.setSize(window.innerWidth, window.innerHeight);
      heartUniforms.uPixelRatio.value = nextPR;
      updateCameraDistance();
    };
    window.addEventListener('resize', onResize, { passive: true });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let textShown = false;
    let fadeTriggered = false;
    const startMs = performance.now();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const elapsed = (performance.now() - startMs) / 1000;

      const form = easeOutCubic(
        (elapsed - INTRO_TIMELINE.formStart) /
          (INTRO_TIMELINE.formEnd - INTRO_TIMELINE.formStart)
      );
      const burst = easeInOutCubic(
        (elapsed - INTRO_TIMELINE.burstStart) /
          (INTRO_TIMELINE.burstEnd - INTRO_TIMELINE.burstStart)
      );
      const beat = computeHeartbeat(elapsed);

      heartUniforms.uTime.value = elapsed;
      heartUniforms.uForm.value = form;
      heartUniforms.uBeat.value = beat;
      heartUniforms.uBurst.value = burst;

      // Subtle living perspective sway
      heartPoints.rotation.y = Math.sin(elapsed * 0.42) * 0.14 * (1 - burst * 0.5);
      heartPoints.rotation.x = Math.cos(elapsed * 0.31) * 0.045;

      // Animate floating rose petals emerging from the bursting heart
      if (burst > 0.001) {
        const petalAlpha =
          Math.min(1, burst * 2.4) * (1 - Math.max(0, (elapsed - 7.1) / 1.1));
        petalMat.opacity = Math.max(0, petalAlpha);
        const dtBurst = Math.max(0, elapsed - INTRO_TIMELINE.burstStart);

        for (let i = 0; i < petalCount; i++) {
          const p = petalData[i];
          const px =
            p.sx +
            p.vx * dtBurst * 1.18 +
            Math.sin(dtBurst * 1.9 + p.swaySeed) * 0.28;
          const py =
            p.sy +
            p.vy * dtBurst * 0.92 -
            0.14 * dtBurst * dtBurst +
            Math.cos(dtBurst * 1.4 + p.swaySeed) * 0.14;
          const pz = p.sz + p.vz * dtBurst;

          dummy.position.set(px, py, pz);
          dummy.rotation.set(
            p.rx + p.vrx * dtBurst,
            p.ry + p.vry * dtBurst,
            p.rz + p.vrz * dtBurst
          );
          const sc = p.scale * Math.min(1, burst * 3.1);
          dummy.scale.set(sc, sc, sc);
          dummy.updateMatrix();
          petalMesh.setMatrixAt(i, dummy.matrix);
        }
        petalMesh.instanceMatrix.needsUpdate = true;
      }

      if (!textShown && elapsed >= 1.95) {
        textShown = true;
        setShowText(true);
      }
      if (!fadeTriggered && elapsed >= INTRO_TIMELINE.bgFadeStart) {
        fadeTriggered = true;
        setFadingOut(true);
      }

      renderer.render(scene, camera);

      if (elapsed >= INTRO_TIMELINE.totalDuration) {
        if (!finishedRef.current) {
          finishedRef.current = true;
          setExited(true);
          onCompleteRef.current();
        }
        return;
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      heartGeometry.dispose();
      heartMaterial.dispose();
      petalGeo.dispose();
      petalMat.dispose();
      petalTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [prefersReducedMotion, useFallback2D]);

  const fallbackFadeRef = useRef(false);
  const handleFallbackProgress = useCallback(
    (elapsed: number) => {
      if (elapsed >= 1.85 && !showText) setShowText(true);
      if (elapsed >= INTRO_TIMELINE.bgFadeStart && !fallbackFadeRef.current) {
        fallbackFadeRef.current = true;
        setFadingOut(true);
        window.setTimeout(() => finishIntro(), 1050);
      }
      if (elapsed >= INTRO_TIMELINE.totalDuration) finishIntro();
    },
    [showText, finishIntro]
  );

  if (exited) return null;

  return (
    <AnimatePresence>
      <motion.div
        key="particle-heart-intro"
        role="dialog"
        aria-modal="true"
        aria-label="Two Hearts, One Journey — Sushil & Sanju"
        initial={{ opacity: 1 }}
        animate={{ opacity: fadingOut ? 0 : 1 }}
        transition={{ duration: 0.95, ease: CINEMA_EASE }}
        className={`fixed inset-0 z-50 flex flex-col items-center justify-end overflow-hidden bg-[#000000] pb-16 sm:pb-20 ${
          fadingOut ? 'pointer-events-none' : ''
        }`}
      >
        {/* Subtle deep rose atmospheric radial vignette behind the heart */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(232,45,107,0.14),rgba(0,0,0,0.92)_56%,#000000_100%)]"
        />

        {/* Isolated Three.js WebGL Mount (outside React HUD overlays) */}
        {!prefersReducedMotion && !useFallback2D && (
          <div
            ref={mountRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          />
        )}

        {/* Automatic Canvas 2D Fallback when WebGL is unavailable */}
        {!prefersReducedMotion && useFallback2D && (
          <FallbackHeartCanvas
            active={!exited}
            onTimelineProgress={handleFallbackProgress}
          />
        )}

        {/* Calm Reduced-Motion Static Emblem */}
        {prefersReducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center pb-24"
          >
            <Heart className="h-32 w-32 fill-[#e82d6b]/35 stroke-[#ff85b3] stroke-[1.25]" />
          </div>
        )}

        {/* Centered Editorial Title Beneath the Heart (no backdrop-filter over WebGL) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: showText ? 1 : 0, y: showText ? 0 : 16 }}
          transition={{ duration: 1.05, ease: CINEMA_EASE }}
          className="pointer-events-none relative z-10 px-6 text-center"
        >
          <p className="font-display text-balance text-2xl font-medium tracking-[0.04em] text-[#ffe6ef] drop-shadow-[0_0_24px_rgba(255,79,147,0.55)] sm:text-4xl lg:text-[2.6rem]">
            Two Hearts, One Journey <span aria-hidden="true">❤️</span>
          </p>
          <div
            aria-hidden="true"
            className="mx-auto my-3 h-px w-28 bg-gradient-to-r from-transparent via-[#ff85b3]/75 to-transparent"
          />
          <p className="text-xs font-medium tracking-[0.34em] text-[#f4c6d7] uppercase sm:text-sm">
            Sushil &amp; Sanju
          </p>
          {language === 'ne' && (
            <p className="font-nepali mt-1.5 text-xs tracking-[0.06em] text-[#e6b3c6]/85">
              दुई मुटु, एउटै यात्रा · सुशील र सञ्जु
            </p>
          )}
        </motion.div>

        {/* Minimal Skip Intro Button (solid rgba surface, no backdrop-filter) */}
        <button
          type="button"
          onClick={finishIntro}
          className="fixed right-5 bottom-5 z-20 inline-flex min-h-[40px] items-center gap-1.5 border border-[#ff85b3]/45 bg-[#0a0406]/88 px-4 py-2 text-[11px] font-medium tracking-[0.22em] text-[#ffe6ef] uppercase transition-colors hover:border-[#ffdce9] hover:bg-[#1a0810] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff85b3]"
        >
          <span>{language === 'ne' ? 'छोड्नुहोस् · Skip' : 'Skip Intro'}</span>
          <X className="h-3.5 w-3.5 text-[#ff85b3]" aria-hidden="true" />
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
