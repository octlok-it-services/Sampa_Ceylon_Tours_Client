import * as THREE from 'three';
import {
  GREGORY_LAKE,
  KANDY_LAKE,
  MOUNTAIN_PEAKS,
  YALA_TRACK,
  clamp,
  createRNG,
  getTerrainHeight,
  lerp,
  noise2D,
} from './geography.js';

// Helper to create an organic, detailed miniature Sri Lankan Elephant
function createElephant(scale = 1.0, hasTusks = true, colorHex = 0x5c5b59) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9, flatShading: true });
  const earMat = new THREE.MeshStandardMaterial({ color: 0x4f4d4b, roughness: 0.92, flatShading: true });
  const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.45 });

  // Torso (slightly arched back characteristic of Asian elephant)
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bodyMat);
  torso.scale.set(0.92, 0.92, 1.38);
  torso.position.set(0, 0.22, 0);
  torso.castShadow = true;
  g.add(torso);

  // 4 sturdy columnar legs
  const legGeo = new THREE.CylinderGeometry(0.042, 0.038, 0.21, 6);
  const legPos = [
    [-0.08, 0.10, 0.11],
    [0.08, 0.10, 0.11],
    [-0.08, 0.10, -0.11],
    [0.08, 0.10, -0.11],
  ];
  for (const [lx, ly, lz] of legPos) {
    const leg = new THREE.Mesh(legGeo, bodyMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = true;
    g.add(leg);
  }

  // Articulated head group (animated slight nod/sway)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.28, 0.20);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 9, 8), bodyMat);
  head.scale.set(0.92, 1.08, 0.95);
  head.castShadow = true;
  headGroup.add(head);

  // Twin twin-domed brow bump (signature Asian elephant head)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), bodyMat);
  dome.position.set(0, 0.065, -0.01);
  headGroup.add(dome);

  // Ears
  const earGeo = new THREE.BoxGeometry(0.025, 0.12, 0.095);
  const earL = new THREE.Mesh(earGeo, earMat);
  earL.position.set(-0.10, 0.0, -0.02);
  earL.rotation.y = -0.35;
  headGroup.add(earL);
  const earR = new THREE.Mesh(earGeo, earMat);
  earR.position.set(0.10, 0.0, -0.02);
  earR.rotation.y = 0.35;
  headGroup.add(earR);

  // Curved trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.01, 0.09),
    new THREE.Vector3(0, -0.09, 0.145),
    new THREE.Vector3(0, -0.18, 0.12),
    new THREE.Vector3(0, -0.22, 0.165),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 7, 0.028, 5, false), bodyMat);
  headGroup.add(trunk);

  // Curved white ivory tusks
  if (hasTusks) {
    const tuskGeo = new THREE.ConeGeometry(0.014, 0.10, 5);
    tuskGeo.rotateX(Math.PI * 0.42);
    const tL = new THREE.Mesh(tuskGeo, tuskMat);
    tL.position.set(-0.048, -0.05, 0.11);
    tL.rotation.y = -0.18;
    headGroup.add(tL);
    const tR = new THREE.Mesh(tuskGeo, tuskMat);
    tR.position.set(0.048, -0.05, 0.11);
    tR.rotation.y = 0.18;
    headGroup.add(tR);
  }

  g.add(headGroup);

  // Short tail
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.14, 4), bodyMat);
  tail.position.set(0, 0.18, -0.22);
  tail.rotation.x = 0.25;
  g.add(tail);

  g.scale.setScalar(scale);
  g.userData = { headGroup, earL, earR };
  return g;
}

// Open-top Yala Safari Jeep
function createSafariJeep(bodyColor = 0x5c6941) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.62, metalness: 0.15 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xded2b2, roughness: 0.85 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x222426, roughness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x99c2cf, roughness: 0.15, metalness: 0.5 });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff0be, emissive: 0xffd26b, emissiveIntensity: 0.4 });

  // Lower chassis
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.09, 0.36), bodyMat);
  hull.position.set(0, 0.085, 0);
  hull.castShadow = true;
  g.add(hull);

  // Hood slightly raised forward
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.04, 0.13), bodyMat);
  hood.position.set(0, 0.12, 0.105);
  g.add(hood);

  // Windshield
  const ws = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.075, 0.018), glassMat);
  ws.position.set(0, 0.165, 0.04);
  ws.rotation.x = -0.18;
  g.add(ws);

  // Safari rollcage pillars & canvas canopy top
  const pGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.10, 4);
  const posts = [
    [-0.08, 0.17, 0.03], [0.08, 0.17, 0.03],
    [-0.08, 0.17, -0.15], [0.08, 0.17, -0.15],
  ];
  for (const [px, py, pz] of posts) {
    const p = new THREE.Mesh(pGeo, darkMat);
    p.position.set(px, py, pz);
    g.add(p);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.022, 0.22), roofMat);
  canopy.position.set(0, 0.22, -0.06);
  canopy.castShadow = true;
  g.add(canopy);

  // 4 chunky off-road tires + spare
  const wGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.035, 10);
  wGeo.rotateZ(Math.PI / 2);
  const wheels = [
    [-0.095, 0.046, 0.11], [0.095, 0.046, 0.11],
    [-0.095, 0.046, -0.11], [0.095, 0.046, -0.11],
  ];
  for (const [wx, wy, wz] of wheels) {
    const w = new THREE.Mesh(wGeo, darkMat);
    w.position.set(wx, wy, wz);
    g.add(w);
  }
  const spare = new THREE.Mesh(wGeo, darkMat);
  spare.rotation.y = Math.PI / 2;
  spare.scale.setScalar(0.85);
  spare.position.set(0, 0.10, -0.19);
  g.add(spare);

  // Tiny headlights
  const hlGeo = new THREE.BoxGeometry(0.032, 0.022, 0.015);
  const hlL = new THREE.Mesh(hlGeo, lightMat);
  hlL.position.set(-0.055, 0.10, 0.18);
  g.add(hlL);
  const hlR = new THREE.Mesh(hlGeo, lightMat);
  hlR.position.set(0.055, 0.10, 0.18);
  g.add(hlR);

  return g;
}

// 1. COLOMBO — Iconic Lotus Tower (Nelum Kuluna), Modern Skyline, Port & Breakwater
function buildColombo(textures, animHandles) {
  const group = new THREE.Group();
  group.name = 'Landmark_Colombo';

  const baseY = 0.34;

  // --- LOTUS TOWER (NELUM KULUNA) ---
  const lotus = new THREE.Group();
  lotus.name = 'LotusTower';
  lotus.position.set(-4.88, baseY, 2.42);

  const podiumMat = new THREE.MeshStandardMaterial({ color: 0xd9dde0, roughness: 0.65 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4b9e44, roughness: 0.45, metalness: 0.12 });
  const petalOuterMat = new THREE.MeshStandardMaterial({
    color: 0xd94b91,
    roughness: 0.32,
    metalness: 0.25,
    emissive: 0xa81f66,
    emissiveIntensity: 0.18,
  });
  const petalInnerMat = new THREE.MeshStandardMaterial({
    color: 0xf07ab5,
    roughness: 0.28,
    metalness: 0.28,
    emissive: 0xc93b84,
    emissiveIntensity: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6bb4b, roughness: 0.3, metalness: 0.72 });
  const spireMat = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, roughness: 0.3, metalness: 0.55 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b3b,
    emissive: 0xff2222,
    emissiveIntensity: 1.5,
  });
  animHandles.lotusPetalMats.push(petalOuterMat, petalInnerMat);
  animHandles.lotusBeaconMat = beaconMat;

  // Stepped circular lotus podium
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 16), podiumMat);
  p1.position.y = 0.07;
  p1.castShadow = true;
  p1.receiveShadow = true;
  lotus.add(p1);
  const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.14, 16), stemMat);
  p2.position.y = 0.20;
  lotus.add(p2);

  // Base lotus petals hugging the podium
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bp = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 5), stemMat);
    bp.position.set(Math.cos(a) * 0.26, 0.22, Math.sin(a) * 0.26);
    bp.rotation.z = -Math.cos(a) * 0.45;
    bp.rotation.x = Math.sin(a) * 0.45;
    lotus.add(bp);
  }

  // Tall fluted green stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.135, 2.25, 14), stemMat);
  stem.position.y = 1.38;
  stem.castShadow = true;
  lotus.add(stem);

  // Green calyx collar transitioning into the blooming lotus bud
  const calyx = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.10, 0.34, 14), stemMat);
  calyx.position.y = 2.58;
  calyx.castShadow = true;
  lotus.add(calyx);

  // Inner glass purple-tinted observation tower core
  const podCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.24, 0.62, 12),
    new THREE.MeshStandardMaterial({
      color: 0x9b5ea8,
      roughness: 0.18,
      metalness: 0.65,
      emissive: 0x5c2378,
      emissiveIntensity: 0.25,
    })
  );
  podCore.position.y = 2.98;
  podCore.castShadow = true;
  lotus.add(podCore);

  // Outer blooming magenta lotus petals (8 sculpted curved leaves)
  const petalGeo = new THREE.SphereGeometry(0.14, 8, 8);
  petalGeo.scale(0.68, 2.35, 0.34);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.position.y = 2.86;
    holder.rotation.y = a;
    const pet = new THREE.Mesh(petalGeo, petalOuterMat);
    pet.position.set(0, 0.08, 0.21);
    pet.rotation.x = 0.22;
    pet.castShadow = true;
    holder.add(pet);
    lotus.add(holder);
  }

  // Inner alternating upright pink lotus petals
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.position.y = 3.04;
    holder.rotation.y = a;
    const pet = new THREE.Mesh(petalGeo, petalInnerMat);
    pet.scale.set(0.84, 0.96, 0.85);
    pet.position.set(0, 0.08, 0.18);
    pet.rotation.x = -0.10;
    holder.add(pet);
    lotus.add(holder);
  }

  // Golden crown ring atop lotus bud
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.16, 12), goldMat);
  crown.position.y = 3.38;
  lotus.add(crown);

  // Tall silver-white mast spire
  const spireLower = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, 0.68, 10), spireMat);
  spireLower.position.y = 3.80;
  lotus.add(spireLower);
  const spireUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.036, 0.82, 8), spireMat);
  spireUpper.position.y = 4.52;
  lotus.add(spireUpper);

  // Red blinking aviation beacon
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), beaconMat);
  beacon.position.y = 4.95;
  lotus.add(beacon);

  group.add(lotus);

  // --- MODERN COLOMBO SKYLINE TOWERS ---
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xd0dce5,
    map: textures.skyscraperGlass || null,
    emissive: new THREE.Color(0xffdfa0),
    emissiveMap: textures.skyscraperEmissive || null,
    emissiveIntensity: 0.12,
    roughness: 0.28,
    metalness: 0.52,
  });
  const glassBlueMat = new THREE.MeshStandardMaterial({
    color: 0x8fb0c7,
    map: textures.skyscraperGlass || null,
    emissive: new THREE.Color(0xffe4ad),
    emissiveMap: textures.skyscraperEmissive || null,
    emissiveIntensity: 0.15,
    roughness: 0.22,
    metalness: 0.65,
  });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe3e0d8, roughness: 0.62, metalness: 0.08 });
  const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0x454d54, roughness: 0.6 });
  animHandles.skyscraperMats.push(glassMat, glassBlueMat);

  const buildings = [
    // WTC Twin Towers inspired pair
    { x: -4.22, z: 2.28, w: 0.28, d: 0.28, h: 1.55, style: 'blue', cap: 'flat' },
    { x: -3.88, z: 2.32, w: 0.28, d: 0.28, h: 1.55, style: 'blue', cap: 'flat' },
    // Tall modern central glass tower
    { x: -4.18, z: 2.75, w: 0.34, d: 0.26, h: 1.82, style: 'glass', cap: 'step' },
    // Cylindrical Shangri-La / BOC inspired tower
    { x: -4.48, z: 1.98, r: 0.18, h: 1.42, style: 'cyl' },
    // Altair-inspired leaning companion tower
    { x: -3.72, z: 2.78, w: 0.26, d: 0.22, h: 1.48, style: 'glass', cap: 'slant' },
    // Mid-rise cluster wrapping behind Lotus Tower
    { x: -4.55, z: 3.05, w: 0.32, d: 0.28, h: 1.05, style: 'conc', cap: 'flat' },
    { x: -4.15, z: 3.22, w: 0.36, d: 0.26, h: 0.92, style: 'glass', cap: 'flat' },
    { x: -3.76, z: 1.92, w: 0.30, d: 0.26, h: 1.12, style: 'conc', cap: 'step' },
    { x: -3.52, z: 2.38, w: 0.28, d: 0.30, h: 0.88, style: 'glass', cap: 'flat' },
    { x: -3.75, z: 3.26, w: 0.26, d: 0.24, h: 0.72, style: 'conc', cap: 'flat' },
    { x: -4.62, z: 1.58, w: 0.28, d: 0.24, h: 0.78, style: 'blue', cap: 'flat' },
    { x: -4.18, z: 1.65, w: 0.26, d: 0.22, h: 0.65, style: 'conc', cap: 'flat' },
    { x: -4.92, z: 1.86, w: 0.24, d: 0.24, h: 0.62, style: 'conc', cap: 'flat' },
    { x: -4.85, z: 3.36, w: 0.28, d: 0.22, h: 0.56, style: 'glass', cap: 'flat' },
  ];

  for (const b of buildings) {
    const mat = b.style === 'blue' ? glassBlueMat : b.style === 'conc' ? concreteMat : glassMat;
    if (b.style === 'cyl') {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r * 1.04, b.h, 14), glassBlueMat);
      m.position.set(b.x, baseY + b.h / 2 - 0.02, b.z);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(b.r * 0.75, b.r * 0.75, 0.08, 12), concreteMat);
      cap.position.set(b.x, baseY + b.h + 0.02, b.z);
      group.add(cap);
    } else {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
      m.position.set(b.x, baseY + b.h / 2 - 0.02, b.z);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
      if (b.cap === 'step') {
        const s = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.68, 0.22, b.d * 0.68), concreteMat);
        s.position.set(b.x, baseY + b.h + 0.09, b.z);
        group.add(s);
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.35, 5), spireMat);
        ant.position.set(b.x, baseY + b.h + 0.36, b.z);
        group.add(ant);
      } else if (b.cap === 'slant') {
        const lean = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.72, b.h * 0.86, b.d * 0.8), glassBlueMat);
        lean.position.set(b.x + 0.12, baseY + b.h * 0.41, b.z);
        lean.rotation.z = 0.14;
        group.add(lean);
      } else {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(b.w * 1.02, 0.04, b.d * 1.02), roofTrimMat);
        trim.position.set(b.x, baseY + b.h, b.z);
        group.add(trim);
      }
    }
  }

  // --- COLOMBO PORT QUAY, CONTAINERS & GANTRY CRANES ---
  const quayMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.78 });
  const quaySideMat = new THREE.MeshStandardMaterial({ color: 0x5d4b3e, roughness: 0.9 });
  const quay = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 1.38), quayMat);
  quay.position.set(-5.58, baseY - 0.12, 2.82);
  quay.castShadow = true;
  quay.receiveShadow = true;
  group.add(quay);

  // Sub-quay tapered rocky breakwater base integrated tightly into the western island cliff
  const quayRockMat = new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.92, flatShading: true });
  const footing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.34, 0.72, 6), quayRockMat);
  footing.scale.set(0.95, 1, 1.32);
  footing.position.set(-5.36, baseY - 0.56, 2.72);
  group.add(footing);

  // Secondary projecting breakwater pier
  const pier = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.34), quayMat);
  pier.position.set(-5.78, baseY - 0.14, 1.98);
  group.add(pier);

  // Colorful stacked shipping containers
  const contColors = [0xc93b2b, 0x2b6ba8, 0xe09f24, 0x2d8a5e, 0xd45a28];
  const contMats = contColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      const stack = 1 + ((row + col) % 2);
      for (let s = 0; s < stack; s++) {
        const cm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.065, 0.22), contMats[(row * 3 + col + s) % contMats.length]);
        cm.position.set(-5.36 - col * 0.17, baseY + 0.055 + s * 0.068, 2.38 + row * 0.26);
        cm.castShadow = true;
        group.add(cm);
      }
    }
  }

  // Twin red-and-white Port Gantry Cranes
  const craneRed = new THREE.MeshStandardMaterial({ color: 0xd1382c, roughness: 0.5, metalness: 0.25 });
  for (const cz of [2.46, 3.08]) {
    const cg = new THREE.Group();
    cg.position.set(-5.88, baseY + 0.02, cz);
    const legA = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.44, 0.03), craneRed);
    legA.position.set(0, 0.22, -0.07);
    const legB = legA.clone();
    legB.position.z = 0.07;
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.032, 0.06), craneRed);
    boom.position.set(-0.10, 0.34, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.18), craneRed);
    topBar.position.set(0, 0.44, 0);
    cg.add(legA, legB, boom, topBar);
    group.add(cg);
  }

  return group;
}

// 2. SIGIRIYA (Lion Rock — North-Central Ancient Fortress)
function buildSigiriya(textures) {
  const group = new THREE.Group();
  group.name = 'Landmark_Sigiriya';
  const cx = 0.25, cz = -3.25;
  const baseY = getTerrainHeight(cx, cz);

  // Sculpted flat-topped overhanging monolith with vertical rock fluting
  const radSegs = 28;
  const hSegs = 12;
  const rockH = 1.94;
  const geo = new THREE.CylinderGeometry(0.80, 0.90, rockH, radSegs, hSegs);
  const pos = geo.attributes.position;
  const colors = [];

  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i);
    let vy = pos.getY(i);
    let vz = pos.getZ(i);
    const t = (vy + rockH / 2) / rockH; // 0 = base, 1 = summit
    const ang = Math.atan2(vz, vx);

    // Elongated oval footprint matching Lion Rock silhouette (wider E-W)
    const rx = 1.18;
    const rz = 0.78;

    // Signature Sigiriya waist tuck & slight upper cliff overhang!
    let profile = 1.0;
    if (t < 0.22) profile = lerp(1.14, 0.94, t / 0.22);
    else if (t < 0.78) profile = lerp(0.94, 1.07, (t - 0.22) / 0.56);
    else profile = lerp(1.07, 0.96, (t - 0.78) / 0.22);

    // Vertical rock cliff ribs + organic boulder roughness
    const flute = Math.sin(ang * 9.0 + 0.6) * 0.055 + Math.cos(ang * 5.0 - 1.1) * 0.065;
    const crag = (noise2D(Math.cos(ang) * 3.2 + 2.1, Math.sin(ang) * 3.2 + t * 2.5) - 0.5) * 0.14;
    const rMult = profile + (t > 0.02 && t < 0.99 ? flute + crag : flute * 0.6);

    vx *= rx * rMult;
    vz *= rz * rMult;

    // Slightly sloped flat summit plateau
    if (t > 0.98) {
      vy += (noise2D(vx * 3.1, vz * 3.1) - 0.5) * 0.05;
    }

    pos.setXYZ(i, vx, vy, vz);

    // Rich warm sunlit golden-ochre sandstone gradient + vertical weathering streaks
    const streak = noise2D(ang * 6.5, 1.3);
    const darkStreak = streak < 0.35 ? 0.68 : 1.0;
    const topLight = lerp(0.58, 1.08, Math.pow(t, 0.65));
    const r = clamp(0.68 * topLight * darkStreak, 0, 1);
    const g = clamp(0.39 * topLight * darkStreak, 0, 1);
    const b = clamp(0.19 * topLight * darkStreak, 0, 1);
    colors.push(r, g, b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures.sigiriyaRock || null,
    roughness: 0.92,
    metalness: 0.03,
    flatShading: true,
  });

  const monolith = new THREE.Mesh(geo, rockMat);
  monolith.position.set(cx, baseY + rockH / 2 - 0.12, cz);
  monolith.rotation.y = -0.22;
  monolith.castShadow = true;
  monolith.receiveShadow = true;
  group.add(monolith);

  // Ancient Summit Palace Ruins (terracotta brick terrace walls & carved royal pool!)
  const summitY = baseY + rockH - 0.12;
  const summit = new THREE.Group();
  summit.position.set(cx, summitY, cz);
  summit.rotation.y = -0.22;

  const brickMat = new THREE.MeshStandardMaterial({ color: 0xb85f37, roughness: 0.88 });
  const mossTopMat = new THREE.MeshStandardMaterial({ color: 0x4b7826, roughness: 0.9 });
  const poolMat = new THREE.MeshStandardMaterial({ color: 0x2ba8a8, roughness: 0.18, metalness: 0.2 });

  // Summit terraced lawn pad
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.06, 16), mossTopMat);
  pad.scale.set(1.12, 1, 0.72);
  summit.add(pad);

  // Upper royal throne terrace (west-high)
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.42), brickMat);
  upper.position.set(-0.22, 0.07, 0);
  upper.castShadow = true;
  summit.add(upper);

  // Ruined low palace courtyard walls
  const wallCoords = [
    [-0.36, 0.16, 0, 0.05, 0.10, 0.34],
    [-0.12, 0.16, -0.15, 0.36, 0.09, 0.05],
    [-0.12, 0.16, 0.15, 0.36, 0.09, 0.05],
    [0.24, 0.08, -0.18, 0.52, 0.09, 0.05],
    [0.24, 0.08, 0.18, 0.52, 0.09, 0.05],
    [0.48, 0.08, 0, 0.05, 0.09, 0.40],
    [0.10, 0.08, 0, 0.05, 0.08, 0.28],
  ];
  for (const [wx, wy, wz, sw, sh, sd] of wallCoords) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), brickMat);
    w.position.set(wx, wy, wz);
    summit.add(w);
  }

  // Carved summit royal reflecting cistern
  const cistern = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.18), poolMat);
  cistern.position.set(0.28, 0.05, 0.02);
  summit.add(cistern);

  group.add(summit);

  // Lion's Gate intermediate shoulder plateau & twin stylized brick lion paws
  const gatePlateau = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.48), rockMat);
  gatePlateau.position.set(cx - 0.82, baseY + 0.25, cz + 0.18);
  gatePlateau.rotation.y = -0.22;
  gatePlateau.castShadow = true;
  group.add(gatePlateau);

  const pawGeo = new THREE.BoxGeometry(0.11, 0.14, 0.09);
  const pawL = new THREE.Mesh(pawGeo, brickMat);
  pawL.position.set(cx - 0.88, baseY + 0.58, cz + 0.06);
  const pawR = new THREE.Mesh(pawGeo, brickMat);
  pawR.position.set(cx - 0.84, baseY + 0.58, cz + 0.28);
  group.add(pawL, pawR);

  // Ancient Royal Water Gardens (symmetrical ponds approaching from west)
  const gardenMat = new THREE.MeshStandardMaterial({ color: 0xc29f6d, roughness: 0.9 });
  const path = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.03, 0.10), gardenMat);
  path.position.set(cx - 1.32, baseY + 0.02, cz + 0.18);
  group.add(path);
  for (const dz of [-0.14, 0.14]) {
    const pond = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.14), poolMat);
    pond.position.set(cx - 1.38, baseY + 0.02, cz + 0.18 + dz);
    group.add(pond);
  }

  // Giant natural boulders clustered around the base (Cobra Hood cave vibe)
  const boulderMat = new THREE.MeshStandardMaterial({ color: 0x6e4a31, roughness: 0.94, flatShading: true });
  const bCoords = [
    [0.88, 0.36, 0.26], [0.72, -0.45, 0.22], [-0.45, 0.62, 0.25],
    [-0.22, -0.68, 0.24], [0.28, 0.68, 0.20], [1.02, -0.05, 0.21],
  ];
  for (const [bx, bz, br] of bCoords) {
    const bm = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 0), boulderMat);
    bm.position.set(cx + bx, baseY + br * 0.45, cz + bz);
    bm.scale.set(1.2, 0.85, 1.0);
    bm.castShadow = true;
    group.add(bm);
  }

  return group;
}

// 3. KANDY — Temple of the Sacred Tooth Relic (Sri Dalada Maligawa) + Walakulu Cloud Wall
function buildKandy(textures, animHandles) {
  const group = new THREE.Group();
  group.name = 'Landmark_Kandy';

  const baseY = 1.44;
  const cx = -0.82, cz = 0.66;

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e6, roughness: 0.58 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xa64226,
    map: textures.terracottaRoof || null,
    roughness: 0.72,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2c238,
    roughness: 0.24,
    metalness: 0.82,
    emissive: 0x8f6200,
    emissiveIntensity: 0.18,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x542c16, roughness: 0.8 });
  animHandles.kandyGoldMat = goldMat;

  // Raised white stone plinth terrace
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.72), whiteMat);
  plinth.position.set(cx, baseY + 0.05, cz);
  plinth.rotation.y = 0.12;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const complex = new THREE.Group();
  complex.position.set(cx, baseY + 0.12, cz);
  complex.rotation.y = 0.12;

  // Iconic Octagonal Pattirippuwa Pavilion (right front corner facing lake)
  const octBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.28, 8), whiteMat);
  octBase.position.set(0.36, 0.14, 0.12);
  octBase.castShadow = true;
  complex.add(octBase);

  const octUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.20, 0.14, 8), woodMat);
  octUpper.position.set(0.36, 0.34, 0.12);
  complex.add(octUpper);

  // Double-pitched Kandyan peaked roof
  const octRoof1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.14, 8), roofMat);
  octRoof1.position.set(0.36, 0.44, 0.12);
  octRoof1.castShadow = true;
  complex.add(octRoof1);
  const octRoof2 = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.26, 8), roofMat);
  octRoof2.position.set(0.36, 0.60, 0.12);
  complex.add(octRoof2);
  const octFinial = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.14, 6), goldMat);
  octFinial.position.set(0.36, 0.77, 0.12);
  complex.add(octFinial);

  // Main Sanctuary Hall with Gilded Golden Canopy Roof (Ran Viyana!)
  const shrine = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.42), whiteMat);
  shrine.position.set(-0.08, 0.17, -0.02);
  shrine.castShadow = true;
  complex.add(shrine);

  const goldRoofBase = new THREE.Mesh(new THREE.ConeGeometry(0.39, 0.18, 4), goldMat);
  goldRoofBase.rotation.y = Math.PI / 4;
  goldRoofBase.scale.set(1.2, 1, 0.95);
  goldRoofBase.position.set(-0.08, 0.41, -0.02);
  goldRoofBase.castShadow = true;
  complex.add(goldRoofBase);

  const goldRoofTop = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 4), goldMat);
  goldRoofTop.rotation.y = Math.PI / 4;
  goldRoofTop.position.set(-0.08, 0.56, -0.02);
  complex.add(goldRoofTop);

  // Western tiered terracotta audience wing (Magul Maduwa style)
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.34), whiteMat);
  wing.position.set(-0.46, 0.12, 0.08);
  wing.castShadow = true;
  complex.add(wing);

  const wingRoof = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.18, 4), roofMat);
  wingRoof.rotation.y = Math.PI / 4;
  wingRoof.scale.set(1.18, 1, 0.88);
  wingRoof.position.set(-0.46, 0.32, 0.08);
  wingRoof.castShadow = true;
  complex.add(wingRoof);

  // Entrance gateway arch (Mahawahalkada)
  const gate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.14), whiteMat);
  gate.position.set(0.04, 0.11, 0.28);
  complex.add(gate);
  const gateDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.15), woodMat);
  gateDoor.position.set(0.04, 0.07, 0.28);
  complex.add(gateDoor);

  group.add(complex);

  // White decorative Walakulu Bamma (Cloud Wall) wrapping around Kandy Lake shoreline
  const wallSegs = 26;
  for (let i = 0; i < wallSegs; i++) {
    const a = (i / wallSegs) * Math.PI * 2;
    const wx = KANDY_LAKE.x + Math.cos(a) * (KANDY_LAKE.rx * 0.99);
    const wz = KANDY_LAKE.z + Math.sin(a) * (KANDY_LAKE.rz * 0.99);
    const wSeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.045), whiteMat);
    wSeg.position.set(wx, KANDY_LAKE.waterY + 0.06, wz);
    wSeg.rotation.y = -a + Math.PI / 2;
    group.add(wSeg);
  }

  return group;
}

// 4. KNUCKLES MOUNTAIN RANGE (5-Knuckle Clenched-Fist Ridge + Waterfall + Mist + Pidurutalagala)
function buildKnucklesRange(animHandles) {
  const group = new THREE.Group();
  group.name = 'Landmark_KnucklesRange';

  MOUNTAIN_PEAKS.forEach((p, idx) => {
    const baseY = getTerrainHeight(p.x, p.z) - 0.46;
    const geo = new THREE.ConeGeometry(p.r * 0.90, p.h, 14, 7);
    const pos = geo.attributes.position;
    const colors = [];

    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      let vy = pos.getY(i);
      let vz = pos.getZ(i);
      const t = (vy + p.h / 2) / p.h; // 0 = base, 1 = summit
      const ang = Math.atan2(vz, vx);

      // Sculpt rugged tropical highland "knuckle" crags with rounded weathered fist domes
      const ridge =
        1 +
        Math.sin(ang * 3 + idx * 1.8) * 0.22 +
        Math.cos(ang * 5 - idx * 0.9) * 0.13 +
        Math.sin(ang * 7 + t * 2.5) * 0.06;
      const jitter = 0.84 + noise2D(vx * 2.4 + idx * 5, vz * 2.4 + t * 3.2) * 0.32;
      const spread = t < 0.96 ? ridge * jitter : 1.0;

      // Soft rounded knuckle summit feel on the 5 Dumbara peaks
      if (t > 0.86) vy -= (t - 0.86) * p.h * 0.34;
      vx *= spread;
      vz *= spread;
      pos.setXYZ(i, vx, vy, vz);

      // Rich cloud-forest moss foothills -> cool blue-slate rock -> sunlit pale granite crest
      let r, g, b;
      if (t < 0.42) {
        const k = t / 0.42;
        r = lerp(0.05, 0.17, k);
        g = lerp(0.19, 0.25, k);
        b = lerp(0.04, 0.17, k);
      } else if (t < 0.78) {
        const k = (t - 0.42) / 0.36;
        r = lerp(0.17, 0.34, k);
        g = lerp(0.25, 0.36, k);
        b = lerp(0.20, 0.36, k);
      } else {
        const k = (t - 0.78) / 0.22;
        r = lerp(0.34, 0.56, k);
        g = lerp(0.36, 0.56, k);
        b = lerp(0.36, 0.52, k);
      }
      colors.push(r, g, b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.04,
      flatShading: true,
    });
    const peak = new THREE.Mesh(geo, mat);
    peak.position.set(p.x, baseY + p.h / 2, p.z);
    peak.rotation.y = p.rot;
    peak.castShadow = true;
    peak.receiveShadow = true;
    group.add(peak);

    // Pidurutalagala summit communications tower (Sri Lanka's highest peak overlooking Nuwara Eliya!)
    if (p.group === 'piduru') {
      const topY = baseY + p.h * 0.95;
      const station = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.08, 0.10),
        new THREE.MeshStandardMaterial({ color: 0xe8ecf0, roughness: 0.5 })
      );
      station.position.set(p.x, topY, p.z);
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.016, 0.34, 6),
        new THREE.MeshStandardMaterial({ color: 0xd94136, roughness: 0.4 })
      );
      mast.position.set(p.x, topY + 0.18, p.z);
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 6, 6),
        new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xff5a36, emissiveIntensity: 1.2 })
      );
      tip.position.set(p.x, topY + 0.36, p.z);
      group.add(station, mast, tip);
    }
  });

  // --- CASCADING KNUCKLES WATERFALL (Sera Ella / Bambarella tribute) ---
  const wfMat = new THREE.MeshStandardMaterial({
    color: 0xaef4fa,
    emissive: 0x56c8db,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.12,
  });
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xf4fcff, roughness: 0.65 });

  const wfCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.04, 2.95, 0.25),
    new THREE.Vector3(1.92, 2.50, 0.58),
    new THREE.Vector3(1.82, 2.02, 0.78),
    new THREE.Vector3(1.74, 1.62, 0.95),
  ]);
  const wfGeo = new THREE.TubeGeometry(wfCurve, 16, 0.088, 6, false);
  const wfMesh = new THREE.Mesh(wfGeo, wfMat);
  wfMesh.name = 'KnucklesWaterfall';
  group.add(wfMesh);
  animHandles.waterfallMat = wfMat;

  // Frothy turquoise plunge pool + white foam stones at base of waterfall
  const poolY = getTerrainHeight(1.74, 0.96);
  const plunge = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.08, 14), wfMat);
  plunge.position.set(1.74, poolY + 0.08, 0.96);
  group.add(plunge);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const fm = new THREE.Mesh(new THREE.IcosahedronGeometry(0.068, 0), foamMat);
    fm.position.set(1.74 + Math.cos(a) * 0.15, poolY + 0.13, 0.92 + Math.sin(a) * 0.11);
    group.add(fm);
  }

  // --- MINI WORLD'S END WOODEN HIKING LOOKOUT DECK (on outer eastern knuckle ridge) ---
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e4726, roughness: 0.85 });
  const deck = new THREE.Group();
  const dy = getTerrainHeight(3.48, 0.56) + 0.48;
  deck.position.set(3.48, dy, 0.56);
  deck.rotation.y = 0.75;
  const plat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.22), woodMat);
  const rail1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.018), woodMat);
  rail1.position.set(0, 0.04, 0.10);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.015), new THREE.MeshStandardMaterial({ color: 0xe6d2a4 }));
  sign.position.set(-0.08, 0.07, -0.04);
  deck.add(plat, rail1, sign);
  group.add(deck);

  // --- DRIFTING TRANSLUCENT HIGHLAND MIST BANDS (auto-skipped in solid 3D exports!) ---
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xf4f9fc,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const mistSpecs = [
    { x: 1.65, y: 2.38, z: -0.32, sx: 0.72, sy: 0.14, sz: 0.42 },
    { x: 2.75, y: 2.28, z: 0.14, sx: 0.82, sy: 0.13, sz: 0.44 },
    { x: 2.22, y: 2.68, z: -0.45, sx: 0.58, sy: 0.11, sz: 0.34 },
  ];
  mistSpecs.forEach((ms, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mistMat);
    m.scale.set(ms.sx, ms.sy, ms.sz);
    m.position.set(ms.x, ms.y, ms.z);
    m.userData = { baseX: ms.x, baseZ: ms.z, phase: i * 2.1 };
    group.add(m);
    animHandles.knucklesMist.push(m);
  });

  return group;
}

// 4B. AMBULUWAWA TOWER (Gampola — Iconic White Spiraling Cone Tower + 4 Multi-Religious Shrines!)
function buildAmbuluwawa(animHandles) {
  const group = new THREE.Group();
  group.name = 'Landmark_Ambuluwawa';

  const ax = -2.28, az = 1.72;
  const baseY = getTerrainHeight(ax, az);

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xfcfaf4,
    roughness: 0.40,
    metalness: 0.06,
    emissive: 0xffe6b8,
    emissiveIntensity: 0.05,
  });
  const stairMat = new THREE.MeshStandardMaterial({ color: 0xe3dccb, roughness: 0.65 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8f8a7c, roughness: 0.88 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf0be35,
    roughness: 0.25,
    metalness: 0.8,
    emissive: 0xa67400,
    emissiveIntensity: 0.2,
  });
  const darkDoorMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c20,
    emissive: 0xffcf70,
    emissiveIntensity: 0.15,
  });
  animHandles.ambuluMats.push(whiteMat, darkDoorMat);

  const tower = new THREE.Group();
  tower.position.set(ax, baseY - 0.06, az);

  // Stepped circular hilltop stone terrace & crisp white viewing parapet
  const pad1 = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.18, 18), stoneMat);
  pad1.position.y = 0.04;
  pad1.castShadow = true;
  pad1.receiveShadow = true;
  tower.add(pad1);

  const pad2 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.12, 16), whiteMat);
  pad2.position.y = 0.18;
  pad2.castShadow = true;
  tower.add(pad2);

  // Subtle decorative parapet ring around terrace edge
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.022, 6, 24), whiteMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.14;
  tower.add(rim);

  // --- FOUR SYMBOLIC MULTI-RELIGIOUS MINI SHRINES ON THE TERRACE ---
  // 1. Mini Buddhist Stupa (NW corner)
  const stupaDome = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), whiteMat);
  stupaDome.position.set(-0.34, 0.17, -0.22);
  const stupaTip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 6), goldMat);
  stupaTip.position.set(-0.34, 0.25, -0.22);
  tower.add(stupaDome, stupaTip);

  // 2. Mini Hindu Kovil (NE corner)
  const kovil = new THREE.Mesh(
    new THREE.ConeGeometry(0.058, 0.14, 4),
    new THREE.MeshStandardMaterial({ color: 0xe08d28, roughness: 0.5 })
  );
  kovil.rotation.y = Math.PI / 4;
  kovil.position.set(0.34, 0.20, -0.22);
  tower.add(kovil);

  // 3. Mini Mosque green dome (SE corner)
  const mosqBase = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.09), whiteMat);
  mosqBase.position.set(0.32, 0.16, 0.24);
  const mosqDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0x248252, roughness: 0.45 })
  );
  mosqDome.position.set(0.32, 0.21, 0.24);
  tower.add(mosqBase, mosqDome);

  // 4. Mini Church chapel (SW corner)
  const church = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.11), whiteMat);
  church.position.set(-0.32, 0.17, 0.24);
  const chRoof = new THREE.Mesh(
    new THREE.ConeGeometry(0.065, 0.07, 4),
    new THREE.MeshStandardMaterial({ color: 0xa8412b, roughness: 0.7 })
  );
  chRoof.rotation.y = Math.PI / 4;
  chRoof.position.set(-0.32, 0.24, 0.24);
  tower.add(church, chRoof);

  // --- LOWER OCTAGONAL PAVILION & ENTRANCE ---
  const basePav = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 8), whiteMat);
  basePav.position.y = 0.34;
  basePav.castShadow = true;
  tower.add(basePav);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.06), darkDoorMat);
  door.position.set(0, 0.31, 0.26);
  tower.add(door);

  // --- ICONIC TAPERING WHITE CONICAL SPIRE (with sculpted stupa-bell curve!) ---
  const spireH = 1.48;
  const lathePts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    // Graceful broad bell lower section tapering to a thrilling needle-thin summit!
    const r = lerp(0.245, 0.024, Math.pow(t, 0.78)) + Math.sin(t * Math.PI) * 0.015;
    lathePts.push(new THREE.Vector2(r, 0.44 + t * spireH));
  }
  const coreGeo = new THREE.LatheGeometry(lathePts, 20);
  const coreMesh = new THREE.Mesh(coreGeo, whiteMat);
  coreMesh.name = 'AmbuluwawaTowerCore';
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  tower.add(coreMesh);

  // --- SIGNATURE EXTERNAL CORKSCREW SPIRAL STAIRCASE & WHITE PARAPET BALUSTRADE ---
  const turns = 4.25;
  const helixSamples = 86;
  const treadPts = [];
  const railPts = [];
  for (let i = 0; i <= helixSamples; i++) {
    const t = i / helixSamples;
    const angle = t * Math.PI * 2 * turns + 0.8;
    const coreR = lerp(0.245, 0.024, Math.pow(t, 0.78)) + Math.sin(t * Math.PI) * 0.015;
    const stairOff = lerp(0.055, 0.020, t);
    const y = 0.45 + t * (spireH * 0.94);
    const rx = Math.cos(angle) * (coreR + stairOff);
    const rz = Math.sin(angle) * (coreR + stairOff);
    treadPts.push(new THREE.Vector3(rx, y, rz));
    railPts.push(
      new THREE.Vector3(
        Math.cos(angle) * (coreR + stairOff * 1.28),
        y + lerp(0.052, 0.024, t),
        Math.sin(angle) * (coreR + stairOff * 1.28)
      )
    );
  }

  const treadCurve = new THREE.CatmullRomCurve3(treadPts);
  const treadGeo = new THREE.TubeGeometry(treadCurve, 90, 0.024, 5, false);
  const treadMesh = new THREE.Mesh(treadGeo, stairMat);
  treadMesh.castShadow = true;
  tower.add(treadMesh);

  const railCurve = new THREE.CatmullRomCurve3(railPts);
  const railGeo = new THREE.TubeGeometry(railCurve, 90, 0.013, 5, false);
  const railMesh = new THREE.Mesh(railGeo, whiteMat);
  railMesh.castShadow = true;
  tower.add(railMesh);

  // Crisp tiny balustrade struts connecting rail down to spiral staircase
  const postGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.045, 4);
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const tp = treadCurve.getPointAt(t);
    const rp = railCurve.getPointAt(t);
    const post = new THREE.Mesh(postGeo, whiteMat);
    post.position.set((tp.x + rp.x) * 0.5, (tp.y + rp.y) * 0.5, (tp.z + rp.z) * 0.5);
    post.scale.setScalar(lerp(1.0, 0.55, t));
    tower.add(post);
  }

  // Gleaming golden top pinnacle (Kotha) & summit light bulb
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.24, 8), goldMat);
  finial.position.y = 0.44 + spireH + 0.11;
  tower.add(finial);

  const tipGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffcb52, emissiveIntensity: 1.1 })
  );
  tipGlow.position.y = 0.44 + spireH + 0.24;
  tower.add(tipGlow);
  animHandles.ambuluTipMat = tipGlow.material;

  // Approach stepped pathway descending south face of Ambuluwawa hill
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.11), stoneMat);
    step.position.set(0, 0.08 - s * 0.055, 0.56 + s * 0.095);
    tower.add(step);
  }

  group.add(tower);
  return group;
}

// 4C. NUWARA ELIYA ("Little England" — 1894 Red-Brick Victorian Post Office, Tudor Bungalow, Victoria Park & Gregory Lake!)
function buildNuwaraEliya(textures, animHandles) {
  const group = new THREE.Group();
  group.name = 'Landmark_NuwaraEliya';

  const baseY = 1.68;

  const brickMat = new THREE.MeshStandardMaterial({ color: 0xa63c2d, roughness: 0.78 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.58 });
  const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x38414a, roughness: 0.65 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.85 });
  const factoryRoofMat = new THREE.MeshStandardMaterial({ color: 0xcbd4dc, roughness: 0.42, metalness: 0.45 });
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c4,
    emissive: 0xffc95e,
    emissiveIntensity: 0.22,
    roughness: 0.25,
  });
  animHandles.nuwaraWinMat = winGlowMat;

  // --- 1. ICONIC 1894 RED-BRICK VICTORIAN NUWARA ELIYA POST OFFICE ---
  const po = new THREE.Group();
  po.name = 'NuwaraEliyaPostOffice';
  po.position.set(0.76, baseY, 2.26);
  po.rotation.y = 0.18;

  // Main red-brick rectangular Tudor hall
  const poBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.26), brickMat);
  poBody.position.y = 0.11;
  poBody.castShadow = true;
  poBody.receiveShadow = true;
  po.add(poBody);

  // Steep dark-slate gabled roof
  const gShape = new THREE.Shape();
  gShape.moveTo(-0.15, 0);
  gShape.lineTo(0, 0.17);
  gShape.lineTo(0.15, 0);
  gShape.closePath();
  const poRoofGeo = new THREE.ExtrudeGeometry(gShape, { depth: 0.50, bevelEnabled: false });
  poRoofGeo.translate(0, 0, -0.25);
  poRoofGeo.rotateY(Math.PI / 2);
  const poRoof = new THREE.Mesh(poRoofGeo, slateRoofMat);
  poRoof.position.y = 0.22;
  poRoof.castShadow = true;
  po.add(poRoof);

  // White Victorian front gable porch dormer
  const porch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.08), creamMat);
  porch.position.set(-0.04, 0.08, 0.14);
  const porchRoof = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.11, 4), slateRoofMat);
  porchRoof.rotation.y = Math.PI / 4;
  porchRoof.position.set(-0.04, 0.20, 0.14);
  po.add(porch, porchRoof);

  // Warm windows on facade
  for (const wx of [-0.15, 0.07, 0.16]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.27), winGlowMat);
    w.position.set(wx, 0.12, 0);
    po.add(w);
  }

  // Signature square red-brick Clock Tower with clock faces & sharp slate spire!
  const ct = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.44, 0.15), brickMat);
  ct.position.set(0.17, 0.22, 0.04);
  ct.castShadow = true;
  po.add(ct);
  const ctTrim = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.17), creamMat);
  ctTrim.position.set(0.17, 0.43, 0.04);
  po.add(ctTrim);
  // Mini white clock faces
  const dialGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.16, 10);
  const dialZ = new THREE.Mesh(dialGeo, creamMat);
  dialZ.rotation.x = Math.PI / 2;
  dialZ.position.set(0.17, 0.36, 0.04);
  const dialX = new THREE.Mesh(dialGeo, creamMat);
  dialX.rotation.z = Math.PI / 2;
  dialX.position.set(0.17, 0.36, 0.04);
  po.add(dialZ, dialX);
  // Pointed spire
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), slateRoofMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(0.17, 0.57, 0.04);
  spire.castShadow = true;
  po.add(spire);

  group.add(po);

  // --- 2. GRAND HOTEL / COLONIAL TUDOR COTTAGE ---
  const cottage = new THREE.Group();
  cottage.position.set(1.38, baseY, 2.08);
  cottage.rotation.y = -0.24;

  const cWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.24), creamMat);
  cWall.position.y = 0.09;
  cWall.castShadow = true;
  cottage.add(cWall);
  // Dark Tudor half-timber accent band
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.025, 0.25), timberMat);
  beam.position.y = 0.11;
  cottage.add(beam);
  const cWin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.248), winGlowMat);
  cWin.position.y = 0.145;
  cottage.add(cWin);
  const cRoof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.18, 4), slateRoofMat);
  cRoof.rotation.y = Math.PI / 4;
  cRoof.scale.set(1.22, 1, 0.78);
  cRoof.position.y = 0.27;
  cRoof.castShadow = true;
  cottage.add(cRoof);
  group.add(cottage);

  // --- 3. CEYLON HIGHLAND TEA FACTORY ---
  const tf = new THREE.Group();
  tf.position.set(0.32, baseY - 0.02, 2.78);
  tf.rotation.y = 0.28;
  const tfWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.19, 0.18), creamMat);
  tfWall.position.y = 0.095;
  tfWall.castShadow = true;
  const tfWin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.032, 0.186), winGlowMat);
  tfWin.position.y = 0.13;
  const tfWin2 = tfWin.clone();
  tfWin2.position.y = 0.07;
  const tfRoof = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.045, 0.21), factoryRoofMat);
  tfRoof.position.y = 0.205;
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.24, 6), brickMat);
  chimney.position.set(0.14, 0.30, -0.04);
  tf.add(tfWall, tfWin, tfWin2, tfRoof, chimney);
  group.add(tf);

  // --- 4. VICTORIA PARK ROSE & FLOWER GARDENS ---
  const flowerCols = [0xe84d8a, 0xf2c94c, 0xa864e6, 0xe0483a, 0xf58cc2];
  const flowerMats = flowerCols.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb2, roughness: 0.9 });
  const parkX = 0.92, parkZ = 2.66;
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.055), pathMat);
  p1.position.set(parkX, baseY + 0.01, parkZ);
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.30), pathMat);
  p2.position.set(parkX, baseY + 0.01, parkZ);
  group.add(p1, p2);

  const fSpots = [
    [-0.10, -0.09], [0.10, -0.09], [-0.10, 0.09], [0.10, 0.09],
    [-0.14, -0.06], [0.14, 0.06], [-0.07, 0.12], [0.08, -0.12],
  ];
  fSpots.forEach(([fx, fz], i) => {
    const f = new THREE.Mesh(new THREE.DodecahedronGeometry(0.036, 0), flowerMats[i % flowerMats.length]);
    f.scale.set(1.2, 0.65, 1.1);
    f.position.set(parkX + fx, baseY + 0.028, parkZ + fz);
    group.add(f);
  });

  // --- 5. GREGORY LAKE WOODEN JETTY & ANIMATED WHITE SWAN PADDLE BOAT ---
  const jetty = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.07), timberMat);
  jetty.position.set(GREGORY_LAKE.x - 0.44, GREGORY_LAKE.waterY + 0.04, GREGORY_LAKE.z - 0.02);
  group.add(jetty);

  const swan = new THREE.Group();
  const sWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const sBeak = new THREE.MeshStandardMaterial({ color: 0xeb8424, roughness: 0.4 });
  const sBody = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), sWhite);
  sBody.scale.set(0.85, 0.65, 1.35);
  sBody.position.y = 0.028;
  const sNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.09, 6), sWhite);
  sNeck.position.set(0, 0.072, 0.05);
  sNeck.rotation.x = 0.22;
  const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.019, 6, 5), sWhite);
  sHead.position.set(0, 0.115, 0.064);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.024, 4), sBeak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.112, 0.085);
  swan.add(sBody, sNeck, sHead, beak);
  swan.position.set(GREGORY_LAKE.x + 0.06, GREGORY_LAKE.waterY + 0.025, GREGORY_LAKE.z);
  group.add(swan);
  animHandles.swanBoat = swan;

  // --- 6. COOL-CLIMATE HIGHLAND CYPRESS / PINE TREES (signature Nuwara Eliya conifers!) ---
  const pineMat1 = new THREE.MeshStandardMaterial({ color: 0x1b4d32, roughness: 0.88, flatShading: true });
  const pineMat2 = new THREE.MeshStandardMaterial({ color: 0x245e3c, roughness: 0.88, flatShading: true });
  const pineCoords = [
    [0.44, 2.08, 1.05], [0.56, 1.94, 0.88], [1.06, 1.96, 1.12],
    [1.68, 2.10, 0.96], [1.82, 2.26, 1.08], [1.14, 2.38, 0.78],
    [0.24, 2.48, 0.95], [1.96, 2.52, 0.86], [1.02, 2.94, 0.92],
    [0.72, 2.96, 0.80], [1.98, 2.94, 0.90], [1.56, 1.92, 0.98],
  ];
  pineCoords.forEach(([px, pz, sc], i) => {
    const py = getTerrainHeight(px, pz);
    const pg = new THREE.Group();
    pg.position.set(px, py - 0.02, pz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.14, 5), timberMat);
    trunk.position.y = 0.07;
    const mat = i % 2 === 0 ? pineMat1 : pineMat2;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 7), mat);
    c1.position.y = 0.20;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.19, 7), mat);
    c2.position.y = 0.32;
    const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.15, 6), mat);
    c3.position.y = 0.42;
    pg.add(trunk, c1, c2, c3);
    pg.scale.setScalar(sc);
    group.add(pg);
  });

  return group;
}

// 4D. MATALE ALUVIHARE ROCK TEMPLE (Ancient Granite Boulder Caves, Tripitaka Shrine, Giant Hilltop Buddha & Stupa!)
function buildAluvihare(animHandles) {
  const group = new THREE.Group();
  group.name = 'Landmark_Aluvihare';

  const ax = -1.36, az = -1.28;
  const baseY = getTerrainHeight(ax, az);

  const site = new THREE.Group();
  site.position.set(ax, baseY - 0.03, az);
  site.rotation.y = 0.14;

  // Materials
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xe6dac1, roughness: 0.92 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x77736a, roughness: 0.9, flatShading: true });
  const graniteDark = new THREE.MeshStandardMaterial({ color: 0x5c5852, roughness: 0.92, flatShading: true });
  const graniteWarm = new THREE.MeshStandardMaterial({ color: 0x7d6d5a, roughness: 0.90, flatShading: true });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xfcf9f2,
    roughness: 0.42,
    metalness: 0.05,
    emissive: 0xffe4b3,
    emissiveIntensity: 0.04,
  });
  const tileMat = new THREE.MeshStandardMaterial({ color: 0x9c3724, roughness: 0.68 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x8f1d1d, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2c138,
    roughness: 0.24,
    metalness: 0.78,
    emissive: 0x9e6c00,
    emissiveIntensity: 0.18,
  });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xd97d1e, roughness: 0.52 });
  const darkCaveMat = new THREE.MeshStandardMaterial({ color: 0x1d1612, roughness: 0.95 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff0b8,
    emissive: 0xffb838,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const boLeafMat = new THREE.MeshStandardMaterial({ color: 0x3b8c2a, roughness: 0.82, flatShading: true });
  const boTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5e4934, roughness: 0.92 });

  animHandles.aluvihareGlowMat = lampGlowMat;
  animHandles.aluvihareWhiteMat = whiteMat;

  // Helper to sculpt natural weathered granite boulder with flat-shaded facets
  function makeBoulder(rx, ry, rz, seed, mat) {
    const g = new THREE.IcosahedronGeometry(1, 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const n = noise2D(vx * 2.1 + seed, vz * 2.1 + vy * 1.6 - seed);
      const s = 0.80 + n * 0.36;
      vx *= rx * s;
      vy *= ry * (vy < 0 ? 0.68 : 0.96) * (0.86 + n * 0.24);
      vz *= rz * s;
      pos.setXYZ(i, vx, vy, vz);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // --- 1. SACRED SANDY STONE TERRACED COURTYARD (MALUWA) & ENTRANCE STAIRS ---
  const court = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.14, 18), stoneMat);
  court.position.y = 0.04;
  court.receiveShadow = true;
  site.add(court);

  const sandTop = new THREE.Mesh(new THREE.CylinderGeometry(0.63, 0.65, 0.04, 18), sandMat);
  sandTop.position.y = 0.11;
  sandTop.receiveShadow = true;
  site.add(sandTop);

  // White Kandyan low courtyard boundary wall segments
  for (const sx of [-0.34, 0.34]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.045), whiteMat);
    wall.position.set(sx, 0.16, 0.52);
    wall.rotation.y = sx < 0 ? 0.28 : -0.28;
    site.add(wall);
  }

  // Stepped stone stairway descending south entrance + twin pillars & golden entrance arch (Thorana)
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.095), stoneMat);
    step.position.set(0, 0.11 - s * 0.038, 0.56 + s * 0.082);
    site.add(step);
  }
  for (const px of [-0.14, 0.14]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.22, 0.042), whiteMat);
    pillar.position.set(px, 0.22, 0.53);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 5), goldMat);
    cap.position.set(px, 0.34, 0.53);
    site.add(pillar, cap);
  }
  const archBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.048), crimsonMat);
  archBar.position.set(0, 0.31, 0.53);
  const archCrest = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.075, 4), goldMat);
  archCrest.rotation.y = Math.PI / 4;
  archCrest.position.set(0, 0.365, 0.53);
  site.add(archBar, archCrest);

  // --- 2. MASSIVE COLLAPSED GRANITE CAVE BOULDERS (ALU-LENA ROCK CLEFT) ---
  const bLeft = makeBoulder(0.36, 0.44, 0.30, 3.1, graniteDark);
  bLeft.position.set(-0.24, 0.44, -0.18);
  site.add(bLeft);

  const bRight = makeBoulder(0.34, 0.36, 0.28, 7.4, graniteWarm);
  bRight.position.set(0.28, 0.38, -0.14);
  site.add(bRight);

  const bCap = makeBoulder(0.38, 0.24, 0.32, 11.7, graniteDark);
  bCap.position.set(0.02, 0.62, -0.26);
  site.add(bCap);

  const bWest = makeBoulder(0.22, 0.20, 0.22, 15.2, graniteWarm);
  bWest.position.set(-0.46, 0.24, 0.04);
  site.add(bWest);

  // --- 3. CAVE SHRINE FACADE (BUILT RIGHT UNDER THE OVERHANGING BOULDERS!) ---
  const caveWall = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.18), whiteMat);
  caveWall.position.set(0.02, 0.26, -0.02);
  caveWall.castShadow = true;
  site.add(caveWall);

  // Curved Kandyan terracotta tile eave projecting over the cave temple veranda
  const eave = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.055, 0.22), tileMat);
  eave.position.set(0.02, 0.41, 0.04);
  eave.rotation.x = 0.24;
  eave.castShadow = true;
  site.add(eave);

  for (const cx of [-0.19, -0.09, 0.13, 0.23]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.24, 6), whiteMat);
    col.position.set(cx, 0.24, 0.10);
    site.add(col);
  }

  // Shadowed cave doorway, ornate crimson-and-gold Makara Thorana arch & glowing golden sanctuary!
  const caveMouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.19, 0.05), darkCaveMat);
  caveMouth.position.set(0.02, 0.22, 0.06);
  const shrineBackGlow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.02), lampGlowMat);
  shrineBackGlow.position.set(0.02, 0.21, 0.082);
  const innerB = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.075, 6), goldMat);
  innerB.position.set(0.02, 0.19, 0.092);
  const makara = new THREE.Mesh(
    new THREE.TorusGeometry(0.082, 0.018, 6, 12, Math.PI),
    goldMat
  );
  makara.position.set(0.02, 0.27, 0.085);
  const makaraRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.098, 0.012, 5, 12, Math.PI),
    crimsonMat
  );
  makaraRim.position.set(0.02, 0.27, 0.082);
  site.add(caveMouth, shrineBackGlow, innerB, makara, makaraRim);

  // --- 4. ICONIC GIANT WHITE SEATED SAMADHI BUDDHA STATUE ATOP THE HIGHEST BOULDER! ---
  const buddha = new THREE.Group();
  buddha.name = 'AluvihareGiantBuddha';
  buddha.position.set(-0.22, 0.78, -0.15);
  buddha.rotation.y = 0.20;

  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.07, 12), whiteMat);
  pedBase.position.y = 0.03;
  const pedLotus = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.125, 0.05, 12), saffronMat);
  pedLotus.position.y = 0.09;
  buddha.add(pedBase, pedLotus);

  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.155, 0.08, 12), whiteMat);
  legs.scale.set(1.18, 1.0, 0.78);
  legs.position.y = 0.155;
  legs.castShadow = true;
  buddha.add(legs);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.105, 0.24, 10), whiteMat);
  torso.scale.set(1.18, 1.0, 0.72);
  torso.position.y = 0.30;
  torso.castShadow = true;
  buddha.add(torso);

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.015, 5, 12), goldMat);
  sash.scale.set(1.05, 1.28, 0.74);
  sash.rotation.set(0.15, 0, -0.58);
  sash.position.set(0, 0.31, 0.01);
  buddha.add(sash);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), whiteMat);
  shoulders.scale.set(1.26, 0.56, 0.76);
  shoulders.position.y = 0.405;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), whiteMat);
  head.position.y = 0.495;
  head.castShadow = true;
  const ushnisha = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), whiteMat);
  ushnisha.position.y = 0.55;
  const siraspata = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.058, 6), goldMat);
  siraspata.position.y = 0.59;
  buddha.add(shoulders, head, ushnisha, siraspata);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.009, 6, 18), goldMat);
  halo.position.set(0, 0.50, -0.045);
  buddha.add(halo);

  site.add(buddha);

  // --- 5. HILLTOP WHITE STUPA (DAGOBA) ON THE EASTERN BOULDER ---
  const stupa = new THREE.Group();
  stupa.position.set(0.30, 0.72, -0.14);
  const stBase = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.14, 0.055, 14), whiteMat);
  const stDome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), whiteMat);
  stDome.position.y = 0.02;
  stDome.castShadow = true;
  const hatharas = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.036, 0.068), whiteMat);
  hatharas.position.y = 0.135;
  const kotha = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.125, 8), goldMat);
  kotha.position.y = 0.21;
  stupa.add(stBase, stDome, hatharas, kotha);
  site.add(stupa);

  // --- 6. HISTORIC TRIPITAKA PUSKOLA POTH (OLA-LEAF) PAVILION MUSEUM ---
  const lib = new THREE.Group();
  lib.position.set(0.32, 0.13, 0.25);
  lib.rotation.y = -0.32;
  const libPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.18), stoneMat);
  libPlinth.position.y = 0.022;
  const libRoom = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.12, 0.14), whiteMat);
  libRoom.position.y = 0.105;
  libRoom.castShadow = true;
  const libWin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.048, 0.146), lampGlowMat);
  libWin.position.y = 0.115;
  const r1 = new THREE.Mesh(new THREE.ConeGeometry(0.185, 0.095, 4), tileMat);
  r1.rotation.y = Math.PI / 4;
  r1.scale.set(1.18, 1.0, 0.88);
  r1.position.y = 0.205;
  r1.castShadow = true;
  const r2 = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.068, 4), tileMat);
  r2.rotation.y = Math.PI / 4;
  r2.scale.set(1.15, 1.0, 0.85);
  r2.position.y = 0.265;
  const rTip = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 5), goldMat);
  rTip.position.y = 0.305;
  lib.add(libPlinth, libRoom, libWin, r1, r2, rTip);
  site.add(lib);

  // --- 7. SACRED BO TREE (BODHIYA) WITH GOLDEN RAILING ---
  const bo = new THREE.Group();
  bo.position.set(-0.34, 0.13, 0.28);
  const boWall = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.135, 0.068, 8), whiteMat);
  boWall.position.y = 0.034;
  const boRail = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.008, 5, 8), goldMat);
  boRail.rotation.x = Math.PI / 2;
  boRail.position.y = 0.08;
  const boTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.038, 0.18, 6), boTrunkMat);
  boTrunk.position.y = 0.12;
  const boCanopy1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), boLeafMat);
  boCanopy1.scale.set(1.22, 0.78, 1.15);
  boCanopy1.position.set(0, 0.24, 0);
  boCanopy1.castShadow = true;
  const boCanopy2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.088, 0), boLeafMat);
  boCanopy2.position.set(0.07, 0.21, -0.05);
  bo.add(boWall, boRail, boTrunk, boCanopy1, boCanopy2);
  site.add(bo);

  // Twin brass temple oil lamps (Pahan) flanking entrance
  for (const lx of [-0.12, 0.14]) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.095, 6), goldMat);
    stand.position.set(lx, 0.175, 0.30);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 5), lampGlowMat);
    flame.position.set(lx, 0.23, 0.30);
    site.add(stand, flame);
  }

  // Mini fluttering 5-stripe Buddhist Flag beside the courtyard archway
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.007, 0.42, 5),
    new THREE.MeshStandardMaterial({ color: 0xe6e2d8, metalness: 0.4, roughness: 0.4 })
  );
  pole.position.set(0.22, 0.34, 0.46);
  site.add(pole);
  const bFlag = new THREE.Group();
  bFlag.position.set(0.225, 0.51, 0.46);
  const stripeCols = [0x1b4fb8, 0xf2c938, 0xc92a2a, 0xfafafa, 0xe87a1c];
  stripeCols.forEach((col, i) => {
    const st = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.068, 0.006),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
    );
    st.position.x = 0.012 + i * 0.022;
    bFlag.add(st);
  });
  site.add(bFlag);
  animHandles.buddhistFlag = bFlag;

  group.add(site);
  return group;
}

// 4E. DAMBULLA GOLDEN TEMPLE & RANGIRI ROYAL CAVE TEMPLE (Giant Seated Gold Buddha + Whale-Back Rock + 5-Arch White Cave Gallery!)
function buildDambulla(animHandles) {
  const group = new THREE.Group();
  group.name = 'Landmark_Dambulla';

  const dx = -2.05, dz = -3.45;
  const baseY = getTerrainHeight(dx, dz);

  const site = new THREE.Group();
  site.position.set(dx, baseY - 0.03, dz);
  site.rotation.y = 0.14; // faces gently SSW so Golden Buddha + all 5 glowing rock caves shine!

  // Materials
  const plazaMat = new THREE.MeshStandardMaterial({ color: 0xdfd0b2, roughness: 0.90 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x696259, roughness: 0.90, flatShading: true });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x3f3c3a, roughness: 0.92, flatShading: true });
  const rockOchreMat = new THREE.MeshStandardMaterial({ color: 0x6b5842, roughness: 0.90, flatShading: true });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xfdfbf6,
    roughness: 0.42,
    metalness: 0.05,
    emissive: 0xffe6ba,
    emissiveIntensity: 0.04,
  });
  const tileMat = new THREE.MeshStandardMaterial({ color: 0x993522, roughness: 0.68 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x8c1b1b, roughness: 0.55 });
  const solidGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf7c531,
    roughness: 0.22,
    metalness: 0.84,
    emissive: 0xb87c00,
    emissiveIntensity: 0.22,
  });
  const bronzeGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd99e1e,
    roughness: 0.30,
    metalness: 0.72,
    emissive: 0x7d4e00,
    emissiveIntensity: 0.14,
  });
  const caveGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffeab0,
    emissive: 0xffa726,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xd96b16, roughness: 0.6 });

  animHandles.dambullaGoldMat = solidGoldMat;
  animHandles.dambullaCaveGlowMat = caveGlowMat;

  // --- 1. LOWER GOLDEN TEMPLE PLAZA & APPROACH STEPS ---
  const basePad = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 0.12, 20), stoneMat);
  basePad.position.y = 0.03;
  basePad.receiveShadow = true;
  site.add(basePad);

  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.69, 0.04, 20), plazaMat);
  plaza.position.y = 0.095;
  plaza.receiveShadow = true;
  site.add(plaza);

  // Subtle decorative golden processional monk figures lining the front-left walkway (iconic Dambulla trail!)
  for (let i = 0; i < 4; i++) {
    const monk = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.017, 0.068, 6), saffronMat);
    monk.position.set(-0.34 + i * 0.075, 0.148, 0.42 - i * 0.02);
    const mHead = new THREE.Mesh(new THREE.SphereGeometry(0.012, 5, 4), bronzeGoldMat);
    mHead.position.set(-0.34 + i * 0.075, 0.19, 0.42 - i * 0.02);
    site.add(monk, mHead);
  }

  // --- 2. SWEEPING DARK WHALE-BACK RANGIRI GRANITE ROCK DOME (UPPER CAVE MASSIF!) ---
  const domeGeo = new THREE.IcosahedronGeometry(1, 2);
  const dPos = domeGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    let vx = dPos.getX(i), vy = dPos.getY(i), vz = dPos.getZ(i);
    const n = noise2D(vx * 2.3 + 4.2, vz * 2.3 + vy * 1.5);
    // Broad elongated whale-back ridge sloping gently behind the Golden Temple
    vx *= 0.64 * (0.88 + n * 0.22);
    vy *= (vy < 0 ? 0.25 : 0.62) * (0.90 + n * 0.22);
    vz *= 0.36 * (0.86 + n * 0.24);
    // Carve slight dramatic overhang ledge along the south front face (+z) for the 5 caves!
    if (vz > 0.10 && vy > 0.05 && vy < 0.34) {
      vz *= 0.72;
    }
    dPos.setXYZ(i, vx, vy, vz);
  }
  domeGeo.computeVertexNormals();
  const rockDome = new THREE.Mesh(domeGeo, rockMat);
  rockDome.name = 'DambullaRangiriRock';
  rockDome.position.set(0.02, 0.56, -0.30);
  rockDome.castShadow = true;
  rockDome.receiveShadow = true;
  site.add(rockDome);

  // Natural faceted warm-ochre lower granite cliff shelf supporting the upper 5-cave colonnade
  const shelfGeo = new THREE.CylinderGeometry(0.56, 0.62, 0.34, 10);
  shelfGeo.scale(1.06, 1, 0.56);
  const shelf = new THREE.Mesh(shelfGeo, rockOchreMat);
  shelf.position.set(0.02, 0.27, -0.22);
  shelf.castShadow = true;
  shelf.receiveShadow = true;
  site.add(shelf);

  // --- 3. ICONIC 5-ARCH WHITEWASHED ROYAL CAVE TEMPLE COLONNADE (LEN VIHARA!) ---
  const gallery = new THREE.Group();
  gallery.name = 'DambullaFiveCaves';
  gallery.position.set(0.04, 0.44, 0.01);

  // Crisp upper white walkway terrace deck & parapet
  const uDeck = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.18), whiteMat);
  uDeck.position.set(0, 0.02, 0.04);
  gallery.add(uDeck);

  // Long gleaming white facade wall nestled directly beneath the black whale-back overhang
  const facade = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.23, 0.12), whiteMat);
  facade.position.set(0, 0.14, -0.02);
  facade.castShadow = true;
  gallery.add(facade);

  // Terracotta tiled curved lean-to eave & crimson drip-ledge cornice
  const caveRoof = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.042, 0.19), tileMat);
  caveRoof.position.set(0, 0.265, 0.03);
  caveRoof.rotation.x = 0.26;
  caveRoof.castShadow = true;
  gallery.add(caveRoof);

  // 5 iconic arched cave shrine entrances glowing warm saffron-gold inside!
  const caveXs = [-0.32, -0.16, 0.0, 0.16, 0.32];
  caveXs.forEach((cx, i) => {
    const isMain = i === 1 || i === 2; // Maharaja & Maha Alut Viharaya slightly taller
    const ah = isMain ? 0.15 : 0.125;
    const archGlow = new THREE.Mesh(new THREE.BoxGeometry(0.078, ah, 0.024), caveGlowMat);
    archGlow.position.set(cx, 0.042 + ah / 2, 0.044);
    const archTrim = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.010, 5, 10, Math.PI), crimsonMat);
    archTrim.position.set(cx, 0.042 + ah * 0.78, 0.048);
    const miniCol = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.010, 0.21, 5), whiteMat);
    miniCol.position.set(cx + 0.08, 0.14, 0.088);
    gallery.add(archGlow, archTrim, miniCol);
  });
  // Left end veranda pillar
  const endCol = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.010, 0.21, 5), whiteMat);
  endCol.position.set(-0.40, 0.14, 0.088);
  gallery.add(endCol);

  site.add(gallery);

  // Small ancient white stupa (Somasila) perched visibly atop the black whale-back rock crest
  const miniStupa = new THREE.Group();
  miniStupa.position.set(-0.34, 0.88, -0.28);
  const msDome = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), whiteMat);
  const msTip = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.105, 6), solidGoldMat);
  msTip.position.y = 0.115;
  miniStupa.add(msDome, msTip);
  site.add(miniStupa);

  // Diagonal white-railed rock stairway climbing from lower plaza up east shoulder to the 5 caves
  for (let s = 0; s < 6; s++) {
    const t = s / 5;
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.068), whiteMat);
    step.position.set(0.38 + t * 0.06, 0.13 + t * 0.30, 0.30 - t * 0.24);
    site.add(step);
  }

  // --- 4. ICONIC GOLDEN TEMPLE MUSEUM & GIANT 30m SEATED SOLID GOLD BUDDHA! ---
  const goldenComplex = new THREE.Group();
  goldenComplex.name = 'DambullaGoldenBuddha';
  goldenComplex.position.set(-0.14, 0.11, 0.30);
  goldenComplex.scale.setScalar(0.88);

  // Ornate lower Buddhist Museum pedestal hall (cream-white with golden roof cornice & Lion's mouth gate!)
  const hall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.28), whiteMat);
  hall.position.y = 0.09;
  hall.castShadow = true;
  hall.receiveShadow = true;
  goldenComplex.add(hall);

  const hallBand = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.042, 0.31), solidGoldMat);
  hallBand.position.y = 0.19;
  goldenComplex.add(hallBand);

  // Small golden stupa-roof domelets flanking the museum building corners
  for (const sx of [-0.18, 0.18]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.075, 6), solidGoldMat);
    fin.position.set(sx, 0.245, 0.12);
    goldenComplex.add(fin);
  }

  // Dramatic Golden Lion-Mouth / Arch entrance portal glowing amber inside
  const gateOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.045, 10), solidGoldMat);
  gateOuter.rotation.x = Math.PI / 2;
  gateOuter.position.set(0, 0.085, 0.145);
  const gateInner = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.115, 0.035), caveGlowMat);
  gateInner.position.set(0, 0.065, 0.156);
  const gateRoof = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.065, 4), crimsonMat);
  gateRoof.rotation.y = Math.PI / 4;
  gateRoof.position.set(0, 0.175, 0.15);
  goldenComplex.add(gateOuter, gateInner, gateRoof);

  // Giant SOLID GOLD Seated Buddha (Dhammacakka Mudra — Teaching posture atop the museum!)
  const gBud = new THREE.Group();
  gBud.position.y = 0.21;

  // Tiered bronze-and-gold lotus throne (Padmasana)
  const throne1 = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.21, 0.055, 14), bronzeGoldMat);
  throne1.position.y = 0.025;
  const throne2 = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.145, 0.055, 14), solidGoldMat);
  throne2.position.y = 0.078;
  gBud.add(throne1, throne2);

  // Broad solid-gold crossed legs
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.19, 0.105, 14), solidGoldMat);
  legs.scale.set(1.22, 1.0, 0.78);
  legs.position.y = 0.155;
  legs.castShadow = true;
  gBud.add(legs);

  // Gleaming solid-gold torso & raised forearms (Dhammacakka teaching mudra!)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.30, 12), solidGoldMat);
  torso.scale.set(1.22, 1.0, 0.74);
  torso.position.y = 0.34;
  torso.castShadow = true;
  gBud.add(torso);

  const mudraHands = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), bronzeGoldMat);
  mudraHands.scale.set(1.25, 0.82, 0.85);
  mudraHands.position.set(0, 0.30, 0.095);
  gBud.add(mudraHands);

  // Shoulders, head, ushnisha & dazzling Siraspata flame pinnacle!
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 8), solidGoldMat);
  shoulders.scale.set(1.28, 0.56, 0.76);
  shoulders.position.y = 0.475;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), solidGoldMat);
  head.position.y = 0.585;
  head.castShadow = true;
  const ushnisha = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 6), solidGoldMat);
  ushnisha.position.y = 0.652;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.078, 6), solidGoldMat);
  flame.position.y = 0.705;
  gBud.add(shoulders, head, ushnisha, flame);

  // Radiant golden double halo disc behind the Buddha's head
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.013, 6, 20), solidGoldMat);
  halo.position.set(0, 0.59, -0.055);
  gBud.add(halo);

  goldenComplex.add(gBud);
  site.add(goldenComplex);

  // Twin front entrance brass oil lamps & front approach steps
  for (const lx of [-0.14, 0.10]) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.09, 6), solidGoldMat);
    stand.position.set(lx, 0.16, 0.48);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 5), caveGlowMat);
    fl.position.set(lx, 0.215, 0.48);
    site.add(stand, fl);
  }
  for (let s = 0; s < 4; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.08), stoneMat);
    st.position.set(-0.04, 0.09 - s * 0.032, 0.58 + s * 0.072);
    site.add(st);
  }

  group.add(site);
  return group;
}

// 5. ELLA — Nine Arch Bridge (Demodara) + Iconic Animated Red-and-Cream Hill Train
function buildNineArchAndTrain(animHandles) {
  const group = new THREE.Group();
  group.name = 'Landmark_EllaNineArch';

  const deckY = 1.66;
  // Graceful sweeping curve spanning across the carved emerald Ella valley so all 9 tall arches read crisply!
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.58, deckY, 4.54),
    new THREE.Vector3(-0.80, deckY, 4.92),
    new THREE.Vector3(0.06, deckY, 4.98),
    new THREE.Vector3(0.88, deckY, 4.68),
    new THREE.Vector3(1.62, deckY, 4.02),
  ]);

  // Extended track curve so train smoothly enters/exits hillside tunnels cleanly
  const trainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.18, deckY + 0.03, 4.18),
    new THREE.Vector3(-1.58, deckY + 0.03, 4.54),
    new THREE.Vector3(-0.80, deckY + 0.03, 4.92),
    new THREE.Vector3(0.06, deckY + 0.03, 4.98),
    new THREE.Vector3(0.88, deckY + 0.03, 4.68),
    new THREE.Vector3(1.62, deckY + 0.03, 4.02),
    new THREE.Vector3(2.14, deckY + 0.03, 3.55),
  ]);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xc9be9f, roughness: 0.88 });
  const stoneDarkMat = new THREE.MeshStandardMaterial({ color: 0x9c9278, roughness: 0.92 });
  const mossStoneMat = new THREE.MeshStandardMaterial({ color: 0x858a6d, roughness: 0.92 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x454a4f, metalness: 0.72, roughness: 0.35 });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x472f1c, roughness: 0.9 });

  const numArches = 9;
  const pierBottomY = 0.42; // Anchored deep into valley floor
  const pierH = deckY - pierBottomY;
  const deckW = 0.24;

  // Build 10 piers along the curved viaduct
  const pierPts = [];
  for (let i = 0; i <= numArches; i++) {
    const u = i / numArches;
    const pt = bridgeCurve.getPointAt(u);
    const tan = bridgeCurve.getTangentAt(u).normalize();
    const yaw = Math.atan2(tan.x, tan.z);
    pierPts.push({ pt, tan, yaw, u });

    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(deckW * 0.94, pierH - 0.14, 0.095),
      i % 2 === 0 ? stoneMat : mossStoneMat
    );
    pier.position.set(pt.x, pierBottomY + (pierH - 0.14) / 2, pt.z);
    pier.rotation.y = yaw;
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);

    // Molded stone capital collar under arch springing line
    const cap = new THREE.Mesh(new THREE.BoxGeometry(deckW * 1.06, 0.045, 0.125), stoneDarkMat);
    cap.position.set(pt.x, deckY - 0.26, pt.z);
    cap.rotation.y = yaw;
    group.add(cap);
  }

  // Build 9 genuine open stone arched spandrels spanning between consecutive piers!
  for (let i = 0; i < numArches; i++) {
    const a = pierPts[i].pt;
    const b = pierPts[i + 1].pt;
    const span = a.distanceTo(b);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(b, a).normalize();
    const yaw = Math.atan2(dir.x, dir.z);

    // Arch spandrel wall profile (rectangular top with semicircular vaulted cutout underneath!)
    const archR = Math.max(0.06, (span - 0.08) * 0.5);
    const spandrelH = archR + 0.14;
    const shape = new THREE.Shape();
    shape.moveTo(-span * 0.52, -archR);
    shape.lineTo(-span * 0.52, 0.14);
    shape.lineTo(span * 0.52, 0.14);
    shape.lineTo(span * 0.52, -archR);
    shape.lineTo(archR, -archR);
    shape.absarc(0, -archR, archR, 0, Math.PI, false);
    shape.lineTo(-span * 0.52, -archR);

    const archGeo = new THREE.ExtrudeGeometry(shape, {
      depth: deckW * 0.92,
      bevelEnabled: false,
      curveSegments: 10,
    });
    // Center depth along X, span along Z
    archGeo.translate(0, 0, -deckW * 0.46);
    archGeo.rotateY(Math.PI / 2);

    const archMesh = new THREE.Mesh(archGeo, i % 3 === 0 ? stoneDarkMat : stoneMat);
    archMesh.position.set(mid.x, deckY - 0.14, mid.z);
    archMesh.rotation.y = yaw;
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    group.add(archMesh);

    // Stone cornice & low parapet rails along both sides of deck
    const deckSlab = new THREE.Mesh(new THREE.BoxGeometry(deckW * 1.12, 0.045, span * 1.04), stoneDarkMat);
    deckSlab.position.set(mid.x, deckY, mid.z);
    deckSlab.rotation.y = yaw;
    group.add(deckSlab);

    for (const side of [-1, 1]) {
      const para = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.065, span * 1.04), stoneMat);
      para.position.set(mid.x, deckY + 0.05, mid.z);
      para.rotation.y = yaw;
      para.translateX(side * deckW * 0.5);
      group.add(para);
    }
  }

  // Timber railway sleepers along the bridge
  const sleeperCount = 42;
  const slGeo = new THREE.BoxGeometry(0.16, 0.015, 0.028);
  for (let i = 0; i <= sleeperCount; i++) {
    const u = i / sleeperCount;
    const pt = bridgeCurve.getPointAt(u);
    const tan = bridgeCurve.getTangentAt(u);
    const sl = new THREE.Mesh(slGeo, sleeperMat);
    sl.position.set(pt.x, deckY + 0.026, pt.z);
    sl.rotation.y = Math.atan2(tan.x, tan.z);
    group.add(sl);
  }

  // Twin gleaming steel rails following bridge curve
  for (const offset of [-0.048, 0.048]) {
    const rPts = [];
    for (let i = 0; i <= 32; i++) {
      const u = i / 32;
      const pt = bridgeCurve.getPointAt(u);
      const tan = bridgeCurve.getTangentAt(u).normalize();
      const perp = new THREE.Vector3(-tan.z, 0, tan.x);
      rPts.push(pt.clone().addScaledVector(perp, offset).add(new THREE.Vector3(0, 0.038, 0)));
    }
    const rGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rPts), 32, 0.008, 4, false);
    group.add(new THREE.Mesh(rGeo, railMat));
  }

  // Brick/stone Tunnel Portals tucked snugly into mossy green hillside berms at both bridge ends
  const tunnelDarkMat = new THREE.MeshStandardMaterial({ color: 0x151718, roughness: 0.95 });
  const bermMat = new THREE.MeshStandardMaterial({ color: 0x2a7a1a, roughness: 0.9 });
  for (const [endU, dirSign] of [[0.015, -1], [0.985, 1]]) {
    const pt = bridgeCurve.getPointAt(endU);
    const tan = bridgeCurve.getTangentAt(endU).normalize();
    const portal = new THREE.Group();
    portal.position.set(pt.x, deckY + 0.02, pt.z);
    portal.rotation.y = Math.atan2(tan.x, tan.z);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.16), mossStoneMat);
    frame.position.y = 0.16;
    frame.castShadow = true;
    const crownLintel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.20), stoneDarkMat);
    crownLintel.position.y = 0.34;
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.22, 0.18), tunnelDarkMat);
    hole.position.y = 0.11;
    // Solid rounded emerald hillside berm embracing the rear of the tunnel so the train vanishes inside the mountain!
    const berm = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), bermMat);
    berm.scale.set(1.15, 0.92, 1.05);
    berm.position.set(0, 0.08, dirSign * 0.42);
    berm.castShadow = true;
    berm.receiveShadow = true;
    portal.add(frame, crownLintel, hole, berm);
    group.add(portal);
  }

  // --- ICONIC RED-AND-CREAM SRI LANKAN HILL TRAIN ---
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc42521, roughness: 0.42, metalness: 0.15 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.55 });
  const chassisMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.78 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x1f2f3d,
    emissive: 0xffd27a,
    emissiveIntensity: 0.22,
    roughness: 0.2,
  });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xfff4c2,
    emissive: 0xffd866,
    emissiveIntensity: 1.4,
  });
  animHandles.trainWindowMat = winMat;

  const trainCars = [];
  const carCount = 5; // 1 locomotive + 4 passenger coaches
  for (let c = 0; c < carCount; c++) {
    const car = new THREE.Group();
    const isLoco = c === 0;
    const len = isLoco ? 0.34 : 0.31;

    // Dark underframe & bogies
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.032, len * 0.96), chassisMat);
    base.position.y = 0.028;
    car.add(base);

    // Classic crimson body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.11, len), redMat);
    body.position.y = 0.095;
    body.castShadow = true;
    car.add(body);

    // Cream racing stripe band
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.130, 0.022, len * 0.98), creamMat);
    stripe.position.y = 0.088;
    car.add(stripe);

    // Window band
    const wins = new THREE.Mesh(new THREE.BoxGeometry(0.129, 0.038, len * 0.80), winMat);
    wins.position.y = 0.12;
    car.add(wins);

    // Curved cream roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.022, len * 0.96), isLoco ? chassisMat : creamMat);
    roof.position.y = 0.158;
    car.add(roof);

    if (isLoco) {
      // Golden stripe & nose headlight + chimney stack
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.06, 0.04), creamMat);
      nose.position.set(0, 0.075, len * 0.51);
      car.add(nose);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), headLightMat);
      hl.position.set(0, 0.12, len * 0.52);
      car.add(hl);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.045, 7), chassisMat);
      stack.position.set(0, 0.185, len * 0.25);
      car.add(stack);
    }

    group.add(car);
    trainCars.push(car);
  }

  // Animated cute puffing white steam clouds from locomotive stack
  const steamMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1.0,
    transparent: true,
    opacity: 0.72,
  });
  const steamPuffs = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 1), steamMat.clone());
    puff.visible = false;
    group.add(puff);
    steamPuffs.push({ mesh: puff, age: i / 6 });
  }

  // Position train prominently right across the center of Nine Arch Bridge initially (great for static GLB/OBJ & hero shot!)
  const spacing = 0.082;
  const initLeadU = 0.66;
  trainCars.forEach((car, idx) => {
    const u = clamp(initLeadU - idx * spacing, 0.02, 0.98);
    const p = trainCurve.getPointAt(u);
    const t = trainCurve.getTangentAt(u);
    car.position.copy(p);
    car.rotation.y = Math.atan2(t.x, t.z);
  });

  animHandles.train = {
    cars: trainCars,
    curve: trainCurve,
    spacing,
    steamPuffs,
    progress: initLeadU,
  };

  return group;
}

// 6. YALA NATIONAL PARK — Elephants, Safari Jeeps, Granite Leopard Rock
function buildYala(animHandles) {
  const group = new THREE.Group();
  group.name = 'Landmark_Yala';

  // Granite rocky kopje outcrop (classic Yala Patanangala / Sithulpawwa boulder)
  const kopjeMat = new THREE.MeshStandardMaterial({ color: 0x7c7462, roughness: 0.93, flatShading: true });
  const kRocks = [
    [4.95, 3.85, 0.42, 0.34],
    [5.22, 4.02, 0.28, 0.22],
    [4.75, 4.12, 0.24, 0.18],
    [2.52, 6.72, 0.30, 0.22],
  ];
  for (const [rx, rz, r, h] of kRocks) {
    const y = getTerrainHeight(rx, rz);
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), kopjeMat);
    m.scale.set(1.25, h / r, 0.95);
    m.position.set(rx, y + h * 0.35, rz);
    m.rotation.set(0.2, rx * 1.4, 0.1);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // Family herds of iconic miniature Sri Lankan Elephants (matching the illustration!)
  const elephantSpecs = [
    { x: 3.35, z: 5.58, rot: 1.15, scale: 1.12, tusk: true, col: 0x5c5b59 },
    { x: 3.68, z: 5.75, rot: 0.85, scale: 0.72, tusk: false, col: 0x6c6a67 }, // baby calf!
    { x: 4.15, z: 5.42, rot: -1.42, scale: 1.05, tusk: false, col: 0x615f5c },
    { x: 4.55, z: 4.92, rot: -2.2, scale: 1.18, tusk: true, col: 0x545250 },
    { x: 2.38, z: 6.18, rot: 1.48, scale: 1.08, tusk: true, col: 0x5e5c59 },
    { x: 5.48, z: 3.18, rot: 1.95, scale: 0.98, tusk: false, col: 0x63615e },
    { x: 5.76, z: 3.42, rot: 2.45, scale: 0.68, tusk: false, col: 0x706e6a }, // baby calf!
    { x: 3.22, z: 4.18, rot: 0.42, scale: 0.96, tusk: false, col: 0x5b5956 },
  ];

  elephantSpecs.forEach((e, idx) => {
    const el = createElephant(e.scale, e.tusk, e.col);
    const y = getTerrainHeight(e.x, e.z);
    el.position.set(e.x, y - 0.01, e.z);
    el.rotation.y = e.rot;
    el.userData.phase = idx * 1.3;
    group.add(el);
    animHandles.elephants.push(el);
  });

  // Closed CatmullRom path for the Yala open-top safari jeeps
  const jeepPts = YALA_TRACK.map(([x, z]) => new THREE.Vector3(x, getTerrainHeight(x, z), z));
  const jeepCurve = new THREE.CatmullRomCurve3(jeepPts, true);

  const jeep1 = createSafariJeep(0x5b6c40); // Olive Land Cruiser
  const jeep2 = createSafariJeep(0xb59c63); // Khaki desert safari jeep
  const jeeps = [
    { mesh: jeep1, u: 0.14, speed: 0.022 },
    { mesh: jeep2, u: 0.62, speed: 0.022 },
  ];
  for (const j of jeeps) {
    const p = jeepCurve.getPointAt(j.u);
    const t = jeepCurve.getTangentAt(j.u);
    j.mesh.position.copy(p);
    j.mesh.rotation.y = Math.atan2(t.x, t.z);
    group.add(j.mesh);
  }
  animHandles.jeeps = { list: jeeps, curve: jeepCurve };

  return group;
}

// 7. GALLE FORT — Bastioned Coral-Stone Ramparts, Iconic White Lighthouse, Dutch Colonial Quarter & Sri Lanka Flag
function buildGalleFort(textures, animHandles) {
  const group = new THREE.Group();
  group.name = 'Landmark_GalleFort';
  const baseY = 0.40;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a826a, roughness: 0.9 });
  const stoneTopMat = new THREE.MeshStandardMaterial({ color: 0x5c7a36, roughness: 0.88 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ec, roughness: 0.48 });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xad4a2c,
    map: textures.terracottaRoof || null,
    roughness: 0.72,
  });
  const redDomeMat = new THREE.MeshStandardMaterial({ color: 0xc23428, roughness: 0.4 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff6cf,
    emissive: 0xffd25a,
    emissiveIntensity: 1.6,
  });

  // Bastioned polygonal rampart perimeter hugging the SW headland
  const wallPts = [
    [-4.46, 6.82], // Utrecht / Lighthouse western tip
    [-4.32, 6.24], // North-west bastion
    [-3.52, 6.18], // Moon Bastion / Main Gate
    [-2.82, 6.62], // East wall
    [-3.04, 7.26], // South-east Utrecht wall
    [-3.88, 7.36], // Flag Rock southern bastion
  ];

  const wallH = 0.28;
  const wallW = 0.16;
  for (let i = 0; i < wallPts.length; i++) {
    const a = wallPts[i];
    const b = wallPts[(i + 1) % wallPts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const mx = (a[0] + b[0]) * 0.5;
    const mz = (a[1] + b[1]) * 0.5;
    const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);

    const seg = new THREE.Mesh(new THREE.BoxGeometry(wallW, wallH, len + 0.08), stoneMat);
    seg.position.set(mx, baseY + wallH * 0.5 - 0.06, mz);
    seg.rotation.y = ang;
    seg.castShadow = true;
    seg.receiveShadow = true;
    group.add(seg);

    // Grassy green walkway atop Dutch rampart
    const top = new THREE.Mesh(new THREE.BoxGeometry(wallW * 0.78, 0.03, len + 0.04), stoneTopMat);
    top.position.set(mx, baseY + wallH - 0.05, mz);
    top.rotation.y = ang;
    group.add(top);

    // Bastion corner watchtower / turret buttress
    const bastion = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, wallH + 0.04, 6), stoneMat);
    bastion.position.set(a[0], baseY + wallH * 0.5 - 0.04, a[1]);
    bastion.castShadow = true;
    group.add(bastion);
  }

  // --- ICONIC GALLE LIGHTHOUSE ---
  const lh = new THREE.Group();
  lh.name = 'GalleLighthouse';
  lh.position.set(-4.26, baseY + 0.14, 6.84);

  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.18, 8), whiteMat);
  lhBase.position.y = 0.09;
  lh.add(lhBase);

  const lhShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.135, 0.92, 14), whiteMat);
  lhShaft.position.y = 0.62;
  lhShaft.castShadow = true;
  lh.add(lhShaft);

  // Balcony gallery & dark iron railing
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.105, 0.06, 12), whiteMat);
  gallery.position.y = 1.08;
  lh.add(gallery);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.14, 10), lampMat);
  lantern.position.y = 1.18;
  lh.add(lantern);

  const dome = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.11, 10), redDomeMat);
  dome.position.y = 1.30;
  lh.add(dome);

  // Rotating soft volumetric light beam cone with smooth distance-fading alpha shader (no hard edge!)
  const beamHolder = new THREE.Group();
  beamHolder.position.y = 1.18;
  const beamGeo = new THREE.ConeGeometry(0.46, 2.75, 16, 1, true);
  beamGeo.translate(0, -1.375, 0);
  beamGeo.rotateZ(Math.PI / 2);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xffe694) },
      uOpacity: { value: 0.05 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        // vUv.y = 1 at tip (lantern), 0 at far open mouth
        float fade = pow(clamp(vUv.y, 0.0, 1.0), 2.1);
        gl_FragColor = vec4(uColor, fade * uOpacity);
      }
    `,
  });
  const beamA = new THREE.Mesh(beamGeo, beamMat);
  const beamB = new THREE.Mesh(beamGeo, beamMat);
  beamB.rotation.y = Math.PI;
  beamHolder.add(beamA, beamB);
  lh.add(beamHolder);
  animHandles.lighthouseBeam = { holder: beamHolder, mat: beamMat, lampMat };

  group.add(lh);

  // --- DUTCH COLONIAL BUILDINGS INSIDE FORT ---
  const addColonialHouse = (x, z, w, d, h, rot) => {
    const hg = new THREE.Group();
    hg.position.set(x, baseY, z);
    hg.rotation.y = rot;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), whiteMat);
    walls.position.y = h / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    hg.add(walls);

    // Pitched terracotta gable roof
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-w * 0.56, 0);
    roofShape.lineTo(0, h * 0.58);
    roofShape.lineTo(w * 0.56, 0);
    roofShape.closePath();
    const rGeo = new THREE.ExtrudeGeometry(roofShape, { depth: d * 1.08, bevelEnabled: false });
    rGeo.translate(0, 0, -d * 0.54);
    const rMesh = new THREE.Mesh(rGeo, roofMat);
    rMesh.position.y = h;
    rMesh.castShadow = true;
    hg.add(rMesh);

    group.add(hg);
  };

  addColonialHouse(-3.64, 6.96, 0.34, 0.56, 0.22, 0.42); // Main Dutch Hospital wing
  addColonialHouse(-3.26, 6.82, 0.26, 0.44, 0.20, -0.35); // Maritime museum wing
  addColonialHouse(-3.68, 6.46, 0.28, 0.38, 0.24, 0.12);  // Dutch Reformed Church
  addColonialHouse(-3.98, 6.62, 0.20, 0.30, 0.16, 0.55);  // Lighthouse street townhouse

  // Iconic Galle Fort Clock Tower on north bastion
  const ct = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.14), stoneMat);
  ct.position.set(-3.42, baseY + 0.34, 6.24);
  ct.castShadow = true;
  group.add(ct);
  const ctCap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.12, 4), stoneMat);
  ctCap.rotation.y = Math.PI / 4;
  ctCap.position.set(-3.42, baseY + 0.64, 6.24);
  group.add(ctCap);

  // Proud fluttering Sri Lankan Lion Flag on southern bastion!
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.015, 0.68, 6),
    new THREE.MeshStandardMaterial({ color: 0xe6e2d8, metalness: 0.5, roughness: 0.3 })
  );
  pole.position.set(-3.88, baseY + 0.52, 7.36);
  group.add(pole);

  const flagGeo = new THREE.PlaneGeometry(0.42, 0.22, 8, 2);
  flagGeo.translate(0.21, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({
    color: textures.sriLankaFlag ? 0xffffff : 0x8d153a,
    map: textures.sriLankaFlag || null,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(-3.88, baseY + 0.74, 7.36);
  group.add(flagMesh);
  animHandles.flagMesh = flagMesh;

  return group;
}

// 8. TRINCOMALEE — Koneswaram Temple Gopuram on Swami Rock + Harbor Jetty + Stilt Fishermen
function buildTrincomalee() {
  const group = new THREE.Group();
  group.name = 'Landmark_Trincomalee';

  const tx = 4.02, tz = -3.55;
  const baseY = getTerrainHeight(tx, tz);

  // Colorful stepped Dravidian Gopuram (Thirukoneswaram Temple)
  const tierCols = [0xd4a437, 0xc73c2e, 0x2c8c99, 0xe89b2d, 0xf2c94c];
  for (let i = 0; i < 5; i++) {
    const f = 1 - i * 0.17;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.32 * f, 0.11, 0.24 * f),
      new THREE.MeshStandardMaterial({ color: tierCols[i], roughness: 0.52 })
    );
    m.position.set(tx, baseY + 0.05 + i * 0.105, tz);
    m.rotation.y = 0.45;
    m.castShadow = true;
    group.add(m);
  }
  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: 0xf5cc45, metalness: 0.72, roughness: 0.25 })
  );
  crown.rotation.z = Math.PI / 2;
  crown.rotation.y = 0.45;
  crown.position.set(tx, baseY + 0.56, tz);
  group.add(crown);

  // Tiny courtyard sanctuary hall
  const hall = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.14, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xf4e4c1, roughness: 0.7 })
  );
  hall.position.set(tx - 0.16, baseY + 0.05, tz - 0.12);
  hall.rotation.y = 0.45;
  group.add(hall);

  // Wooden harbor jetty jutting into turquoise Trincomalee Bay
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e4b2a, roughness: 0.88 });
  const jetty = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.11), woodMat);
  jetty.position.set(3.52, 0.15, -2.92);
  jetty.rotation.y = -0.18;
  group.add(jetty);

  // Moored little white sailboat inside Trincomalee Bay pool
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.055, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.5 })
  );
  hull.position.set(3.96, 0.12, -2.86);
  hull.rotation.y = 0.65;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 4), woodMat);
  mast.position.set(3.96, 0.29, -2.86);
  const sailGeo = new THREE.ConeGeometry(0.11, 0.28, 3);
  sailGeo.scale(0.18, 1, 1);
  const sail = new THREE.Mesh(
    sailGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 })
  );
  sail.position.set(3.96, 0.29, -2.82);
  sail.rotation.y = 0.65;
  group.add(hull, mast, sail);

  return group;
}

// 9. JAFFNA — Golden Nallur Kandaswamy Kovil + Red-and-White Striped Wall + Mini Dutch Star Fort
function buildJaffna() {
  const group = new THREE.Group();
  group.name = 'Landmark_Jaffna';

  const jx = -0.55, jz = -9.62;
  const baseY = getTerrainHeight(jx, jz);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6ad32, roughness: 0.38, metalness: 0.45 });
  const ochreMat = new THREE.MeshStandardMaterial({ color: 0xd18f24, roughness: 0.48, metalness: 0.25 });
  const redWall = new THREE.MeshStandardMaterial({ color: 0xb83328, roughness: 0.72 });
  const whiteWall = new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.72 });

  // Nallur Kandaswamy Kovil iconic golden stepped gopuram
  for (let i = 0; i < 6; i++) {
    const f = 1 - i * 0.145;
    const t = new THREE.Mesh(
      new THREE.BoxGeometry(0.38 * f, 0.12, 0.26 * f),
      i % 2 === 0 ? goldMat : ochreMat
    );
    t.position.set(jx, baseY + 0.06 + i * 0.115, jz);
    t.castShadow = true;
    group.add(t);
  }
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.19, 8), goldMat);
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(jx, baseY + 0.75, jz);
  group.add(barrel);

  // Signature red-and-white striped perimeter courtyard wall
  for (let s = 0; s < 6; s++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.045), s % 2 === 0 ? redWall : whiteWall);
    seg.position.set(jx - 0.28 + s * 0.11, baseY + 0.06, jz + 0.24);
    group.add(seg);
  }

  // Jaffna coral-stone star-fort bastion hint overlooking the western lagoon
  const fx = -1.52, fz = -9.42;
  const fy = getTerrainHeight(fx, fz);
  const fortMat = new THREE.MeshStandardMaterial({ color: 0xa69d88, roughness: 0.88 });
  const fort = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.14, 5), fortMat);
  fort.position.set(fx, fy + 0.06, fz);
  fort.castShadow = true;
  group.add(fort);

  // Small colorful fishing boat resting on the white Jaffna sandbar
  const boat = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.05, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x2685b8, roughness: 0.6 })
  );
  boat.position.set(-1.12, baseY + 0.02, -9.98);
  boat.rotation.y = 0.8;
  group.add(boat);

  return group;
}

export function buildLandmarks({ textures = {} } = {}) {
  const root = new THREE.Group();
  root.name = 'SriLankaLandmarks';

  const animHandles = {
    lotusPetalMats: [],
    lotusBeaconMat: null,
    skyscraperMats: [],
    kandyGoldMat: null,
    trainWindowMat: null,
    ambuluMats: [],
    ambuluTipMat: null,
    aluvihareGlowMat: null,
    aluvihareWhiteMat: null,
    buddhistFlag: null,
    dambullaGoldMat: null,
    dambullaCaveGlowMat: null,
    nuwaraWinMat: null,
    waterfallMat: null,
    knucklesMist: [],
    swanBoat: null,
    train: null,
    elephants: [],
    jeeps: null,
    lighthouseBeam: null,
    flagMesh: null,
  };

  root.add(buildColombo(textures, animHandles));
  root.add(buildSigiriya(textures));
  root.add(buildKandy(textures, animHandles));
  root.add(buildKnucklesRange(animHandles));
  root.add(buildAmbuluwawa(animHandles));
  root.add(buildAluvihare(animHandles));
  root.add(buildDambulla(animHandles));
  root.add(buildNuwaraEliya(textures, animHandles));
  root.add(buildNineArchAndTrain(animHandles));
  root.add(buildYala(animHandles));
  root.add(buildGalleFort(textures, animHandles));
  root.add(buildTrincomalee());
  root.add(buildJaffna());

  return { group: root, animHandles };
}
