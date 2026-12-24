import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Heart, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Language } from '../types/story';
import {
  buildCurvedPetalGeometry,
  buildDualStreamHeartGeometry,
  buildExplosionParticlesGeometry,
  buildSpiralGalaxyGeometry,
  buildStarfieldGeometry,
  sampleHeart2D,
} from './cosmic/cosmicBuilders';
import {
  ATMOSPHERE_FRAG,
  ATMOSPHERE_VERT,
  BIG_BANG_CORE_FRAG,
  BIG_BANG_CORE_VERT,
  DUAL_HEART_FRAG,
  DUAL_HEART_VERT,
  EXPLOSION_PARTICLES_FRAG,
  EXPLOSION_PARTICLES_VERT,
  GALAXY_FRAG,
  GALAXY_VERT,
  NEBULA_CLOUD_FRAG,
  NEBULA_CLOUD_VERT,
  PLANET_SURFACE_FRAG,
  PLANET_SURFACE_VERT,
  RING_FRAG,
  RING_VERT,
  SEED_LIGHT_FRAG,
  SEED_LIGHT_VERT,
  SHOCKWAVE_FRAG,
  SHOCKWAVE_VERT,
  STARFIELD_FRAG,
  STARFIELD_VERT,
} from './cosmic/cosmicShaders';
import {
  createGasGiantTexture,
  createTerranPlanetTextures,
  createVelvetRosePetalTexture,
} from './cosmic/cosmicTextures';

interface ParticleHeartIntroProps {
  language: Language;
  onComplete: () => void;
}

/** 5-Scene Hollywood Cosmic Journey Timeline (~20.6s total, skippable anytime via Skip / ESC) */
const TIMELINE = {
  // Scene 1: Journey into the Universe (0.0 -> 3.8s)
  seedIgnite: 0.12,
  scene1End: 3.8,
  // Scene 2: Planets & Rotating Spiral Galaxies (3.8 -> 8.4s)
  scene2End: 8.4,
  // Scene 3: Big Bang Inspired Cosmic Explosion (8.2 -> 12.8s)
  chargeStart: 7.75,
  bangStart: 8.95,
  bangEnd: 12.8,
  // Scene 4: Formation of Two Hearts -> One Monumental 3D Heart (12.0 -> 15.8s)
  streamStart: 11.75,
  convergeStart: 12.6,
  convergeEnd: 15.75,
  beatStart: 14.9,
  // Scene 5: Love Story Typography & Petal Transition (15.0 -> 20.6s)
  quoteStart: 14.9,
  quoteEnd: 17.05,
  titleStart: 17.05,
  burstStart: 18.4,
  burstEnd: 20.5,
  bgFadeStart: 19.05,
  total: 20.6,
} as const;

type TextPhase = 'none' | 'quote' | 'title';

const CINEMA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function computeHeartbeat(elapsed: number): number {
  if (elapsed < TIMELINE.beatStart || elapsed > TIMELINE.burstStart + 0.45) {
    return 0;
  }
  const period = 1.28;
  const phase = ((elapsed - TIMELINE.beatStart) % period) / period;
  const lub = Math.exp(-Math.pow((phase - 0.14) / 0.072, 2));
  const dub = 0.65 * Math.exp(-Math.pow((phase - 0.33) / 0.058, 2));
  const rampIn = clamp01((elapsed - TIMELINE.beatStart) / 0.5);
  const rampOut = clamp01((TIMELINE.burstStart + 0.45 - elapsed) / 0.45);
  return (lub + dub) * rampIn * rampOut;
}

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

/** Module-scope pre-allocated math helpers (zero GC inside render loop) */
const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _sunDir = new THREE.Vector3(0.75, 0.32, 0.58).normalize();
const _dummy = new THREE.Object3D();

/** Canvas 2D fallback used ONLY when WebGL is unavailable */
function FallbackCosmicJourneyCanvas({
  active,
  onProgress,
}: {
  active: boolean;
  onProgress: (elapsed: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const stars = Array.from({ length: width < 640 ? 120 : 220 }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: 0.1 + Math.random() * 0.9,
      speed: 0.15 + Math.random() * 0.45,
      size: 0.8 + Math.random() * 2.2,
      color:
        Math.random() < 0.35
          ? '#a8d0ff'
          : Math.random() < 0.7
            ? '#ffd9a0'
            : '#ffc0dc',
    }));

    const heartCount = width < 640 ? 640 : 1200;
    const heartPts = Array.from({ length: heartCount }, (_, i) => {
      const isGold = i % 2 === 1;
      const t = Math.random() * Math.PI * 2;
      const edge = sampleHeart2D(t, 0.145);
      const r = Math.random() < 0.48 ? 0.96 + (Math.random() - 0.5) * 0.08 : Math.pow(Math.random(), 0.55);
      return {
        tx: edge.x * r,
        ty: (edge.y - 0.18) * r + 0.18,
        sx: (isGold ? 1 : -1) * (4.5 + Math.random() * 4.2),
        sy: (Math.random() - 0.5) * 4.5,
        color: isGold ? '#ffcf6e' : '#ff64a4',
        size: 1.2 + Math.random() * 1.9,
      };
    });

    const startMs = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const elapsed = (now - startMs) / 1000;
      onProgressRef.current(elapsed);

      const cx = width / 2;
      const cy = height * 0.46;
      const scale = Math.min(width, height) * (width < 640 ? 0.155 : 0.18);

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      // Scene 1 point of light at bottom center
      if (elapsed < 4.5) {
        const seedA = smoothstep(0.1, 0.9, elapsed) * (1 - smoothstep(2.6, 4.4, elapsed));
        const sy = height * (0.86 - easeInOutCubic(elapsed / 3.8) * 0.4);
        const r = Math.min(width, height) * 0.22;
        const g = ctx.createRadialGradient(cx, sy, 2, cx, sy, r);
        g.addColorStop(0, `rgba(255,250,242,${seedA})`);
        g.addColorStop(0.25, `rgba(142,190,255,${seedA * 0.55})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Continuous starfield
      const starA = smoothstep(0.4, 2.2, elapsed) * (1 - smoothstep(18.8, 20.5, elapsed));
      for (const s of stars) {
        const travel = (s.dist + elapsed * s.speed * 0.08) % 1;
        const rad = travel * Math.max(width, height) * 0.72;
        const px = cx + Math.cos(s.angle + elapsed * 0.05) * rad;
        const py = cy + Math.sin(s.angle + elapsed * 0.05) * rad * 0.78;
        ctx.globalAlpha = starA * Math.min(1, travel * 2.2);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(px, py, s.size * (0.6 + travel), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Scene 2 planet sweep
      if (elapsed > 3.2 && elapsed < 9.0) {
        const pT = smoothstep(3.2, 8.8, elapsed);
        const pA = Math.sin(pT * Math.PI);
        const pr = Math.min(width, height) * (0.1 + pT * 0.14);
        const px = cx - width * 0.24 + pT * width * 0.18;
        const py = cy - height * 0.06;
        const pg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.1, px, py, pr);
        pg.addColorStop(0, `rgba(244,200,136,${pA * 0.92})`);
        pg.addColorStop(0.55, `rgba(128,68,52,${pA * 0.85})`);
        pg.addColorStop(1, `rgba(22,10,36,${pA * 0.2})`);
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Scene 3 explosion bloom
      if (elapsed > TIMELINE.chargeStart && elapsed < TIMELINE.bangEnd + 1.2) {
        const bt = clamp01((elapsed - TIMELINE.bangStart) / (TIMELINE.bangEnd - TIMELINE.bangStart));
        const ba = Math.sin(clamp01((elapsed - TIMELINE.chargeStart) / 5.4) * Math.PI);
        const br = Math.min(width, height) * (0.08 + easeOutCubic(bt) * 0.92);
        const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, br);
        bg.addColorStop(0, `rgba(255,248,230,${ba * 0.9})`);
        bg.addColorStop(0.28, `rgba(255,146,62,${ba * 0.72})`);
        bg.addColorStop(0.56, `rgba(228,58,136,${ba * 0.55})`);
        bg.addColorStop(0.8, `rgba(74,92,224,${ba * 0.35})`);
        bg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(cx, cy, br, 0, Math.PI * 2);
        ctx.fill();
      }

      // Scene 4 & 5 dual-stream heart
      const hAppear = smoothstep(TIMELINE.streamStart, TIMELINE.streamStart + 1.8, elapsed);
      const hForm = smoothstep(TIMELINE.convergeStart, TIMELINE.convergeEnd, elapsed);
      const hBurst = smoothstep(TIMELINE.burstStart, TIMELINE.burstEnd, elapsed);
      const beat = computeHeartbeat(elapsed);
      if (hAppear > 0.01) {
        ctx.globalCompositeOperation = 'lighter';
        for (const p of heartPts) {
          const px = (p.sx + (p.tx - p.sx) * hForm) * (1 + beat * 0.085 + hBurst * 2.2);
          const py = (p.sy + (p.ty - p.sy) * hForm) * (1 + beat * 0.085 + hBurst * 2.2);
          ctx.globalAlpha = hAppear * (1 - hBurst * 0.94) * 0.85;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(cx + px * scale, cy - py * scale, p.size * (1 + beat * 0.25), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      }

      // Falling/bursting petals
      if (hBurst > 0.02) {
        const dt = Math.max(0, elapsed - TIMELINE.burstStart);
        for (let i = 0; i < 60; i++) {
          const ang = (i / 60) * Math.PI * 2;
          const dist = dt * (44 + (i % 7) * 18);
          ctx.save();
          ctx.globalAlpha = Math.max(0, (1 - hBurst * 0.82) * 0.9);
          ctx.fillStyle = i % 2 === 0 ? '#f4588f' : '#ffbed6';
          ctx.translate(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist * 0.72 + dt * 28);
          ctx.rotate(ang + dt * 1.4);
          ctx.beginPath();
          ctx.ellipse(0, 0, 7, 3.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (elapsed < TIMELINE.total) {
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

/**
 * Hollywood-grade 5-scene real-time Three.js / WebGL cosmic intro:
 * 1) Spiral ascent from pure darkness & bottom-center seed flare
 * 2) Photorealistic rotating planets (terminator + city lights + shadowed rings) & spiral galaxies
 * 3) Big Bang-inspired volumetric plasma explosion, shockwaves & colorful nebula clouds
 * 4) Dual rose-pink & molten-gold particle streams converging into a pulsing 3D volumetric heart
 * 5) Cinematic typography & curved 3D rose petal reveal into the existing homepage
 */
export function ParticleHeartIntro({
  language,
  onComplete,
}: ParticleHeartIntroProps) {
  const prefersReducedMotion = useReducedMotion();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const finishedRef = useRef(false);
  const fadeTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [useFallback2D, setUseFallback2D] = useState(false);
  const [textPhase, setTextPhase] = useState<TextPhase>('none');
  const [fadingOut, setFadingOut] = useState(false);
  const [exited, setExited] = useState(false);
  const [flashOpacity, setFlashOpacity] = useState(0);

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFadingOut(true);
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
    }
    fadeTimerRef.current = window.setTimeout(() => {
      setExited(true);
      onCompleteRef.current();
    }, 680);
  }, []);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finishIntro();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishIntro]);

  useEffect(() => {
    if (!prefersReducedMotion) return;
    setTextPhase('title');
    const t = window.setTimeout(() => finishIntro(), 2200);
    return () => window.clearTimeout(t);
  }, [prefersReducedMotion, finishIntro]);

  const handleFallbackProgress = useCallback(
    (elapsed: number) => {
      if (elapsed >= TIMELINE.titleStart) {
        setTextPhase((p) => (p === 'title' ? p : 'title'));
      } else if (elapsed >= TIMELINE.quoteStart) {
        setTextPhase((p) => (p === 'quote' ? p : 'quote'));
      }
      if (elapsed >= TIMELINE.bgFadeStart) {
        finishIntro();
      }
    },
    [finishIntro]
  );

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
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setUseFallback2D(true);
      return;
    }

    const isMobile = window.innerWidth < 640;
    const maxDpr = isSoftwareGl ? 1 : isMobile ? 1.65 : 2;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, maxDpr);
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 1);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      280
    );

    const getHeartSettleZ = () => {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      return aspect < 0.72 ? 12.2 : aspect < 1.0 ? 9.8 : 7.85;
    };

    // Real-GPU HDR Bloom post-processing (gracefully bypassed on software WebGL)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      try {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(window.innerWidth, window.innerHeight),
          0.72,
          0.55,
          0.32
        );
        composer.addPass(bloomPass);
      } catch {
        composer = null;
        bloomPass = null;
      }
    }

    // Track every GPU resource for leak-free disposal
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // =========================================================================
    // 1. DEEP SPACE STARFIELD (multi-spectral GPU particles spanning flight path)
    // =========================================================================
    const starCount = isMobile ? 2600 : 5800;
    const starGeo = buildStarfieldGeometry(starCount);
    const starUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uOpacity: { value: 0 },
      uWarp: { value: 0 },
    };
    const starMat = new THREE.ShaderMaterial({
      uniforms: starUniforms,
      vertexShader: STARFIELD_VERT,
      fragmentShader: STARFIELD_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    geometries.push(starGeo);
    materials.push(starMat);
    const starField = new THREE.Points(starGeo, starMat);
    starField.frustumCulled = false;
    scene.add(starField);

    // =========================================================================
    // 2. ORIGIN SINGULARITY SEED LIGHT (Scene 1 bottom-center opening flare)
    // =========================================================================
    const seedGeo = new THREE.PlaneGeometry(18, 12);
    const seedUniforms = {
      uIntensity: { value: 0 },
      uTime: { value: 0 },
    };
    const seedMat = new THREE.ShaderMaterial({
      uniforms: seedUniforms,
      vertexShader: SEED_LIGHT_VERT,
      fragmentShader: SEED_LIGHT_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    geometries.push(seedGeo);
    materials.push(seedMat);
    const seedMesh = new THREE.Mesh(seedGeo, seedMat);
    seedMesh.position.set(0, -2.9, 34);
    scene.add(seedMesh);

    // =========================================================================
    // 3. SCENE 2 — MASSIVE ROTATING SPIRAL GALAXIES
    // =========================================================================
    const galaxiesGroup = new THREE.Group();
    scene.add(galaxiesGroup);

    const galaxyAUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uOpacity: { value: 0 },
      uSpinSpeed: { value: 0.14 },
    };
    const galaxyAGeo = buildSpiralGalaxyGeometry(isMobile ? 2100 : 5200, 15.5, 4, 1.35, {
      core: '#fff5df',
      inner: '#ffcf8a',
      outer: '#4a8eff',
      knot: '#ff529a',
    });
    const galaxyAMat = new THREE.ShaderMaterial({
      uniforms: galaxyAUniforms,
      vertexShader: GALAXY_VERT,
      fragmentShader: GALAXY_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    geometries.push(galaxyAGeo);
    materials.push(galaxyAMat);
    const galaxyA = new THREE.Points(galaxyAGeo, galaxyAMat);
    galaxyA.position.set(13, 6.2, -32);
    galaxyA.rotation.set(0.68, -0.35, -0.38);
    galaxyA.frustumCulled = false;
    galaxiesGroup.add(galaxyA);

    const galaxyBUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uOpacity: { value: 0 },
      uSpinSpeed: { value: -0.11 },
    };
    const galaxyBGeo = buildSpiralGalaxyGeometry(isMobile ? 1600 : 4000, 12.8, 3, 1.15, {
      core: '#fff0f6',
      inner: '#e288ff',
      outer: '#3a6aff',
      knot: '#ff9648',
    });
    const galaxyBMat = new THREE.ShaderMaterial({
      uniforms: galaxyBUniforms,
      vertexShader: GALAXY_VERT,
      fragmentShader: GALAXY_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    geometries.push(galaxyBGeo);
    materials.push(galaxyBMat);
    const galaxyB = new THREE.Points(galaxyBGeo, galaxyBMat);
    galaxyB.position.set(-14.5, -3.5, -42);
    galaxyB.rotation.set(0.52, 0.42, 0.44);
    galaxyB.frustumCulled = false;
    galaxiesGroup.add(galaxyB);

    // =========================================================================
    // 4. SCENE 2 — PHOTOREALISTIC 3D PLANETS (terminator, city lights, rings)
    // =========================================================================
    const planetsGroup = new THREE.Group();
    scene.add(planetsGroup);

    const sphereSegs = isMobile ? 42 : 64;
    const planetSphereGeo = new THREE.SphereGeometry(1, sphereSegs, sphereSegs);
    const ringGeo = new THREE.RingGeometry(1.36, 2.55, 96);
    geometries.push(planetSphereGeo, ringGeo);

    const dummyBlackTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    dummyBlackTex.needsUpdate = true;
    textures.push(dummyBlackTex);

    // Planet A: Monumental Saturn-inspired Golden Ringed Gas Giant
    const gasTex = createGasGiantTexture(maxAnisotropy, 17);
    textures.push(gasTex);
    const planetAMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: gasTex },
        uNightMap: { value: dummyBlackTex },
        uHasNightMap: { value: 0 },
        uSunDir: { value: _sunDir },
        uRimColor: { value: new THREE.Color('#ffcf8a') },
        uRimColorWarm: { value: new THREE.Color('#ff7a42') },
        uSpecularStrength: { value: 0.08 },
        uOpacity: { value: 1 },
        uTime: { value: 0 },
      },
      vertexShader: PLANET_SURFACE_VERT,
      fragmentShader: PLANET_SURFACE_FRAG,
      transparent: true,
    });
    const planetAAtmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uColorA: { value: new THREE.Color('#ffdca2') },
        uColorB: { value: new THREE.Color('#b05248') },
        uSunDir: { value: _sunDir },
        uIntensity: { value: 1.15 },
        uOpacity: { value: 0.9 },
      },
      vertexShader: ATMOSPHERE_VERT,
      fragmentShader: ATMOSPHERE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    const planetACenter = new THREE.Vector3(-8.4, 2.5, 11.0);
    const planetARadius = 3.2;
    const planetARingMat = new THREE.ShaderMaterial({
      uniforms: {
        uPlanetCenter: { value: planetACenter.clone() },
        uPlanetRadius: { value: planetARadius },
        uInnerR: { value: 1.36 },
        uOuterR: { value: 2.55 },
        uSunDir: { value: _sunDir },
        uColorA: { value: new THREE.Color('#edd0a0') },
        uColorB: { value: new THREE.Color('#9c7054') },
        uOpacity: { value: 0.85 },
      },
      vertexShader: RING_VERT,
      fragmentShader: RING_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(planetAMat, planetAAtmoMat, planetARingMat);

    const ringedPlanet = new THREE.Group();
    const ringedBody = new THREE.Mesh(planetSphereGeo, planetAMat);
    ringedPlanet.add(ringedBody);
    const ringedHalo = new THREE.Mesh(planetSphereGeo, planetAAtmoMat);
    ringedHalo.scale.setScalar(1.13);
    ringedPlanet.add(ringedHalo);
    const ringedDisc = new THREE.Mesh(ringGeo, planetARingMat);
    ringedDisc.rotation.x = Math.PI * 0.41;
    ringedDisc.rotation.y = 0.22;
    ringedPlanet.add(ringedDisc);
    ringedPlanet.position.copy(planetACenter);
    ringedPlanet.scale.setScalar(planetARadius);
    planetsGroup.add(ringedPlanet);

    // Planet B: Sapphire Terrestrial / Oceanic Exoplanet with night city lights
    const { dayMap: terranDay, nightMap: terranNight } =
      createTerranPlanetTextures(maxAnisotropy);
    textures.push(terranDay, terranNight);
    const planetBMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: terranDay },
        uNightMap: { value: terranNight },
        uHasNightMap: { value: 1 },
        uSunDir: { value: _sunDir },
        uRimColor: { value: new THREE.Color('#4caeff') },
        uRimColorWarm: { value: new THREE.Color('#ff8498') },
        uSpecularStrength: { value: 0.55 },
        uOpacity: { value: 1 },
        uTime: { value: 0 },
      },
      vertexShader: PLANET_SURFACE_VERT,
      fragmentShader: PLANET_SURFACE_FRAG,
      transparent: true,
    });
    const planetBAtmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uColorA: { value: new THREE.Color('#5cbcff') },
        uColorB: { value: new THREE.Color('#ff6ca4') },
        uSunDir: { value: _sunDir },
        uIntensity: { value: 1.55 },
        uOpacity: { value: 0.95 },
      },
      vertexShader: ATMOSPHERE_VERT,
      fragmentShader: ATMOSPHERE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    materials.push(planetBMat, planetBAtmoMat);

    const terranPlanet = new THREE.Group();
    const terranBody = new THREE.Mesh(planetSphereGeo, planetBMat);
    terranPlanet.add(terranBody);
    const terranHalo = new THREE.Mesh(planetSphereGeo, planetBAtmoMat);
    terranHalo.scale.setScalar(1.16);
    terranPlanet.add(terranHalo);
    terranPlanet.position.set(7.8, -1.8, -2.5);
    terranPlanet.scale.setScalar(2.9);
    planetsGroup.add(terranPlanet);

    // Planet C: Violet-Rose Gas Exoplanet sweeping lower-left
    const violetTex = createGasGiantTexture(maxAnisotropy, 91, [
      '#130a24',
      '#3a1d5e',
      '#7d3588',
      '#cf74a4',
      '#4f55a6',
    ]);
    textures.push(violetTex);
    const planetCMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: violetTex },
        uNightMap: { value: dummyBlackTex },
        uHasNightMap: { value: 0 },
        uSunDir: { value: _sunDir },
        uRimColor: { value: new THREE.Color('#b680ff') },
        uRimColorWarm: { value: new THREE.Color('#ff6ca8') },
        uSpecularStrength: { value: 0.14 },
        uOpacity: { value: 1 },
        uTime: { value: 0 },
      },
      vertexShader: PLANET_SURFACE_VERT,
      fragmentShader: PLANET_SURFACE_FRAG,
      transparent: true,
    });
    const planetCAtmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uColorA: { value: new THREE.Color('#c88eff') },
        uColorB: { value: new THREE.Color('#ff4e94') },
        uSunDir: { value: _sunDir },
        uIntensity: { value: 1.25 },
        uOpacity: { value: 0.85 },
      },
      vertexShader: ATMOSPHERE_VERT,
      fragmentShader: ATMOSPHERE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    materials.push(planetCMat, planetCAtmoMat);
    const violetPlanet = new THREE.Group();
    const violetBody = new THREE.Mesh(planetSphereGeo, planetCMat);
    violetPlanet.add(violetBody);
    const violetHalo = new THREE.Mesh(planetSphereGeo, planetCAtmoMat);
    violetHalo.scale.setScalar(1.15);
    violetPlanet.add(violetHalo);
    violetPlanet.position.set(-5.6, -5.0, -14.5);
    violetPlanet.scale.setScalar(2.1);
    planetsGroup.add(violetPlanet);

    // =========================================================================
    // 5. VOLUMETRIC SWIRLING NEBULA CLOUDS (Scene 2 depth + Scene 3 explosion mist)
    // =========================================================================
    const nebGeo = new THREE.PlaneGeometry(34, 34);
    geometries.push(nebGeo);

    const nebulaSpecs = [
      { x: -10, y: 4, z: -28, s: 1.45, seed: 1.1, a: '#131d52', b: '#4a2892', c: '#ff428e', baseOp: 0.42 },
      { x: 11, y: -3, z: -36, s: 1.65, seed: 3.7, a: '#0c204a', b: '#2a5cff', c: '#c84aff', baseOp: 0.4 },
      { x: 0, y: 0, z: -18, s: 1.35, seed: 6.4, a: '#3d154a', b: '#ff5228', c: '#ffd06a', baseOp: 0.0 },
      { x: -4.5, y: 2.2, z: -12, s: 1.25, seed: 8.2, a: '#241862', b: '#ff3d8c', c: '#ffb84a', baseOp: 0.0 },
      { x: 5.0, y: -2.0, z: -10, s: 1.2, seed: 11.5, a: '#1a2d7a', b: '#a042ff', c: '#ff7038', baseOp: 0.0 },
    ];
    const nebulaUniformsList: Array<{
      uTime: { value: number };
      uOpacity: { value: number };
      isBlast: boolean;
      baseOp: number;
    }> = [];
    const nebulaMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < nebulaSpecs.length; i++) {
      const cfg = nebulaSpecs[i];
      const u = {
        uTime: { value: 0 },
        uOpacity: { value: cfg.baseOp },
        uSeed: { value: cfg.seed },
        uColorA: { value: new THREE.Color(cfg.a) },
        uColorB: { value: new THREE.Color(cfg.b) },
        uColorC: { value: new THREE.Color(cfg.c) },
      };
      const m = new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: NEBULA_CLOUD_VERT,
        fragmentShader: NEBULA_CLOUD_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      materials.push(m);
      const mesh = new THREE.Mesh(nebGeo, m);
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      mesh.scale.setScalar(cfg.s);
      scene.add(mesh);
      nebulaMeshes.push(mesh);
      nebulaUniformsList.push({
        uTime: u.uTime,
        uOpacity: u.uOpacity,
        isBlast: i >= 2,
        baseOp: cfg.baseOp,
      });
    }

    // =========================================================================
    // 6. SCENE 3 — BIG BANG INSPIRED PLASMA EXPLOSION + SHOCKWAVES + SPARKS
    // =========================================================================
    const bangGroup = new THREE.Group();
    bangGroup.position.set(0, 0, -21);
    scene.add(bangGroup);

    const bangCoreGeo = new THREE.SphereGeometry(1, isMobile ? 32 : 48, isMobile ? 32 : 48);
    const bangCoreUniforms = {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
    };
    const bangCoreMat = new THREE.ShaderMaterial({
      uniforms: bangCoreUniforms,
      vertexShader: BIG_BANG_CORE_VERT,
      fragmentShader: BIG_BANG_CORE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    geometries.push(bangCoreGeo);
    materials.push(bangCoreMat);
    const bangCore = new THREE.Mesh(bangCoreGeo, bangCoreMat);
    bangGroup.add(bangCore);

    const shockGeo = new THREE.PlaneGeometry(2, 2);
    geometries.push(shockGeo);
    const shockConfigs = [
      { rx: 0.42, ry: 0.15, inner: '#ffe08a', outer: '#ff4a96' },
      { rx: 1.18, ry: -0.35, inner: '#62c4ff', outer: '#a84eff' },
      { rx: -0.35, ry: 0.65, inner: '#ff9038', outer: '#ff3c8c' },
    ];
    const shockMeshes: THREE.Mesh[] = [];
    const shockUniformsList: Array<{
      uTime: { value: number };
      uOpacity: { value: number };
    }> = [];
    for (const sc of shockConfigs) {
      const u = {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColorInner: { value: new THREE.Color(sc.inner) },
        uColorOuter: { value: new THREE.Color(sc.outer) },
      };
      const m = new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: SHOCKWAVE_VERT,
        fragmentShader: SHOCKWAVE_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      materials.push(m);
      const mesh = new THREE.Mesh(shockGeo, m);
      mesh.rotation.set(sc.rx, sc.ry, 0);
      bangGroup.add(mesh);
      shockMeshes.push(mesh);
      shockUniformsList.push({ uTime: u.uTime, uOpacity: u.uOpacity });
    }

    const expGeo = buildExplosionParticlesGeometry(isMobile ? 3400 : 7200);
    const expUniforms = {
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uOpacity: { value: 0 },
    };
    const expMat = new THREE.ShaderMaterial({
      uniforms: expUniforms,
      vertexShader: EXPLOSION_PARTICLES_VERT,
      fragmentShader: EXPLOSION_PARTICLES_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    geometries.push(expGeo);
    materials.push(expMat);
    const expPoints = new THREE.Points(expGeo, expMat);
    expPoints.frustumCulled = false;
    bangGroup.add(expPoints);

    // =========================================================================
    // 7. SCENE 4 — DUAL ROSE-PINK & MOLTEN-GOLD STREAMS -> 3D VOLUMETRIC HEART
    // =========================================================================
    const heartGeo = buildDualStreamHeartGeometry(isMobile ? 4600 : 9600);
    const heartUniforms = {
      uTime: { value: 0 },
      uStreamAppear: { value: 0 },
      uConverge: { value: 0 },
      uBeat: { value: 0 },
      uBurst: { value: 0 },
      uPixelRatio: { value: pixelRatio },
    };
    const heartMat = new THREE.ShaderMaterial({
      uniforms: heartUniforms,
      vertexShader: DUAL_HEART_VERT,
      fragmentShader: DUAL_HEART_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    geometries.push(heartGeo);
    materials.push(heartMat);
    const heartPoints = new THREE.Points(heartGeo, heartMat);
    heartPoints.frustumCulled = false;
    scene.add(heartPoints);

    // =========================================================================
    // 8. SCENE 5 — CURVED 3D VELVETY ROSE PETALS (InstancedMesh)
    // =========================================================================
    const petalCount = isMobile ? 120 : 220;
    const petalGeo = buildCurvedPetalGeometry();
    const petalTex = createVelvetRosePetalTexture(maxAnisotropy);
    const petalMat = new THREE.MeshBasicMaterial({
      map: petalTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    geometries.push(petalGeo);
    textures.push(petalTex);
    materials.push(petalMat);
    const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    petalMesh.frustumCulled = false;
    scene.add(petalMesh);

    const petalData = Array.from({ length: petalCount }, () => {
      const t = Math.random() * Math.PI * 2;
      const edge = sampleHeart2D(t, 0.145);
      const r = 0.25 + Math.random() * 0.85;
      const sx = edge.x * r;
      const sy = (edge.y - 0.18) * r + 0.18;
      const sz = (Math.random() - 0.5) * 0.9;
      const len = Math.hypot(sx, sy - 0.18) || 1;
      const speed = 0.7 + Math.random() * 1.45;
      return {
        sx,
        sy,
        sz,
        vx: (sx / len) * speed + (Math.random() - 0.5) * 0.55,
        vy: ((sy - 0.18) / len) * speed + 0.34 + (Math.random() - 0.5) * 0.45,
        vz: 1.0 + Math.random() * 2.2,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() - 0.5) * 2.2,
        vry: (Math.random() - 0.5) * 1.9,
        vrz: (Math.random() - 0.5) * 1.6,
        scale: 0.75 + Math.random() * 1.25,
        sway: Math.random() * Math.PI * 2,
      };
    });

    // Subtle pointer parallax (stored in plain floats — zero React re-renders)
    let targetPX = 0;
    let targetPY = 0;
    let smoothPX = 0;
    let smoothPY = 0;
    const onPointerMove = (e: PointerEvent) => {
      targetPX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetPY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      const nextPR = Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : w < 640 ? 1.65 : 2);
      renderer.setPixelRatio(nextPR);
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
      starUniforms.uPixelRatio.value = nextPR;
      galaxyAUniforms.uPixelRatio.value = nextPR;
      galaxyBUniforms.uPixelRatio.value = nextPR;
      expUniforms.uPixelRatio.value = nextPR;
      heartUniforms.uPixelRatio.value = nextPR;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize, { passive: true });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastPhase: TextPhase = 'none';
    let fadeTriggered = false;
    let lastFlash = 0;
    const startMs = performance.now();
    let prevMs = startMs;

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
      const nowMs = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) / 1000));
      prevMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;

      // Damped pointer parallax
      const damp = 1 - Math.exp(-dt * 3.5);
      smoothPX += (targetPX - smoothPX) * damp;
      smoothPY += (targetPY - smoothPY) * damp;

      // =======================================================================
      // CONTINUOUS HOLLYWOOD 3D SPIRAL CAMERA PATH
      // =======================================================================
      const settleZ = getHeartSettleZ();
      let roll = 0;

      if (elapsed < TIMELINE.scene1End) {
        // Scene 1: Upward & forward continuous spiral ascent from pure darkness
        const t = easeInOutCubic(elapsed / TIMELINE.scene1End);
        const spiralAng = t * Math.PI * 1.45;
        const amp = (1 - t * 0.45) * 4.2 * smoothstep(0.1, 0.9, t);
        _camPos.set(
          Math.sin(spiralAng) * amp + smoothPX * 0.4,
          -3.4 + t * 4.6 - Math.cos(spiralAng) * 0.9 * t,
          50.0 - t * 28.5
        );
        _camTarget.set(Math.sin(spiralAng + 0.5) * 1.4, -0.6 + t * 0.9, 12.0 - t * 24.0);
        roll = Math.sin(spiralAng) * 0.14 * t;
      } else if (elapsed < TIMELINE.scene2End) {
        // Scene 2: Sweep gracefully between ringed gas giant, oceanic planet & spiral galaxies
        const t = easeInOutCubic((elapsed - TIMELINE.scene1End) / (TIMELINE.scene2End - TIMELINE.scene1End));
        const arc = t * Math.PI * 1.15;
        _camPos.set(
          Math.sin(arc) * -3.6 + smoothPX * 0.55,
          1.2 - t * 1.35 + Math.sin(arc * 1.4) * 1.1 - smoothPY * 0.4,
          21.5 - t * 23.0
        );
        _camTarget.set(Math.cos(arc) * 2.1, Math.sin(arc) * 0.6, -24.0);
        roll = Math.sin(arc) * -0.09;
      } else if (elapsed < TIMELINE.bangEnd) {
        // Scene 3: Punch forward right through expanding cosmic explosion & plasma clouds
        const t = easeInOutCubic((elapsed - TIMELINE.scene2End) / (TIMELINE.bangEnd - TIMELINE.scene2End));
        const shake =
          elapsed >= TIMELINE.bangStart && elapsed < TIMELINE.bangStart + 1.1
            ? Math.exp(-(elapsed - TIMELINE.bangStart) * 3.8) * 0.24
            : 0;
        _camPos.set(
          Math.sin(elapsed * 26) * shake + smoothPX * 0.45,
          Math.cos(elapsed * 21) * shake - smoothPY * 0.35,
          -1.5 + t * (settleZ + 5.2)
        );
        _camTarget.set(0, 0.1, -18.0);
        roll = Math.sin(t * Math.PI) * 0.045;
      } else {
        // Scene 4 & 5: Majestic frame on the pulsing 3D heart, then warm glide forward into petals
        const settleT = smoothstep(TIMELINE.bangEnd, TIMELINE.convergeEnd, elapsed);
        const pushT = easeInOutCubic(
          clamp01((elapsed - TIMELINE.burstStart + 0.65) / 2.6)
        );
        _camPos.set(
          Math.sin(elapsed * 0.28) * 0.35 * (1 - pushT) + smoothPX * 0.65,
          Math.cos(elapsed * 0.22) * 0.22 * (1 - pushT) + 0.12 - smoothPY * 0.42,
          settleZ + 3.7 * (1 - settleT) - pushT * 5.6
        );
        _camTarget.set(0, 0.16, 0);
        roll = Math.sin(elapsed * 0.2) * 0.016 * (1 - pushT);
      }

      camera.position.copy(_camPos);
      camera.lookAt(_camTarget);
      camera.rotation.z += roll;

      // =======================================================================
      // UPDATE UNIFORMS & ACT VISIBILITIES
      // =======================================================================
      starUniforms.uTime.value = elapsed;
      starUniforms.uOpacity.value =
        smoothstep(0.3, 2.2, elapsed) * (1 - smoothstep(18.6, 20.5, elapsed) * 0.72);
      starUniforms.uWarp.value =
        Math.sin(clamp01(elapsed / TIMELINE.scene2End) * Math.PI) * 0.85;

      // Scene 1 seed light
      const seedIn = smoothstep(TIMELINE.seedIgnite, TIMELINE.seedIgnite + 1.0, elapsed);
      const seedOut = 1 - smoothstep(2.4, 4.3, elapsed);
      seedUniforms.uTime.value = elapsed;
      seedUniforms.uIntensity.value = seedIn * seedOut * 1.15;
      seedMesh.quaternion.copy(camera.quaternion);

      // Scene 2 galaxies
      const galVis =
        smoothstep(1.8, 4.5, elapsed) * (1 - smoothstep(8.6, 11.2, elapsed));
      galaxyAUniforms.uTime.value = elapsed;
      galaxyAUniforms.uOpacity.value = galVis * 0.95;
      galaxyBUniforms.uTime.value = elapsed;
      galaxyBUniforms.uOpacity.value = galVis * 0.88;
      galaxiesGroup.visible = galVis > 0.004;

      // Scene 2 planets + orbital drift
      const planetVis =
        smoothstep(2.4, 4.2, elapsed) * (1 - smoothstep(8.5, 10.6, elapsed));
      planetsGroup.visible = planetVis > 0.004;
      planetAMat.uniforms.uOpacity.value = planetVis;
      planetAAtmoMat.uniforms.uOpacity.value = planetVis * 0.9;
      planetARingMat.uniforms.uOpacity.value = planetVis * 0.86;
      planetBMat.uniforms.uOpacity.value = planetVis;
      planetBMat.uniforms.uTime.value = elapsed;
      planetBAtmoMat.uniforms.uOpacity.value = planetVis * 0.95;
      planetCMat.uniforms.uOpacity.value = planetVis;
      planetCAtmoMat.uniforms.uOpacity.value = planetVis * 0.88;

      ringedBody.rotation.y = elapsed * 0.09;
      terranBody.rotation.y = elapsed * 0.14 + 0.6;
      violetBody.rotation.y = elapsed * -0.11;

      // Gentle orbital sweep
      ringedPlanet.position.set(
        planetACenter.x + Math.sin(elapsed * 0.14) * 0.9,
        planetACenter.y + Math.cos(elapsed * 0.12) * 0.45,
        planetACenter.z
      );
      planetARingMat.uniforms.uPlanetCenter.value.copy(ringedPlanet.position);
      terranPlanet.position.y = -1.8 + Math.sin(elapsed * 0.18 + 1.0) * 0.5;
      violetPlanet.position.x = -5.6 + Math.cos(elapsed * 0.15) * 0.7;

      // Volumetric FBM nebulae
      for (const n of nebulaUniformsList) {
        n.uTime.value = elapsed;
        if (n.isBlast) {
          const bt = smoothstep(TIMELINE.bangStart - 0.15, TIMELINE.bangStart + 1.2, elapsed);
          const bOut = 1 - smoothstep(11.4, 15.6, elapsed);
          n.uOpacity.value = bt * bOut * 0.92;
        } else {
          n.uOpacity.value =
            n.baseOp *
            smoothstep(1.2, 3.8, elapsed) *
            (1 - smoothstep(14.5, 19.6, elapsed) * 0.7);
        }
      }
      for (const nm of nebulaMeshes) {
        nm.quaternion.copy(camera.quaternion);
      }

      // Scene 3 Big Bang plasma explosion & shockwaves
      const charge =
        smoothstep(TIMELINE.chargeStart, TIMELINE.bangStart, elapsed) *
        (1 - smoothstep(TIMELINE.bangStart, TIMELINE.bangStart + 0.4, elapsed));
      const bangProg = clamp01(
        (elapsed - TIMELINE.bangStart) / (TIMELINE.bangEnd - TIMELINE.bangStart)
      );
      const bangActive = elapsed >= TIMELINE.chargeStart && elapsed <= TIMELINE.bangEnd + 0.8;
      bangGroup.visible = bangActive;

      if (bangActive) {
        const coreScale =
          elapsed < TIMELINE.bangStart
            ? 2.2 - charge * 1.85
            : 0.35 + easeOutCubic(bangProg) * 18.5;
        bangCore.scale.setScalar(Math.max(0.25, coreScale));
        bangCoreUniforms.uTime.value = elapsed;
        bangCoreUniforms.uProgress.value = bangProg;
        bangCoreUniforms.uOpacity.value =
          elapsed < TIMELINE.bangStart
            ? charge * 0.95
            : (1 - smoothstep(0.32, 0.98, bangProg)) * 0.98;

        for (let i = 0; i < shockMeshes.length; i++) {
          const delay = i * 0.08;
          const sp = clamp01((bangProg - delay) / (1 - delay));
          shockMeshes[i].scale.setScalar(0.5 + easeOutCubic(sp) * (24 + i * 5));
          shockUniformsList[i].uTime.value = elapsed;
          shockUniformsList[i].uOpacity.value =
            sp > 0 ? Math.sin(clamp01(sp * 1.15) * Math.PI) * 0.92 : 0;
        }

        expUniforms.uTime.value = elapsed;
        expUniforms.uProgress.value = bangProg;
        expUniforms.uOpacity.value = elapsed >= TIMELINE.bangStart ? 1.0 : 0.0;
      }

      // Brief tasteful golden-white HDR flash at ignition peak
      const nextFlash =
        elapsed >= TIMELINE.bangStart - 0.1 && elapsed <= TIMELINE.bangStart + 1.05
          ? Math.exp(-Math.pow((elapsed - TIMELINE.bangStart) / 0.24, 2)) * 0.72
          : 0;
      if (Math.abs(nextFlash - lastFlash) > 0.025) {
        lastFlash = nextFlash;
        setFlashOpacity(nextFlash);
      }

      // Adaptive bloom boost right during the cosmic explosion & heartbeat
      const beat = computeHeartbeat(elapsed);
      if (bloomPass) {
        bloomPass.strength = 0.62 + nextFlash * 0.95 + beat * 0.28;
      }

      // Scene 4 & 5 Dual Rose-Pink & Molten-Gold Streams -> Enormous 3D Heart
      const streamAppear = smoothstep(
        TIMELINE.streamStart,
        TIMELINE.streamStart + 2.1,
        elapsed
      );
      const converge = easeInOutCubic(
        clamp01(
          (elapsed - TIMELINE.convergeStart) /
            (TIMELINE.convergeEnd - TIMELINE.convergeStart)
        )
      );
      const burst = easeInOutCubic(
        clamp01(
          (elapsed - TIMELINE.burstStart) /
            (TIMELINE.burstEnd - TIMELINE.burstStart)
        )
      );

      heartUniforms.uTime.value = elapsed;
      heartUniforms.uStreamAppear.value = streamAppear;
      heartUniforms.uConverge.value = converge;
      heartUniforms.uBeat.value = beat;
      heartUniforms.uBurst.value = burst;

      // Gentle alive 3D parallax sway on the assembled heart
      heartPoints.rotation.y =
        Math.sin((elapsed - TIMELINE.convergeStart) * 0.42) * 0.14 * converge +
        smoothPX * 0.12 * converge;
      heartPoints.rotation.x = smoothPY * 0.07 * converge;

      // Scene 5 curved 3D velvety rose petals tumbling past the lens
      if (burst > 0.01) {
        const dtBurst = Math.max(0, elapsed - TIMELINE.burstStart);
        const fadeIn = Math.min(1, burst * 2.5);
        const fadeOut = 1 - smoothstep(19.65, TIMELINE.total, elapsed);
        petalMat.opacity = fadeIn * fadeOut * 0.96;

        for (let i = 0; i < petalCount; i++) {
          const p = petalData[i];
          const px =
            p.sx + p.vx * dtBurst * 2.4 + Math.sin(dtBurst * 1.4 + p.sway) * 0.4;
          const py =
            p.sy + p.vy * dtBurst * 2.0 - dtBurst * dtBurst * 0.14;
          const pz = p.sz + p.vz * dtBurst * 2.2;
          _dummy.position.set(px, py, pz);
          _dummy.rotation.set(
            p.rx + p.vrx * dtBurst,
            p.ry + p.vry * dtBurst,
            p.rz + p.vrz * dtBurst
          );
          _dummy.scale.setScalar(p.scale * (0.45 + 0.72 * fadeIn));
          _dummy.updateMatrix();
          petalMesh.setMatrixAt(i, _dummy.matrix);
        }
        petalMesh.instanceMatrix.needsUpdate = true;
      }

      // Typography phases (Scene 5)
      const nextPhase: TextPhase =
        elapsed >= TIMELINE.titleStart
          ? 'title'
          : elapsed >= TIMELINE.quoteStart
            ? 'quote'
            : 'none';
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase;
        setTextPhase(nextPhase);
      }

      if (!fadeTriggered && elapsed >= TIMELINE.bgFadeStart) {
        fadeTriggered = true;
        finishIntro();
      }

      if (composer) composer.render();
      else renderer.render(scene, camera);

      if (elapsed < TIMELINE.total) {
        if (isSoftwareGl) afterDraw(tick);
        else frameId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
      }
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
      composer?.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [prefersReducedMotion, useFallback2D, finishIntro]);

  if (exited) return null;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={
        language === 'ne'
          ? 'सुशील र सञ्जु — ब्रह्माण्ड प्रेम यात्रा'
          : 'Sushil & Sanju — Cosmic Love Story Intro'
      }
      initial={{ opacity: 1 }}
      animate={{ opacity: fadingOut ? 0 : 1 }}
      transition={{ duration: 0.68, ease: CINEMA_EASE }}
      className="fixed inset-0 z-[100] overflow-hidden bg-[#000000] select-none"
    >
      {/* Pure 3D WebGL viewport container (no React re-render churn, zero backdrop-filter) */}
      {!prefersReducedMotion && !useFallback2D && (
        <div
          ref={mountRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}

      {/* Canvas 2D fallback when WebGL is unavailable */}
      {!prefersReducedMotion && useFallback2D && (
        <FallbackCosmicJourneyCanvas
          active={!exited}
          onProgress={handleFallbackProgress}
        />
      )}

      {/* Reduced-motion dignified static cosmic emblem */}
      {prefersReducedMotion && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_center,rgba(255,96,158,0.22)_0%,rgba(244,200,112,0.08)_38%,#000000_74%)]">
          <Heart className="h-24 w-24 text-[#ff6fa8]" strokeWidth={1.2} />
        </div>
      )}

      {/* Tasteful cinema flash right at the Big Bang ignition peak */}
      {flashOpacity > 0.01 && (
        <div
          aria-hidden="true"
          style={{ opacity: flashOpacity }}
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,#fff7e8_0%,rgba(255,168,94,0.68)_34%,rgba(196,68,148,0.22)_66%,transparent_100%)] transition-opacity duration-150"
        />
      )}

      {/* Cinematic lens vignette (pure radial rgba, zero backdrop-filter) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_44%,rgba(0,0,0,0.48)_78%,rgba(0,0,0,0.88)_100%)]"
      />

      {/* Minimal Top-Right Skip Intro control */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-end p-5 sm:p-8">
        <button
          type="button"
          onClick={finishIntro}
          className="pointer-events-auto inline-flex min-h-[38px] items-center gap-1.5 border border-[#f4d592]/35 bg-[#050406]/70 px-4 text-[11px] font-medium uppercase tracking-[0.22em] text-[#f8efe0] transition-colors hover:border-[#ff7eb3] hover:bg-[#1a0912]/90"
        >
          <span>{language === 'ne' ? 'छोड्नुहोस्' : 'Skip Intro'}</span>
          <X className="h-3.5 w-3.5 text-[#f4d592]" aria-hidden="true" />
        </button>
      </div>

      {/* Scene 5 Hollywood Editorial Typography */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-end px-6 pb-[13vh] text-center sm:pb-[14vh]">
        <AnimatePresence mode="wait">
          {textPhase === 'quote' && (
            <motion.div
              key="cosmic-quote"
              initial={{ opacity: 0, y: 18, letterSpacing: '0.16em' }}
              animate={{ opacity: 1, y: 0, letterSpacing: '0.06em' }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.95, ease: CINEMA_EASE }}
              className="flex flex-col items-center gap-2.5"
            >
              <p className="font-serif text-[clamp(1.25rem,3.4vw,2.35rem)] font-light italic tracking-[0.06em] text-[#f9e7d6] drop-shadow-[0_4px_26px_rgba(0,0,0,0.92)]">
                {language === 'ne'
                  ? 'अर्बौं आकाशगङ्गाहरूमध्ये...'
                  : 'Out of Billions of Galaxies...'}
              </p>
              <p className="font-serif text-[clamp(1.15rem,2.9vw,2rem)] font-medium tracking-[0.08em] text-[#ffb6d4] drop-shadow-[0_4px_24px_rgba(255,68,142,0.55)]">
                {language === 'ne'
                  ? 'दुई मुटुले एकअर्कालाई भेटे।'
                  : 'Two Hearts Found Each Other.'}
              </p>
            </motion.div>
          )}

          {textPhase === 'title' && (
            <motion.div
              key="cosmic-title"
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 1.05, ease: CINEMA_EASE }}
              className="flex flex-col items-center gap-2.5"
            >
              <h1 className="font-serif text-[clamp(2rem,5.4vw,4rem)] font-normal uppercase tracking-[0.26em] text-[#fff6ec] drop-shadow-[0_6px_32px_rgba(255,190,118,0.45)]">
                SUSHIL &amp; SANJU
              </h1>
              <p className="text-[clamp(0.85rem,1.8vw,1.1rem)] font-medium uppercase tracking-[0.34em] text-[#ffb8d6] drop-shadow-[0_2px_18px_rgba(0,0,0,0.9)]">
                {language === 'ne'
                  ? 'दुई मुटु, एउटै यात्रा'
                  : 'Two Hearts, One Journey'}
              </p>
              <p className="mt-1 text-[clamp(0.75rem,1.4vw,0.92rem)] font-light tracking-[0.42em] text-[#f4d592]/92 drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)]">
                2025 — 2027
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
