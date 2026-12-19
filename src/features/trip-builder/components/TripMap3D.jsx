import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildLandmarks } from './landmarks';

// TripMap3D v4 — real-time 3D Sri Lanka, Phase 4 (miniature world pass).
// Terrain rises from a heightmap built from the island's real high
// ground, shaded by height (valleys deeper, peaks lighter) with the
// satellite photo as texture. Gradient ocean, two layers of soft
// drifting clouds, golden sunlight + blue rim light, and a warm glow
// under the island. Route stops are classic gold map pins with number
// badges AND name pills; the focused stop gets a light beam and
// expanding pulse rings. The route is a glowing tube that DRAWS
// itself in with a light pulse riding the front, then two pulses
// travel it forever. Clicking a pin or dot flies the camera there;
// double-click flies home. Any failure calls onError() -> 2D fallback.

const PLATE_URL = '/images/sri-lanka-satellite.jpg';
const HEIGHT_URL = '/images/sri-lanka-elevation.png';
const MASK_URL = '/images/sri-lanka-landmask.png';
const CAL = { bx: 11.75, bw: 76.5, by: 4.46, bh: 82.89, lngW: 79.70, lngE: 81.88, latN: 9.83, latS: 5.92 };
const WORLD_W = 10;
const WORLD_H = WORLD_W * (1344 / 766);
const MAX_H = 1.9;
const GOLD = 0xe9c886;
const HOME_POS = new THREE.Vector3(0, 12.5, 15.5);
const HOME_TG = new THREE.Vector3(0, 0.3, 0.8);

function project(lat, lng) {
  return {
    u: (CAL.bx + ((lng - CAL.lngW) / (CAL.lngE - CAL.lngW)) * CAL.bw) / 100,
    v: (CAL.by + ((CAL.latN - lat) / (CAL.latN - CAL.latS)) * CAL.bh) / 100,
  };
}
function worldPos(lat, lng) {
  const p = project(lat, lng);
  return { x: (p.u - 0.5) * WORLD_W, z: (p.v - 0.5) * WORLD_H, u: p.u, v: p.v };
}
function easeInOut(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
function easeOut(k) { return 1 - Math.pow(1 - k, 3); }

function roundRectPath(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function makeBadgeSprite(text, isStart, focused) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2);
  g.fillStyle = isStart ? '#ffffff' : '#e9c886';
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = isStart ? 'rgba(12,43,33,0.85)' : 'rgba(255,246,220,0.9)';
  g.stroke();
  g.fillStyle = '#0C2B21';
  g.font = '700 54px Oswald, Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 64, 68);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  const s = focused ? 0.6 : 0.47;
  sp.scale.set(s, s, 1);
  sp.renderOrder = 20;
  return sp;
}

function makeNameSprite(name, focused) {
  const label = String(name || '').toUpperCase();
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = '600 40px Oswald, Arial, sans-serif';
  const tw = Math.ceil(meas.measureText(label).width);
  const c = document.createElement('canvas');
  c.width = tw + 52; c.height = 72;
  const g = c.getContext('2d');
  roundRectPath(g, 3, 3, c.width - 6, c.height - 6, 30);
  g.fillStyle = focused ? 'rgba(12,43,33,0.92)' : 'rgba(12,43,33,0.78)';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = focused ? 'rgba(233,200,134,0.95)' : 'rgba(233,200,134,0.55)';
  g.stroke();
  g.font = '600 40px Oswald, Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = focused ? '#f7e7bd' : 'rgba(247,231,189,0.88)';
  g.fillText(label, c.width / 2, c.height / 2 + 2);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  const h = focused ? 0.34 : 0.27;
  sp.scale.set(h * (c.width / c.height), h, 1);
  sp.renderOrder = 19;
  return sp;
}

function legKm(a, b) {
  const R = 6371, dLa = (b.lat - a.lat) * Math.PI / 180, dLo = (b.lng - a.lng) * Math.PI / 180;
  const la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180;
  const h = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(la1) * Math.cos(la2) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
  return 2 * R * Math.asin(Math.sqrt(h)) * 1.4;
}

function makeLegSprite(text) {
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = '600 34px Oswald, Arial, sans-serif';
  const tw = Math.ceil(meas.measureText(text).width);
  const c = document.createElement('canvas');
  c.width = tw + 40; c.height = 58;
  const g = c.getContext('2d');
  roundRectPath(g, 2, 2, c.width - 4, c.height - 4, 24);
  g.fillStyle = 'rgba(6,24,18,0.85)';
  g.fill();
  g.lineWidth = 2.5;
  g.strokeStyle = 'rgba(233,200,134,0.5)';
  g.stroke();
  g.font = '600 34px Oswald, Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffe9b8';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  const h = 0.23;
  sp.scale.set(h * (c.width / c.height), h, 1);
  sp.renderOrder = 18;
  return sp;
}

function makeCloudTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const blobs = [[128, 138, 82], [80, 150, 54], [176, 150, 58], [106, 116, 50], [152, 120, 46], [128, 158, 60]];
  blobs.forEach(function (b) {
    const rg = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]);
    rg.addColorStop(0, 'rgba(255,255,255,0.5)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 256, 256);
  });
  return new THREE.CanvasTexture(c);
}

function makeOceanTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(256, 256, 40, 256, 256, 256);
  rg.addColorStop(0, '#17607a');
  rg.addColorStop(0.55, '#0d4258');
  rg.addColorStop(1, '#062638');
  g.fillStyle = rg;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = 'rgba(255,255,255,' + (0.02 + Math.random() * 0.04) + ')';
    g.beginPath();
    g.arc(Math.random() * 512, Math.random() * 512, 0.6 + Math.random() * 1.4, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(128, 128, 8, 128, 128, 128);
  rg.addColorStop(0, inner);
  rg.addColorStop(1, outer);
  g.fillStyle = rg;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function disposeObject(root) {
  root.traverse(function (o) {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(function (m) {
        if (m.map) m.map.dispose();
        if (m.alphaMap) m.alphaMap.dispose();
        m.dispose();
      });
    }
  });
}

export default function TripMap3D({ points, dots, focusId, onPick, onError }) {
  const mountRef = useRef(null);
  const apiRef = useRef(null);
  const cbRef = useRef({ onPick, onError });
  cbRef.current = { onPick, onError };
  const dataRef = useRef({ points, dots, focusId });
  dataRef.current = { points, dots, focusId };

  useEffect(function () {
    const mount = mountRef.current;
    if (!mount) return undefined;
    let disposed = false;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      if (cbRef.current.onError) cbRef.current.onError();
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 1.75));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0a2233, 34, 90);
    const camera = new THREE.PerspectiveCamera(42, mount.clientWidth / mount.clientHeight, 0.1, 300);
    camera.position.set(0, 26, 34);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(HOME_TG);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5.5;
    controls.maxDistance = 34;
    controls.maxPolarAngle = 1.38;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.55;
    let idleTimer = null;
    let fly = null;
    function startFly(toPos, toTg, dur) {
      fly = { t: 0, dur: dur || 1.6, fromPos: camera.position.clone(), fromTg: controls.target.clone(), toPos: toPos.clone(), toTg: toTg.clone() };
      controls.autoRotate = false;
      if (idleTimer) clearTimeout(idleTimer);
    }
    function scheduleIdle() {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(function () { controls.autoRotate = true; }, 6000);
    }
    controls.addEventListener('start', function () {
      fly = null;
      controls.autoRotate = false;
      if (idleTimer) clearTimeout(idleTimer);
    });
    controls.addEventListener('end', scheduleIdle);
    startFly(HOME_POS, HOME_TG, 3.0);
    scheduleIdle();

    scene.add(new THREE.HemisphereLight(0xcfe5ff, 0x1c3a2a, 0.95));
    const sun = new THREE.DirectionalLight(0xffe3b3, 1.75);
    sun.position.set(13, 19, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(window.innerWidth < 768 ? 1024 : 2048, window.innerWidth < 768 ? 1024 : 2048);
    sun.shadow.camera.left = -11; sun.shadow.camera.right = 11;
    sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
    sun.shadow.camera.far = 60;
    sun.shadow.bias = -0.0006;
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0x88bbff, 0.35);
    rim.position.set(-10, 6, -12);
    scene.add(rim);
    scene.add(new THREE.AmbientLight(0xffffff, 0.12));

    const oceanTex = makeOceanTexture();
    oceanTex.center.set(0.5, 0.5);
    const ocean = new THREE.Mesh(
      new THREE.CircleGeometry(70, 48),
      new THREE.MeshStandardMaterial({ map: oceanTex, roughness: 0.22, metalness: 0.35 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.24;
    scene.add(ocean);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(15.5, 23),
      new THREE.MeshBasicMaterial({ map: makeGlowTexture('rgba(0,0,0,0.8)', 'rgba(0,0,0,0)'), transparent: true, opacity: 0.55, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.18;
    scene.add(shadowPlane);
    const glowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 20),
      new THREE.MeshBasicMaterial({ map: makeGlowTexture('rgba(233,200,134,0.55)', 'rgba(233,200,134,0)'), transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    glowPlane.rotation.x = -Math.PI / 2;
    glowPlane.position.y = -0.14;
    scene.add(glowPlane);

    const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture('rgba(255,214,150,0.9)', 'rgba(255,214,150,0)'), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
    sunSprite.position.set(24, 14, -28);
    sunSprite.scale.set(20, 20, 1);
    scene.add(sunSprite);

    const sparkTex = makeGlowTexture('rgba(255,233,184,1)', 'rgba(255,233,184,0)');
    let fireflies = null;
    if (false) { // Phase 5 realism: no fireflies in daylight
      const N = 130;
      const posArr = new Float32Array(N * 3);
      const base = []; const phase = []; const speed = [];
      for (let i = 0; i < N; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 2.5 + Math.random() * 8.5;
        const bx = Math.cos(ang) * rad, bz = Math.sin(ang) * rad * 1.35, by = 0.25 + Math.random() * 3.1;
        base.push({ x: bx, y: by, z: bz });
        phase.push(Math.random() * Math.PI * 2);
        speed.push(0.4 + Math.random() * 0.7);
        posArr[i * 3] = bx; posArr[i * 3 + 1] = by; posArr[i * 3 + 2] = bz;
      }
      const pgeo = new THREE.BufferGeometry();
      pgeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      const fpoints = new THREE.Points(pgeo, new THREE.PointsMaterial({ size: 0.16, map: sparkTex, color: 0xffe9b8, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
      scene.add(fpoints);
      fireflies = { points: fpoints, base: base, phase: phase, speed: speed };
    }

    const ripples = [];
    for (let i = 0; i < 0; i++) { // Phase 5 realism: no ripple rings
      const rp = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.0, 64), new THREE.MeshBasicMaterial({ color: 0xbfe6ef, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
      rp.rotation.x = -Math.PI / 2;
      rp.position.y = -0.2;
      rp.userData.phase = i * 0.5;
      scene.add(rp);
      ripples.push(rp);
    }

    const northMark = makeNameSprite('N', true);
    northMark.position.set(-2.8, 0.9, -8.9);
    scene.add(northMark);

    const seaTex = makeCloudTexture();
    seaTex.wrapS = seaTex.wrapT = THREE.RepeatWrapping;
    seaTex.repeat.set(4, 4);
    const cloudSea = new THREE.Mesh(
      new THREE.PlaneGeometry(150, 150),
      new THREE.MeshBasicMaterial({ map: seaTex, transparent: true, opacity: 0.5, depthWrite: false })
    );
    cloudSea.rotation.x = -Math.PI / 2;
    cloudSea.position.y = -2.1;
    scene.add(cloudSea);

    const cloudTex = makeCloudTexture();
    const clouds = [];
    for (let i = 0; i < 20; i++) {
      const m = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.16 + Math.random() * 0.18, depthWrite: false });
      const sp = new THREE.Sprite(m);
      const ang = Math.random() * Math.PI * 2;
      const rad = 8.5 + Math.random() * 10.5;
      sp.position.set(Math.cos(ang) * rad, 2.8 + Math.random() * 2.4, Math.sin(ang) * rad);
      const sc = 2.2 + Math.random() * 2.4;
      sp.scale.set(sc, sc * 0.5, 1);
      sp.userData.speed = 0.05 + Math.random() * 0.06;
      clouds.push(sp);
      scene.add(sp);
    }

    for (let i = 0; i < 10; i++) {
      const m2 = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.3 + Math.random() * 0.15, depthWrite: false });
      const sp2 = new THREE.Sprite(m2);
      const ang2 = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const rad2 = 6.5 + Math.random() * 2.5;
      sp2.position.set(Math.cos(ang2) * rad2, -0.4 + Math.random() * 0.7, Math.sin(ang2) * rad2 * 1.3);
      const sc2 = 3.5 + Math.random() * 2;
      sp2.scale.set(sc2, sc2 * 0.45, 1);
      sp2.userData.speed = 0.05 + Math.random() * 0.06;
      clouds.push(sp2);
      scene.add(sp2);
    }

    function makePlane() {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf2f5f7, roughness: 0.4, metalness: 0.3 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), bodyMat);
      body.rotation.x = Math.PI / 2;
      g.add(body);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bodyMat);
      nose.position.z = 0.21;
      g.add(nose);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.015, 0.1), bodyMat);
      wing.position.z = 0.02;
      g.add(wing);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.015, 0.07), bodyMat);
      tail.position.z = -0.2;
      g.add(tail);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.09, 0.07), new THREE.MeshBasicMaterial({ color: GOLD }));
      fin.position.set(0, 0.05, -0.2);
      g.add(fin);
      return g;
    }
    const planes = [];
    [].forEach(function (cfg) { // Phase 5 realism: no toy planes
      const pl = makePlane();
      scene.add(pl);
      const trailGeo = new THREE.BufferGeometry();
      trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(42 * 3), 3));
      const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 }));
      scene.add(trail);
      planes.push({ obj: pl, trail: trail, hist: [], cfg: cfg });
    });

    const markers = new THREE.Group();
    scene.add(markers);
    let clickables = [];
    let routeAnim = null;
    let pulseRings = [];
    let heightData = null;
    let pickTargets = {};
    let lastFocusId;
    let hovered = null;
    let dropAnims = [];
    let riverAnim = null;

    function sampleHeight(u, v) {
      if (!heightData) return 0;
      const w = heightData.w, h = heightData.h;
      const px = Math.max(0, Math.min(w - 1, Math.round(u * (w - 1))));
      const py = Math.max(0, Math.min(h - 1, Math.round(v * (h - 1))));
      return (heightData.data[(py * w + px) * 4] / 255) * MAX_H;
    }

    function flyToPoint(id) {
      const t = pickTargets[id];
      if (!t) return;
      const target = new THREE.Vector3(t.x, t.y + 0.4, t.z);
      const dir = camera.position.clone().sub(controls.target);
      dir.y = 0;
      if (dir.lengthSq() < 0.001) dir.set(0, 0, 1);
      dir.normalize();
      const pos = target.clone().add(dir.multiplyScalar(7.5)).add(new THREE.Vector3(0, 3.1, 0));
      startFly(pos, target, 1.7);
      scheduleIdle();
    }

    function refresh() {
      disposeObject(markers);
      markers.clear();
      clickables = [];
      routeAnim = null;
      pulseRings = [];
      dropAnims = [];
      pickTargets = {};
      const data = dataRef.current;
      const pts = data.points || [];
      const goldMat = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.6, roughness: 0.3 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.4 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x123b2c, metalness: 0.3, roughness: 0.5 });

      pts.forEach(function (p, idx) {
        const wp = worldPos(p.lat, p.lng);
        const gy = sampleHeight(wp.u, wp.v);
        const focused = data.focusId === p.id;
        const stemH = focused ? 0.8 : 0.5;
        pickTargets[p.id] = { x: wp.x, y: gy, z: wp.z };
        const grp = new THREE.Group();
        grp.position.set(wp.x, gy + 1.4, wp.z);
        dropAnims.push({ grp: grp, baseY: gy, t: -idx * 0.13 });
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.05, 20), darkMat);
        base.position.y = 0.025;
        grp.add(base);
        const coneGeo = new THREE.ConeGeometry(0.085, stemH, 12);
        coneGeo.rotateX(Math.PI);
        const cone = new THREE.Mesh(coneGeo, p.isStart ? whiteMat : goldMat);
        cone.position.y = stemH / 2 + 0.04;
        cone.castShadow = true;
        grp.add(cone);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 18), p.isStart ? whiteMat : goldMat);
        head.position.y = stemH + 0.2;
        head.castShadow = true;
        head.userData.pickId = p.id;
        grp.add(head);
        clickables.push(head);
        const badge = makeBadgeSprite(p.label || '', p.isStart, focused);
        badge.position.y = stemH + 0.62;
        grp.add(badge);
        const namePill = makeNameSprite(p.name, focused);
        namePill.position.y = stemH + (focused ? 1.12 : 1.0);
        grp.add(namePill);
        if (focused) {
          const beamGeo = new THREE.ConeGeometry(0.55, 2.8, 24, 1, true);
          beamGeo.rotateX(Math.PI);
          const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
          beam.position.y = stemH + 0.2 + 1.4;
          grp.add(beam);
          for (let i = 0; i < 2; i++) {
            const ring = new THREE.Mesh(
              new THREE.RingGeometry(0.3, 0.37, 40),
              new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 0.05;
            ring.userData.phase = i * 0.5;
            grp.add(ring);
            pulseRings.push(ring);
          }
        } else {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.2, 0.018, 8, 36),
            new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.5 })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.04;
          grp.add(ring);
        }
        markers.add(grp);
      });

      if (pts.length > 1) {
        const curvePts = [];
        pts.forEach(function (p, i) {
          const wp = worldPos(p.lat, p.lng);
          const gy = sampleHeight(wp.u, wp.v);
          curvePts.push(new THREE.Vector3(wp.x, gy + 0.5, wp.z));
          if (i < pts.length - 1) {
            const q = pts[i + 1];
            const wq = worldPos(q.lat, q.lng);
            const gq = sampleHeight(wq.u, wq.v);
            curvePts.push(new THREE.Vector3((wp.x + wq.x) / 2, Math.max(gy, gq) + 0.95, (wp.z + wq.z) / 2));
          }
        });
        const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.12);
        const tubeGeo = new THREE.TubeGeometry(curve, 90, 0.032, 8, false);
        const tube = new THREE.Mesh(tubeGeo, new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0x8a6a25, emissiveIntensity: 0.6, roughness: 0.4 }));
        markers.add(tube);
        const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff2cf }));
        pulse.add(new THREE.PointLight(0xffd98a, 8, 5));
        markers.add(pulse);
        const pulse2 = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe9b8 }));
        markers.add(pulse2);
        routeAnim = { curve: curve, pulse: pulse, pulse2: pulse2, geo: tubeGeo, drawTotal: tubeGeo.index ? tubeGeo.index.count : 0, drawT: 0 };
        tubeGeo.setDrawRange(0, 0);
        pts.forEach(function (p, i) {
          if (i >= pts.length - 1) return;
          const mid = curvePts[i * 2 + 1];
          const km = legKm(p, pts[i + 1]);
          const mins = Math.round((km / 38) * 60);
          const mt = mins < 60 ? mins + ' min' : (Math.floor(mins / 60) + 'h ' + (mins % 60 ? (mins % 60) + 'm' : '')).trim();
          const lab = makeLegSprite('≈ ' + Math.round(km) + ' km · ' + mt);
          lab.position.set(mid.x, mid.y + 0.45, mid.z);
          markers.add(lab);
        });
      }

      (data.dots || []).forEach(function (d) {
        const wp = worldPos(d.lat, d.lng);
        const gy = sampleHeight(wp.u, wp.v);
        pickTargets[d.id] = { x: wp.x, y: gy, z: wp.z };
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 14, 12),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 })
        );
        dot.position.set(wp.x, gy + 0.08, wp.z);
        dot.userData.pickId = d.id;
        markers.add(dot);
        clickables.push(dot);
      });

      if (lastFocusId !== undefined && data.focusId !== lastFocusId && heightData) {
        flyToPoint(data.focusId);
      }
      lastFocusId = data.focusId;
    }
    apiRef.current = { refresh: refresh };

    function M(geo, mat, x, y, z) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x || 0, y || 0, z || 0);
      m.castShadow = true;
      return m;
    }
    function placeAt(lat, lng) {
      const wp = worldPos(lat, lng);
      return { x: wp.x, z: wp.z, y: sampleHeight(wp.u, wp.v) };
    }
    let worldBuilt = false;
    function buildWorld() {
      return; // Phase 5 realism: no miniature landmarks, palms or glowing river — the real island is the star.
      if (worldBuilt) return;
      worldBuilt = true;
      const W = new THREE.Group();
      scene.add(W);
      const MAT = {
        rock: new THREE.MeshStandardMaterial({ color: 0x8a715a, roughness: 1 }),
        green: new THREE.MeshStandardMaterial({ color: 0x4a7c3a, roughness: 1 }),
        white: new THREE.MeshStandardMaterial({ color: 0xf5f2ea, roughness: 0.8 }),
        gold: new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.5, roughness: 0.35 }),
        roof: new THREE.MeshStandardMaterial({ color: 0xa33b2e, roughness: 0.8 }),
        building: new THREE.MeshStandardMaterial({ color: 0xa8c4d4, metalness: 0.3, roughness: 0.4, emissive: 0x1c2f3a }),
        lotus: new THREE.MeshStandardMaterial({ color: 0xd9a7b0, roughness: 0.6 }),
        lotusStalk: new THREE.MeshStandardMaterial({ color: 0x7fae7a, roughness: 0.8 }),
        tea1: new THREE.MeshStandardMaterial({ color: 0x5d9242, roughness: 1 }),
        tea2: new THREE.MeshStandardMaterial({ color: 0x4a7c3a, roughness: 1 }),
        lake: new THREE.MeshStandardMaterial({ color: 0x3f8ea6, roughness: 0.2, metalness: 0.1 }),
        stone: new THREE.MeshStandardMaterial({ color: 0x9a8f80, roughness: 1 }),
        train: new THREE.MeshStandardMaterial({ color: 0xb03a30, roughness: 0.6 }),
        ridge: new THREE.MeshStandardMaterial({ color: 0x3d6b35, roughness: 1 }),
        trunk: new THREE.MeshStandardMaterial({ color: 0x7a5c40, roughness: 1 }),
        frond: new THREE.MeshStandardMaterial({ color: 0x3f7a34, roughness: 1 }),
      };
      // SIGIRIYA — the lion rock
      {
        const p = placeAt(7.9570, 80.7603);
        const g = new THREE.Group();
        g.position.set(p.x, p.y - 0.05, p.z);
        g.add(M(new THREE.CylinderGeometry(0.30, 0.48, 0.52, 7), MAT.rock, 0, 0.26, 0));
        g.add(M(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 7), MAT.green, 0, 0.55, 0));
        g.add(M(new THREE.BoxGeometry(0.16, 0.07, 0.12), MAT.white, 0.03, 0.62, 0));
        W.add(g);
      }
      // AMBULUWAWA — the white tower
      {
        const p = placeAt(7.0909, 80.5453);
        const g = new THREE.Group();
        g.position.set(p.x, p.y, p.z);
        g.add(M(new THREE.CylinderGeometry(0.05, 0.16, 0.62, 8), MAT.white, 0, 0.31, 0));
        g.add(M(new THREE.ConeGeometry(0.09, 0.18, 8), MAT.white, 0, 0.71, 0));
        g.add(M(new THREE.SphereGeometry(0.045, 10, 8), MAT.gold, 0, 0.84, 0));
        W.add(g);
      }
      // KANDY — lake + Temple of the Tooth
      {
        const p = placeAt(7.2906, 80.6337);
        const g = new THREE.Group();
        g.position.set(p.x, p.y, p.z);
        const lake = M(new THREE.CircleGeometry(0.34, 24), MAT.lake, 0.16, 0.03, 0.14);
        lake.rotation.x = -Math.PI / 2;
        lake.castShadow = false;
        g.add(lake);
        g.add(M(new THREE.BoxGeometry(0.34, 0.12, 0.2), MAT.white, -0.14, 0.06, -0.1));
        const roof = M(new THREE.ConeGeometry(0.26, 0.12, 4), MAT.roof, -0.14, 0.18, -0.1);
        roof.rotation.y = Math.PI / 4;
        g.add(roof);
        W.add(g);
      }
      // COLOMBO — skyline + Lotus Tower
      {
        const p = placeAt(6.9271, 79.8612);
        const g = new THREE.Group();
        g.position.set(p.x, p.y, p.z);
        const hs = [0.55, 0.8, 0.42, 0.68, 0.95, 0.5];
        hs.forEach(function (h, i) {
          const bx = -0.3 + (i % 3) * 0.26;
          const bz = -0.16 + Math.floor(i / 3) * 0.3;
          g.add(M(new THREE.BoxGeometry(0.16, h, 0.16), MAT.building, bx, h / 2, bz));
        });
        g.add(M(new THREE.CylinderGeometry(0.03, 0.045, 0.85, 8), MAT.lotusStalk, 0.42, 0.42, 0.1));
        const bulb = M(new THREE.SphereGeometry(0.11, 12, 10), MAT.lotus, 0.42, 0.92, 0.1);
        bulb.scale.y = 1.25;
        g.add(bulb);
        W.add(g);
      }
      // GALLE — lighthouse + fort wall
      {
        const p = placeAt(6.0329, 80.2168);
        const g = new THREE.Group();
        g.position.set(p.x, p.y, p.z);
        g.add(M(new THREE.CylinderGeometry(0.05, 0.065, 0.5, 10), MAT.white, 0, 0.25, 0));
        g.add(M(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), MAT.roof, 0, 0.53, 0));
        const fort = M(new THREE.TorusGeometry(0.42, 0.045, 8, 24, Math.PI * 0.9), MAT.stone, 0, 0.03, 0);
        fort.rotation.x = Math.PI / 2;
        fort.rotation.z = 2.4;
        g.add(fort);
        W.add(g);
      }
      // NUWARA ELIYA — tea terraces + factory
      {
        const p = placeAt(6.9497, 80.7891);
        const g = new THREE.Group();
        g.position.set(p.x, p.y, p.z);
        for (let i = 0; i < 4; i++) {
          g.add(M(new THREE.CylinderGeometry(0.52 - i * 0.1, 0.56 - i * 0.1, 0.055, 20), i % 2 ? MAT.tea1 : MAT.tea2, 0, 0.03 + i * 0.055, 0));
        }
        g.add(M(new THREE.BoxGeometry(0.2, 0.1, 0.13), MAT.white, 0.05, 0.3, 0.02));
        const rf = M(new THREE.ConeGeometry(0.15, 0.08, 4), MAT.roof, 0.05, 0.39, 0.02);
        rf.rotation.y = Math.PI / 4;
        g.add(rf);
        W.add(g);
      }
      // ELLA — Nine Arch Bridge + train
      {
        const p = placeAt(6.8840, 81.0700);
        const g = new THREE.Group();
        g.position.set(p.x, p.y - 0.02, p.z);
        g.rotation.y = 0.7;
        g.add(M(new THREE.BoxGeometry(0.85, 0.05, 0.12), MAT.stone, 0, 0.3, 0));
        for (let i = -1; i <= 1; i++) g.add(M(new THREE.BoxGeometry(0.09, 0.3, 0.1), MAT.stone, i * 0.3, 0.15, 0));
        g.add(M(new THREE.BoxGeometry(0.3, 0.07, 0.09), MAT.train, -0.08, 0.36, 0));
        W.add(g);
      }
      // DAMBULLA — rock dome + golden temple
      {
        const p = placeAt(7.8567, 80.6492);
        const g = new THREE.Group();
        g.position.set(p.x, p.y - 0.04, p.z);
        const dome = M(new THREE.SphereGeometry(0.42, 16, 12), MAT.rock, 0, 0.05, 0);
        dome.scale.y = 0.55;
        g.add(dome);
        g.add(M(new THREE.BoxGeometry(0.3, 0.09, 0.12), MAT.gold, 0, 0.06, 0.3));
        W.add(g);
      }
      // KNUCKLES — extra ridge peaks
      {
        const p = placeAt(7.5417, 80.7167);
        const g = new THREE.Group();
        g.position.set(p.x, p.y, p.z);
        [[0, 0.34, 0, 0.5], [0.34, 0.24, 0.14, 0.38], [-0.3, 0.26, 0.1, 0.4], [0.1, 0.2, -0.3, 0.34]].forEach(function (c) {
          g.add(M(new THREE.ConeGeometry(c[3], c[1] * 2, 5), MAT.ridge, c[0], c[1], c[2]));
        });
        W.add(g);
      }
      // THE GLOWING RIVER — highlands to Trincomalee
      {
        const path = [[7.30, 80.66], [7.42, 80.72], [7.68, 80.83], [8.02, 80.95], [8.35, 81.08], [8.58, 81.22]];
        const rpts = path.map(function (q) {
          const wp = worldPos(q[0], q[1]);
          return new THREE.Vector3(wp.x, sampleHeight(wp.u, wp.v) + 0.09, wp.z);
        });
        const rcurve = new THREE.CatmullRomCurve3(rpts, false, 'catmullrom', 0.3);
        const river = new THREE.Mesh(new THREE.TubeGeometry(rcurve, 60, 0.035, 6, false), new THREE.MeshBasicMaterial({ color: 0x2fd8c8 }));
        W.add(river);
        const rp1 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xcffff6 }));
        const rp2 = rp1.clone();
        W.add(rp1);
        W.add(rp2);
        riverAnim = { curve: rcurve, p1: rp1, p2: rp2 };
      }
      // PALM TREES — instanced, coastal + lowland band
      {
        const trunkGeo = new THREE.CylinderGeometry(0.012, 0.02, 0.22, 5);
        trunkGeo.translate(0, 0.11, 0);
        const frondGeo = new THREE.SphereGeometry(0.13, 8, 6);
        frondGeo.translate(0, 0.24, 0);
        frondGeo.scale(1, 0.5, 1);
        const COUNT = 260;
        const trunks = new THREE.InstancedMesh(trunkGeo, MAT.trunk, COUNT);
        const fronds = new THREE.InstancedMesh(frondGeo, MAT.frond, COUNT);
        const dummy = new THREE.Object3D();
        let placed = 0;
        let guard = 0;
        while (placed < COUNT && guard < COUNT * 30) {
          guard++;
          const u = 0.08 + Math.random() * 0.84;
          const v = 0.05 + Math.random() * 0.9;
          const h = sampleHeight(u, v);
          if (h < 0.03 || h > 0.5) continue;
          dummy.position.set((u - 0.5) * WORLD_W, h - 0.02, (v - 0.5) * WORLD_H);
          dummy.rotation.set((Math.random() - 0.5) * 0.16, Math.random() * Math.PI, (Math.random() - 0.5) * 0.16);
          const sc = 0.8 + Math.random() * 0.7;
          dummy.scale.set(sc, sc * (0.9 + Math.random() * 0.4), sc);
          dummy.updateMatrix();
          trunks.setMatrixAt(placed, dummy.matrix);
          fronds.setMatrixAt(placed, dummy.matrix);
          placed++;
        }
        trunks.count = placed;
        fronds.count = placed;
        W.add(trunks);
        W.add(fronds);
      }
    }

    const heightImg = new Image();
    heightImg.onload = function () {
      if (disposed) return;
      const c = document.createElement('canvas');
      c.width = heightImg.width; c.height = heightImg.height;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(heightImg, 0, 0);
      const img = g.getImageData(0, 0, c.width, c.height);
      heightData = { data: img.data, w: c.width, h: c.height };

      const loader = new THREE.TextureLoader();
      loader.load(PLATE_URL, function (tex) {
        if (disposed) return;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        const maskTex = new THREE.TextureLoader().load(MASK_URL);
        const geo = new THREE.PlaneGeometry(WORLD_W, WORLD_H, window.innerWidth < 768 ? 140 : 200, window.innerWidth < 768 ? 245 : 350);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        const colors = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), z = pos.getZ(i);
          const y = sampleHeight(x / WORLD_W + 0.5, z / WORLD_H + 0.5);
          pos.setY(i, y);
          const h01 = y / MAX_H;
          let shade = 0.8 + 0.38 * h01;
          let r = shade, gg = shade, b = shade;
          if (h01 > 0 && h01 < 0.016) { r = shade * 1.14; gg = shade * 1.16; b = shade * 1.12; }
          else if (h01 < 0.03) { r = shade * 1.06; gg = shade * 1.0; b = shade * 0.86; }
          colors[i * 3] = r; colors[i * 3 + 1] = gg; colors[i * 3 + 2] = b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.computeVertexNormals();
        const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, alphaMap: maskTex, alphaTest: 0.38, roughness: 1, metalness: 0, vertexColors: true }));
        terrain.receiveShadow = true;
        terrain.castShadow = true;
        scene.add(terrain);
        const slab = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x503d26, alphaMap: maskTex, alphaTest: 0.38, roughness: 1 }));
        slab.position.y = -0.34;
        slab.scale.set(1.02, 1, 1.02);
        scene.add(slab);
        refresh();
        buildLandmarks(THREE, scene, worldPos, sampleHeight);
        buildWorld();
      }, undefined, function () {
        if (!disposed && cbRef.current.onError) cbRef.current.onError();
      });
    };
    heightImg.onerror = function () {
      if (!disposed && cbRef.current.onError) cbRef.current.onError();
    };
    heightImg.src = HEIGHT_URL;

    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    function setRay(e) {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      ray.setFromCamera(ndc, camera);
    }
    let downX = 0, downY = 0;
    function onDown(e) { downX = e.clientX; downY = e.clientY; }
    function onUp(e) {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      setRay(e);
      const hits = ray.intersectObjects(clickables, false);
      if (hits.length && hits[0].object.userData.pickId && cbRef.current.onPick) {
        cbRef.current.onPick(hits[0].object.userData.pickId);
      }
    }
    function onMove(e) {
      setRay(e);
      const hits = ray.intersectObjects(clickables, false);
      const obj = hits.length ? hits[0].object : null;
      if (hovered && hovered !== obj) hovered.scale.setScalar(1);
      hovered = obj;
      if (hovered) hovered.scale.setScalar(1.3);
      renderer.domElement.style.cursor = hovered ? 'pointer' : '';
    }
    function onDbl() {
      startFly(HOME_POS, HOME_TG, 1.8);
      scheduleIdle();
    }
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('dblclick', onDbl);

    const ro = new ResizeObserver(function () {
      if (!mount.clientWidth || !mount.clientHeight) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    });
    ro.observe(mount);

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(function () {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      if (fly) {
        fly.t += dt;
        const k = easeInOut(Math.min(1, fly.t / fly.dur));
        camera.position.lerpVectors(fly.fromPos, fly.toPos, k);
        controls.target.lerpVectors(fly.fromTg, fly.toTg, k);
        if (fly.t >= fly.dur) fly = null;
      }
      controls.update();
      clouds.forEach(function (sp) {
        sp.position.x += sp.userData.speed * dt;
        if (sp.position.x > 20) sp.position.x = -20;
      });
      oceanTex.rotation += dt * 0.004;
      if (fireflies) {
        const pa = fireflies.points.geometry.attributes.position;
        for (let i = 0; i < fireflies.base.length; i++) {
          const b = fireflies.base[i];
          pa.setY(i, b.y + Math.sin(t * fireflies.speed[i] + fireflies.phase[i]) * 0.28);
          pa.setX(i, b.x + Math.sin(t * 0.11 + fireflies.phase[i]) * 0.3);
        }
        pa.needsUpdate = true;
      }
      ripples.forEach(function (rp) {
        const ph = (t * 0.07 + rp.userData.phase) % 1;
        const sc = 1 + ph * 0.22;
        rp.scale.set(6.2 * sc, 10.6 * sc, 1);
        rp.material.opacity = 0.15 * (1 - ph);
      });
      seaTex.offset.x = t * 0.002;
      seaTex.offset.y = t * 0.0007;
      if (riverAnim) {
        riverAnim.p1.position.copy(riverAnim.curve.getPointAt((t * 0.05) % 1));
        riverAnim.p2.position.copy(riverAnim.curve.getPointAt((t * 0.05 + 0.5) % 1));
      }
      planes.forEach(function (pl) {
        const cfg = pl.cfg;
        const a = t * cfg.sp + cfg.ph;
        const px = Math.cos(a) * cfg.r;
        const pz = Math.sin(a) * cfg.r * 0.8;
        const py = cfg.h + Math.sin(t * 0.6 + cfg.ph) * 0.25;
        pl.obj.position.set(px, py, pz);
        const a2 = a + 0.02 * Math.sign(cfg.sp);
        pl.obj.lookAt(Math.cos(a2) * cfg.r, py, Math.sin(a2) * cfg.r * 0.8);
        pl.hist.unshift([px, py, pz]);
        if (pl.hist.length > 42) pl.hist.pop();
        const pa = pl.trail.geometry.attributes.position;
        for (let i = 0; i < 42; i++) {
          const hp = pl.hist[Math.min(i, pl.hist.length - 1)] || [px, py, pz];
          pa.setXYZ(i, hp[0], hp[1], hp[2]);
        }
        pa.needsUpdate = true;
      });
      dropAnims.forEach(function (a) {
        a.t += dt;
        if (a.t <= 0) return;
        const k = easeOut(Math.min(1, a.t / 0.7));
        a.grp.position.y = a.baseY + 1.4 * (1 - k);
      });
      pulseRings.forEach(function (ring) {
        const ph = (t * 0.45 + ring.userData.phase) % 1;
        const s = 1 + ph * 1.6;
        ring.scale.set(s, s, 1);
        ring.material.opacity = 0.7 * (1 - ph);
      });
      if (routeAnim) {
        if (routeAnim.drawT < 1) {
          routeAnim.drawT = Math.min(1, routeAnim.drawT + dt / 1.3);
          routeAnim.geo.setDrawRange(0, Math.floor(routeAnim.drawTotal * easeOut(routeAnim.drawT)));
          routeAnim.pulse.position.copy(routeAnim.curve.getPointAt(Math.max(0.001, routeAnim.drawT * 0.999)));
          routeAnim.pulse2.visible = false;
        } else {
          routeAnim.pulse.position.copy(routeAnim.curve.getPointAt((t * 0.09) % 1));
          routeAnim.pulse2.visible = true;
          routeAnim.pulse2.position.copy(routeAnim.curve.getPointAt((t * 0.09 + 0.5) % 1));
        }
      }
      renderer.render(scene, camera);
    });

    refresh();

    return function () {
      disposed = true;
      if (idleTimer) clearTimeout(idleTimer);
      ro.disconnect();
      renderer.setAnimationLoop(null);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('dblclick', onDbl);
      controls.dispose();
      disposeObject(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      apiRef.current = null;
    };
  }, []);

  const sig = JSON.stringify([points.map(function (p) { return p.id; }), dots.map(function (d) { return d.id; }), focusId]);
  useEffect(function () {
    if (apiRef.current) apiRef.current.refresh();
  }, [sig]);

  return <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />;
}
