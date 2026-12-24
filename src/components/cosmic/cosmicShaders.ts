/**
 * Custom GLSL shaders for the 5-scene Hollywood-grade 3D cosmic intro.
 * NOTE: Never declare an attribute named `color` inside ShaderMaterial to avoid
 * colliding with Three.js built-ins; we use `aColor` consistently.
 */

export const NOISE_GLSL = /* glsl */ `
  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(
        mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
        mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x),
        f.y
      ),
      mix(
        mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
        mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    mat3 rot = mat3(
      0.80,  0.60,  0.00,
     -0.60,  0.80,  0.00,
      0.00,  0.00,  1.00
    );
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p = rot * p * 2.04 + vec3(1.7, 9.2, 4.1);
      a *= 0.5;
    }
    return v;
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm2(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise2(p);
      p = rot * p * 2.02 + vec2(3.1, 7.4);
      a *= 0.5;
    }
    return v;
  }
`;

/* ---- 1. Origin Singularity Seed Light (Scene 1 opening flare at bottom center) ---- */
export const SEED_LIGHT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SEED_LIGHT_FRAG = /* glsl */ `
  uniform float uIntensity;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - 0.5;
    float d = length(p);
    float core = exp(-d * d * 240.0) * 2.6;
    float halo = exp(-d * d * 24.0) * 0.9;
    float wide = exp(-d * 4.5) * 0.35;
    // Delicate Hollywood anamorphic horizontal streak
    float streakH = exp(-abs(p.y) * 58.0) * exp(-abs(p.x) * 4.2) * 1.15;
    float streakV = exp(-abs(p.x) * 72.0) * exp(-abs(p.y) * 14.0) * 0.38;
    float flicker = 0.92 + 0.08 * sin(uTime * 11.0);

    vec3 colCore = vec3(1.0, 0.98, 0.95);
    vec3 colHalo = vec3(0.55, 0.78, 1.0);
    vec3 colStreak = vec3(0.85, 0.72, 1.0);
    vec3 colGold = vec3(1.0, 0.82, 0.52);

    vec3 col = colCore * core
      + mix(colHalo, colGold, 0.35) * halo
      + vec3(0.32, 0.48, 0.86) * wide
      + colStreak * streakH
      + colCore * streakV;

    float alpha = clamp((core + halo + wide + streakH + streakV) * uIntensity * flicker, 0.0, 1.0);
    gl_FragColor = vec4(col * uIntensity * flicker, alpha);
  }
`;

/* ---- 2. Deep-Space Multi-Spectral Starfield + Cosmic Dust ---- */
export const STARFIELD_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uOpacity;
  uniform float uWarp;

  attribute vec3 aColor;
  attribute float aSize;
  attribute float aSeed;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    // Gentle drift so even paused frames feel alive
    pos.x += sin(uTime * 0.07 + aSeed * 31.0) * 0.35;
    pos.y += cos(uTime * 0.06 + aSeed * 27.0) * 0.25;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float dist = max(1.0, -mvPos.z);
    float twinkle = 0.72 + 0.28 * sin(uTime * (1.2 + aSeed * 3.8) + aSeed * 62.0);
    float baseSize = aSize * uPixelRatio * (185.0 / dist);
    gl_PointSize = clamp(baseSize * (0.85 + 0.3 * twinkle + uWarp * 0.45), 1.0, 26.0);

    float nearFade = smoothstep(0.6, 4.0, dist);
    float farFade = 1.0 - smoothstep(130.0, 210.0, dist);
    vColor = aColor * (0.9 + 0.35 * twinkle);
    vAlpha = uOpacity * twinkle * nearFade * farFade;
  }
`;

export const STARFIELD_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    float core = exp(-d * d * 26.0);
    float halo = pow(max(0.0, 1.0 - d * 2.0), 2.4) * 0.55;
    // Tiny cross-diffraction glint on the brightest stars
    float glint = (exp(-abs(uv.x) * 32.0) * exp(-abs(uv.y) * 9.0) +
                   exp(-abs(uv.y) * 32.0) * exp(-abs(uv.x) * 9.0)) * 0.16 * vAlpha;

    vec3 col = mix(vColor, vec3(1.0, 0.99, 1.0), core * 0.72);
    float a = clamp((core + halo + glint) * vAlpha, 0.0, 1.0);
    gl_FragColor = vec4(col * a * 1.4, a);
  }
`;

/* ---- 3. Photorealistic Shaded Planet Surface (Terminator + Specular + Night Glow + Rim) ---- */
export const PLANET_SURFACE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const PLANET_SURFACE_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform sampler2D uNightMap;
  uniform float uHasNightMap;
  uniform vec3 uSunDir;
  uniform vec3 uRimColor;
  uniform vec3 uRimColorWarm;
  uniform float uSpecularStrength;
  uniform float uOpacity;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);

    float ndl = dot(N, L);
    float day = smoothstep(-0.18, 0.28, ndl);
    float diffuse = max(ndl, 0.0);

    vec3 albedo = texture2D(uMap, vUv).rgb;

    // Warm sunset scattering right across the terminator line
    float terminator = exp(-pow((ndl - 0.04) * 5.2, 2.0));
    vec3 dayLit = albedo * (diffuse * 1.25 + 0.045) + uRimColorWarm * terminator * 0.22;

    // Specular highlight (for oceanic / icy exoplanets)
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 38.0) * uSpecularStrength * smoothstep(0.0, 0.35, ndl);
    dayLit += vec3(1.0, 0.94, 0.88) * spec;

    // Subtle deep-blue/gold night side lights
    vec3 nightCol = albedo * 0.025;
    if (uHasNightMap > 0.5) {
      vec3 lights = texture2D(uNightMap, vUv).rgb;
      float nightMask = 1.0 - smoothstep(-0.22, 0.14, ndl);
      float pulse = 0.94 + 0.06 * sin(uTime * 1.8 + vUv.x * 20.0);
      nightCol += lights * nightMask * 1.35 * pulse;
    }

    // Grazing Fresnel atmospheric scattering baked onto surface limb
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
    float sunLimb = smoothstep(-0.35, 0.75, ndl);
    vec3 rimCol = mix(uRimColor, uRimColorWarm, terminator * 0.6);
    vec3 finalCol = dayLit * day + nightCol * (1.0 - day * 0.92) + rimCol * fresnel * (0.28 + 0.95 * sunLimb);

    gl_FragColor = vec4(finalCol, uOpacity);
  }
`;

/* ---- 4. Outer Atmospheric Scattering Halo (BackSide Rayleigh/Mie glow) ---- */
export const ATMOSPHERE_VERT = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const ATMOSPHERE_FRAG = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uSunDir;
  uniform float uIntensity;
  uniform float uOpacity;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);

    // On BackSide, outer silhouette peaks cleanly near dot(N, V) == 0 and fades behind planet
    float rim = pow(clamp(0.96 + dot(N, V) * 1.25, 0.0, 1.0), 3.6);
    float sunMask = smoothstep(-0.55, 0.65, dot(N, L));
    vec3 col = mix(uColorB, uColorA, sunMask);
    float alpha = rim * (0.24 + 0.92 * sunMask) * uIntensity * uOpacity;
    gl_FragColor = vec4(col * alpha * 1.45, alpha);
  }
`;

/* ---- 5. Translucent Planetary Rings with Real Planet Shadow Eclipse ---- */
export const RING_VERT = /* glsl */ `
  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  void main() {
    vLocalPos = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const RING_FRAG = /* glsl */ `
  uniform vec3 uPlanetCenter;
  uniform float uPlanetRadius;
  uniform float uInnerR;
  uniform float uOuterR;
  uniform vec3 uSunDir;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;

  varying vec3 vLocalPos;
  varying vec3 vWorldPos;

  void main() {
    float r = length(vLocalPos.xy);
    float t = clamp((r - uInnerR) / max(0.001, uOuterR - uInnerR), 0.0, 1.0);

    // Multi-frequency Cassini-like ringlets
    float band1 = 0.55 + 0.45 * sin(t * 92.0);
    float band2 = 0.65 + 0.35 * sin(t * 36.0 + 1.4);
    float band3 = 0.78 + 0.22 * sin(t * 170.0);
    float cassiniGap = smoothstep(0.032, 0.075, abs(t - 0.62));
    float enckeGap = smoothstep(0.012, 0.035, abs(t - 0.86));
    float edgeFade = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.9, t);

    // Ray-sphere shadow eclipse cast by the planet onto the rings
    vec3 toRing = vWorldPos - uPlanetCenter;
    vec3 L = normalize(uSunDir);
    float proj = dot(toRing, L);
    float shadow = 1.0;
    if (proj < 0.0) {
      vec3 perp = toRing - L * proj;
      float d = length(perp);
      shadow = smoothstep(uPlanetRadius * 0.92, uPlanetRadius * 1.1, d);
    }

    vec3 col = mix(uColorA, uColorB, sin(t * 12.0) * 0.5 + 0.5);
    col *= (0.28 + 0.98 * shadow) * (0.65 + 0.35 * band2);

    float density = band1 * band2 * band3 * cassiniGap * enckeGap * edgeFade;
    float alpha = density * uOpacity * (0.25 + 0.75 * shadow);
    gl_FragColor = vec4(col, alpha);
  }
`;

/* ---- 6. Massive Rotating Spiral Galaxy Particle System ---- */
export const GALAXY_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uOpacity;
  uniform float uSpinSpeed;

  attribute vec3 aColor;
  attribute float aSize;
  attribute float aSeed;
  attribute float aRadius;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float ang = uTime * uSpinSpeed * (0.35 + 1.1 / (1.0 + aRadius * 0.38));
    float ca = cos(ang);
    float sa = sin(ang);
    vec3 pos = vec3(
      position.x * ca - position.z * sa,
      position.y,
      position.x * sa + position.z * ca
    );

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float dist = max(1.0, -mvPos.z);
    float twinkle = 0.8 + 0.2 * sin(uTime * (1.5 + aSeed * 2.5) + aSeed * 44.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (190.0 / dist), 1.0, 38.0);

    vColor = aColor * twinkle;
    vAlpha = uOpacity * (0.72 + 0.28 * twinkle);
  }
`;

export const GALAXY_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float glow = exp(-d * d * 12.0);
    float soft = pow(max(0.0, 1.0 - d * 2.0), 1.9);
    float a = (glow * 0.65 + soft * 0.35) * vAlpha;
    gl_FragColor = vec4(vColor * a * 1.25, a);
  }
`;

/* ---- 7. Volumetric FBM Swirling Nebula Clouds (Blue, Purple, Pink, Orange, Gold) ---- */
export const NEBULA_CLOUD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const NEBULA_CLOUD_FRAG = /* glsl */ `
  ${NOISE_GLSL}
  uniform float uTime;
  uniform float uOpacity;
  uniform float uSeed;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;

  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float radialMask = smoothstep(1.0, 0.12, r);
    if (radialMask <= 0.002) discard;

    // Gentle internal swirl using domain warping (Hollywood nebula filament look)
    float angle = atan(p.y, p.x) + r * 0.85 - uTime * 0.04;
    vec2 q = vec2(cos(angle), sin(angle)) * r * 1.85 + vec2(uSeed * 5.3, uSeed * 2.7);
    vec2 warp = vec2(
      fbm2(q + vec2(uTime * 0.025, 0.0)),
      fbm2(q + vec2(4.2, -uTime * 0.02))
    );
    float n1 = fbm2(q + warp * 1.15);
    float n2 = fbm2(q * 2.1 - warp * 0.85 + uTime * 0.02);

    float density = smoothstep(0.24, 0.88, n1 * 0.72 + n2 * 0.42) * radialMask;
    vec3 col = mix(uColorA, uColorB, smoothstep(0.18, 0.72, n1));
    col = mix(col, uColorC, smoothstep(0.54, 0.96, n2) * 0.85);
    col *= (0.75 + 0.95 * pow(density, 1.3));

    float alpha = clamp(density * uOpacity * 0.82, 0.0, 1.0);
    gl_FragColor = vec4(col * alpha * 1.25, alpha);
  }
`;

/* ---- 8. Big Bang Inspired Plasma Explosion Core & Fire Tendrils ---- */
export const BIG_BANG_CORE_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;
  void main() {
    vLocalPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const BIG_BANG_CORE_FRAG = /* glsl */ `
  ${NOISE_GLSL}
  uniform float uTime;
  uniform float uProgress;
  uniform float uOpacity;

  varying vec3 vNormal;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;

  void main() {
    vec3 p = normalize(vLocalPos);
    float n1 = fbm3(p * 3.1 + vec3(uTime * 0.45, -uTime * 0.25, uTime * 0.3));
    float n2 = fbm3(p * 6.4 - vec3(uTime * 0.65, uTime * 0.35, -uTime * 0.4) + n1 * 1.4);

    float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float coreHot = pow(ndv, 1.4);
    float rimFire = pow(1.0 - ndv, 1.7);

    // Palette evolution: blinding blue-white -> molten gold -> fiery orange -> cosmic rose/violet
    vec3 cWhite = vec3(1.0, 0.98, 0.95);
    vec3 cGold = vec3(1.0, 0.78, 0.32);
    vec3 cOrange = vec3(1.0, 0.36, 0.12);
    vec3 cRose = vec3(0.95, 0.24, 0.58);
    vec3 cViolet = vec3(0.45, 0.24, 0.92);

    float filament = smoothstep(0.28, 0.92, n1 * 0.55 + n2 * 0.58);
    vec3 col = mix(cViolet, cRose, smoothstep(0.0, 0.45, filament));
    col = mix(col, cOrange, smoothstep(0.32, 0.72, filament));
    col = mix(col, cGold, smoothstep(0.55, 0.9, filament + coreHot * 0.35));
    col = mix(col, cWhite, clamp(coreHot * (1.1 - uProgress * 0.72) + pow(filament, 3.0) * 0.45, 0.0, 1.0));

    float edgeAlpha = (filament * 0.85 + coreHot * 0.55 + rimFire * 0.65) * uOpacity;
    gl_FragColor = vec4(col * (1.15 + rimFire * 0.85) * edgeAlpha, clamp(edgeAlpha, 0.0, 1.0));
  }
`;

/* ---- 9. Relativistic Expanding Shockwave Ring ---- */
export const SHOCKWAVE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SHOCKWAVE_FRAG = /* glsl */ `
  ${NOISE_GLSL}
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorInner;
  uniform vec3 uColorOuter;

  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float ang = atan(p.y, p.x);

    float turb = fbm2(vec2(ang * 3.0, r * 6.0 - uTime * 1.4)) * 0.14;
    float ring = exp(-pow((r - 0.72 + turb * 0.55) / 0.11, 2.0));
    float outerWisp = exp(-pow((r - 0.84 + turb) / 0.14, 2.0)) * 0.5;
    float innerFlare = exp(-pow((r - 0.58) / 0.09, 2.0)) * 0.38;

    vec3 col = mix(uColorInner, uColorOuter, smoothstep(0.55, 0.9, r));
    col = mix(col, vec3(1.0, 0.96, 0.9), ring * 0.55);

    float alpha = clamp((ring + outerWisp + innerFlare) * uOpacity, 0.0, 1.0);
    gl_FragColor = vec4(col * alpha * 1.5, alpha);
  }
`;

/* ---- 10. Big Bang Outward Plasma & Ember Particle Burst ---- */
export const EXPLOSION_PARTICLES_VERT = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uOpacity;

  attribute vec3 aDir;
  attribute vec3 aColor;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aSeed;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Non-linear ballistic expansion with subtle swirl turbulence
    float expT = 1.0 - pow(1.0 - clamp(uProgress, 0.0, 1.0), 2.35);
    float dist = expT * aSpeed * 28.0;

    float swirl = expT * (0.45 + aSeed * 1.2);
    float cs = cos(swirl);
    float sn = sin(swirl);
    vec3 dir = vec3(
      aDir.x * cs - aDir.z * sn,
      aDir.y + sin(uTime * 1.4 + aSeed * 25.0) * 0.12 * expT,
      aDir.x * sn + aDir.z * cs
    );
    vec3 pos = dir * dist;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float zDist = max(1.0, -mvPos.z);
    float flare = 0.75 + 0.35 * sin(uTime * 4.5 + aSeed * 50.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (190.0 / zDist) * flare, 1.0, 42.0);

    // Hot white-gold flash shifting toward fiery orange / magenta / violet
    vec3 hotFlash = vec3(1.0, 0.96, 0.88);
    vColor = mix(hotFlash, aColor, smoothstep(0.02, 0.42, uProgress));
    float fade = smoothstep(0.0, 0.06, uProgress) * (1.0 - smoothstep(0.62, 1.0, uProgress));
    vAlpha = uOpacity * fade * flare;
  }
`;

export const EXPLOSION_PARTICLES_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;
    float core = exp(-d * d * 18.0);
    float halo = pow(max(0.0, 1.0 - d * 2.0), 2.1) * 0.6;
    float a = (core + halo) * vAlpha;
    gl_FragColor = vec4(mix(vColor, vec3(1.0, 0.98, 0.94), core * 0.55) * a * 1.35, clamp(a, 0.0, 1.0));
  }
`;

/* ---- 11. Dual Rose-Pink & Molten-Gold Streams -> Enormous 3D Volumetric Heart ---- */
export const DUAL_HEART_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uStreamAppear;
  uniform float uConverge;
  uniform float uBeat;
  uniform float uBurst;
  uniform float uPixelRatio;

  attribute vec3 aTarget;
  attribute vec3 aBurst;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aSeed;
  attribute float aStream; // -1.0 = Rose-Pink Left Stream, +1.0 = Molten-Gold Right Stream, 0.0 = Stardust Aura

  varying vec3 vColor;
  varying float vAlpha;
  varying float vIsAura;

  void main() {
    float isAura = step(abs(aStream), 0.1);
    float side = aStream; // -1 or +1

    vec3 pos;
    float localAppear;

    if (isAura > 0.5) {
      // Orbiting golden/rose stardust surrounding the formed heart
      float ang = uTime * (0.18 + aSeed * 0.2) + aSeed * 6.28318;
      float ca = cos(ang);
      float sa = sin(ang);
      vec3 base = aTarget;
      pos = vec3(
        base.x * ca - base.z * sa * 0.65,
        base.y + sin(uTime * 0.6 + aSeed * 18.0) * 0.3,
        base.x * sa * 0.65 + base.z * ca
      );
      localAppear = smoothstep(0.15, 0.95, uConverge);
    } else {
      // Two breathtaking helical cosmic ribbons spiraling in from opposite flanks
      float delay = aSeed * 0.32;
      localAppear = smoothstep(delay, delay + 0.45, uStreamAppear);
      float cf = smoothstep(aSeed * 0.28, aSeed * 0.28 + 0.72, uConverge);
      float easeCf = cf * cf * (3.0 - 2.0 * cf);

      // Sweeping figure-8 / helical stream trajectory while flying in
      float remain = 1.0 - easeCf;
      float helixAng = remain * (5.2 + aSeed * 2.8) * side;
      float ch = cos(helixAng);
      float sh = sin(helixAng);
      float ribbonWidth = (0.35 + aSeed * 0.95) * remain;
      vec3 streamBase = vec3(
        position.x * 0.85 + side * sin(remain * 3.14159) * 3.2,
        position.y + sin(easeCf * 6.28318 + aSeed * 12.0) * 1.45 * remain,
        position.z
      );
      vec3 ribbonPos = vec3(
        streamBase.x * ch - streamBase.z * sh * 0.42,
        streamBase.y + sin(helixAng * 1.3) * ribbonWidth * 0.7,
        streamBase.x * sh * 0.42 + streamBase.z * ch + cos(helixAng * 1.3) * ribbonWidth
      );

      pos = mix(ribbonPos, aTarget, easeCf);

      // Subtle living shimmer once converged
      float jitter = 0.025 + 0.03 * aSeed;
      pos.x += sin(uTime * (0.85 + aSeed * 0.9) + aSeed * 31.0) * jitter * easeCf;
      pos.y += cos(uTime * (0.72 + aSeed * 0.85) + aSeed * 23.0) * jitter * easeCf;
      pos.z += sin(uTime * (0.65 + aSeed * 0.75) + aSeed * 17.0) * jitter * easeCf;

      // Realistic double-beat heartbeat expansion
      float pulse = 1.0 + uBeat * (0.075 + 0.03 * (1.0 - aSeed));
      pos.xy *= pulse;
      pos.z *= 1.0 + uBeat * 0.14;
    }

    // Transform outward during Scene 5 petal explosion
    if (uBurst > 0.001) {
      float b = pow(uBurst, 0.92);
      pos += aBurst * (b * (isAura > 0.5 ? 4.5 : 6.2));
      pos.y += sin(uBurst * 3.14159 + aSeed * 6.28) * 0.35 * uBurst;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depth = max(1.0, -mvPos.z);
    float twinkle = 0.68 + 0.32 * sin(uTime * (2.1 + aSeed * 3.4) + aSeed * 57.0);
    float beatBoost = 1.0 + uBeat * (isAura > 0.5 ? 0.2 : 0.48);

    float ptSize = aSize * uPixelRatio * (18.5 / depth) * beatBoost * (0.88 + 0.28 * twinkle);
    gl_PointSize = clamp(ptSize, 1.2, isAura > 0.5 ? 46.0 : 34.0);

    vec3 glowTint = side > 0.0 ? vec3(1.0, 0.92, 0.74) : vec3(1.0, 0.88, 0.94);
    vColor = mix(aColor, glowTint, uBeat * 0.42);
    float fadeOut = 1.0 - smoothstep(0.12, 0.92, uBurst);
    float nearFade = smoothstep(0.7, 2.2, depth);
    vAlpha = (isAura > 0.5 ? 0.52 : 0.92) * localAppear * twinkle * fadeOut * nearFade;
    vIsAura = isAura;
  }
`;

export const DUAL_HEART_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vIsAura;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    if (vIsAura > 0.5) {
      float disc = smoothstep(0.5, 0.1, d);
      float ring = smoothstep(0.24, 0.44, d) * smoothstep(0.5, 0.44, d) * 0.45;
      float a = (disc * 0.38 + ring) * vAlpha;
      gl_FragColor = vec4(vColor * a * 1.2, a);
    } else {
      float core = exp(-d * d * 24.0);
      float halo = pow(max(0.0, 1.0 - d * 2.0), 2.0) * 0.55;
      vec3 col = mix(vColor, vec3(1.0, 0.97, 0.94), core * 0.68);
      float a = clamp((core + halo) * vAlpha, 0.0, 1.0);
      gl_FragColor = vec4(col * a * 1.38, a);
    }
  }
`;
