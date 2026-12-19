// landmarks.js — Phase 6.1: the Sri Lanka landmark system, v2.
//
// v2 fixes from Sampath's screenshot review of v1: the flat
// bright "plate" discs are GONE (replaced by low earth mounds in
// muted tones that blend with the real satellite ground), the
// models are ~20% smaller so they sit ON the land instead of
// looking placed on it, buildings get a stone plinth that sinks
// into the slope (nothing floats or perches — Kandy included),
// Sigiriya is taller and narrower like the real rock, Adam's
// Peak gets a rocky summit cap, and the whole palette is muted
// towards the satellite photo's tones.
//
// Every famous place gets its own distinctive 3D model at its
// REAL coordinates. The models are built faithfully from
// reference photography with Three.js geometry — they are NOT
// photogrammetry, and the site never claims they are.
//
// REPLACING A MODEL WITH A REAL ONE: drop a GLB file at
//   client/public/models/<slug>.glb
// and it is loaded INSTEAD of the built-in model, at the same
// position, rotation and scale. Nothing else to change.
//
// buildLandmarks(THREE, scene, worldPos, sampleHeight) is called
// by TripMap3D once the terrain is ready.

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ---------- shared materials (muted, satellite-blended) ----------
function makeMats(THREE) {
  function std(color, rough, metal, emissive) {
    const m = new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.95 : rough, metalness: metal || 0 });
    if (emissive) { m.emissive = new THREE.Color(emissive.color); m.emissiveIntensity = emissive.i; }
    return m;
  }
  return {
    rock: std(0x84705c, 1),
    rockDark: std(0x695842, 1),
    cliff: std(0x77664f, 1),
    stone: std(0x948a7a, 1),
    brick: std(0x96573f, 1),
    white: std(0xefece2, 0.8),
    cream: std(0xe7dcc4, 0.9),
    gold: std(0xc79a3f, 0.4, 0.55),
    roof: std(0x874638, 0.9),
    roofDark: std(0x59413a, 0.95),
    green: std(0x406f31, 1),
    greenDeep: std(0x2f5527, 1),
    tea1: std(0x4c7a33, 1),
    tea2: std(0x3c652c, 1),
    grass: std(0x767f40, 1),
    sand: std(0xdcc693, 1),
    redEarth: std(0x9c5f3a, 1),
    water: std(0x3d869e, 0.3, 0.1),
    trunk: std(0x71563c, 1),
    trainBlue: std(0x2a5298, 0.55, 0.15),
    lightWarm: std(0xffd98a, 0.4, 0, { color: 0xffb84d, i: 0.9 }),
  };
}

// ---------- small mesh helpers ----------
function box(THREE, M, mat, w, h, d, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (ry) m.rotation.y = ry;
  return m;
}
function cyl(THREE, M, mat, rt, rb, h, x, y, z, seg) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 14), mat);
  m.position.set(x, y, z);
  return m;
}
function cone(THREE, M, mat, r, h, x, y, z, seg) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 14), mat);
  m.position.set(x, y, z);
  return m;
}
function dome(THREE, M, mat, r, x, y, z, sy) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  m.position.set(x, y, z);
  if (sy) m.scale.y = sy;
  return m;
}
// a low earth mound instead of a flat plate — a squashed dome
// whose footprint reaches the full radius at ground level
function mound(THREE, M, mat, r) {
  const m = dome(THREE, M, mat, r, 0, 0, 0);
  m.scale.y = 0.32;
  return m;
}
// a stone plinth that sinks deep into the slope so a building
// always looks grounded, even on a hillside
function plinth(THREE, M, w, d) {
  return box(THREE, M, M.stone, w, 0.42, d, 0, -0.14, 0);
}
function palm(THREE, M, h) {
  const g = new THREE.Group();
  const trunk = cyl(THREE, M, M.trunk, 0.015, 0.024, h, 0, h / 2, 0, 6);
  trunk.rotation.z = 0.1;
  g.add(trunk);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), M.green);
  crown.scale.set(1.25, 0.42, 1.25);
  crown.position.set(h * 0.1, h + 0.03, 0);
  g.add(crown);
  return g;
}
function stupa(THREE, M, r, mat) {
  const g = new THREE.Group();
  g.add(cyl(THREE, M, mat, r * 1.12, r * 1.2, r * 0.34, 0, r * 0.17, 0, 22));
  g.add(cyl(THREE, M, mat, r * 0.98, r * 1.05, r * 0.22, 0, r * 0.45, 0, 22));
  g.add(dome(THREE, M, mat, r * 0.92, 0, r * 0.52, 0));
  g.add(cyl(THREE, M, mat, r * 0.2, r * 0.3, r * 0.22, 0, r * 1.5, 0, 10));
  g.add(cone(THREE, M, M.gold, r * 0.13, r * 0.42, 0, r * 1.8, 0, 10));
  return g;
}

// ---------- the 18 landmark builders (v2) ----------

function buildSigiriya(THREE, M) {
  const g = new THREE.Group();
  // taller, narrower — the real rock rises almost vertically
  g.add(cyl(THREE, M, M.rock, 0.25, 0.41, 0.72, 0, 0.36, 0, 9));
  g.add(cyl(THREE, M, M.rockDark, 0.28, 0.32, 0.09, 0, 0.72, 0, 9));
  g.add(cyl(THREE, M, M.green, 0.265, 0.265, 0.03, 0, 0.78, 0, 18));
  g.add(box(THREE, M, M.white, 0.11, 0.045, 0.09, 0.03, 0.815, 0));
  g.add(box(THREE, M, M.cream, 0.08, 0.035, 0.07, -0.09, 0.81, 0.05));
  // gardens hug the rock now — thin dark rings, no plates
  g.add(cyl(THREE, M, M.greenDeep, 0.47, 0.52, 0.035, 0, 0.018, 0, 18));
  g.add(cyl(THREE, M, M.tea2, 0.42, 0.45, 0.03, 0, 0.045, 0, 18));
  g.add(cyl(THREE, M, M.water, 0.09, 0.09, 0.012, 0.27, 0.06, 0.17, 12));
  return g;
}

function buildTempleTooth(THREE, M) {
  const g = new THREE.Group();
  g.add(plinth(THREE, M, 0.62, 0.4));
  g.add(box(THREE, M, M.white, 0.52, 0.16, 0.3, 0, 0.09, 0));
  g.add(box(THREE, M, M.cream, 0.58, 0.05, 0.36, 0, 0.035, 0));
  const roof = cone(THREE, M, M.roof, 0.34, 0.13, 0, 0.235, 0, 4);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.25, 1, 0.75);
  g.add(roof);
  const canopy = cone(THREE, M, M.gold, 0.13, 0.09, 0.02, 0.27, 0, 4);
  canopy.rotation.y = Math.PI / 4;
  g.add(canopy);
  // Pattirippuwa — the octagonal tower
  g.add(cyl(THREE, M, M.white, 0.085, 0.095, 0.3, 0.34, 0.16, 0.1, 8));
  g.add(cone(THREE, M, M.roofDark, 0.12, 0.12, 0.34, 0.37, 0.1, 8));
  // moat wall in front
  g.add(box(THREE, M, M.white, 0.62, 0.07, 0.03, 0, 0.045, 0.24));
  g.add(box(THREE, M, M.water, 0.62, 0.012, 0.07, 0, 0.012, 0.29));
  return g;
}

function buildAmbuluwawa(THREE, M) {
  const g = new THREE.Group();
  g.add(mound(THREE, M, M.greenDeep, 0.34));
  const levels = 7;
  for (let i = 0; i < levels; i++) {
    const r = 0.13 - i * 0.013;
    g.add(cyl(THREE, M, M.white, r, r + 0.012, 0.1, 0, 0.1 + i * 0.1, 0, 14));
  }
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const a = t * Math.PI * 5.2;
    const r = 0.155 - t * 0.075;
    pts.push(new THREE.Vector3(Math.cos(a) * r, 0.07 + t * 0.68, Math.sin(a) * r));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 72, 0.016, 6, false), M.cream));
  g.add(cone(THREE, M, M.white, 0.075, 0.16, 0, 0.85, 0, 12));
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), M.gold);
  tip.position.y = 0.96;
  g.add(tip);
  return g;
}

function buildDambulla(THREE, M) {
  const g = new THREE.Group();
  const rock = dome(THREE, M, M.rock, 0.52, 0, -0.06, 0, 0.62);
  rock.scale.x = 1.25;
  g.add(rock);
  g.add(box(THREE, M, M.stone, 0.58, 0.34, 0.2, 0, -0.12, 0.34));
  g.add(box(THREE, M, M.white, 0.56, 0.11, 0.14, 0, 0.06, 0.34));
  g.add(box(THREE, M, M.gold, 0.58, 0.03, 0.16, 0, 0.13, 0.34));
  for (let i = -2; i <= 2; i++) {
    g.add(box(THREE, M, M.roofDark, 0.05, 0.07, 0.02, i * 0.1, 0.055, 0.42));
  }
  const st = stupa(THREE, M, 0.11, M.white);
  st.position.set(-0.42, 0, 0.3);
  g.add(st);
  return g;
}

function buildNineArch(THREE, M) {
  const g = new THREE.Group();
  // no mound — the bridge spans the valley; piers sink deep
  const deck = box(THREE, M, M.stone, 0.92, 0.05, 0.13, 0, 0.36, 0);
  g.add(deck);
  for (let i = 0; i < 9; i++) {
    const x = -0.4 + i * 0.1;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.016, 8, 14, Math.PI), M.stone);
    arch.position.set(x + 0.05, 0.28, 0.055);
    g.add(arch);
    const arch2 = arch.clone();
    arch2.position.z = -0.055;
    g.add(arch2);
    g.add(box(THREE, M, M.stone, 0.028, 0.44, 0.12, x, 0.13, 0));
  }
  g.add(box(THREE, M, M.stone, 0.028, 0.44, 0.12, 0.45, 0.13, 0));
  g.add(box(THREE, M, M.trainBlue, 0.2, 0.05, 0.05, -0.12, 0.415, 0));
  g.add(box(THREE, M, M.trainBlue, 0.16, 0.05, 0.05, 0.11, 0.415, 0));
  g.add(box(THREE, M, M.white, 0.2, 0.015, 0.052, -0.12, 0.445, 0));
  return g;
}

function buildLittleAdamsPeak(THREE, M) {
  const g = new THREE.Group();
  g.add(cone(THREE, M, M.tea1, 0.42, 0.5, 0, 0.25, 0, 7));
  g.add(cone(THREE, M, M.tea2, 0.28, 0.34, 0.28, 0.17, 0.1, 7));
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    pts.push(new THREE.Vector3(-0.32 + t * 0.56, 0.05 + t * 0.42, 0.19 - t * 0.32));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.011, 5, false), M.sand));
  g.add(box(THREE, M, M.white, 0.045, 0.035, 0.045, 0.01, 0.51, -0.02));
  return g;
}

function buildEllaRock(THREE, M) {
  const g = new THREE.Group();
  g.add(cyl(THREE, M, M.cliff, 0.4, 0.48, 0.44, 0, 0.22, 0, 7));
  g.add(cyl(THREE, M, M.greenDeep, 0.41, 0.41, 0.04, 0, 0.46, 0, 14));
  g.add(box(THREE, M, M.rockDark, 0.48, 0.32, 0.06, 0, 0.19, 0.38));
  return g;
}

function buildNuwaraEliya(THREE, M) {
  const g = new THREE.Group();
  g.add(mound(THREE, M, M.greenDeep, 0.52));
  g.add(cyl(THREE, M, M.tea2, 0.4, 0.44, 0.04, 0, 0.1, 0, 18));
  g.add(cyl(THREE, M, M.tea1, 0.31, 0.35, 0.04, 0, 0.14, 0, 18));
  g.add(cyl(THREE, M, M.tea2, 0.23, 0.26, 0.04, 0, 0.18, 0, 18));
  g.add(box(THREE, M, M.white, 0.22, 0.09, 0.13, 0.05, 0.245, 0.02));
  const rf = cone(THREE, M, M.roofDark, 0.16, 0.075, 0.05, 0.325, 0.02, 4);
  rf.rotation.y = Math.PI / 4;
  g.add(rf);
  g.add(box(THREE, M, M.roof, 0.09, 0.06, 0.08, -0.28, 0.14, -0.18));
  g.add(box(THREE, M, M.white, 0.07, 0.05, 0.06, -0.34, 0.125, 0.16));
  return g;
}

function buildHortonPlains(THREE, M) {
  const g = new THREE.Group();
  g.add(mound(THREE, M, M.grass, 0.55));
  // World's End — the sheer cliff edge
  g.add(box(THREE, M, M.rockDark, 0.58, 0.3, 0.1, 0, -0.02, 0.4));
  for (let i = 0; i < 4; i++) {
    const t = cone(THREE, M, M.greenDeep, 0.085, 0.2, -0.33 + i * 0.21, 0.14, -0.14 + (i % 2) * 0.18, 7);
    t.rotation.z = 0.16;
    g.add(t);
  }
  return g;
}

function buildKnuckles(THREE, M) {
  const g = new THREE.Group();
  g.add(mound(THREE, M, M.greenDeep, 0.56));
  const peaks = [[-0.32, 0.4, 0.28], [-0.11, 0.54, 0.34], [0.11, 0.48, 0.31], [0.32, 0.36, 0.26], [0.0, 0.32, -0.2]];
  peaks.forEach(function (p) {
    g.add(cone(THREE, M, M.greenDeep, p[2], p[1], p[0], p[1] / 2 + 0.03, p[2] > 0.28 ? 0 : -0.14, 5));
    g.add(cone(THREE, M, M.rock, p[2] * 0.45, p[1] * 0.4, p[0], p[1] * 0.82 + 0.03, p[2] > 0.28 ? 0 : -0.14, 5));
  });
  return g;
}

function buildGalleFort(THREE, M) {
  const g = new THREE.Group();
  g.add(cyl(THREE, M, M.sand, 0.48, 0.53, 0.03, 0, 0.015, 0, 18));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const a2 = ((i + 1) / 5) * Math.PI * 2 + 0.3;
    const mx = (Math.cos(a) + Math.cos(a2)) / 2 * 0.4;
    const mz = (Math.sin(a) + Math.sin(a2)) / 2 * 0.4;
    const len = Math.hypot(Math.cos(a2) - Math.cos(a), Math.sin(a2) - Math.sin(a)) * 0.4;
    const wall = box(THREE, M, M.stone, len + 0.04, 0.11, 0.05, mx, 0.07, mz);
    wall.rotation.y = -Math.atan2(Math.sin(a2) - Math.sin(a), Math.cos(a2) - Math.cos(a));
    g.add(wall);
  }
  g.add(cyl(THREE, M, M.white, 0.033, 0.047, 0.4, 0.28, 0.23, 0.28, 12));
  g.add(cyl(THREE, M, M.roofDark, 0.047, 0.047, 0.05, 0.28, 0.45, 0.28, 12));
  g.add(box(THREE, M, M.cream, 0.085, 0.28, 0.085, -0.26, 0.17, -0.19));
  g.add(cone(THREE, M, M.roofDark, 0.075, 0.085, -0.26, 0.35, -0.19, 4));
  g.add(box(THREE, M, M.white, 0.15, 0.085, 0.1, 0.02, 0.07, -0.05));
  g.add(box(THREE, M, M.roof, 0.17, 0.03, 0.12, 0.02, 0.125, -0.05));
  g.add(box(THREE, M, M.cream, 0.11, 0.075, 0.09, -0.11, 0.065, 0.13));
  g.add(box(THREE, M, M.roof, 0.13, 0.03, 0.11, -0.11, 0.115, 0.13));
  return g;
}

function buildYala(THREE, M) {
  const g = new THREE.Group();
  // flat savanna — no mound; pieces sit straight on the ground
  const spots = [[-0.28, -0.09], [0.05, 0.2], [0.3, -0.16], [-0.11, 0.04]];
  spots.forEach(function (s) {
    g.add(cyl(THREE, M, M.trunk, 0.014, 0.02, 0.24, s[0], 0.1, s[1], 6));
    g.add(cyl(THREE, M, M.green, 0.13, 0.09, 0.045, s[0], 0.24, s[1], 10));
  });
  const rock = dome(THREE, M, M.rock, 0.15, 0.2, 0, -0.23, 0.5);
  g.add(rock);
  g.add(cyl(THREE, M, M.sand, 0.18, 0.2, 0.018, -0.2, 0.006, 0.22, 14));
  g.add(cyl(THREE, M, M.water, 0.11, 0.11, 0.012, -0.2, 0.018, 0.22, 14));
  return g;
}

function buildAdamsPeak(THREE, M) {
  const g = new THREE.Group();
  g.add(cone(THREE, M, M.greenDeep, 0.5, 0.92, 0, 0.46, 0, 9));
  // rocky summit cap hugging the cone
  g.add(cone(THREE, M, M.rock, 0.19, 0.37, 0, 0.75, 0, 9));
  g.add(box(THREE, M, M.white, 0.085, 0.045, 0.085, 0, 0.945, 0));
  g.add(cone(THREE, M, M.gold, 0.032, 0.065, 0, 0.995, 0, 8));
  // the pilgrim path of lights winding to the summit
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const a = t * Math.PI * 3.4 + 0.6;
    const y = 0.04 + t * 0.86;
    const r = 0.5 * (1 - y / 0.92) + 0.02;
    pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  for (let i = 0; i <= 14; i++) {
    const p = curve.getPointAt(i / 14);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), M.lightWarm);
    dot.position.copy(p);
    g.add(dot);
  }
  return g;
}

function buildMirissa(THREE, M) {
  const g = new THREE.Group();
  const hill = dome(THREE, M, M.redEarth, 0.38, 0, -0.05, 0, 0.72);
  hill.scale.x = 1.3;
  g.add(hill);
  const tops = [[-0.14, 0.19], [0.05, 0.24], [0.19, 0.17], [-0.02, 0.28], [0.11, 0.22], [-0.22, 0.13]];
  tops.forEach(function (t) {
    const p = palm(THREE, M, 0.28);
    p.position.set(t[0], t[1], (Math.abs(t[0]) % 0.13) - 0.05);
    g.add(p);
  });
  return g;
}

function buildUnawatuna(THREE, M) {
  const g = new THREE.Group();
  const bay = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 20, Math.PI * 0.95), M.sand);
  bay.rotation.x = Math.PI / 2;
  bay.rotation.z = Math.PI * 0.52;
  bay.position.y = 0.025;
  g.add(bay);
  g.add(cyl(THREE, M, M.water, 0.28, 0.28, 0.015, 0, 0.018, 0, 18));
  g.add(cone(THREE, M, M.green, 0.19, 0.23, -0.36, 0.115, -0.19, 9));
  const st = stupa(THREE, M, 0.08, M.white);
  st.position.set(-0.36, 0.21, -0.19);
  g.add(st);
  const p1 = palm(THREE, M, 0.22);
  p1.position.set(0.23, 0.02, 0.17);
  g.add(p1);
  const p2 = palm(THREE, M, 0.19);
  p2.position.set(0.31, 0.02, 0.05);
  g.add(p2);
  return g;
}

function buildPolonnaruwa(THREE, M) {
  const g = new THREE.Group();
  // the ancient city is flat ground — no mound
  const st = stupa(THREE, M, 0.23, M.brick);
  st.position.set(-0.13, 0.02, -0.07);
  g.add(st);
  g.add(box(THREE, M, M.brick, 0.28, 0.13, 0.04, 0.22, 0.09, 0.09));
  g.add(box(THREE, M, M.brick, 0.04, 0.09, 0.22, 0.35, 0.07, -0.02));
  g.add(box(THREE, M, M.brick, 0.19, 0.065, 0.04, 0.18, 0.055, -0.19));
  g.add(box(THREE, M, M.rock, 0.32, 0.12, 0.065, 0.04, 0.08, 0.28));
  return g;
}

function buildAnuradhapura(THREE, M) {
  const g = new THREE.Group();
  g.add(cyl(THREE, M, M.sand, 0.52, 0.55, 0.025, 0, 0.012, 0, 20));
  const big = stupa(THREE, M, 0.29, M.white);
  big.position.set(-0.07, 0.025, -0.04);
  g.add(big);
  const small = stupa(THREE, M, 0.12, M.white);
  small.position.set(0.3, 0.025, 0.19);
  g.add(small);
  g.add(cyl(THREE, M, M.trunk, 0.028, 0.042, 0.19, 0.28, 0.12, -0.21, 8));
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), M.greenDeep);
  canopy.scale.set(1.3, 0.55, 1.3);
  canopy.position.set(0.28, 0.28, -0.21);
  g.add(canopy);
  g.add(cyl(THREE, M, M.gold, 0.19, 0.19, 0.028, 0.28, 0.04, -0.21, 16));
  return g;
}

function buildPeradeniya(THREE, M) {
  const g = new THREE.Group();
  // a botanical garden is flat lawn — no mound, no plate
  g.add(box(THREE, M, M.sand, 0.085, 0.012, 0.8, 0, 0.006, 0));
  for (let i = 0; i < 5; i++) {
    const z = -0.32 + i * 0.16;
    const pl = palm(THREE, M, 0.28);
    pl.position.set(-0.1, 0, z);
    g.add(pl);
    const pr = palm(THREE, M, 0.28);
    pr.position.set(0.1, 0, z);
    g.add(pr);
  }
  g.add(cyl(THREE, M, M.trunk, 0.032, 0.047, 0.21, -0.28, 0.085, -0.23, 8));
  const fig = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 8), M.greenDeep);
  fig.scale.set(1.35, 0.4, 1.35);
  fig.position.set(-0.28, 0.24, -0.23);
  g.add(fig);
  g.add(cyl(THREE, M, M.water, 0.1, 0.1, 0.012, 0.28, 0.006, 0.24, 14));
  return g;
}

// ---------- registry: slug, name, REAL coordinates, scale ----------
export const LANDMARKS = [
  { slug: 'sigiriya', name: 'Sigiriya', lat: 7.9570, lng: 80.7603, s: 0.95, ry: 0.4, build: buildSigiriya },
  { slug: 'kandy', name: 'Temple of the Tooth', lat: 7.2936, lng: 80.6413, s: 0.8, ry: -0.5, build: buildTempleTooth },
  { slug: 'ambuluwawa', name: 'Ambuluwawa Tower', lat: 7.0909, lng: 80.5453, s: 0.78, ry: 0, build: buildAmbuluwawa },
  { slug: 'dambulla', name: 'Dambulla Cave Temple', lat: 7.8567, lng: 80.6492, s: 0.9, ry: 0.3, build: buildDambulla },
  { slug: 'nine-arch-bridge', name: 'Nine Arch Bridge', lat: 6.8768, lng: 81.0617, s: 0.8, ry: 0.65, build: buildNineArch },
  { slug: 'little-adams-peak', name: "Little Adam's Peak", lat: 6.8655, lng: 81.0480, s: 0.78, ry: 0, build: buildLittleAdamsPeak },
  { slug: 'ella-rock', name: 'Ella Rock', lat: 6.8540, lng: 81.0340, s: 0.85, ry: 0.2, build: buildEllaRock },
  { slug: 'nuwara-eliya', name: 'Nuwara Eliya', lat: 6.9497, lng: 80.7891, s: 0.8, ry: 0, build: buildNuwaraEliya },
  { slug: 'horton-plains', name: 'Horton Plains', lat: 6.8095, lng: 80.7948, s: 0.85, ry: 0.4, build: buildHortonPlains },
  { slug: 'knuckles', name: 'Knuckles Range', lat: 7.5417, lng: 80.7167, s: 0.95, ry: 0.3, build: buildKnuckles },
  { slug: 'galle-fort', name: 'Galle Fort', lat: 6.0300, lng: 80.2175, s: 0.85, ry: 0.2, build: buildGalleFort },
  { slug: 'yala', name: 'Yala National Park', lat: 6.4400, lng: 81.5000, s: 0.95, ry: 0, build: buildYala },
  { slug: 'adams-peak', name: "Adam's Peak", lat: 6.8096, lng: 80.4994, s: 0.9, ry: 0, build: buildAdamsPeak },
  { slug: 'mirissa', name: 'Coconut Tree Hill', lat: 5.9435, lng: 80.4597, s: 0.78, ry: 0, build: buildMirissa },
  { slug: 'unawatuna', name: 'Unawatuna Beach', lat: 6.0100, lng: 80.2500, s: 0.8, ry: 0.3, build: buildUnawatuna },
  { slug: 'polonnaruwa', name: 'Polonnaruwa', lat: 7.9470, lng: 81.0020, s: 0.9, ry: 0, build: buildPolonnaruwa },
  { slug: 'anuradhapura', name: 'Anuradhapura', lat: 8.3500, lng: 80.3964, s: 0.95, ry: 0, build: buildAnuradhapura },
  { slug: 'peradeniya', name: 'Peradeniya Gardens', lat: 7.2683, lng: 80.5963, s: 0.85, ry: 0.15, build: buildPeradeniya },
];

// ---------- placement + GLB swap-in ----------
export function buildLandmarks(THREE, scene, worldPos, sampleHeight) {
  const M = makeMats(THREE);
  const loader = new GLTFLoader();
  LANDMARKS.forEach(function (lm) {
    const wp = worldPos(lm.lat, lm.lng);
    const y = sampleHeight(wp.u, wp.v);
    const g = lm.build(THREE, M);
    g.position.set(wp.x, y - 0.05, wp.z);
    g.rotation.y = lm.ry || 0;
    g.scale.setScalar(lm.s || 1);
    g.traverse(function (o) {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    g.userData.landmarkSlug = lm.slug;
    scene.add(g);
    // A real model, if one is ever provided, replaces the built-in.
    loader.load('/models/' + lm.slug + '.glb',
      function (gltf) {
        const real = gltf.scene;
        real.position.copy(g.position);
        real.rotation.copy(g.rotation);
        real.scale.copy(g.scale);
        real.traverse(function (o) {
          if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
        });
        scene.remove(g);
        scene.add(real);
      },
      undefined,
      function () { /* no GLB yet — keep the built-in model */ }
    );
  });
}
