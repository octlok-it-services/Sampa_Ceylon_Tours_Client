import * as THREE from 'three';
import {
  COAST_POINTS,
  GREGORY_LAKE,
  JAFFNA_ISLET,
  KANDY_LAKE,
  clamp,
  createRNG,
  fbm2D,
  getBiomeRGB,
  getTerrainHeight,
  lerp,
  noise2D,
  polygonSDF,
  ridged2D,
  sampleIslandSDF,
  smoothstep,
} from './geography.js';

// Smooth medial spine of Sri Lanka so the tapered rocky underside follows the teardrop shape naturally
function getMedialSpine(z) {
  if (z < -8.0) {
    const t = clamp((-8.0 - z) / 2.6, 0, 1);
    return { x: lerp(-0.15, -0.55, t), z: clamp(z, -9.9, -8.0) };
  }
  if (z < -2.0) {
    const t = (z + 8.0) / 6.0;
    return { x: lerp(-0.15, 0.25, t), z };
  }
  if (z < 4.5) {
    const t = (z + 2.0) / 6.5;
    return { x: lerp(0.25, 0.45, t), z };
  }
  const t = clamp((z - 4.5) / 4.0, 0, 1);
  return { x: lerp(0.45, -0.25, t), z: lerp(4.5, 5.2, t) };
}

// Clip a CCW quad (in XZ, viewed from +Y) against sdf <= 0; returns { poly, cutEdges }
function clipQuadToSDF(corners, sdfFn) {
  const insideFlags = corners.map((c) => c.sdf <= 0);
  const count = insideFlags.filter(Boolean).length;
  if (count === 0) return null;
  if (count === 4) return { poly: corners, cutEdges: [] };

  const out = [];
  const cuts = [];
  let lastExit = null;
  let firstEnter = null;

  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    const aIn = a.sdf <= 0;
    const bIn = b.sdf <= 0;

    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      // Exact intersection via linear interp + 2 bisection refinements
      const pt = refineCrossing(a, b, sdfFn);
      out.push(pt);
      lastExit = pt;
    } else if (!aIn && bIn) {
      const pt = refineCrossing(b, a, sdfFn);
      out.push(pt);
      out.push(b);
      if (lastExit) {
        cuts.push([lastExit, pt]);
        lastExit = null;
      } else {
        firstEnter = pt;
      }
    }
  }
  if (lastExit && firstEnter) {
    cuts.push([lastExit, firstEnter]);
  }
  if (out.length < 3) return null;
  return { poly: out, cutEdges: cuts };
}

function refineCrossing(pIn, pOut, sdfFn) {
  let ax = pIn.x, az = pIn.z, as = pIn.sdf;
  let bx = pOut.x, bz = pOut.z, bs = pOut.sdf;
  let t = as / (as - bs + 1e-12);
  let mx = ax + (bx - ax) * t;
  let mz = az + (bz - az) * t;
  for (let k = 0; k < 2; k++) {
    const ms = sdfFn(mx, mz);
    if (ms <= 0) {
      ax = mx; az = mz; as = ms;
    } else {
      bx = mx; bz = mz; bs = ms;
    }
    t = as / (as - bs + 1e-12);
    mx = ax + (bx - ax) * t;
    mz = az + (bz - az) * t;
  }
  return { x: mx, z: mz, sdf: 0, isRim: true };
}

// Compute cliff bottom vertex depth & inward taper at parameter t in [0..1]
function getCliffPoint(rx, rz, ry, t, printableFlat = false) {
  if (printableFlat) {
    // Solid museum-display slab with slight clean chamfer for effortless 3D printing
    const flatBaseY = -1.35;
    const y = lerp(ry, flatBaseY, t);
    const bevel = t > 0.88 ? (t - 0.88) * 0.45 : 0;
    const spine = getMedialSpine(rz);
    const scale = 1 - bevel;
    return {
      x: lerp(spine.x, rx, scale),
      y,
      z: lerp(spine.z, rz, scale),
    };
  }

  // Sculpted floating island underside: dramatic jagged layered cliff tapering to an organic rocky keel!
  const northShallow = smoothstep(-4.8, -9.8, rz);
  const southDeep = smoothstep(0.5, 7.6, rz);
  const maxDepth = lerp(2.55, 1.15, northShallow) + southDeep * 0.72;

  // Coarse jagged rock noise varying around perimeter and vertically
  const ang = Math.atan2(rz, rx);
  const strataNoise =
    (ridged2D(rx * 0.62 + 3.1, rz * 0.62 - 1.7 + t * 2.4, 3) - 0.45) * 0.55;
  const ledge = Math.sin(t * Math.PI * 5.5 + fbm2D(rx * 0.5, rz * 0.5, 2) * 3.0) * 0.11;
  const crag = (fbm2D(ang * 4.2 + t * 1.9, t * 4.5 + rz * 0.3, 3) - 0.5) * 0.48;

  // Taper profile: steep craggy vertical cliff for upper half, sweeping sharply inward underneath
  let taper;
  if (t < 0.08) {
    // Slight mossy/sandy overhang lip
    taper = 1.0 + Math.sin((t / 0.08) * Math.PI) * 0.015;
  } else if (t < 0.46) {
    // Bold vertical stratified cliff wall
    const u = (t - 0.08) / 0.38;
    taper = lerp(1.0, 0.85, u * u) + (ledge + strataNoise * 0.18) * (0.4 + 0.6 * u);
  } else {
    // Dramatic inward-tapering rocky underside keel
    const u = (t - 0.46) / 0.54;
    taper = lerp(0.85, 0.0, Math.pow(u, 1.12)) + (strataNoise * 0.22 + crag * 0.14) * (1 - u);
  }
  taper = clamp(taper, 0, 1.06);

  const spine = getMedialSpine(rz);
  const x = lerp(spine.x, rx, taper);
  const z = lerp(spine.z, rz, taper);

  // Depth with multi-peak rocky underside undulations
  const keelBump =
    t > 0.4
      ? (ridged2D(x * 0.48 + 7.2, z * 0.48 - 4.1, 3) - 0.35) * 1.15 * smoothstep(0.4, 0.92, t)
      : 0;
  const lipDrop = t < 0.08 ? t * 1.6 : Math.pow(t, 0.92);
  const y = ry - lipDrop * maxDepth - keelBump + (t > 0.05 && t < 0.95 ? ledge * 0.16 : 0);

  return { x, y, z };
}

// Stratified warm terracotta, sunlit ochre sandstone, and rich chocolate-umber rock colors
function getCliffRGB(x, y, z, t, rimRGB) {
  if (t < 0.055) {
    // Thin overhanging grass/sand lip blending straight from terrain rim
    const k = t / 0.055;
    return [
      lerp(rimRGB[0], 0.34, k * 0.72),
      lerp(rimRGB[1], 0.19, k * 0.72),
      lerp(rimRGB[2], 0.07, k * 0.72),
    ];
  }
  const n = fbm2D(x * 0.95 + y * 1.2, z * 0.95 - y * 0.8, 3);
  const band = Math.sin(t * 20.0 + n * 4.0) * 0.5 + 0.5;
  const depthDarken = lerp(1.05, 0.42, smoothstep(0.32, 0.98, t));

  // Alternating warm golden-ochre sandstone and rich terracotta-umber rock strata
  const r = lerp(0.24, 0.62, band) * lerp(0.84, 1.15, n) * depthDarken;
  const g = lerp(0.11, 0.31, band) * lerp(0.84, 1.15, n) * depthDarken;
  const b = lerp(0.04, 0.12, band) * lerp(0.84, 1.10, n) * depthDarken;

  return [clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1)];
}

function buildMainTerrainAndCliff({ step = 0.14, printableFlat = false, textures = {} } = {}) {
  const minX = -6.2, maxX = 7.0;
  const minZ = -11.2, maxZ = 8.9;
  const nx = Math.ceil((maxX - minX) / step);
  const nz = Math.ceil((maxZ - minZ) / step);

  // Precompute grid SDF
  const gridSdf = new Float32Array((nx + 1) * (nz + 1));
  for (let iz = 0; iz <= nz; iz++) {
    const z = minZ + iz * step;
    for (let ix = 0; ix <= nx; ix++) {
      const x = minX + ix * step;
      gridSdf[iz * (nx + 1) + ix] = sampleIslandSDF(x, z);
    }
  }

  const topPos = [];
  const topCol = [];
  const topUv = [];
  const topIdx = [];
  const vertMap = new Map();
  const rimSegments = [];

  const getVertIndex = (v) => {
    const key = `${Math.round(v.x * 1000)}_${Math.round(v.z * 1000)}`;
    let idx = vertMap.get(key);
    if (idx === undefined) {
      idx = topPos.length / 3;
      vertMap.set(key, idx);
      topPos.push(v.x, v.y, v.z);
      topCol.push(v.rgb[0], v.rgb[1], v.rgb[2]);
      topUv.push((v.x - minX) / (maxX - minX), (v.z - minZ) / (maxZ - minZ));
    }
    return idx;
  };

  for (let iz = 0; iz < nz; iz++) {
    const z0 = minZ + iz * step;
    const z1 = z0 + step;
    for (let ix = 0; ix < nx; ix++) {
      const x0 = minX + ix * step;
      const x1 = x0 + step;

      const s00 = gridSdf[iz * (nx + 1) + ix];
      const s01 = gridSdf[(iz + 1) * (nx + 1) + ix];
      const s11 = gridSdf[(iz + 1) * (nx + 1) + ix + 1];
      const s10 = gridSdf[iz * (nx + 1) + ix + 1];

      if (s00 > 0 && s01 > 0 && s11 > 0 && s10 > 0) continue;

      // CCW order viewed from +Y
      const corners = [
        { x: x0, z: z0, sdf: s00 },
        { x: x0, z: z1, sdf: s01 },
        { x: x1, z: z1, sdf: s11 },
        { x: x1, z: z0, sdf: s10 },
      ];

      const clipped = clipQuadToSDF(corners, sampleIslandSDF);
      if (!clipped) continue;

      const { poly, cutEdges } = clipped;
      const vIndices = poly.map((p) => {
        const y = getTerrainHeight(p.x, p.z, p.sdf);
        const rgb = getBiomeRGB(p.x, p.z, y, p.sdf);
        return getVertIndex({ x: p.x, y, z: p.z, rgb });
      });

      // Indexed fan triangulation gives silky-smooth shared vertex normals across rolling tea hills!
      for (let i = 1; i < vIndices.length - 1; i++) {
        topIdx.push(vIndices[0], vIndices[i], vIndices[i + 1]);
      }

      for (const [a, b] of cutEdges) {
        if (Math.hypot(a.x - b.x, a.z - b.z) < 1e-5) continue;
        rimSegments.push([a, b]);
      }
    }
  }

  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
  topGeo.setAttribute('color', new THREE.Float32BufferAttribute(topCol, 3));
  topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUv, 2));
  topGeo.setIndex(topIdx);
  topGeo.computeVertexNormals();

  // Extrude exact clipped coastline segments downward into stratified rocky floating cliff!
  const rings = printableFlat
    ? [0.0, 0.25, 0.65, 0.88, 1.0]
    : [0.0, 0.055, 0.14, 0.26, 0.40, 0.56, 0.72, 0.87, 1.0];

  const cliffPos = [];
  const cliffCol = [];
  const cliffUv = [];
  const flatCapPos = [];
  const flatCapCol = [];

  for (const [a, b] of rimSegments) {
    const ay = getTerrainHeight(a.x, a.z, 0);
    const by = getTerrainHeight(b.x, b.z, 0);
    const aRimRGB = getBiomeRGB(a.x, a.z, ay, 0);
    const bRimRGB = getBiomeRGB(b.x, b.z, by, 0);
    const ua = (Math.atan2(a.z, a.x) + Math.PI) / (Math.PI * 2);
    const ub = (Math.atan2(b.z, b.x) + Math.PI) / (Math.PI * 2);

    for (let r = 0; r < rings.length - 1; r++) {
      const t0 = rings[r];
      const t1 = rings[r + 1];

      const pA0 = getCliffPoint(a.x, a.z, ay, t0, printableFlat);
      const pB0 = getCliffPoint(b.x, b.z, by, t0, printableFlat);
      const pA1 = getCliffPoint(a.x, a.z, ay, t1, printableFlat);
      const pB1 = getCliffPoint(b.x, b.z, by, t1, printableFlat);

      const cA0 = getCliffRGB(pA0.x, pA0.y, pA0.z, t0, aRimRGB);
      const cB0 = getCliffRGB(pB0.x, pB0.y, pB0.z, t0, bRimRGB);
      const cA1 = getCliffRGB(pA1.x, pA1.y, pA1.z, t1, aRimRGB);
      const cB1 = getCliffRGB(pB1.x, pB1.y, pB1.z, t1, bRimRGB);

      // Outward-facing triangles: (A0, A1, B1) and (A0, B1, B0)
      cliffPos.push(
        pA0.x, pA0.y, pA0.z,
        pA1.x, pA1.y, pA1.z,
        pB1.x, pB1.y, pB1.z
      );
      cliffCol.push(...cA0, ...cA1, ...cB1);
      cliffUv.push(ua, t0, ua, t1, ub, t1);

      if (t1 < 0.999 || printableFlat) {
        cliffPos.push(
          pA0.x, pA0.y, pA0.z,
          pB1.x, pB1.y, pB1.z,
          pB0.x, pB0.y, pB0.z
        );
        cliffCol.push(...cA0, ...cB1, ...cB0);
        cliffUv.push(ua, t0, ub, t1, ub, t0);
      }
    }

    // If printable flat mode, also close the bottom plate downward (-Y normal)
    if (printableFlat) {
      const pA = getCliffPoint(a.x, a.z, ay, 1.0, true);
      const pB = getCliffPoint(b.x, b.z, by, 1.0, true);
      const sp = getMedialSpine((a.z + b.z) * 0.5);
      // Downward-facing normal
      flatCapPos.push(
        pA.x, pA.y, pA.z,
        sp.x, -1.35, sp.z,
        pB.x, pB.y, pB.z
      );
      flatCapCol.push(0.32, 0.20, 0.12, 0.32, 0.20, 0.12, 0.32, 0.20, 0.12);
    }
  }

  const cliffGeo = new THREE.BufferGeometry();
  cliffGeo.setAttribute('position', new THREE.Float32BufferAttribute(cliffPos, 3));
  cliffGeo.setAttribute('color', new THREE.Float32BufferAttribute(cliffCol, 3));
  cliffGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cliffUv, 2));
  // Non-indexed flat-faceted shading gives crisp geological rock cliff catchlights!
  cliffGeo.computeVertexNormals();

  const topMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.FrontSide,
  });

  const cliffMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures.cliffStrata || null,
    roughness: 0.92,
    metalness: 0.04,
    flatShading: true,
  });

  const group = new THREE.Group();
  group.name = 'SriLankaTerrain';

  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.name = 'IslandTopSurface';
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  group.add(topMesh);

  const cliffMesh = new THREE.Mesh(cliffGeo, cliffMat);
  cliffMesh.name = 'IslandFloatingCliff';
  cliffMesh.castShadow = true;
  cliffMesh.receiveShadow = true;
  group.add(cliffMesh);

  if (printableFlat && flatCapPos.length > 0) {
    const capGeo = new THREE.BufferGeometry();
    capGeo.setAttribute('position', new THREE.Float32BufferAttribute(flatCapPos, 3));
    capGeo.setAttribute('color', new THREE.Float32BufferAttribute(flatCapCol, 3));
    capGeo.computeVertexNormals();
    const capMesh = new THREE.Mesh(capGeo, cliffMat);
    capMesh.name = 'PrintableBottomCap';
    group.add(capMesh);
  }

  return group;
}

// Sculpted angular rocky boulders clinging to the floating underside for bold dramatic facets
function buildUndersideCrags(rng) {
  const group = new THREE.Group();
  group.name = 'UndersideRockCrags';

  const colors = [0x9e5c2c, 0xb87038, 0x7d4520, 0x633619, 0xc77d42];
  const mats = colors.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.94,
        metalness: 0.04,
        flatShading: true,
      })
  );

  // Sample perimeter points biased toward south/west/east dramatic showcase cliff
  const total = COAST_POINTS.length;
  for (let i = 0; i < 68; i++) {
    const idx = Math.floor(rng() * total);
    const [rx, rz] = COAST_POINTS[idx];
    // Denser on dramatic southern front
    if (rz < -3.5 && rng() < 0.55) continue;

    const t = 0.16 + rng() * 0.68;
    const ry = getTerrainHeight(rx, rz, 0);
    const pt = getCliffPoint(rx, rz, ry, t, false);

    const sx = 0.24 + rng() * 0.48;
    const sy = 0.28 + rng() * 0.68;
    const sz = 0.22 + rng() * 0.42;

    const geo = new THREE.DodecahedronGeometry(1, 0);
    // Slightly roughen each rock chunk
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const vx = pos.getX(v);
      const vy = pos.getY(v);
      const vz = pos.getZ(v);
      const j = 0.78 + noise2D(vx * 2.5 + i, vz * 2.5 + vy * 1.9) * 0.44;
      pos.setXYZ(v, vx * sx * j, vy * sy * j, vz * sz * j);
    }
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, mats[i % mats.length]);
    mesh.position.set(pt.x, pt.y - 0.05, pt.z);
    mesh.rotation.set(rng() * 1.4, rng() * Math.PI * 2, rng() * 1.4);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // A few tiny floating pebbles hovering just beneath the keel for extra magical floating feel!
  for (let i = 0; i < 14; i++) {
    const px = -3.8 + rng() * 7.8;
    const pz = 2.0 + rng() * 5.6;
    if (sampleIslandSDF(px, pz) > -0.3) continue;
    const py = -2.8 - rng() * 1.35;
    const r = 0.08 + rng() * 0.14;
    const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mats[i % mats.length]);
    mesh.position.set(px, py, pz);
    mesh.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    mesh.userData = { floatPhase: rng() * Math.PI * 2, baseY: py };
    group.add(mesh);
  }

  return group;
}

// Organic gnarled branching hanging tree roots dangling beneath the floating island cliff
function buildHangingRoots(rng) {
  const group = new THREE.Group();
  group.name = 'HangingRoots';

  const rootMat = new THREE.MeshStandardMaterial({
    color: 0x704322,
    roughness: 0.9,
    metalness: 0.02,
  });
  const fineMat = new THREE.MeshStandardMaterial({
    color: 0x8a562e,
    roughness: 0.88,
    metalness: 0.02,
  });

  // Helper to create tapered tube along CatmullRomCurve3
  function makeTaperedTube(points, rStart, rEnd, tubularSegs = 12, radialSegs = 5) {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, tubularSegs, 1, radialSegs, false);
    const pos = geo.attributes.position;
    const frames = curve.computeFrenetFrames(tubularSegs, false);
    for (let i = 0; i <= tubularSegs; i++) {
      const u = i / tubularSegs;
      const rad = lerp(rStart, rEnd, Math.pow(u, 0.85));
      const c = curve.getPointAt(u);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      for (let j = 0; j <= radialSegs; j++) {
        const theta = (j / radialSegs) * Math.PI * 2;
        const sin = Math.sin(theta);
        const cos = -Math.cos(theta);
        const idx = i * (radialSegs + 1) + j;
        pos.setXYZ(
          idx,
          c.x + rad * (cos * N.x + sin * B.x),
          c.y + rad * (cos * N.y + sin * B.y),
          c.z + rad * (cos * N.z + sin * B.z)
        );
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  // Place clusters of iconic hanging roots along south, SW, SE cliff walls (matching the illustration!)
  const anchorClusters = [
    [-4.1, 6.7], [-3.2, 7.2], [-2.1, 7.7], [-1.3, 7.9],
    [-0.3, 7.9], [0.8, 7.7], [1.9, 7.3], [3.1, 6.9],
    [4.0, 6.2], [4.9, 5.2], [5.5, 3.8], [-4.6, 5.2],
    [-4.8, 3.7], [5.8, 1.8], [1.2, 5.8], [-2.4, 5.6],
  ];

  for (let cIdx = 0; cIdx < anchorClusters.length; cIdx++) {
    const [ax, az] = anchorClusters[cIdx];
    const count = 2 + (cIdx % 2);
    for (let k = 0; k < count; k++) {
      const ox = ax + (rng() - 0.5) * 0.65;
      const oz = az + (rng() - 0.5) * 0.55;
      const ry = getTerrainHeight(ox, oz);
      const tStart = 0.28 + rng() * 0.28;
      const sp = getCliffPoint(ox, oz, ry, tStart, false);

      const len = 1.05 + rng() * 1.45;
      const pts = [];
      const segs = 5;
      let cx = sp.x, cy = sp.y + 0.15, cz = sp.z;
      for (let s = 0; s <= segs; s++) {
        pts.push(new THREE.Vector3(cx, cy, cz));
        cx += (rng() - 0.5) * 0.26;
        cz += (rng() - 0.5) * 0.22;
        cy -= len / segs;
      }

      const r0 = 0.042 + rng() * 0.032;
      const mainGeo = makeTaperedTube(pts, r0, 0.008, 11, 5);
      const mainMesh = new THREE.Mesh(mainGeo, rootMat);
      mainMesh.userData = { swayPhase: rng() * Math.PI * 2, swayAmp: 0.015 + rng() * 0.02 };
      group.add(mainMesh);

      // 1-2 forked fine rootlets splitting off mid-way
      const branches = 1 + (rng() > 0.45 ? 1 : 0);
      for (let b = 0; b < branches; b++) {
        const startIdx = 1 + Math.floor(rng() * 2);
        const bp = pts[startIdx];
        const bLen = len * (0.42 + rng() * 0.28);
        const dirX = (rng() - 0.5) * 0.48;
        const dirZ = (rng() - 0.5) * 0.42;
        const bPts = [
          bp.clone(),
          new THREE.Vector3(bp.x + dirX * 0.5, bp.y - bLen * 0.35, bp.z + dirZ * 0.5),
          new THREE.Vector3(bp.x + dirX * 0.9, bp.y - bLen * 0.72, bp.z + dirZ * 0.85),
          new THREE.Vector3(bp.x + dirX * 1.15 + (rng() - 0.5) * 0.15, bp.y - bLen, bp.z + dirZ * 1.05),
        ];
        const bGeo = makeTaperedTube(bPts, r0 * 0.58, 0.005, 8, 4);
        const bMesh = new THREE.Mesh(bGeo, fineMat);
        group.add(bMesh);
      }
    }
  }

  return group;
}

// Sculpted stepped 3D emerald tea terrace domes solidly rooted beneath Ella & Nine Arch Bridge
function buildTeaTerraceMounds() {
  const group = new THREE.Group();
  group.name = 'TeaTerraceHills';

  const shades = [0x1c6614, 0x2f871c, 0x45a324, 0x267518];
  const mats = shades.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.88,
        metalness: 0.02,
      })
  );

  // Each tier extends firmly all the way downward into the ground so ZERO floating overhangs ever occur!
  const mounds = [
    // Prominent smooth emerald stepped cone terrace nestled below the right arch of Nine Arch Bridge
    { cx: 0.68, cz: 5.56, rx: 0.96, rz: 0.68, tiers: 7, bottomY: 0.25, topBaseY: 0.68, stepH: 0.088, rot: -0.22 },
    // Broad sweeping western tea hill terraces left of Nine Arch Bridge
    { cx: -2.02, cz: 5.22, rx: 1.05, rz: 0.82, tiers: 7, bottomY: 0.25, topBaseY: 0.68, stepH: 0.092, rot: 0.32 },
  ];

  mounds.forEach((m, mi) => {
    for (let t = 0; t < m.tiers; t++) {
      const f = t / m.tiers;
      const rFactor = Math.pow(1 - f * 0.84, 0.88);
      const rx = m.rx * rFactor;
      const rz = m.rz * rFactor;
      if (rx < 0.14) continue;

      const tierTop = m.topBaseY + (t + 1) * m.stepH;
      const depth = t === 0 ? tierTop - m.bottomY : m.stepH * 1.45;
      const startY = tierTop - depth;

      const shape = new THREE.Shape();
      const segs = 28;
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const wobble = 1 + Math.sin(a * 3 + mi * 2.1 + t * 0.25) * 0.06 + Math.cos(a * 2 - mi) * 0.04;
        const px = Math.cos(a) * rx * wobble;
        const py = Math.sin(a) * rz * wobble;
        if (s === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
      }

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.02,
        bevelSegments: 2,
      });
      geo.rotateX(-Math.PI / 2);

      const mesh = new THREE.Mesh(geo, mats[(t + mi) % mats.length]);
      mesh.position.set(m.cx, startY, m.cz);
      mesh.rotation.y = m.rot;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  });

  // Subtle weathered rocky outcrop tucked naturally into Ella Rock ridge
  const ex = -1.62, ez = 3.85;
  const ey = getTerrainHeight(ex, ez);
  const crestMat = new THREE.MeshStandardMaterial({ color: 0x6f756e, roughness: 0.92, flatShading: true });
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 7), crestMat);
  crest.scale.set(1.1, 1.0, 0.9);
  crest.position.set(ex, ey + 0.04, ez);
  crest.rotation.y = 0.5;
  crest.castShadow = true;
  group.add(crest);

  return group;
}

// Kandy Lake, Yala watering hole, and recessed coastal lagoon pools (Trincomalee bay & Jaffna lagoon)
function buildInlandWater() {
  const group = new THREE.Group();
  group.name = 'InlandWater';

  const lakeMat = new THREE.MeshStandardMaterial({
    color: 0x2ba9b5,
    roughness: 0.14,
    metalness: 0.25,
    emissive: 0x0a3942,
    emissiveIntensity: 0.25,
  });

  // Kandy Lake ellipse
  const lakeGeo = new THREE.CylinderGeometry(1, 1, 0.06, 36);
  lakeGeo.scale(KANDY_LAKE.rx * 0.96, 1, KANDY_LAKE.rz * 0.96);
  const lake = new THREE.Mesh(lakeGeo, lakeMat);
  lake.name = 'KandyLakeWater';
  lake.position.set(KANDY_LAKE.x, KANDY_LAKE.waterY, KANDY_LAKE.z);
  lake.receiveShadow = true;
  group.add(lake);

  // Tiny palm island in center of Kandy Lake (Diyatilaka Mandapaya / Joy Island)
  const islandGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.12, 12);
  const islandMat = new THREE.MeshStandardMaterial({ color: 0x457d28, roughness: 0.85 });
  const joyIsland = new THREE.Mesh(islandGeo, islandMat);
  joyIsland.position.set(KANDY_LAKE.x + 0.14, KANDY_LAKE.waterY + 0.04, KANDY_LAKE.z + 0.02);
  group.add(joyIsland);

  // Gregory Lake (Nuwara Eliya — serene cool sapphire-blue highland lake!)
  const gregMat = new THREE.MeshStandardMaterial({
    color: 0x2b8db8,
    roughness: 0.12,
    metalness: 0.28,
    emissive: 0x092c40,
    emissiveIntensity: 0.22,
  });
  const gregGeo = new THREE.CylinderGeometry(1, 1, 0.06, 30);
  gregGeo.scale(GREGORY_LAKE.rx * 0.96, 1, GREGORY_LAKE.rz * 0.96);
  const gregLake = new THREE.Mesh(gregGeo, gregMat);
  gregLake.name = 'GregoryLakeWater';
  gregLake.position.set(GREGORY_LAKE.x, GREGORY_LAKE.waterY, GREGORY_LAKE.z);
  gregLake.receiveShadow = true;
  group.add(gregLake);

  // Yala watering hole
  const pondGeo = new THREE.CylinderGeometry(0.32, 0.30, 0.04, 18);
  pondGeo.scale(1.15, 1, 0.82);
  const pondMat = new THREE.MeshStandardMaterial({
    color: 0x3b8f8c,
    roughness: 0.18,
    metalness: 0.15,
  });
  const pond = new THREE.Mesh(pondGeo, pondMat);
  pond.position.set(3.78, getTerrainHeight(3.78, 5.22) + 0.015, 5.22);
  group.add(pond);

  // Crystalline turquoise shallow water lens inside Trincomalee natural harbor notch (looks gorgeous even isolated!)
  const lagoonMat = new THREE.MeshStandardMaterial({
    color: 0x42cbd4,
    roughness: 0.14,
    metalness: 0.18,
    transparent: true,
    opacity: 0.82,
  });
  const trincoGeo = new THREE.CylinderGeometry(0.74, 0.68, 0.08, 20);
  trincoGeo.scale(1.15, 1, 0.88);
  const trincoPool = new THREE.Mesh(trincoGeo, lagoonMat);
  trincoPool.position.set(3.85, 0.06, -2.90);
  group.add(trincoPool);

  // Jaffna lagoon turquoise pocket
  const jaffnaGeo = new THREE.CylinderGeometry(0.85, 0.78, 0.07, 20);
  jaffnaGeo.scale(1.25, 1, 0.68);
  const jaffnaPool = new THREE.Mesh(jaffnaGeo, lagoonMat);
  jaffnaPool.position.set(-1.72, 0.05, -8.82);
  group.add(jaffnaPool);

  return group;
}

// Small sandy coral islet off NW Jaffna (Karainagar / Delft hint from the image)
function buildJaffnaIslet(printableFlat = false) {
  const shape = new THREE.Shape();
  JAFFNA_ISLET.forEach(([x, z], i) => {
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  const sandGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  sandGeo.rotateX(-Math.PI / 2);
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xeddba9, roughness: 0.88 });
  const group = new THREE.Group();
  group.name = 'JaffnaCoralIslet';

  const top = new THREE.Mesh(sandGeo, sandMat);
  top.position.y = 0.02;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  if (!printableFlat) {
    const rockGeo = new THREE.ConeGeometry(0.45, 0.85, 7);
    rockGeo.rotateX(Math.PI);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b3d1f, roughness: 0.92, flatShading: true });
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(-2.92, -0.38, -8.52);
    group.add(rock);
  }

  return group;
}

export function buildIsland({ step = 0.14, printableFlat = false, textures = {} } = {}) {
  const rng = createRNG(48021972);
  const root = new THREE.Group();
  root.name = 'SriLankaFloatingIsland';

  root.add(buildMainTerrainAndCliff({ step, printableFlat, textures }));
  root.add(buildTeaTerraceMounds());

  if (!printableFlat) {
    root.add(buildUndersideCrags(rng));
    root.add(buildHangingRoots(rng));
    root.add(buildInlandWater());
    root.add(buildJaffnaIslet(false));
  }

  return root;
}
