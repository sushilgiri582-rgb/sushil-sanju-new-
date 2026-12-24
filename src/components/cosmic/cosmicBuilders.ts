import * as THREE from 'three';

/** Classic smooth parametric heart contour scaled to a monumental 3D silhouette */
export function sampleHeart2D(t: number, scale = 0.145): { x: number; y: number } {
  const s = Math.sin(t);
  const x = 16 * s * s * s;
  const y =
    13 * Math.cos(t) -
    5 * Math.cos(2 * t) -
    2 * Math.cos(3 * t) -
    Math.cos(4 * t);
  return { x: x * scale, y: (y + 2.15) * scale };
}

/** Massive multi-depth deep-space starfield & cosmic dust specks */
export function buildStarfieldGeometry(count: number): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);

  const cBlue = new THREE.Color('#a4cbff');
  const cWhite = new THREE.Color('#f7f6ff');
  const cGold = new THREE.Color('#ffdca2');
  const cRose = new THREE.Color('#ffacc8');
  const cViolet = new THREE.Color('#c8b0ff');
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    // Cylindrical + spherical blend so stars fill the entire spiral flight corridor
    const isNearCorridor = i < count * 0.45;
    const angle = Math.random() * Math.PI * 2;
    if (isNearCorridor) {
      const r = 4.5 + Math.pow(Math.random(), 0.7) * 46;
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = -32 + Math.random() * 88;
      positions[i * 3 + 2] = -140 + Math.random() * 210;
    } else {
      const r = 38 + Math.random() * 115;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(angle);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = -40 + r * Math.sin(phi) * Math.sin(angle);
    }

    const p = Math.random();
    if (p < 0.34) tmp.copy(cBlue).lerp(cWhite, Math.random() * 0.6);
    else if (p < 0.62) tmp.copy(cWhite);
    else if (p < 0.8) tmp.copy(cGold).lerp(cWhite, Math.random() * 0.35);
    else if (p < 0.92) tmp.copy(cViolet);
    else tmp.copy(cRose);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;

    // Power-law star magnitude distribution (many crisp pinpoints, few bright hero stars)
    const mag = Math.pow(Math.random(), 4.2);
    sizes[i] = 0.7 + mag * 4.8;
    seeds[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  return geo;
}

/** Realistic logarithmic spiral galaxy with luminous bulge, bar, arms, and star-forming knots */
export function buildSpiralGalaxyGeometry(
  count: number,
  radius: number,
  arms: number,
  spinTightness: number,
  palette: {
    core: string;
    inner: string;
    outer: string;
    knot: string;
  }
): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  const radii = new Float32Array(count);

  const cCore = new THREE.Color(palette.core);
  const cInner = new THREE.Color(palette.inner);
  const cOuter = new THREE.Color(palette.outer);
  const cKnot = new THREE.Color(palette.knot);
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const isBulge = i < count * 0.22;
    let x: number;
    let y: number;
    let z: number;
    let normR: number;

    if (isBulge) {
      // Dense luminous central galactic bulge
      const r = Math.pow(Math.random(), 2.2) * radius * 0.28;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      x = r * Math.sin(phi) * Math.cos(theta) * 1.18;
      y = r * Math.cos(phi) * 0.42;
      z = r * Math.sin(phi) * Math.sin(theta);
      normR = r / radius;
      tmp.copy(cCore).lerp(cInner, Math.min(1, normR * 3.2));
      sizes[i] = 1.6 + Math.random() * 2.8;
    } else {
      const r = Math.pow(Math.random(), 1.35) * radius;
      normR = r / radius;
      const armIdx = i % arms;
      const baseAngle = (armIdx / arms) * Math.PI * 2;
      const spiralTwist = Math.log(1 + r * 0.85) * spinTightness * 2.4;

      // Natural arm width broadening with radius
      const spread = (Math.random() - 0.5) * (0.36 + normR * 0.85);
      const scatter =
        Math.pow(Math.random(), 2.4) * (Math.random() < 0.5 ? -1 : 1) * radius * 0.14;
      const angle = baseAngle + spiralTwist + spread;

      x = Math.cos(angle) * r + Math.cos(angle + Math.PI / 2) * scatter;
      z = Math.sin(angle) * r + Math.sin(angle + Math.PI / 2) * scatter;
      y = (Math.random() - 0.5) * (0.12 + (1 - normR) * 0.45) * (radius * 0.16);

      if (Math.random() < 0.14 && normR > 0.22 && normR < 0.85) {
        // Pink/magenta H-II star-forming nebula knots inside spiral arms
        tmp.copy(cKnot).lerp(cCore, Math.random() * 0.25);
        sizes[i] = 2.4 + Math.random() * 3.8;
      } else {
        tmp.copy(cInner).lerp(cOuter, Math.pow(normR, 0.78));
        sizes[i] = 0.85 + Math.pow(Math.random(), 2.2) * 2.9;
      }
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;

    seeds[i] = Math.random();
    radii[i] = normR * radius;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
  return geo;
}

/** Thousands of radial plasma, ember, fire, and cosmic nebula sparks for Scene 3 explosion */
export function buildExplosionParticlesGeometry(
  count: number
): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  const dirs = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);

  const cGold = new THREE.Color('#ffd36e');
  const cOrange = new THREE.Color('#ff6a28');
  const cRose = new THREE.Color('#ff428e');
  const cBlue = new THREE.Color('#4fa8ff');
  const cViolet = new THREE.Color('#9e58ff');
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    // Equatorial concentration gives realistic relativistic jet/disc drama
    const theta = Math.random() * Math.PI * 2;
    const u = Math.random() * 2 - 1;
    const equatorialBias = Math.random() < 0.42 ? u * 0.28 : u;
    const sinPhi = Math.sqrt(Math.max(0, 1 - equatorialBias * equatorialBias));

    const dx = sinPhi * Math.cos(theta);
    const dy = equatorialBias;
    const dz = sinPhi * Math.sin(theta);

    positions[i * 3] = 0;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = 0;

    dirs[i * 3] = dx;
    dirs[i * 3 + 1] = dy;
    dirs[i * 3 + 2] = dz;

    const p = Math.random();
    if (p < 0.24) tmp.copy(cGold).lerp(cOrange, Math.random() * 0.5);
    else if (p < 0.46) tmp.copy(cOrange).lerp(cRose, Math.random() * 0.45);
    else if (p < 0.68) tmp.copy(cRose).lerp(cViolet, Math.random() * 0.55);
    else if (p < 0.86) tmp.copy(cBlue).lerp(cViolet, Math.random() * 0.45);
    else tmp.copy(cBlue).lerp(cGold, Math.random() * 0.35);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;

    speeds[i] = 0.25 + Math.pow(Math.random(), 0.72) * 1.15;
    sizes[i] = 1.2 + Math.pow(Math.random(), 2.2) * 4.6;
    seeds[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aDir', new THREE.BufferAttribute(dirs, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  return geo;
}

/**
 * Dual helical streams (Rose-Pink & Molten-Gold) converging into one monumental
 * shimmering 3D volumetric heart with sculpted lobes and orbiting stardust bokeh.
 */
export function buildDualStreamHeartGeometry(
  count: number
): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  const targets = new Float32Array(count * 3);
  const bursts = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  const streams = new Float32Array(count);

  const pinkDeep = new THREE.Color('#c81d60');
  const pinkHot = new THREE.Color('#ff559a');
  const pinkBlush = new THREE.Color('#ffd0e4');

  const goldDeep = new THREE.Color('#c87c20');
  const goldMolten = new THREE.Color('#ffcb60');
  const goldChampagne = new THREE.Color('#fff0c4');
  const tmp = new THREE.Color();

  const auraCount = Math.floor(count * 0.08);
  const heartCount = count - auraCount;

  let idx = 0;

  // Dual streams forming the sculpted volumetric 3D heart shell + glowing core
  for (let i = 0; i < heartCount; i++) {
    const isGoldStream = i % 2 === 1;
    const side = isGoldStream ? 1.0 : -1.0;

    // Concentrate 46% on the razor-sharp glowing rim, 54% across the sculpted 3D volume
    const onRim = Math.random() < 0.46;
    const t = Math.random() * Math.PI * 2;
    const edge = sampleHeart2D(t, 0.148);

    const radial = onRim
      ? 0.94 + (Math.random() - 0.5) * 0.1
      : Math.pow(Math.random(), 0.58) * 0.96;

    const tx = edge.x * radial;
    const ty = (edge.y - 0.18) * radial + 0.18;

    // Sculpt realistic 3D puffy heart depth envelope
    const depthProfile = Math.sqrt(Math.max(0.02, 1.0 - radial * radial));
    const shellSign = Math.random() < 0.5 ? -1 : 1;
    const tz = onRim
      ? (Math.random() - 0.5) * 0.36
      : shellSign *
        (0.18 + depthProfile * (0.68 + Math.random() * 0.36)) *
        (Math.random() < 0.68 ? 1.0 : Math.random());

    // Stream origins swept far out on left (pink) and right (gold) wings
    const trail = Math.random();
    positions[idx * 3] = side * (6.2 + trail * 10.5);
    positions[idx * 3 + 1] = -2.2 + trail * 6.4 + (Math.random() - 0.5) * 2.2;
    positions[idx * 3 + 2] = -4.0 + Math.random() * 8.5;

    targets[idx * 3] = tx;
    targets[idx * 3 + 1] = ty;
    targets[idx * 3 + 2] = tz;

    const dLen = Math.hypot(tx, ty - 0.18, tz) || 1;
    const speed = 0.7 + Math.random() * 1.45;
    bursts[idx * 3] = (tx / dLen) * speed + (Math.random() - 0.5) * 0.45;
    bursts[idx * 3 + 1] = ((ty - 0.18) / dLen) * speed + 0.22 + (Math.random() - 0.5) * 0.4;
    bursts[idx * 3 + 2] = (tz / dLen) * speed + (Math.random() - 0.2) * 1.1;

    if (isGoldStream) {
      const m = Math.random();
      if (m < 0.28) tmp.copy(goldDeep).lerp(goldMolten, Math.random() * 0.65);
      else if (m < 0.76) tmp.copy(goldMolten).lerp(goldChampagne, Math.random() * 0.5);
      else tmp.copy(goldChampagne);
    } else {
      const m = Math.random();
      if (m < 0.28) tmp.copy(pinkDeep).lerp(pinkHot, Math.random() * 0.65);
      else if (m < 0.76) tmp.copy(pinkHot).lerp(pinkBlush, Math.random() * 0.5);
      else tmp.copy(pinkBlush);
    }

    colors[idx * 3] = tmp.r;
    colors[idx * 3 + 1] = tmp.g;
    colors[idx * 3 + 2] = tmp.b;

    sizes[idx] = onRim ? 1.8 + Math.random() * 2.5 : 1.3 + Math.random() * 2.2;
    seeds[idx] = Math.random();
    streams[idx] = side;
    idx++;
  }

  // Soft-focus orbiting champagne/rose stardust bokeh around the heart
  for (let i = 0; i < auraCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 2.6 + Math.random() * 3.8;
    const tx = Math.cos(ang) * rad * 1.15;
    const ty = Math.sin(ang) * rad * 0.8 + 0.18;
    const tz = (Math.random() - 0.5) * 4.5;

    positions[idx * 3] = tx * 1.6;
    positions[idx * 3 + 1] = ty * 1.4;
    positions[idx * 3 + 2] = tz;

    targets[idx * 3] = tx;
    targets[idx * 3 + 1] = ty;
    targets[idx * 3 + 2] = tz;

    bursts[idx * 3] = Math.cos(ang) * (0.8 + Math.random() * 1.1);
    bursts[idx * 3 + 1] = Math.sin(ang) * (0.8 + Math.random() * 1.0) + 0.2;
    bursts[idx * 3 + 2] = (Math.random() - 0.5) * 1.2;

    tmp.copy(Math.random() < 0.5 ? goldChampagne : pinkHot);
    colors[idx * 3] = tmp.r;
    colors[idx * 3 + 1] = tmp.g;
    colors[idx * 3 + 2] = tmp.b;

    sizes[idx] = 4.5 + Math.random() * 5.8;
    seeds[idx] = Math.random();
    streams[idx] = 0.0;
    idx++;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aTarget', new THREE.BufferAttribute(targets, 3));
  geo.setAttribute('aBurst', new THREE.BufferAttribute(bursts, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aStream', new THREE.BufferAttribute(streams, 1));
  return geo;
}

/** Genuine cupped 3D rose petal geometry so tumbling petals catch depth & curvature */
export function buildCurvedPetalGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.24, 0.3, 6, 8);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / 0.12;
    const ny = y / 0.15;
    // Cup inward across width, curl outward gently at upper rim
    const cup = (nx * nx) * 0.048;
    const tipCurl = Math.max(0, ny - 0.2) * Math.max(0, ny - 0.2) * -0.055;
    const spine = Math.cos(nx * Math.PI * 0.45) * 0.015;
    pos.setZ(i, cup + tipCurl + spine);
  }
  geo.computeVertexNormals();
  return geo;
}
