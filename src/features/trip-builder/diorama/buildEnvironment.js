import * as THREE from 'three';
import { createRNG, fbm2D, noise2D, sampleIslandSDF, smoothstep, clamp, lerp } from './geography.js';

export const OCEAN_Y = -4.25;

// Build a 256x256 DataTexture encoding Sri Lanka's exact SDF, coral reef mottling, and reef width bias
function buildReefDataTexture() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const spanX = 36.0; // -18..+18
  const spanZ = 36.0; // -19..+17

  for (let iz = 0; iz < size; iz++) {
    const vz = iz / (size - 1);
    const z = -19.0 + vz * spanZ;
    for (let ix = 0; ix < size; ix++) {
      const vx = ix / (size - 1);
      const x = -18.0 + vx * spanX;

      const sdf = sampleIslandSDF(x, z);
      // Map sdf in [-4..+12] -> [0..1]
      const sdfNorm = clamp((sdf + 4.0) / 16.0, 0, 1);

      // Wider turquoise shallow reef off NW coast (Jaffna/Mannar/Puttalam), SW Galle reef, and Trinco east!
      const nwShelf = Math.exp(-Math.pow((x + 3.2) / 5.2, 2) - Math.pow((z + 5.8) / 5.8, 2)) * 1.15;
      const westShelf = Math.exp(-Math.pow((x + 5.8) / 3.8, 2) - Math.pow((z - 1.5) / 5.5, 2)) * 0.85;
      const swReef = Math.exp(-Math.pow((x + 4.8) / 3.2, 2) - Math.pow((z - 6.8) / 3.0, 2)) * 0.92;
      const eastShelf = Math.exp(-Math.pow((x - 5.2) / 3.2, 2) - Math.pow((z + 2.8) / 4.2, 2)) * 0.72;
      const shelfBias = clamp(0.28 + nwShelf + westShelf + swReef + eastShelf, 0, 1);

      // Organic mottled coral patches visible inside shallow turquoise water
      const coral = fbm2D(x * 0.85 + 3.7, z * 0.85 - 2.1, 4);
      const coralFine = noise2D(x * 2.4, z * 2.4);
      const coralVal = clamp(coral * 0.7 + coralFine * 0.3, 0, 1);

      // Floating island shadow offset slightly west-southwest (sun from east-northeast!)
      const shadSdf = sampleIslandSDF(x + 0.55, z - 0.35);
      const shadowVal = clamp(1.0 - smoothstep(-1.2, 2.2, shadSdf), 0, 1);

      const idx = (iz * size + ix) * 4;
      data[idx] = Math.round(sdfNorm * 255);
      data[idx + 1] = Math.round(shelfBias * 255);
      data[idx + 2] = Math.round(coralVal * 255);
      data[idx + 3] = Math.round(shadowVal * 255);
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Create animated ocean plane with custom GLSL shader
function buildOceanShaderPlane() {
  const reefTex = buildReefDataTexture();

  const uniforms = {
    uTime: { value: 0 },
    uReefTex: { value: reefTex },
    uDeepColor: { value: new THREE.Color(0x1b4563) },
    uMidColor: { value: new THREE.Color(0x256282) },
    uShallowColor: { value: new THREE.Color(0x4fd5d9) },
    uLagoonColor: { value: new THREE.Color(0x9cf2ef) },
    uCoralColor: { value: new THREE.Color(0x1b6d78) },
    uSunColor: { value: new THREE.Color(0xffe0a8) },
    uSunDir: { value: new THREE.Vector3(0.76, 0.38, -0.35).normalize() },
    uHorizonColor: { value: new THREE.Color(0xdcc7ab) },
    uSunGlowColor: { value: new THREE.Color(0xf6c98e) },
    uShadowStrength: { value: 0.62 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uReefTex;
      uniform vec3 uDeepColor;
      uniform vec3 uMidColor;
      uniform vec3 uShallowColor;
      uniform vec3 uLagoonColor;
      uniform vec3 uCoralColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunGlowColor;
      uniform float uShadowStrength;

      varying vec3 vWorldPos;

      // Lightweight multi-wave height for animated normal ripples
      float waveH(vec2 p, float t) {
        float w = 0.0;
        w += sin(p.x * 0.92 + p.y * 0.45 + t * 1.15) * 0.35;
        w += sin(p.x * -0.58 + p.y * 1.12 + t * 0.85) * 0.28;
        w += sin(p.x * 2.15 + p.y * -1.75 + t * 1.65) * 0.14;
        w += sin(p.x * -3.4 + p.y * 2.8 + t * 2.1) * 0.07;
        return w;
      }

      void main() {
        vec2 xz = vWorldPos.xz;
        // Sample precomputed Sri Lanka SDF & reef texture
        vec2 ruv = vec2((xz.x + 18.0) / 36.0, (xz.y + 19.0) / 36.0);
        vec4 rData = vec4(1.0, 0.0, 0.5, 0.0);
        if (ruv.x >= 0.0 && ruv.x <= 1.0 && ruv.y >= 0.0 && ruv.y <= 1.0) {
          rData = texture2D(uReefTex, ruv);
        }

        float sdf = rData.r * 16.0 - 4.0;
        float shelfBias = rData.g;
        float coral = rData.b;
        float islandShadow = rData.a;

        // Animated fine wave distortion
        float w0 = waveH(xz, uTime);
        float wx = waveH(xz + vec2(0.18, 0.0), uTime);
        float wz = waveH(xz + vec2(0.0, 0.18), uTime);
        vec3 N = normalize(vec3((w0 - wx) * 0.32, 1.0, (w0 - wz) * 0.32));

        // Reef color gradient based on distance from Sri Lanka coast + wider NW/SW/East shelf
        float shelfDist = sdf / (1.35 + shelfBias * 3.85) + (coral - 0.5) * 0.28;
        float shallowMask = 1.0 - smoothstep(0.10, 1.35, shelfDist);
        float lagoonMask = 1.0 - smoothstep(-0.25, 0.62, shelfDist);

        // Soft mottled coral patches inside turquoise shoals
        float coralPatch = smoothstep(0.50, 0.78, coral) * shallowMask * (1.0 - lagoonMask * 0.55);

        vec3 waterCol = mix(uDeepColor, uMidColor, smoothstep(14.0, 2.0, length(xz * vec2(1.0, 0.8))));
        waterCol = mix(waterCol, uShallowColor, shallowMask * 0.88);
        waterCol = mix(waterCol, uLagoonColor, lagoonMask * 0.72);
        waterCol = mix(waterCol, uCoralColor, coralPatch * 0.42);

        // Subtle shimmering caustic ripples in shallow turquoise reef
        float caustic = sin(xz.x * 3.2 + uTime * 0.9 + coral * 6.0) * sin(xz.y * 3.0 - uTime * 0.8);
        waterCol += vec3(0.10, 0.16, 0.15) * max(0.0, caustic) * shallowMask * 0.5;

        // Gentle concentric foam pulse around reef edge directly under island coast
        float foamRing = smoothstep(0.55, 0.0, abs(sdf - 0.18 - sin(uTime * 1.4 + xz.x * 1.1) * 0.08));
        waterCol = mix(waterCol, vec3(0.92, 0.98, 0.99), foamRing * 0.32 * shelfBias);

        // Deep dramatic floating-island drop shadow right beneath the island on the ocean!
        waterCol *= mix(1.0, 1.0 - uShadowStrength, islandShadow);

        // Fresnel sky & warm eastern golden-hour reflection
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        float eastGlow = smoothstep(-8.0, 26.0, xz.x - xz.y * 0.3);
        vec3 reflCol = mix(uHorizonColor, uSunGlowColor, eastGlow * 0.8);
        waterCol = mix(waterCol, reflCol, fresnel * 0.52 + eastGlow * 0.24);

        // Crisp sparkling sun specular glitter track
        vec3 H = normalize(uSunDir + V);
        float specBroad = pow(max(dot(N, H), 0.0), 32.0) * 0.38;
        float specSharp = pow(max(dot(N, H), 0.0), 190.0) * 1.15;
        waterCol += uSunColor * (specBroad + specSharp) * (1.0 - islandShadow * 0.8);

        // Seamless radial mist fade into sky dome near horizon
        float dist = length(xz);
        float fogT = smoothstep(34.0, 96.0, dist);
        vec3 fogCol = mix(uHorizonColor, uSunGlowColor, eastGlow * 0.62);
        waterCol = mix(waterCol, fogCol, fogT);

        gl_FragColor = vec4(waterCol, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    depthWrite: true,
  });

  const geo = new THREE.PlaneGeometry(210, 210, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'TropicalOcean';
  mesh.position.y = OCEAN_Y;
  return { mesh, uniforms };
}

// Smooth atmospheric gradient sky dome
function buildSkyDome() {
  const uniforms = {
    uTopColor: { value: new THREE.Color(0x5288b5) },
    uHorizonColor: { value: new THREE.Color(0xdcc7ab) },
    uSunGlowColor: { value: new THREE.Color(0xf7c583) },
    uBottomColor: { value: new THREE.Color(0x1b4563) },
    uSunDir: { value: new THREE.Vector3(0.76, 0.32, -0.35).normalize() },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunGlowColor;
      uniform vec3 uBottomColor;
      uniform vec3 uSunDir;
      varying vec3 vDir;
      void main() {
        float h = vDir.y;
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(uHorizonColor, uBottomColor, clamp(-h * 3.5, 0.0, 1.0));
        float sunAmt = max(dot(normalize(vDir), uSunDir), 0.0);
        col += uSunGlowColor * pow(sunAmt, 4.0) * 0.42;
        col += vec3(1.0, 0.96, 0.85) * pow(sunAmt, 48.0) * 0.55;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(135, 32, 20), mat);
  mesh.name = 'SkyDome';
  return { mesh, uniforms };
}

// Ships, fishing trawlers, cargo freighter, yachts & traditional oruwa catamarans
function createBoatMesh(type) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ed, roughness: 0.48 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb83529, roughness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x734a26, roughness: 0.82 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x26323d, roughness: 0.65 });
  const saffronSail = new THREE.MeshStandardMaterial({ color: 0xd47d34, roughness: 0.72, side: THREE.DoubleSide });
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xdffbff,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });

  if (type === 'cargo') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.96), darkMat);
    hull.position.y = 0.04;
    const redLine = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.04, 0.97), redMat);
    redLine.position.y = 0.01;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.20), whiteMat);
    bridge.position.set(0, 0.22, -0.32);
    g.add(hull, redLine, bridge);
    const cols = [0xc93a2b, 0x2a69a8, 0xe09f24, 0x2e855c];
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.09, 0.13),
        new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.6 })
      );
      c.position.set(0, 0.14, -0.10 + i * 0.155);
      g.add(c);
    }
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 1.05), wakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.position.set(0, 0.008, -0.92);
    g.add(wake);
  } else if (type === 'trawler') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.44), redMat);
    hull.position.y = 0.03;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.025, 0.45), whiteMat);
    deck.position.y = 0.08;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.14), whiteMat);
    cabin.position.set(0, 0.14, -0.04);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 4), woodMat);
    mast.position.set(0, 0.24, 0.08);
    g.add(hull, deck, cabin, mast);
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.55), wakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.position.set(0, 0.008, -0.45);
    g.add(wake);
  } else if (type === 'oruwa') {
    // Traditional Sri Lankan outrigger fishing catamaran with angled terracotta sail!
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.42), woodMat);
    hull.position.y = 0.025;
    const outrigger = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.30), woodMat);
    outrigger.position.set(0.14, 0.015, 0);
    const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.015), woodMat);
    arm1.position.set(0.07, 0.04, 0.08);
    const arm2 = arm1.clone();
    arm2.position.z = -0.08;
    const sailGeo = new THREE.ConeGeometry(0.17, 0.38, 3);
    sailGeo.scale(0.12, 1, 1);
    const sail = new THREE.Mesh(sailGeo, saffronSail);
    sail.position.set(0, 0.23, 0.02);
    sail.rotation.z = -0.18;
    g.add(hull, outrigger, arm1, arm2, sail);
  } else {
    // Crisp white sailboat yacht
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.44), whiteMat);
    hull.position.y = 0.025;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.48, 5), woodMat);
    mast.position.set(0, 0.28, 0);
    const mainSail = new THREE.ConeGeometry(0.17, 0.42, 3);
    mainSail.scale(0.12, 1, 1);
    const s1 = new THREE.Mesh(mainSail, whiteMat);
    s1.position.set(0, 0.29, -0.06);
    const s2 = new THREE.Mesh(mainSail, whiteMat);
    s2.scale.set(0.7, 0.72, 0.65);
    s2.position.set(0, 0.24, 0.09);
    g.add(hull, mast, s1, s2);
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.46), wakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.position.set(0, 0.008, -0.42);
    g.add(wake);
  }

  return g;
}

// Traditional Sri Lankan Stilt Fishermen (Ritipanna) perched over crystal turquoise reefs
function buildStiltFishermen() {
  const group = new THREE.Group();
  group.name = 'StiltFishermen';
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x6e4b2a, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8f5d3a, roughness: 0.8 });
  const sarongMat = new THREE.MeshStandardMaterial({ color: 0xc94132, roughness: 0.85 });

  const spots = [
    // East coast off Trincomalee (just like in the attached image!)
    [7.2, -1.55], [7.58, -1.25], [7.88, -1.62], [7.45, -1.92],
    // South-West coast near Weligama / Galle
    [-6.65, 6.45], [-6.95, 6.82], [-6.45, 7.05],
  ];

  spots.forEach(([sx, sz], i) => {
    const fg = new THREE.Group();
    fg.position.set(sx, OCEAN_Y, sz);
    fg.rotation.y = (sx > 0 ? 1 : -1) * 1.4 + i * 0.2;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.62, 5), poleMat);
    pole.position.y = 0.30;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.02), poleMat);
    bar.position.set(0.06, 0.36, 0);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.14, 5), sarongMat);
    body.position.set(0.06, 0.45, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 5), skinMat);
    head.position.set(0.06, 0.55, 0);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.48, 4), poleMat);
    rod.position.set(0.24, 0.58, 0);
    rod.rotation.z = -1.05;

    fg.add(pole, bar, body, head, rod);
    group.add(fg);
  });

  return group;
}

// Dreamy airy cumulus cloud frame blending feathered soft-edge sprites & low billowy puff volumes
function buildCloudBanks(rng, cloudSoftTex) {
  const group = new THREE.Group();
  group.name = 'CumulusClouds';

  const warmCloudMat = new THREE.MeshStandardMaterial({
    color: 0xfff2df,
    emissive: 0x8a6544,
    emissiveIntensity: 0.22,
    roughness: 1.0,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
  });

  const coolCloudMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8fc,
    emissive: 0x48627d,
    emissiveIntensity: 0.22,
    roughness: 1.0,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
  });

  const warmSpriteMat = cloudSoftTex
    ? new THREE.SpriteMaterial({
        map: cloudSoftTex,
        color: 0xfff0d9,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
      })
    : null;

  const coolSpriteMat = cloudSoftTex
    ? new THREE.SpriteMaterial({
        map: cloudSoftTex,
        color: 0xf0f6fc,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    : null;

  const puffGeo = new THREE.IcosahedronGeometry(1, 2);
  // Subtle organic bump so puffs never look like uniform spheres
  const pp = puffGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i);
    const n = 0.85 + noise2D(x * 2.3 + 4, z * 2.3 + y * 1.9) * 0.30;
    pp.setXYZ(i, x * n, y * n, z * n);
  }
  puffGeo.computeVertexNormals();

  const clusters = [];

  // Generous outer ring of soft cumulus banks leaving the entire teardrop island & turquoise reef wide open!
  const ringSpecs = [
    // Far Western (left) cool-lit soft cloud puffs
    { x: -19.5, y: -1.8, z: -15.5, s: 2.3, side: 'cool' },
    { x: -22.2, y: -2.2, z: -7.5, s: 2.6, side: 'cool' },
    { x: -20.5, y: -2.5, z: 1.2, s: 2.1, side: 'cool' },
    { x: -20.8, y: -2.1, z: 9.8, s: 2.5, side: 'cool' },
    { x: -15.2, y: -2.4, z: 16.5, s: 2.4, side: 'cool' },
    { x: -13.5, y: -2.8, z: -20.5, s: 2.3, side: 'cool' },
    // Far Northern horizon puffs (well behind Jaffna!)
    { x: -5.8, y: -2.6, z: -25.5, s: 2.5, side: 'cool' },
    { x: 4.5, y: -2.4, z: -25.8, s: 2.6, side: 'warm' },
    { x: 14.2, y: -2.0, z: -20.5, s: 2.7, side: 'warm' },
    // Far Eastern (right) warm golden-peach cumulus clouds
    { x: 19.5, y: -1.7, z: -12.5, s: 2.8, side: 'warm' },
    { x: 21.8, y: -1.9, z: -3.5, s: 2.9, side: 'warm' },
    { x: 20.4, y: -1.8, z: 5.5, s: 2.7, side: 'warm' },
    { x: 18.2, y: -2.2, z: 13.8, s: 2.6, side: 'warm' },
    { x: 11.4, y: -2.6, z: 18.2, s: 2.3, side: 'warm' },
    // Small delicate floating wisps near mid-ocean edges
    { x: -14.2, y: -3.2, z: -3.2, s: 1.15, side: 'cool' },
    { x: -13.6, y: -3.1, z: 5.8, s: 1.2, side: 'cool' },
    { x: 13.8, y: -3.1, z: -6.5, s: 1.25, side: 'warm' },
    { x: 14.4, y: -3.2, z: 4.2, s: 1.15, side: 'warm' },
  ];

  ringSpecs.forEach((c, idx) => {
    const cg = new THREE.Group();
    cg.position.set(c.x, c.y, c.z);
    const mat = c.side === 'warm' ? warmCloudMat : coolCloudMat;
    const spMat = c.side === 'warm' ? warmSpriteMat : coolSpriteMat;

    const puffs = spMat ? 4 : 6;
    for (let p = 0; p < puffs; p++) {
      const a = (p / puffs) * Math.PI * 2 + rng() * 0.5;
      const dist = p === 0 ? 0 : (0.62 + rng() * 0.65) * c.s;
      const rad = (p === 0 ? 1.02 : 0.56 + rng() * 0.38) * c.s;
      const px = Math.cos(a) * dist * 1.25;
      const py = (p === 0 ? 0.14 : (rng() - 0.35) * 0.28) * c.s;
      const pz = Math.sin(a) * dist * 0.92;

      // Airy soft feathered sprite (lean count for fast 60fps even on mobile!)
      if (spMat) {
        const sp = new THREE.Sprite(spMat);
        sp.position.set(px, py + 0.1 * c.s, pz);
        sp.scale.set(rad * 4.5, rad * 3.1, 1);
        cg.add(sp);
      } else {
        const m = new THREE.Mesh(puffGeo, mat);
        m.position.set(px, py, pz);
        m.scale.set(rad * 1.15, rad * 0.52, rad * 0.96);
        cg.add(m);
      }
    }

    group.add(cg);
    clusters.push({
      mesh: cg,
      baseX: c.x,
      baseY: c.y,
      baseZ: c.z,
      phase: idx * 0.95,
      speed: 0.12 + rng() * 0.10,
      driftAmp: 0.45 + rng() * 0.45,
    });
  });

  return { group, clusters, warmCloudMat, coolCloudMat, warmSpriteMat, coolSpriteMat };
}

// Graceful distant soaring seabirds (V-chevron silhouettes)
function buildSeabirds(rng) {
  const group = new THREE.Group();
  group.name = 'Seabirds';
  const mat = new THREE.MeshBasicMaterial({ color: 0xfff8eb, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
  const birds = [];

  for (let i = 0; i < 5; i++) {
    const bg = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.015);
    shape.lineTo(0.11, -0.025);
    shape.lineTo(0.055, -0.015);
    shape.lineTo(0, -0.01);
    shape.closePath();
    const wGeo = new THREE.ShapeGeometry(shape);
    wGeo.rotateX(-Math.PI / 2);
    const wL = new THREE.Mesh(wGeo, mat);
    const wR = new THREE.Mesh(wGeo, mat);
    wR.scale.x = -1;
    bg.add(wL, wR);
    group.add(bg);
    birds.push({
      group: bg,
      wL,
      wR,
      cx: (rng() - 0.5) * 9,
      cz: -2 + (rng() - 0.5) * 8,
      r: 3.4 + rng() * 3.8,
      y: 4.5 + rng() * 1.8,
      speed: 0.22 + rng() * 0.14,
      phase: rng() * Math.PI * 2,
      dir: i % 2 === 0 ? 1 : -1,
    });
  }
  return { group, birds };
}

export function buildEnvironment({ textures = {} } = {}) {
  const rng = createRNG(991144);
  const root = new THREE.Group();
  root.name = 'SriLankaEnvironment';

  const { mesh: oceanMesh, uniforms: oceanUniforms } = buildOceanShaderPlane();
  const { mesh: skyMesh, uniforms: skyUniforms } = buildSkyDome();
  root.add(oceanMesh);
  root.add(skyMesh);

  // Ships & boats cruising around the glowing turquoise waters
  const boatsGroup = new THREE.Group();
  boatsGroup.name = 'OceanVessels';
  const boatSpecs = [
    { type: 'cargo', x: -8.9, z: 0.6, yaw: 1.9, r: 1.1, speed: 0.18 },
    { type: 'trawler', x: -8.2, z: 3.1, yaw: 0.4, r: 0.65, speed: 0.24 },
    { type: 'trawler', x: -7.4, z: 4.5, yaw: 2.6, r: 0.55, speed: 0.22 },
    { type: 'trawler', x: -9.8, z: 5.5, yaw: 1.1, r: 0.75, speed: 0.20 },
    { type: 'trawler', x: -8.6, z: -1.6, yaw: 0.7, r: 0.6, speed: 0.25 },
    { type: 'sail', x: -4.8, z: -6.2, yaw: 0.5, r: 0.7, speed: 0.22 },
    { type: 'sail', x: -5.4, z: -9.2, yaw: 1.3, r: 0.65, speed: 0.20 },
    { type: 'sail', x: -6.6, z: -4.8, yaw: 2.2, r: 0.55, speed: 0.26 },
    { type: 'oruwa', x: -6.2, z: -2.2, yaw: 0.3, r: 0.45, speed: 0.21 },
    { type: 'oruwa', x: -7.9, z: 6.4, yaw: -0.6, r: 0.45, speed: 0.19 },
    { type: 'sail', x: 6.4, z: -3.2, yaw: 2.4, r: 0.65, speed: 0.23 },
    { type: 'sail', x: 5.6, z: -6.4, yaw: 1.7, r: 0.7, speed: 0.20 },
    { type: 'oruwa', x: 7.4, z: 1.4, yaw: -1.2, r: 0.5, speed: 0.19 },
    { type: 'trawler', x: 6.8, z: 5.6, yaw: -2.1, r: 0.65, speed: 0.22 },
  ];

  const boats = boatSpecs.map((s, idx) => {
    const m = createBoatMesh(s.type);
    m.position.set(s.x, OCEAN_Y + 0.02, s.z);
    m.rotation.y = s.yaw;
    m.scale.setScalar(1.28);
    boatsGroup.add(m);
    return {
      mesh: m,
      cx: s.x,
      cz: s.z,
      r: s.r,
      baseYaw: s.yaw,
      speed: s.speed,
      phase: idx * 1.17,
    };
  });
  root.add(boatsGroup);

  const stiltGroup = buildStiltFishermen();
  root.add(stiltGroup);

  const clouds = buildCloudBanks(rng, textures.cloudSoft);
  root.add(clouds.group);

  const birds = buildSeabirds(rng);
  root.add(birds.group);

  return {
    group: root,
    oceanUniforms,
    skyUniforms,
    oceanMesh,
    boatsGroup,
    stiltGroup,
    boats,
    clouds,
    birds,
  };
}
