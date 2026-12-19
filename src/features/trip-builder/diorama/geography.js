// Seeded PRNG (Mulberry32) for deterministic placement across viewer and 3D exporters
export function createRNG(seed = 19480204) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fast coherent 2D value noise + fBm + ridged noise
function hash2(ix, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function noise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x, z, octaves = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += noise2D(x * freq + i * 17.3, z * freq - i * 11.7) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return val / norm;
}

export function ridged2D(x, z, octaves = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(noise2D(x * freq + i * 23.1, z * freq + i * 7.9) * 2 - 1);
    val += n * n * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.08;
  }
  return val / norm;
}

export function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function clamp(x, min, max) {
  return Math.max(min, Math.min(max, x));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Authentic Sri Lanka coastline control points (Clockwise when viewed from +Y looking down, X=East, Z=South)
// Carefully sculpted to match true teardrop geography + Jaffna peninsula, Mannar spit, Trincomalee bay,
// Colombo harbor, Galle Fort headland, Dondra Head, and Sangamankanda East point.
const RAW_COAST = [
  // Jaffna Peninsula (North)
  [-0.95, -10.55], // Point Pedro West / KKS
  [0.10, -10.60],  // Point Pedro tip
  [1.05, -10.12],  // Vadamarachchi east coast
  [1.22, -9.25],   // Nagarkovil
  [0.95, -8.50],   // Chundikkulam / Elephant Pass east
  // North-East Coast
  [1.75, -7.65],
  [2.45, -6.70],   // Mullaitivu
  [3.05, -5.65],   // Kokkilai
  [3.52, -4.65],   // Nilaveli beach
  [4.12, -3.90],   // Uppuveli / Swami Rock north
  [4.38, -3.52],   // Fort Frederick / Koneswaram headland
  // Trincomalee Deep Natural Harbor Bay
  [3.58, -3.35],
  [3.12, -2.95],   // Inner Trincomalee bay
  [3.42, -2.42],   // Koddiyar Bay south shore
  [4.45, -2.40],   // Foul Point
  [4.88, -2.05],
  // East Coast (Batticaloa -> Arugam Bay)
  [5.22, -1.25],   // Kalkudah / Pasikudah
  [5.72, -0.35],   // Batticaloa
  [6.18, 0.72],    // Kalmunai
  [6.45, 1.72],    // Sangamankanda / Pottuvil
  [6.28, 2.75],    // Arugam Bay
  [6.02, 3.85],    // Kumana / Yala East
  // South-East Coast (Yala National Park)
  [5.62, 4.95],    // Yala Block 1 coast
  [4.95, 5.95],    // Patanangala / Kirinda
  [4.05, 6.72],    // Bundala
  [2.98, 7.38],    // Hambantota
  // South Coast
  [1.75, 7.82],    // Tangalle
  [0.42, 8.15],    // Dickwella
  [-0.85, 8.28],   // Dondra Head / Matara (southernmost point)
  [-2.08, 8.05],   // Weligama / Mirissa
  [-3.18, 7.62],   // Unawatuna bay
  // Galle Fort Headland (South-West)
  [-4.12, 7.42],
  [-4.72, 6.88],   // Galle Lighthouse point
  [-4.88, 6.02],   // Hikkaduwa
  // West Coast -> Colombo
  [-5.18, 4.95],   // Bentota / Beruwala
  [-5.32, 3.82],   // Kalutara / Panadura
  [-5.26, 2.92],   // Mount Lavinia / Colombo south
  [-5.18, 2.15],   // Colombo port indentation
  [-5.12, 1.25],   // Negombo
  [-5.02, 0.25],   // Chilaw
  [-4.78, -0.95],  // Puttalam
  [-4.95, -2.05],  // Kalpitiya peninsula
  [-4.32, -2.65],  // Dutch Bay / Wilpattu
  [-3.85, -3.75],  // Wilpattu coast
  [-3.35, -5.05],  // Silavathurai
  [-2.95, -6.05],
  [-3.45, -6.58],  // Mannar Island spit curving NW
  [-2.62, -6.92],  // Mannar north
  [-1.92, -7.45],  // Pooneryn south
  [-1.38, -8.35],  // Jaffna Lagoon mouth
  [-0.55, -8.72],  // Elephant Pass lagoon indentation
  [-1.18, -9.15],  // Jaffna town inner shore
  [-2.15, -9.28],  // Karainagar / Kayts west spit
  [-2.42, -9.72],
  [-1.88, -10.22], // Jaffna NW beach
];

// Closed Catmull-Rom spline upsampling for razor-smooth organic coastline
function buildSmoothCoast(ctrl, samplesPerSeg = 6) {
  const pts = [];
  const n = ctrl.length;
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i - 1 + n) % n];
    const p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % n];
    const p3 = ctrl[(i + 2) % n];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const z =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      pts.push([x, z]);
    }
  }
  return pts;
}

export const COAST_POINTS = buildSmoothCoast(RAW_COAST, 5); // ~280 smooth segments

// Small charming Jaffna lagoon islet / Delft sandbar in the NW turquoise shallows
export const JAFFNA_ISLET = buildSmoothCoast(
  [
    [-3.15, -8.85],
    [-2.55, -8.72],
    [-2.45, -8.28],
    [-3.08, -8.22],
    [-3.45, -8.55],
  ],
  4
);

// Signed Distance Function to closed polygon: negative INSIDE island, positive OUTSIDE
export function polygonSDF(x, z, poly = COAST_POINTS) {
  let minDistSq = Infinity;
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];

    // Ray-cast parity check
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi) {
      inside = !inside;
    }

    // Distance to segment
    const dx = xj - xi;
    const dz = zj - zi;
    const lenSq = dx * dx + dz * dz;
    let t = 0;
    if (lenSq > 1e-12) {
      t = ((x - xi) * dx + (z - zi) * dz) / lenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
    }
    const px = xi + t * dx;
    const pz = zi + t * dz;
    const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (dSq < minDistSq) minDistSq = dSq;
  }
  const dist = Math.sqrt(minDistSq);
  return inside ? -dist : dist;
}

// Fast lookup grid for SDF so terrain/foliage/shader generation runs instantaneously
const SDF_MIN_X = -8.5;
const SDF_MAX_X = 8.5;
const SDF_MIN_Z = -12.5;
const SDF_MAX_Z = 10.5;
const SDF_NX = 200;
const SDF_NZ = 260;
const sdfGrid = new Float32Array(SDF_NX * SDF_NZ);

for (let iz = 0; iz < SDF_NZ; iz++) {
  const z = SDF_MIN_Z + (iz / (SDF_NZ - 1)) * (SDF_MAX_Z - SDF_MIN_Z);
  for (let ix = 0; ix < SDF_NX; ix++) {
    const x = SDF_MIN_X + (ix / (SDF_NX - 1)) * (SDF_MAX_X - SDF_MIN_X);
    sdfGrid[iz * SDF_NX + ix] = polygonSDF(x, z, COAST_POINTS);
  }
}

export function sampleIslandSDF(x, z) {
  const gx = ((x - SDF_MIN_X) / (SDF_MAX_X - SDF_MIN_X)) * (SDF_NX - 1);
  const gz = ((z - SDF_MIN_Z) / (SDF_MAX_Z - SDF_MIN_Z)) * (SDF_NZ - 1);
  if (gx < 0 || gx >= SDF_NX - 1 || gz < 0 || gz >= SDF_NZ - 1) {
    return polygonSDF(x, z, COAST_POINTS);
  }
  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const fx = gx - ix;
  const fz = gz - iz;
  const i00 = iz * SDF_NX + ix;
  const a = sdfGrid[i00];
  const b = sdfGrid[i00 + 1];
  const c = sdfGrid[i00 + SDF_NX];
  const d = sdfGrid[i00 + SDF_NX + 1];
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

// Distance from a point to a line segment in XZ
export function distToSegment2D(x, z, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz;
  let t = l2 > 1e-8 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0;
  t = clamp(t, 0, 1);
  const px = ax + t * dx;
  const pz = az + t * dz;
  return Math.hypot(x - px, z - pz);
}

// Yala Safari Dirt Track loop (smooth closed path)
export const YALA_TRACK = buildSmoothCoast(
  [
    [2.65, 5.25],
    [3.55, 4.45],
    [4.65, 4.72],
    [4.92, 5.55],
    [3.88, 6.28],
    [2.78, 6.08],
  ],
  8
);

export function distToYalaTrack(x, z) {
  let best = Infinity;
  const n = YALA_TRACK.length;
  for (let i = 0; i < n; i++) {
    const a = YALA_TRACK[i];
    const b = YALA_TRACK[(i + 1) % n];
    const d = distToSegment2D(x, z, a[0], a[1], b[0], b[1]);
    if (d < best) best = d;
  }
  return best;
}

// Key Landmark Centers (single source of truth shared by terrain, landmarks, foliage, and UI pins)
export const LANDMARK_COORDS = {
  jaffna: { x: -0.55, z: -9.62 },
  sigiriya: { x: 0.25, z: -3.25 },
  dambulla: { x: -2.05, z: -3.45 },
  trincomalee: { x: 3.92, z: -3.45 },
  aluvihare: { x: -1.36, z: -1.28 },
  colombo: { x: -4.45, z: 2.55 },
  kandy: { x: -0.82, z: 0.66 },
  knuckles: { x: 2.35, z: -0.25 },
  ambuluwawa: { x: -2.28, z: 1.72 },
  nuwara_eliya: { x: 1.25, z: 2.42 },
  ella: { x: -0.05, z: 4.18 },
  yala: { x: 3.82, z: 5.28 },
  galle: { x: -3.65, z: 6.82 },
};

// Nine Arch Bridge valley endpoints
export const BRIDGE_START = { x: -1.42, z: 4.82 };
export const BRIDGE_MID = { x: 0.08, z: 4.92 };
export const BRIDGE_END = { x: 1.56, z: 4.18 };

// Kandy Lake ellipse center & radii
export const KANDY_LAKE = { x: -0.32, z: 1.25, rx: 0.78, rz: 0.44, waterY: 1.24 };

// Gregory Lake (Nuwara Eliya — high elevation cool-climate plateau lake)
export const GREGORY_LAKE = { x: 1.58, z: 2.74, rx: 0.56, rz: 0.30, waterY: 1.52 };

// Iconic Knuckles Mountain Range (5 aligned clenched-fist peaks NE of Kandy) + Pidurutalagala overlooking Nuwara Eliya!
export const MOUNTAIN_PEAKS = [
  // Knuckles 5-knuckle clenched-fist ridge line sweeping NW -> SE northeast of Kandy
  { x: 1.28, z: -0.82, r: 0.92, h: 1.58, rot: 0.2, group: 'knuckles' },  // Index knuckle (Gombaniya flank)
  { x: 1.92, z: -0.52, r: 1.12, h: 2.15, rot: 0.8, group: 'knuckles' },  // Main tall Knuckles summit
  { x: 2.58, z: -0.18, r: 1.16, h: 2.04, rot: 1.5, group: 'knuckles' },  // Middle knuckle
  { x: 3.16, z: 0.22, r: 0.98, h: 1.72, rot: 2.1, group: 'knuckles' },   // Ring knuckle
  { x: 3.62, z: 0.68, r: 0.84, h: 1.38, rot: 2.9, group: 'knuckles' },   // Outer knuckle (Mini World's End)
  // Pidurutalagala (Sri Lanka's highest peak, rising right beside Nuwara Eliya!)
  { x: 2.92, z: 1.92, r: 0.98, h: 1.88, rot: 1.1, group: 'piduru' },
];

// Gaussian bump helper
function gauss(x, z, cx, cz, rx, rz = rx) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return Math.exp(-(dx * dx + dz * dz));
}

// Tea terrace biome intensity (0..1)
export function getTeaWeight(x, z) {
  const g1 = gauss(x, z, -0.95, 4.15, 2.05, 1.55);
  const g2 = gauss(x, z, 0.95, 4.45, 1.75, 1.45);
  const g3 = gauss(x, z, -0.05, 5.25, 1.85, 1.05);
  const raw = clamp(g1 * 1.15 + g2 * 1.05 + g3 * 0.72, 0, 1);
  // Keep clear of Galle coast and Colombo city and Yala
  const mask = smoothstep(-2.95, -2.05, x) * (1 - smoothstep(1.95, 2.75, x)) * smoothstep(2.78, 3.35, z) * (1 - smoothstep(5.95, 6.65, z));
  return smoothstep(0.18, 0.62, raw * mask);
}

// Yala savanna golden dry-zone intensity (0..1)
export function getYalaWeight(x, z) {
  const dx = (x - 3.95) / 2.65;
  const dz = (z - 5.15) / 2.65;
  const d = Math.hypot(dx, dz) + (fbm2D(x * 0.65, z * 0.65, 3) - 0.5) * 0.35;
  const main = 1 - smoothstep(0.55, 1.08, d);
  // Extend softly north along dry SE coastal strip
  const eastStrip = gauss(x, z, 5.35, 3.05, 1.25, 1.85) * 0.85;
  // Extend softly toward Hambantota/Tangalle dry south coast
  const southStrip = gauss(x, z, 1.95, 6.75, 1.65, 1.15) * 0.8;
  return clamp(Math.max(main, eastStrip, southStrip), 0, 1);
}

// Authentic multi-biome terrain heightfield
export function getTerrainHeight(x, z, sdfPrecomputed = null) {
  const sdf = sdfPrecomputed !== null ? sdfPrecomputed : sampleIslandSDF(x, z);
  const inland = clamp(-sdf, 0, 6);

  // Base rim height near coastline (slightly lower in sandy northern Jaffna)
  const northFactor = smoothstep(-5.5, -9.2, z);
  const rimH = lerp(0.28, 0.18, northFactor);
  const coastalRamp = rimH + smoothstep(0.0, 1.25, inland) * lerp(0.32, 0.14, northFactor);

  // Subtle organic rolling lowland noise
  const rolling = (fbm2D(x * 0.35 + 4.1, z * 0.35 - 2.3, 4) - 0.42) * 0.34 * smoothstep(0.1, 1.2, inland);

  // Central Highland Massif (Kandy + Ambuluwawa + Nuwara Eliya + Ella + Knuckles Range)
  const highlandBase =
    gauss(x, z, 0.45, 2.35, 3.25, 2.85) * 1.15 +
    gauss(x, z, 2.25, -0.05, 2.15, 1.85) * 0.82;

  // Sculpted conical Ambuluwawa biodiversity hill (SW of Kandy, near Gampola)
  const ambuluHill = gauss(x, z, -2.28, 1.72, 0.88, 0.86) * 0.92;

  // Sculpted Tea Hills around Ella (west hill: Ella Rock, east hill: Demodara/Little Adam's Peak, front-center terrace dome)
  const teaHillWest = gauss(x, z, -1.62, 3.85, 1.38, 1.18) * 1.18;
  const teaHillSouthWest = gauss(x, z, -1.98, 5.18, 1.12, 0.88) * 0.64;
  const teaHillEast = gauss(x, z, 1.66, 3.65, 1.05, 0.88) * 0.96;
  const teaHillFront = gauss(x, z, 0.65, 5.58, 0.92, 0.68) * 0.52;
  let teaH = teaHillWest + teaHillSouthWest + teaHillEast + teaHillFront;

  // Quantize tea hills into smooth sculptural stepped contour terraces!
  const teaW = getTeaWeight(x, z);
  if (teaW > 0.01) {
    const stepFreq = 7.4;
    const rawStep = teaH * stepFreq;
    const fl = Math.floor(rawStep);
    const fr = rawStep - fl;
    const stepped = (fl + smoothstep(0.18, 0.82, fr)) / stepFreq;
    teaH = lerp(teaH, stepped, teaW * 0.92);
  }

  // Subtle gentle north-central jungle rise (Matale / Knuckles foothills)
  const northHills = gauss(x, z, 0.65, -1.35, 2.0, 1.7) * 0.34;

  // Subtle peak bases beneath the sculpted 3D faceted Knuckles & Pidurutalagala peaks
  let mountainBase = 0;
  for (const p of MOUNTAIN_PEAKS) {
    mountainBase = Math.max(mountainBase, gauss(x, z, p.x, p.z, p.r * 0.85, p.r * 0.85) * p.h * 0.34);
  }

  let h = coastalRamp + rolling + highlandBase + ambuluHill + teaH + northHills + mountainBase;

  // Carve a wide, graceful Nine Arch Bridge valley so ALL 9 tall stone arches shine cleanly between the tea hills!
  const bridgeD1 = distToSegment2D(x, z, -1.28, 4.70, 0.06, 4.96);
  const bridgeD2 = distToSegment2D(x, z, 0.06, 4.96, 1.36, 4.24);
  const bridgeDist = Math.min(bridgeD1, bridgeD2);
  const valleyMask = 1 - smoothstep(0.28, 1.12, bridgeDist);
  // Keep outer hill abutments elevated so brick tunnel portals embed snugly into the slopes!
  const endWest = gauss(x, z, -1.68, 4.46, 0.56, 0.56);
  const endEast = gauss(x, z, 1.72, 3.88, 0.56, 0.56);
  const carveAmt = clamp(valleyMask * (1 - Math.max(endWest, endEast) * 0.95), 0, 1);
  h = lerp(h, 0.66, carveAmt * 0.92);

  // Flatten Kandy highland plateau & carve Kandy Lake basin
  const kandyPad = 1 - smoothstep(0.88, 1.68, Math.hypot(x - (-0.65), z - 0.98));
  h = lerp(h, 1.44, kandyPad * 0.92);

  const lakeNorm = Math.hypot((x - KANDY_LAKE.x) / KANDY_LAKE.rx, (z - KANDY_LAKE.z) / KANDY_LAKE.rz);
  if (lakeNorm < 1.25) {
    const lakeCarve = 1 - smoothstep(0.76, 1.12, lakeNorm);
    h = lerp(h, 0.96, lakeCarve);
  }

  // Flatten Nuwara Eliya high cool-climate valley plateau ("Little England") & carve Gregory Lake!
  const nePad = 1 - smoothstep(0.95, 1.62, Math.hypot((x - 1.28) / 1.15, (z - 2.48) / 0.88));
  h = lerp(h, 1.68, nePad * 0.92);

  const gregNorm = Math.hypot((x - GREGORY_LAKE.x) / GREGORY_LAKE.rx, (z - GREGORY_LAKE.z) / GREGORY_LAKE.rz);
  if (gregNorm < 1.28) {
    const gregCarve = 1 - smoothstep(0.74, 1.15, gregNorm);
    h = lerp(h, 1.26, gregCarve);
  }

  // Crisp flat summit cap atop Ambuluwawa hill for the spiraling tower podium
  const ambTop = 1 - smoothstep(0.28, 0.56, Math.hypot(x - (-2.28), z - 1.72));
  h = lerp(h, 1.92, ambTop * 0.9);

  // Matale Aluvihare Rock Temple foothill plateau between Kandy & Sigiriya
  const aluPad = 1 - smoothstep(0.58, 1.18, Math.hypot(x - (-1.36), z - (-1.28)));
  h = lerp(h, 1.18, aluPad * 0.92);

  // Dambulla Golden Temple & Rangiri Cave Rock terrace WSW of Sigiriya
  const damPad = 1 - smoothstep(0.56, 1.12, Math.hypot(x - (-2.05), z - (-3.45)));
  h = lerp(h, 0.72, damPad * 0.92);

  // Flatten Sigiriya base clearing so Lion Rock monolith rises dramatically from flat emerald jungle
  const sigPad = 1 - smoothstep(0.95, 1.85, Math.hypot(x - LANDMARK_COORDS.sigiriya.x, z - LANDMARK_COORDS.sigiriya.z));
  h = lerp(h, 0.56, sigPad * 0.95);

  // Flatten Colombo coastal urban terrace
  const colPad = 1 - smoothstep(0.88, 1.65, Math.hypot((x - (-4.42)) / 1.05, (z - 2.55) / 1.25));
  h = lerp(h, 0.34, colPad * 0.95);

  // Flatten Galle Fort headland bastion bluff
  const gallePad = 1 - smoothstep(0.72, 1.38, Math.hypot((x - (-3.72)) / 1.08, (z - 6.85) / 0.85));
  h = lerp(h, 0.40, gallePad * 0.94);

  // Gently smooth Yala National Park savanna plain
  const yalaW = getYalaWeight(x, z);
  if (yalaW > 0.01) {
    const yalaH = 0.36 + (fbm2D(x * 0.7, z * 0.7, 3) - 0.5) * 0.16;
    h = lerp(h, yalaH, yalaW * 0.82);
  }

  // Slight bluff at Trincomalee Swami Rock (Koneswaram Temple headland)
  const swamiBluff = gauss(x, z, 4.02, -3.55, 0.42, 0.36) * 0.42;
  h += swamiBluff;

  // Flat sandy northern Jaffna peninsula
  const jaffnaFlat = smoothstep(-7.6, -9.1, z);
  h = lerp(h, 0.22 + (noise2D(x * 1.1, z * 1.1) - 0.5) * 0.06, jaffnaFlat * 0.9);

  // Gentle tapering right at coastline rim so edge meets floating cliff lip seamlessly
  const edgeSmooth = smoothstep(-0.02, 0.24, inland);
  const edgeTarget = lerp(0.26, 0.16, northFactor);
  // Keep Galle headland cliff slightly crisper
  const galleRim = gauss(x, z, -3.9, 6.9, 1.1, 0.9);
  const finalRim = lerp(edgeTarget, 0.38, galleRim);
  h = lerp(finalRim, h, edgeSmooth);

  return h;
}

// Rich vertex color palette matching the golden-hour illustration
export function getBiomeRGB(x, z, y, sdf) {
  const inland = Math.max(0, -sdf);
  const n1 = fbm2D(x * 1.35 + 1.2, z * 1.35 - 3.4, 3);
  const n2 = noise2D(x * 3.8, z * 3.8);

  // Rich calibrated linear-RGB vertex colors (deep saturated tropical hues!)
  // Default lush tropical jungle ground floor (rich mossy emerald)
  let r = lerp(0.05, 0.11, n1);
  let g = lerp(0.16, 0.27, n1);
  let b = lerp(0.02, 0.04, n1);

  // Sun-dappled warm lighter canopy floor patches
  if (n2 > 0.55) {
    const t = (n2 - 0.55) * 1.4;
    r = lerp(r, 0.16, t * 0.5);
    g = lerp(g, 0.30, t * 0.5);
    b = lerp(b, 0.03, t * 0.5);
  }

  // Yala National Park rich golden-olive savanna
  const yalaW = getYalaWeight(x, z);
  if (yalaW > 0.01) {
    const sr = lerp(0.28, 0.44, n1);
    const sg = lerp(0.25, 0.36, n1);
    const sb = lerp(0.04, 0.07, n1);
    r = lerp(r, sr, yalaW);
    g = lerp(g, sg, yalaW);
    b = lerp(b, sb, yalaW);

    // Dusty warm sandy safari jeep track loop
    const trackD = distToYalaTrack(x, z);
    const trackW = (1 - smoothstep(0.09, 0.23, trackD)) * yalaW;
    if (trackW > 0.01) {
      r = lerp(r, 0.58, trackW * 0.85);
      g = lerp(g, 0.44, trackW * 0.85);
      b = lerp(b, 0.18, trackW * 0.85);
    }

    // Small watering hole mud edge
    const pondD = Math.hypot(x - 3.78, z - 5.22);
    if (pondD < 0.48) {
      const pw = 1 - smoothstep(0.24, 0.48, pondD);
      r = lerp(r, 0.18, pw);
      g = lerp(g, 0.14, pw);
      b = lerp(b, 0.06, pw);
    }
  }

  // Sculpted Tea Plantations & Ella crisp concentric emerald-and-lime contour stripes!
  const teaW = getTeaWeight(x, z);
  if (teaW > 0.01) {
    const wave = Math.sin(y * 48.0 + fbm2D(x * 0.9, z * 0.9, 2) * 1.6);
    const stripe = smoothstep(-0.35, 0.35, wave);
    const tr = lerp(0.025, 0.14, stripe);
    const tg = lerp(0.14, 0.44, stripe);
    const tb = lerp(0.015, 0.035, stripe);
    r = lerp(r, tr, teaW);
    g = lerp(g, tg, teaW);
    b = lerp(b, tb, teaW);
  }

  // Kandy verdant manicured green terrace & pale stone shoreline around Kandy Lake
  const kandyD = Math.hypot(x - (-0.65), z - 1.05);
  if (kandyD < 1.6) {
    const kw = 1 - smoothstep(0.85, 1.55, kandyD);
    r = lerp(r, 0.24, kw * 0.55);
    g = lerp(g, 0.49, kw * 0.55);
    b = lerp(b, 0.15, kw * 0.55);
  }
  const lakeNorm = Math.hypot((x - KANDY_LAKE.x) / KANDY_LAKE.rx, (z - KANDY_LAKE.z) / KANDY_LAKE.rz);
  if (lakeNorm < 1.2) {
    const bedW = 1 - smoothstep(0.82, 1.05, lakeNorm);
    const rimW = (1 - smoothstep(0.95, 1.18, lakeNorm)) * smoothstep(0.84, 0.96, lakeNorm);
    r = lerp(r, 0.78, rimW * 0.65);
    g = lerp(g, 0.73, rimW * 0.60);
    b = lerp(b, 0.61, rimW * 0.55);
    r = lerp(r, 0.09, bedW);
    g = lerp(g, 0.30, bedW);
    b = lerp(b, 0.34, bedW);
  }

  // Nuwara Eliya lush emerald manicured golf/park turf & Gregory Lake shoreline
  const neD = Math.hypot((x - 1.28) / 1.15, (z - 2.48) / 0.88);
  if (neD < 1.35) {
    const nw = 1 - smoothstep(0.75, 1.32, neD);
    r = lerp(r, 0.08, nw * 0.7);
    g = lerp(g, 0.34, nw * 0.7);
    b = lerp(b, 0.07, nw * 0.7);
  }
  const gregNorm = Math.hypot((x - GREGORY_LAKE.x) / GREGORY_LAKE.rx, (z - GREGORY_LAKE.z) / GREGORY_LAKE.rz);
  if (gregNorm < 1.24) {
    const gBed = 1 - smoothstep(0.78, 1.04, gregNorm);
    const gRim = (1 - smoothstep(0.96, 1.22, gregNorm)) * smoothstep(0.84, 0.98, gregNorm);
    r = lerp(r, 0.42, gRim * 0.5);
    g = lerp(g, 0.40, gRim * 0.45);
    b = lerp(b, 0.28, gRim * 0.4);
    r = lerp(r, 0.04, gBed);
    g = lerp(g, 0.19, gBed);
    b = lerp(b, 0.28, gBed);
  }

  // Ambuluwawa emerald manicured hillside skirt
  const ambD = Math.hypot(x - (-2.28), z - 1.72);
  if (ambD < 0.92) {
    const aw = 1 - smoothstep(0.35, 0.92, ambD);
    r = lerp(r, 0.09, aw * 0.65);
    g = lerp(g, 0.32, aw * 0.65);
    b = lerp(b, 0.05, aw * 0.65);
  }

  // Matale Aluvihare white-sand & weathered stone sacred temple courtyard (Maluwa)
  const aluD = Math.hypot(x - (-1.36), z - (-1.28));
  if (aluD < 0.92) {
    const alw = 1 - smoothstep(0.38, 0.88, aluD);
    r = lerp(r, 0.52, alw * 0.62);
    g = lerp(g, 0.47, alw * 0.58);
    b = lerp(b, 0.34, alw * 0.58);
  }

  // Dambulla Rangiri warm golden-ochre stone plaza
  const damD = Math.hypot(x - (-2.05), z - (-3.45));
  if (damD < 0.92) {
    const dw = 1 - smoothstep(0.38, 0.88, damD);
    r = lerp(r, 0.50, dw * 0.60);
    g = lerp(g, 0.41, dw * 0.56);
    b = lerp(b, 0.25, dw * 0.56);
  }

  // Sigiriya dusty ochre rock apron & water garden plaza
  const sigD = Math.hypot(x - LANDMARK_COORDS.sigiriya.x, z - LANDMARK_COORDS.sigiriya.z);
  if (sigD < 1.35) {
    const sw = 1 - smoothstep(0.45, 1.25, sigD);
    r = lerp(r, 0.44, sw * 0.65);
    g = lerp(g, 0.38, sw * 0.55);
    b = lerp(b, 0.22, sw * 0.65);
  }

  // Central Mountain slate-grey upper slopes
  for (const p of MOUNTAIN_PEAKS) {
    const md = Math.hypot(x - p.x, z - p.z) / p.r;
    if (md < 1.0) {
      const mw = (1 - smoothstep(0.35, 0.95, md)) * 0.75;
      r = lerp(r, 0.38, mw);
      g = lerp(g, 0.41, mw);
      b = lerp(b, 0.39, mw);
    }
  }

  // Colombo urban concrete/slate plaza
  const colD = Math.hypot((x - (-4.52)) / 0.98, (z - 2.55) / 1.18);
  if (colD < 1.2) {
    const cw = 1 - smoothstep(0.75, 1.15, colD);
    r = lerp(r, 0.56, cw * 0.85);
    g = lerp(g, 0.57, cw * 0.85);
    b = lerp(b, 0.56, cw * 0.85);
  }

  // Galle Fort grassy/sandstone courtyard
  const galD = Math.hypot((x - (-3.72)) / 0.98, (z - 6.85) / 0.78);
  if (galD < 1.1) {
    const gw = 1 - smoothstep(0.72, 1.05, galD);
    r = lerp(r, 0.46, gw * 0.6);
    g = lerp(g, 0.51, gw * 0.5);
    b = lerp(b, 0.31, gw * 0.55);
  }

  // Warm cream-gold sandy beaches along coastlines (wider at Jaffna, Mannar, NW, Trincomalee, East)
  const isNorth = smoothstep(-5.8, -8.8, z);
  const isWestSand = smoothstep(0.5, -2.5, z) * smoothstep(-1.5, -3.8, x);
  const isEastSand = smoothstep(2.0, 4.5, x) * (1 - smoothstep(4.2, 6.2, z));
  const isTrinco = gauss(x, z, 3.65, -3.55, 1.4, 1.6);
  const isYalaCoast = smoothstep(2.5, 5.2, x) * smoothstep(2.5, 5.5, z);
  const beachWidth = 0.24 + isNorth * 0.56 + isWestSand * 0.28 + isEastSand * 0.24 + isTrinco * 0.26 + isYalaCoast * 0.22;
  // Less sand on Colombo port & Galle Fort rock edge
  const urbanCoastBlock = Math.max(
    gauss(x, z, -4.85, 2.55, 1.0, 1.25),
    gauss(x, z, -3.95, 6.95, 1.15, 0.9)
  );
  const beachW = (1 - smoothstep(beachWidth * 0.42, beachWidth, inland)) * clamp(1 - urbanCoastBlock * 0.9, 0, 1);

  if (beachW > 0.01) {
    const br = lerp(0.68, 0.82, n2 * 0.5 + 0.5);
    const bg = lerp(0.56, 0.68, n2 * 0.5 + 0.5);
    const bb = lerp(0.32, 0.42, n2 * 0.5 + 0.5);
    r = lerp(r, br, beachW);
    g = lerp(g, bg, beachW);
    b = lerp(b, bb, beachW);
  }

  return [clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1)];
}

// Check if (x, z) is reserved for a landmark / water / road / terrace (prevents foliage clipping)
export function isFoliageExcluded(x, z) {
  // Colombo city & port
  if (Math.hypot((x - (-4.52)) / 1.32, (z - 2.55) / 1.48) < 1.0) return true;
  // Galle Fort ramparts & lighthouse
  if (Math.hypot((x - (-3.72)) / 1.28, (z - 6.85) / 1.05) < 1.0) return true;
  // Kandy Lake & Temple of the Tooth complex
  if (Math.hypot((x - (-0.52)) / 1.42, (z - 0.98) / 1.05) < 1.0) return true;
  // Ambuluwawa spiraling tower & manicured hill summit
  if (Math.hypot(x - (-2.28), z - 1.72) < 0.86) return true;
  // Matale Aluvihare Rock Temple boulder cleft & courtyard
  if (Math.hypot(x - (-1.36), z - (-1.28)) < 0.94) return true;
  // Dambulla Rangiri Golden Temple & whale-back cave rock
  if (Math.hypot(x - (-2.05), z - (-3.45)) < 0.92) return true;
  // Nuwara Eliya colonial town, Victoria Park & Gregory Lake plateau
  if (Math.hypot((x - 1.28) / 1.22, (z - 2.46) / 0.88) < 1.0) return true;
  // Sigiriya monolith & water gardens
  if (Math.hypot((x - 0.25) / 1.28, (z - (-3.25)) / 1.12) < 1.0) return true;
  if (Math.hypot((x - (-0.72)) / 0.82, (z - (-3.05)) / 0.55) < 1.0) return true;
  // Nine Arch Bridge & train corridor
  const bd1 = distToSegment2D(x, z, -1.75, 4.78, 0.08, 4.92);
  const bd2 = distToSegment2D(x, z, 0.08, 4.92, 1.85, 4.12);
  if (Math.min(bd1, bd2) < 0.62) return true;
  // Tea plantations (keep clean so sculpted stepped green terraces shine!)
  if (getTeaWeight(x, z) > 0.22) return true;
  // Keep Knuckles waterfall & turquoise plunge pool unobstructed
  if (Math.hypot(x - 1.76, z - 0.92) < 0.72) return true;
  // Central rocky mountain peaks
  for (const p of MOUNTAIN_PEAKS) {
    if (Math.hypot(x - p.x, z - p.z) < p.r * 0.78) return true;
  }
  // Jaffna Nallur Kovil & fort spot
  if (Math.hypot(x - (-0.55), z - (-9.62)) < 0.68) return true;
  // Trincomalee Swami Rock Koneswaram Temple
  if (Math.hypot(x - 4.02, z - (-3.55)) < 0.52) return true;
  // Yala watering hole & safari track
  if (Math.hypot(x - 3.78, z - 5.22) < 0.55) return true;
  if (distToYalaTrack(x, z) < 0.34) return true;

  return false;
}
