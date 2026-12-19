import * as THREE from 'three';
import {
  COAST_POINTS,
  JAFFNA_ISLET,
  KANDY_LAKE,
  createRNG,
  fbm2D,
  getTerrainHeight,
  getYalaWeight,
  isFoliageExcluded,
  noise2D,
  sampleIslandSDF,
} from './geography.js';

// Utility: merge a list of { matrix, color } transforms of a template BufferGeometry into ONE vertex-colored BufferGeometry
function mergeInstances(templateGeo, items) {
  const src = templateGeo.index ? templateGeo.toNonIndexed() : templateGeo;
  const srcPos = src.attributes.position;
  const srcNorm = src.attributes.normal;
  const vCount = srcPos.count;
  const totalVerts = vCount * items.length;

  const outPos = new Float32Array(totalVerts * 3);
  const outNorm = new Float32Array(totalVerts * 3);
  const outCol = new Float32Array(totalVerts * 3);

  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const nMat = new THREE.Matrix3();

  for (let i = 0; i < items.length; i++) {
    const { matrix, color } = items[i];
    nMat.getNormalMatrix(matrix);
    const offset = i * vCount * 3;
    for (let j = 0; j < vCount; j++) {
      v.fromBufferAttribute(srcPos, j).applyMatrix4(matrix);
      n.fromBufferAttribute(srcNorm, j).applyMatrix3(nMat).normalize();
      const k = offset + j * 3;
      outPos[k] = v.x;
      outPos[k + 1] = v.y;
      outPos[k + 2] = v.z;
      outNorm[k] = n.x;
      outNorm[k + 1] = n.y;
      outNorm[k + 2] = n.z;
      outCol[k] = color.r;
      outCol[k + 1] = color.g;
      outCol[k + 2] = color.b;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(outCol, 3));
  return geo;
}

function makeBatchMesh(name, templateGeo, items, materialOpts, mergeForExport) {
  if (items.length === 0) return null;

  if (mergeForExport) {
    const mergedGeo = mergeInstances(templateGeo, items);
    const mat = new THREE.MeshStandardMaterial({
      ...materialOpts,
      vertexColors: true,
    });
    const mesh = new THREE.Mesh(mergedGeo, mat);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  const mat = new THREE.MeshStandardMaterial({
    ...materialOpts,
  });
  const inst = new THREE.InstancedMesh(templateGeo, mat, items.length);
  inst.name = name;
  inst.castShadow = true;
  inst.receiveShadow = true;
  for (let i = 0; i < items.length; i++) {
    inst.setMatrixAt(i, items[i].matrix);
    inst.setColorAt(i, items[i].color);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  return inst;
}

// Create a sculpted organic broadleaf tree canopy puff (slightly uneven lumpy cluster)
function createCanopyPuffGeo(detail = 1) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const bump = 0.84 + noise2D(x * 2.1 + 1.5, z * 2.1 + y * 1.7) * 0.34;
    // Slightly fuller on top, flattened bottom like tropical rainforest crowns
    const yScale = y < 0 ? 0.68 : 0.92;
    pos.setXYZ(i, x * bump, y * yScale * bump, z * bump);
  }
  geo.computeVertexNormals();
  return geo;
}

// Create curved tapered coconut palm trunk geometry
function createPalmTrunkGeo() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, 0.22, 0.02),
    new THREE.Vector3(0.14, 0.44, 0.03),
    new THREE.Vector3(0.18, 0.66, 0.01),
  ]);
  const segs = 6;
  const radSegs = 5;
  const geo = new THREE.TubeGeometry(curve, segs, 1, radSegs, false);
  const pos = geo.attributes.position;
  const frames = curve.computeFrenetFrames(segs, false);
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const rad = 0.036 * (1 - u * 0.56);
    const c = curve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radSegs; j++) {
      const a = (j / radSegs) * Math.PI * 2;
      const idx = i * (radSegs + 1) + j;
      pos.setXYZ(
        idx,
        c.x + rad * (-Math.cos(a) * N.x + Math.sin(a) * B.x),
        c.y + rad * (-Math.cos(a) * N.y + Math.sin(a) * B.y),
        c.z + rad * (-Math.cos(a) * N.z + Math.sin(a) * B.z)
      );
    }
  }
  geo.computeVertexNormals();
  return geo;
}

// Create single arched star-crown of 6 coconut palm fronds (one clean geometry per palm!)
function createPalmCrownGeo() {
  const posList = [];
  const normList = [];
  const frondCount = 6;

  for (let f = 0; f < frondCount; f++) {
    const yaw = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.15;
    const tilt = 0.22 + (f % 2) * 0.14;
    const len = 0.34 + (f % 2) * 0.05;
    const wMax = 0.088;
    const segs = 4;

    const rotY = new THREE.Matrix4().makeRotationY(yaw);
    const getPt = (u, side) => {
      const x = u * len;
      // Graceful upward rise then downward tropical droop!
      const y = Math.sin(u * Math.PI * 0.72) * 0.11 - u * u * 0.14 + (1 - u) * tilt * 0.12;
      const w = Math.sin(u * Math.PI) * wMax * (1 - u * 0.2);
      const z = side * w;
      const droopEdge = -Math.abs(side) * 0.025;
      return new THREE.Vector3(x, y + droopEdge, z).applyMatrix4(rotY);
    };

    for (let s = 0; s < segs; s++) {
      const u0 = s / segs;
      const u1 = (s + 1) / segs;
      const c0 = getPt(u0, 0);
      const c1 = getPt(u1, 0);
      const l0 = getPt(u0, -1);
      const l1 = getPt(u1, -1);
      const r0 = getPt(u0, 1);
      const r1 = getPt(u1, 1);

      const pushTri = (a, b, c) => {
        const ab = new THREE.Vector3().subVectors(b, a);
        const ac = new THREE.Vector3().subVectors(c, a);
        const n = new THREE.Vector3().crossVectors(ab, ac).normalize();
        posList.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
        normList.push(n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z);
      };

      // Left blade half + right blade half (both sides slight thickness via roof pitch)
      pushTri(c0, l0, l1);
      pushTri(c0, l1, c1);
      pushTri(c0, r1, r0);
      pushTri(c0, c1, r1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posList, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normList, 3));
  return geo;
}

export function buildFoliage({ mergeForExport = false, printableLite = false } = {}) {
  const rng = createRNG(20260712);
  const group = new THREE.Group();
  group.name = 'SriLankaFoliage';

  const dummy = new THREE.Object3D();

  // Rich sunlit golden-hour tropical green canopy palette directly inspired by the user's image
  const junglePalette = [
    new THREE.Color(0x1f4b15), // deep rainforest emerald shadow
    new THREE.Color(0x2d6219), // lush tropical mid-green
    new THREE.Color(0x3f781e), // rich sunlit broadleaf
    new THREE.Color(0x558c21), // warm olive-green highlight
    new THREE.Color(0x6d9922), // golden-kissed canopy crown
    new THREE.Color(0x26591d), // cool deep jade
  ];

  const acaciaPalette = [
    new THREE.Color(0x5e7222),
    new THREE.Color(0x76852a),
    new THREE.Color(0x4a5e1d),
    new THREE.Color(0x888f30),
  ];

  const trunkColor = new THREE.Color(0x4d311b);
  const palmTrunkColor = new THREE.Color(0x7c5838);
  const palmFrondPalette = [
    new THREE.Color(0x2d7821),
    new THREE.Color(0x3f8f27),
    new THREE.Color(0x56a32b),
    new THREE.Color(0x27691e),
  ];

  const canopyItems = [];
  const trunkItems = [];
  const acaciaItems = [];
  const palmTrunkItems = [];
  const palmCrownItems = [];

  // 1. DENSE LUSH TROPICAL JUNGLE CANOPY (North-central around Sigiriya, SW Sinharaja, East-central, foothills)
  const step = printableLite ? 0.44 : 0.31;
  for (let z = -8.6; z <= 7.8; z += step) {
    for (let x = -5.4; x <= 6.2; x += step) {
      const px = x + (rng() - 0.5) * step * 0.88;
      const pz = z + (rng() - 0.5) * step * 0.88;
      const sdf = sampleIslandSDF(px, pz);
      // Keep slightly inside beach sand line
      if (sdf > -0.34) continue;
      if (isFoliageExcluded(px, pz)) continue;

      const yalaW = getYalaWeight(px, pz);
      const y = getTerrainHeight(px, pz, sdf);

      // In Yala golden dry zone: sparse flat-top acacia & low scrub bushes!
      if (yalaW > 0.36) {
        if (rng() < (printableLite ? 0.14 : 0.22)) {
          const s = 0.14 + rng() * 0.14;
          dummy.position.set(px, y + s * 0.72, pz);
          dummy.rotation.set(0, rng() * Math.PI * 2, 0);
          dummy.scale.set(s * 1.45, s * 0.52, s * 1.32);
          dummy.updateMatrix();
          acaciaItems.push({
            matrix: dummy.matrix.clone(),
            color: acaciaPalette[Math.floor(rng() * acaciaPalette.length)].clone(),
          });

          // Grounded trunk (extends slightly below terrain so never floats on slopes)
          dummy.position.set(px, y + s * 0.24, pz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(s * 0.16, s * 0.95, s * 0.16);
          dummy.updateMatrix();
          trunkItems.push({ matrix: dummy.matrix.clone(), color: trunkColor });
        }
        continue;
      }

      // Skip sandy upper Jaffna peninsula (palms belong there!)
      if (pz < -7.9 && rng() < 0.72) continue;

      // Dense rainforest density with tiny natural sunlit clearings
      const clearing = fbm2D(px * 0.75 + 2.0, pz * 0.75 - 1.0, 2);
      if (clearing < 0.25 && rng() < 0.5) continue;
      if (rng() > 0.86) continue;

      const baseR = 0.16 + rng() * 0.17;
      const heightOff = baseR * (0.68 + rng() * 0.42);
      // Subtle sunlit golden bias toward east (+X) matching golden-hour illustration!
      const sunBias = (px + 5) / 12;
      let colIdx = Math.floor(rng() * junglePalette.length);
      if (sunBias > 0.55 && rng() < 0.45) colIdx = 3 + Math.floor(rng() * 2);
      const col = junglePalette[colIdx].clone();
      col.offsetHSL((rng() - 0.5) * 0.025, (rng() - 0.5) * 0.06, (rng() - 0.5) * 0.05);

      dummy.position.set(px, y + heightOff * 0.85, pz);
      dummy.rotation.set((rng() - 0.5) * 0.3, rng() * Math.PI * 2, (rng() - 0.5) * 0.3);
      dummy.scale.set(baseR * (0.95 + rng() * 0.35), baseR * (0.82 + rng() * 0.4), baseR * (0.95 + rng() * 0.35));
      dummy.updateMatrix();
      canopyItems.push({ matrix: dummy.matrix.clone(), color: col });

      // Add subtle trunks under edge/taller trees
      if (rng() < 0.35 || sdf > -0.75) {
        dummy.position.set(px, y + heightOff * 0.35, pz);
        dummy.rotation.set(0, rng() * 3, 0);
        dummy.scale.set(baseR * 0.16, heightOff * 0.85, baseR * 0.16);
        dummy.updateMatrix();
        trunkItems.push({ matrix: dummy.matrix.clone(), color: trunkColor });
      }
    }
  }

  // 2. LEANING COASTAL COCONUT PALM TREES (Jaffna, Mannar, NW coast, Trincomalee, East, South, Galle, Kandy Joy Island)
  const addPalm = (px, pz, scale = 1.0, leanYaw = null, baseYOverride = null) => {
    const y = baseYOverride !== null ? baseYOverride : getTerrainHeight(px, pz);
    const yaw = leanYaw !== null ? leanYaw : rng() * Math.PI * 2;
    const tilt = (rng() - 0.5) * 0.18;

    dummy.position.set(px, y - 0.02, pz);
    dummy.rotation.set(tilt, yaw, (rng() - 0.5) * 0.12);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    const m = dummy.matrix.clone();
    palmTrunkItems.push({ matrix: m, color: palmTrunkColor });

    // Crown sits exactly at tip of curved palm trunk (0.18, 0.66, 0.01) in local space!
    const tipLocal = new THREE.Vector3(0.18, 0.65, 0.01).applyMatrix4(m);
    dummy.position.copy(tipLocal);
    dummy.rotation.set(tilt * 0.6, yaw + rng() * 2.0, (rng() - 0.5) * 0.15);
    dummy.scale.setScalar(scale * (0.95 + rng() * 0.25));
    dummy.updateMatrix();
    palmCrownItems.push({
      matrix: dummy.matrix.clone(),
      color: palmFrondPalette[Math.floor(rng() * palmFrondPalette.length)].clone(),
    });
  };

  if (!printableLite) {
    // Walk coastline & plant signature palm groves leaning gently seaward!
    for (let i = 0; i < COAST_POINTS.length; i += 2) {
      const [cx, cz] = COAST_POINTS[i];
      // Skip Colombo port city & Galle rock face
      if (Math.hypot(cx - (-4.8), cz - 2.55) < 1.35) continue;
      if (Math.hypot(cx - (-3.9), cz - 6.85) < 1.05) continue;

      const isJaffna = cz < -7.5;
      const isMannarNW = cx < -1.8 && cz < -0.5;
      const isTrincoEast = cx > 2.6 && cz < 2.2 && cz > -6.5;
      const isSouthBeach = cz > 5.8 && cx > -3.0 && cx < 3.6;

      let prob = 0.22;
      if (isJaffna) prob = 0.85;
      else if (isMannarNW) prob = 0.52;
      else if (isTrincoEast) prob = 0.54;
      else if (isSouthBeach) prob = 0.42;

      if (rng() > prob) continue;

      // Push slightly inland from coastline edge
      const nx = COAST_POINTS[(i + 1) % COAST_POINTS.length][0] - cx;
      const nz = COAST_POINTS[(i + 1) % COAST_POINTS.length][1] - cz;
      const len = Math.hypot(nx, nz) || 1;
      // Interior normal for CW polygon in XZ (viewed from +Y): (-nz, nx)
      const inX = -nz / len;
      const inZ = nx / len;
      const inset = 0.18 + rng() * 0.32;
      const px = cx + inX * inset;
      const pz = cz + inZ * inset;
      if (sampleIslandSDF(px, pz) > -0.10) continue;

      // Lean gracefully outward toward the shimmering ocean!
      const seawardYaw = Math.atan2(-inZ, -inX) + (rng() - 0.5) * 0.65;
      const scale = isJaffna ? 0.88 + rng() * 0.48 : 0.74 + rng() * 0.38;
      addPalm(px, pz, scale, seawardYaw);
    }

    // Extra iconic coconut palms crowning Jaffna sandy peninsula & coral islet!
    for (let k = 0; k < 14; k++) {
      const px = -2.05 + rng() * 2.9;
      const pz = -10.35 + rng() * 1.45;
      if (sampleIslandSDF(px, pz) < -0.14 && !isFoliageExcluded(px, pz)) {
        addPalm(px, pz, 0.82 + rng() * 0.42);
      }
    }
    // Palms on the tiny Jaffna coral sandbar islet
    addPalm(-2.85, -8.52, 0.78, 2.2, 0.22);
    addPalm(-3.08, -8.46, 0.64, -1.8, 0.22);
    addPalm(-2.68, -8.44, 0.70, 0.6, 0.22);

    // Palms inside Galle Fort courtyard & Kandy Lake Joy Island!
    addPalm(-4.08, 7.12, 0.66, 2.5, 0.42);
    addPalm(-3.22, 6.45, 0.62, -0.5, 0.42);
    addPalm(KANDY_LAKE.x + 0.15, KANDY_LAKE.z + 0.02, 0.52, 0.4, KANDY_LAKE.waterY + 0.08);
  }

  // Create geometries & emit batched meshes
  const puffGeo = createCanopyPuffGeo(1);
  const trunkGeo = new THREE.CylinderGeometry(0.45, 0.75, 1, 5);
  const palmTrunkGeo = createPalmTrunkGeo();
  const palmCrownGeo = createPalmCrownGeo();

  const canopyMesh = makeBatchMesh(
    'JungleCanopy',
    puffGeo,
    canopyItems,
    { roughness: 0.88, metalness: 0.02, flatShading: true },
    mergeForExport
  );
  const acaciaMesh = makeBatchMesh(
    'YalaAcacias',
    puffGeo,
    acaciaItems,
    { roughness: 0.90, metalness: 0.02, flatShading: true },
    mergeForExport
  );
  const trunkMesh = makeBatchMesh(
    'TreeTrunks',
    trunkGeo,
    trunkItems,
    { roughness: 0.95 },
    mergeForExport
  );
  const palmTrunks = makeBatchMesh(
    'CoconutPalmTrunks',
    palmTrunkGeo,
    palmTrunkItems,
    { roughness: 0.88 },
    mergeForExport
  );
  const palmCrowns = makeBatchMesh(
    'CoconutPalmCrowns',
    palmCrownGeo,
    palmCrownItems,
    { roughness: 0.76, side: THREE.DoubleSide },
    mergeForExport
  );

  if (canopyMesh) group.add(canopyMesh);
  if (acaciaMesh) group.add(acaciaMesh);
  if (trunkMesh) group.add(trunkMesh);
  if (palmTrunks) group.add(palmTrunks);
  if (palmCrowns) group.add(palmCrowns);

  return group;
}
