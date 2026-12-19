import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { createProceduralTextures } from './textures.js';
import { buildIsland } from './buildIsland.js';
import { buildLandmarks } from './buildLandmarks.js';
import { buildFoliage } from './buildFoliage.js';
import { buildEnvironment, OCEAN_Y } from './buildEnvironment.js';
import { HERO_CAMERA, LANDMARKS } from './landmarksData.js';
import { GREGORY_LAKE, clamp, lerp } from './geography.js';

const MOOD_PRESETS = {
  golden: {
    sunColor: 0xffd79a,
    sunIntensity: 3.1,
    sunPos: [18, 14.5, 8.2],
    hemiSky: 0xaad4f5,
    hemiGround: 0x7d5230,
    hemiIntensity: 1.18,
    rimColor: 0x8cc6f2,
    rimIntensity: 0.78,
    exposure: 1.06,
    bgColor: 0x24587a,
    oceanDeep: 0x1d4e70,
    oceanMid: 0x2b6f94,
    oceanShallow: 0x45cdd4,
    oceanLagoon: 0x8febeb,
    oceanCoral: 0x1b6d78,
    oceanSun: 0xffe0a8,
    horizon: 0xdcc6a8,
    sunGlow: 0xf7c583,
    skyTop: 0x4f84b0,
    shadowStrength: 0.50,
    cloudWarm: 0xffe9ca,
    cloudWarmEm: 0x8a6442,
    cloudCool: 0xeef4fa,
    cloudCoolEm: 0x445e78,
    lotusGlow: 0.22,
    windowGlow: 0.12,
    beamOpacity: 0.08,
    kandyGlow: 0.20,
    trainGlow: 0.22,
  },
  midday: {
    sunColor: 0xfffaf0,
    sunIntensity: 3.15,
    sunPos: [10, 24, 9],
    hemiSky: 0xd4efff,
    hemiGround: 0x5c704c,
    hemiIntensity: 1.32,
    rimColor: 0xaadfff,
    rimIntensity: 0.70,
    exposure: 1.02,
    bgColor: 0x1f628c,
    oceanDeep: 0x165b87,
    oceanMid: 0x2284ad,
    oceanShallow: 0x3edbe3,
    oceanLagoon: 0xaefaf7,
    oceanCoral: 0x187e8a,
    oceanSun: 0xffffff,
    horizon: 0xcbe8f5,
    sunGlow: 0xfff5db,
    skyTop: 0x2c83c9,
    shadowStrength: 0.45,
    cloudWarm: 0xffffff,
    cloudWarmEm: 0x4a5d6e,
    cloudCool: 0xf5fbff,
    cloudCoolEm: 0x41586e,
    lotusGlow: 0.08,
    windowGlow: 0.0,
    beamOpacity: 0.01,
    kandyGlow: 0.10,
    trainGlow: 0.05,
  },
  twilight: {
    sunColor: 0xff8d5c,
    sunIntensity: 1.55,
    sunPos: [19, 6.2, 4.0],
    hemiSky: 0x475794,
    hemiGround: 0x382218,
    hemiIntensity: 0.85,
    rimColor: 0x6280cf,
    rimIntensity: 0.88,
    exposure: 1.12,
    bgColor: 0x101d36,
    oceanDeep: 0x0d213d,
    oceanMid: 0x163459,
    oceanShallow: 0x217287,
    oceanLagoon: 0x48a8b3,
    oceanCoral: 0x0e3440,
    oceanSun: 0xffa66b,
    horizon: 0x523e61,
    sunGlow: 0xe87c54,
    skyTop: 0x0e1836,
    shadowStrength: 0.65,
    cloudWarm: 0xd98a6f,
    cloudWarmEm: 0x5c2f2c,
    cloudCool: 0x48587d,
    cloudCoolEm: 0x1b243d,
    lotusGlow: 1.55,
    windowGlow: 1.45,
    beamOpacity: 0.56,
    kandyGlow: 0.96,
    trainGlow: 1.45,
  },
};

export function createSriLankaScene(container, options = {}) {
  const {
    onPinPositions = null,
    onCameraInteract = null,
    onReady = null,
    initialMood = 'golden',
    autoRotate = false,
  } = options;

  // WebGL Renderer
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true, // handy for snapshots
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x204d6c);

  const camera = new THREE.PerspectiveCamera(
    37,
    (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
    0.2,
    280
  );
  camera.position.set(...HERO_CAMERA.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...HERO_CAMERA.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.minDistance = 3.2;
  controls.maxDistance = 44.0;
  controls.maxPolarAngle = Math.PI * 0.72; // Allows tilting below to admire floating rocky cliff & hanging roots!
  controls.minPolarAngle = 0.14;
  controls.autoRotate = autoRotate;
  controls.autoRotateSpeed = 0.45;
  controls.update();

  // Lighting rig
  const hemiLight = new THREE.HemisphereLight(0x9ec8eb, 0x5c3c22, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffd79a, 2.95);
  sunLight.position.set(18, 13.5, -6.5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 52;
  sunLight.shadow.camera.left = -14;
  sunLight.shadow.camera.right = 14;
  sunLight.shadow.camera.top = 14;
  sunLight.shadow.camera.bottom = -14;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);

  // Subtle cool western fill/rim light so shadowed cliff facets & west side stay crisp and luminous
  const rimLight = new THREE.DirectionalLight(0x7cb8e8, 0.72);
  rimLight.position.set(-16, 10, 12);
  scene.add(rimLight);

  // Warm soft upward bounce light beneath the floating island so hanging roots & southern terracotta cliff shine crisply
  const bounceLight = new THREE.DirectionalLight(0xe0a975, 0.72);
  bounceLight.position.set(2, -8, 14);
  scene.add(bounceLight);

  // Build procedural PBR textures
  const textures = createProceduralTextures();

  // Build the hero Floating Island group (terrain + landmarks + dense foliage)
  const islandAnchor = new THREE.Group();
  islandAnchor.name = 'SriLankaDioramaRoot';

  const islandMeshGroup = buildIsland({ step: 0.14, printableFlat: false, textures });
  const { group: landmarksGroup, animHandles } = buildLandmarks({ textures });
  const foliageGroup = buildFoliage({ mergeForExport: false });

  islandAnchor.add(islandMeshGroup);
  islandAnchor.add(landmarksGroup);
  islandAnchor.add(foliageGroup);
  scene.add(islandAnchor);

  // Build surrounding tropical ocean, reef shader, ships, stilt fishermen, cumulus clouds & sky
  const env = buildEnvironment({ textures });
  scene.add(env.group);

  // Subtle ambient warm lotus glow point light (active primarily at twilight)
  const lotusPoint = new THREE.PointLight(0xff52a8, 0.0, 7.5);
  lotusPoint.position.set(-4.88, 3.4, 2.42);
  islandAnchor.add(lotusPoint);

  const gallePoint = new THREE.PointLight(0xffd97a, 0.0, 6.0);
  gallePoint.position.set(-4.26, 1.75, 6.84);
  islandAnchor.add(gallePoint);

  const ambuluPoint = new THREE.PointLight(0xffe09c, 0.0, 4.8);
  ambuluPoint.position.set(-2.28, 3.1, 1.72);
  islandAnchor.add(ambuluPoint);

  const aluviharePoint = new THREE.PointLight(0xffcf75, 0.0, 4.2);
  aluviharePoint.position.set(-1.36, 2.15, -1.05);
  islandAnchor.add(aluviharePoint);

  const dambullaPoint = new THREE.PointLight(0xffcb52, 0.0, 4.8);
  dambullaPoint.position.set(-2.05, 1.95, -3.05);
  islandAnchor.add(dambullaPoint);

  // State
  let currentMood = initialMood;
  let floatEnabled = true;
  let animEnabled = true;
  let envVisible = true;
  let activeTween = null;
  let elapsed = 0;
  let disposed = false;
  let rafId = 0;

  // Apply lighting mood smoothly or instantly
  function applyMood(moodName) {
    const p = MOOD_PRESETS[moodName] || MOOD_PRESETS.golden;
    currentMood = moodName;

    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    sunLight.position.set(...p.sunPos);

    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;

    rimLight.color.setHex(p.rimColor);
    rimLight.intensity = p.rimIntensity;

    renderer.toneMappingExposure = p.exposure;
    scene.background.setHex(envVisible ? p.bgColor : moodName === 'twilight' ? 0x111a2e : 0x1d3b52);

    const sunDir = new THREE.Vector3(...p.sunPos).normalize();
    const u = env.oceanUniforms;
    u.uDeepColor.value.setHex(p.oceanDeep);
    u.uMidColor.value.setHex(p.oceanMid);
    u.uShallowColor.value.setHex(p.oceanShallow);
    u.uLagoonColor.value.setHex(p.oceanLagoon);
    u.uCoralColor.value.setHex(p.oceanCoral);
    u.uSunColor.value.setHex(p.oceanSun);
    u.uSunDir.value.copy(sunDir);
    u.uHorizonColor.value.setHex(p.horizon);
    u.uSunGlowColor.value.setHex(p.sunGlow);
    u.uShadowStrength.value = p.shadowStrength;

    const su = env.skyUniforms;
    su.uTopColor.value.setHex(p.skyTop);
    su.uHorizonColor.value.setHex(p.horizon);
    su.uSunGlowColor.value.setHex(p.sunGlow);
    su.uBottomColor.value.setHex(p.oceanDeep);
    su.uSunDir.value.copy(sunDir);

    env.clouds.warmCloudMat.color.setHex(p.cloudWarm);
    env.clouds.warmCloudMat.emissive.setHex(p.cloudWarmEm);
    env.clouds.coolCloudMat.color.setHex(p.cloudCool);
    env.clouds.coolCloudMat.emissive.setHex(p.cloudCoolEm);
    if (env.clouds.warmSpriteMat) env.clouds.warmSpriteMat.color.setHex(p.cloudWarm);
    if (env.clouds.coolSpriteMat) env.clouds.coolSpriteMat.color.setHex(p.cloudCool);

    animHandles.lotusPetalMats.forEach((m) => (m.emissiveIntensity = p.lotusGlow));
    animHandles.skyscraperMats.forEach((m) => (m.emissiveIntensity = p.windowGlow));
    if (animHandles.lighthouseBeam && animHandles.lighthouseBeam.mat.uniforms) {
      animHandles.lighthouseBeam.mat.uniforms.uOpacity.value = p.beamOpacity;
    }
    if (animHandles.kandyGoldMat) animHandles.kandyGoldMat.emissiveIntensity = p.kandyGlow;
    if (animHandles.trainWindowMat) animHandles.trainWindowMat.emissiveIntensity = p.trainGlow;
    if (animHandles.nuwaraWinMat) {
      animHandles.nuwaraWinMat.emissiveIntensity = moodName === 'twilight' ? 1.65 : moodName === 'golden' ? 0.28 : 0.0;
    }
    if (animHandles.ambuluMats && animHandles.ambuluMats.length >= 2) {
      animHandles.ambuluMats[0].emissiveIntensity = moodName === 'twilight' ? 0.24 : 0.04;
      animHandles.ambuluMats[1].emissiveIntensity = moodName === 'twilight' ? 1.5 : 0.15;
    }
    if (animHandles.aluvihareWhiteMat) {
      animHandles.aluvihareWhiteMat.emissiveIntensity = moodName === 'twilight' ? 0.22 : 0.04;
    }
    if (animHandles.aluvihareGlowMat) {
      animHandles.aluvihareGlowMat.emissiveIntensity = moodName === 'twilight' ? 1.85 : moodName === 'golden' ? 0.62 : 0.18;
    }
    if (animHandles.dambullaGoldMat) {
      animHandles.dambullaGoldMat.emissiveIntensity = moodName === 'twilight' ? 0.72 : moodName === 'golden' ? 0.28 : 0.14;
    }
    if (animHandles.dambullaCaveGlowMat) {
      animHandles.dambullaCaveGlowMat.emissiveIntensity = moodName === 'twilight' ? 1.95 : moodName === 'golden' ? 0.62 : 0.18;
    }

    lotusPoint.intensity = moodName === 'twilight' ? 2.6 : 0.0;
    gallePoint.intensity = moodName === 'twilight' ? 2.0 : 0.0;
    ambuluPoint.intensity = moodName === 'twilight' ? 1.8 : 0.0;
    aluviharePoint.intensity = moodName === 'twilight' ? 1.9 : 0.0;
    dambullaPoint.intensity = moodName === 'twilight' ? 2.2 : 0.0;
  }

  applyMood(initialMood);

  // Camera smooth fly-to easing
  function flyTo(posArr, targetArr, duration = 1.15) {
    activeTween = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...posArr),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(...targetArr),
      t: 0,
      duration,
    };
  }

  function resetView() {
    flyTo(HERO_CAMERA.pos, HERO_CAMERA.target, 1.1);
  }

  function focusLandmark(id) {
    const lm = LANDMARKS.find((l) => l.id === id);
    if (!lm) return;
    flyTo(lm.camPos, lm.camTarget, 1.2);
  }

  function setEnvironmentVisible(visible) {
    envVisible = visible;
    env.group.visible = visible;
    scene.background.setHex(
      visible
        ? MOOD_PRESETS[currentMood].bgColor
        : currentMood === 'twilight'
        ? 0x0f172a
        : 0x19354a
    );
  }

  function setAutoRotate(enabled) {
    controls.autoRotate = enabled;
  }

  function setAnimationEnabled(enabled) {
    animEnabled = enabled;
  }

  function setFloatingEnabled(enabled) {
    floatEnabled = enabled;
    if (!enabled) islandAnchor.position.y = 0;
  }

  // Cancel camera tween if user manually drags/zooms
  controls.addEventListener('start', () => {
    activeTween = null;
    if (onCameraInteract) onCameraInteract();
  });

  // Resize handler
  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  // Screen projection helper for parchment pins
  const tmpVec = new THREE.Vector3();
  function updatePinScreenCoords() {
    if (!onPinPositions) return;
    const w = renderer.domElement.clientWidth;
    const h = renderer.domElement.clientHeight;
    const bobY = islandAnchor.position.y;
    const coords = LANDMARKS.map((lm) => {
      tmpVec.set(lm.pinPos[0], lm.pinPos[1] + bobY, lm.pinPos[2]);
      tmpVec.project(camera);
      const visible = tmpVec.z >= -1 && tmpVec.z <= 1;
      return {
        id: lm.id,
        x: (tmpVec.x * 0.5 + 0.5) * w,
        y: (-tmpVec.y * 0.5 + 0.5) * h,
        z: tmpVec.z,
        visible,
      };
    });
    onPinPositions(coords);
  }

  // Build universal merged export scene (no InstancedMesh so Blender/PowerPoint/Unity/SketchUp all see every tree!)
  function buildExportGroup({ printableFlat = false } = {}) {
    const exp = new THREE.Group();
    exp.name = printableFlat ? 'SriLanka_3D_Printable' : 'SriLanka_3D_Island';
    exp.add(buildIsland({ step: printableFlat ? 0.16 : 0.16, printableFlat, textures: {} }));
    const { group: lmG } = buildLandmarks({ textures: {} });
    // Remove transparent/shader lighthouse light cone from solid exports
    lmG.traverse((obj) => {
      if (
        obj.isMesh &&
        obj.material &&
        (obj.material.isShaderMaterial || (obj.material.transparent && obj.material.depthWrite === false))
      ) {
        obj.visible = false;
      }
    });
    exp.add(lmG);
    exp.add(buildFoliage({ mergeForExport: true, printableLite: printableFlat }));
    exp.updateMatrixWorld(true);
    return exp;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function exportModel(format = 'glb') {
    if (format === 'glb') {
      const exp = buildExportGroup({ printableFlat: false });
      const exporter = new GLTFExporter();
      return new Promise((resolve, reject) => {
        exporter.parse(
          exp,
          (result) => {
            const blob = new Blob([result], { type: 'model/gltf-binary' });
            triggerDownload(blob, 'sri_lanka_3d_island.glb');
            resolve(blob.size);
          },
          reject,
          { binary: true, onlyVisible: true }
        );
      });
    }
    if (format === 'obj') {
      const exp = buildExportGroup({ printableFlat: false });
      const exporter = new OBJExporter();
      const text = exporter.parse(exp);
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      triggerDownload(blob, 'sri_lanka_3d_island.obj');
      return blob.size;
    }
    if (format === 'stl') {
      const exp = buildExportGroup({ printableFlat: true });
      // Scale to ~160mm tall tabletop diorama print (1 unit = 8.2mm)
      exp.scale.setScalar(8.2);
      exp.updateMatrixWorld(true);
      const exporter = new STLExporter();
      const bin = exporter.parse(exp, { binary: true });
      const blob = new Blob([bin], { type: 'application/octet-stream' });
      triggerDownload(blob, 'sri_lanka_3d_printable.stl');
      return blob.size;
    }
  }

  // Animation loop
  let prevTime = performance.now();
  let readyFired = false;
  const flagOrigPos = animHandles.flagMesh
    ? Float32Array.from(animHandles.flagMesh.geometry.attributes.position.array)
    : null;

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);

    const dt = Math.min((now - prevTime) / 1000, 0.05);
    prevTime = now;

    if (animEnabled) {
      elapsed += dt;

      // Gentle buoyant floating bob of Sri Lanka island
      if (floatEnabled) {
        islandAnchor.position.y = Math.sin(elapsed * 0.72) * 0.12;
      }

      // Ocean animated shader ripples
      env.oceanUniforms.uTime.value = elapsed;

      // Subtle waving Galle Fort Sri Lankan Lion Flag
      if (animHandles.flagMesh && flagOrigPos) {
        const pos = animHandles.flagMesh.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const ox = flagOrigPos[i * 3];
          const oy = flagOrigPos[i * 3 + 1];
          const wave = Math.sin(ox * 14.0 - elapsed * 6.5) * 0.032 * (ox / 0.42);
          pos.setXYZ(i, ox, oy + wave * 0.25, wave);
        }
        pos.needsUpdate = true;
      }

      // Animated red hill-country train smoothly gliding across the Nine Arch Bridge!
      if (animHandles.train) {
        const tr = animHandles.train;
        tr.progress += dt * 0.085;
        if (tr.progress > 1.38) tr.progress = -0.02;

        tr.cars.forEach((car, idx) => {
          const u = tr.progress - idx * tr.spacing;
          if (u < 0.01 || u > 0.99) {
            car.visible = false;
          } else {
            car.visible = true;
            const p = tr.curve.getPointAt(u);
            const tan = tr.curve.getTangentAt(u);
            car.position.copy(p);
            car.rotation.y = Math.atan2(tan.x, tan.z);
          }
        });

        // Cute white rising steam puffs from locomotive chimney
        const loco = tr.cars[0];
        tr.steamPuffs.forEach((sp) => {
          sp.age += dt * 0.75;
          if (sp.age >= 1.0) {
            sp.age -= 1.0;
            if (loco.visible && tr.progress > 0.08 && tr.progress < 0.92) {
              sp.mesh.visible = true;
              sp.origin = loco.position.clone().add(new THREE.Vector3(0, 0.22, 0));
            } else {
              sp.mesh.visible = false;
            }
          }
          if (sp.mesh.visible && sp.origin) {
            sp.mesh.position.set(
              sp.origin.x - sp.age * 0.14,
              sp.origin.y + sp.age * 0.42,
              sp.origin.z + Math.sin(sp.age * 6) * 0.04
            );
            const sc = 0.45 + sp.age * 1.45;
            sp.mesh.scale.setScalar(sc);
            sp.mesh.material.opacity = (1 - sp.age) * 0.65;
          }
        });
      }

      // Yala National Park elephants gentle head nod & ear flap
      for (const el of animHandles.elephants) {
        const ph = el.userData.phase || 0;
        if (el.userData.headGroup) {
          el.userData.headGroup.rotation.x = Math.sin(elapsed * 1.35 + ph) * 0.07;
          el.userData.headGroup.rotation.y = Math.cos(elapsed * 0.8 + ph) * 0.08;
          el.userData.earL.rotation.y = -0.35 - Math.abs(Math.sin(elapsed * 2.4 + ph)) * 0.22;
          el.userData.earR.rotation.y = 0.35 + Math.abs(Math.sin(elapsed * 2.4 + ph)) * 0.22;
        }
      }

      // Yala Safari Jeeps cruising along the sandy safari track loop
      if (animHandles.jeeps) {
        const { list, curve } = animHandles.jeeps;
        for (const j of list) {
          j.u = (j.u + dt * j.speed) % 1.0;
          const p = curve.getPointAt(j.u);
          const t = curve.getTangentAt(j.u);
          j.mesh.position.set(p.x, p.y + 0.005, p.z);
          j.mesh.rotation.y = Math.atan2(t.x, t.z);
        }
      }

      // Galle Lighthouse rotating warm light beam
      if (animHandles.lighthouseBeam) {
        animHandles.lighthouseBeam.holder.rotation.y = elapsed * 1.15;
      }

      // Lotus Tower aviation beacon subtle pulse
      if (animHandles.lotusBeaconMat) {
        animHandles.lotusBeaconMat.emissiveIntensity = 0.7 + Math.max(0, Math.sin(elapsed * 3.8)) * 2.2;
      }

      // Ambuluwawa golden spire tip gentle pulse
      if (animHandles.ambuluTipMat) {
        animHandles.ambuluTipMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 2.6) * 0.6;
      }

      // Matale Aluvihare sacred oil-lamp warm flicker & gentle Buddhist flag flutter
      if (animHandles.aluvihareGlowMat) {
        const baseGlow = currentMood === 'twilight' ? 1.85 : currentMood === 'golden' ? 0.62 : 0.18;
        animHandles.aluvihareGlowMat.emissiveIntensity = baseGlow + Math.sin(elapsed * 6.4) * 0.14;
      }
      if (animHandles.buddhistFlag) {
        animHandles.buddhistFlag.rotation.y = Math.sin(elapsed * 3.4) * 0.22;
      }

      // Dambulla Rangiri 5-cave sanctuary soft lamp shimmer & golden Buddha warm gleam
      if (animHandles.dambullaCaveGlowMat) {
        const dBase = currentMood === 'twilight' ? 1.95 : currentMood === 'golden' ? 0.62 : 0.18;
        animHandles.dambullaCaveGlowMat.emissiveIntensity = dBase + Math.sin(elapsed * 5.6 + 1.2) * 0.14;
      }

      // Knuckles Range drifting mist ribbons & shimmering waterfall
      if (animHandles.knucklesMist) {
        for (const ms of animHandles.knucklesMist) {
          const ph = ms.userData.phase || 0;
          ms.position.x = ms.userData.baseX + Math.sin(elapsed * 0.42 + ph) * 0.22;
          ms.position.z = ms.userData.baseZ + Math.cos(elapsed * 0.36 + ph) * 0.14;
        }
      }
      if (animHandles.waterfallMat) {
        animHandles.waterfallMat.emissiveIntensity = 0.28 + Math.sin(elapsed * 5.2) * 0.12;
      }

      // Nuwara Eliya white swan paddle boat calmly gliding around Gregory Lake
      if (animHandles.swanBoat) {
        const sa = elapsed * 0.48;
        const sx = GREGORY_LAKE.x + Math.cos(sa) * 0.24;
        const sz = GREGORY_LAKE.z + Math.sin(sa) * 0.12;
        const dx = -Math.sin(sa) * 0.24;
        const dz = Math.cos(sa) * 0.12;
        animHandles.swanBoat.position.set(sx, GREGORY_LAKE.waterY + 0.025 + Math.sin(elapsed * 2.4) * 0.006, sz);
        animHandles.swanBoat.rotation.y = Math.atan2(dx, dz);
      }

      // Ocean vessels gently bobbing & cruising slowly
      for (const b of env.boats) {
        const a = elapsed * b.speed + b.phase;
        const nx = b.cx + Math.cos(a) * b.r;
        const nz = b.cz + Math.sin(a) * b.r * 0.65;
        const dx = -Math.sin(a) * b.r;
        const dz = Math.cos(a) * b.r * 0.65;
        b.mesh.position.set(nx, OCEAN_Y + 0.02 + Math.sin(elapsed * 1.9 + b.phase) * 0.03, nz);
        b.mesh.rotation.y = Math.atan2(dx, dz);
        b.mesh.rotation.z = Math.sin(elapsed * 1.6 + b.phase) * 0.04;
      }

      // Volumetric cumulus clouds slowly drifting around the horizon
      for (const c of env.clouds.clusters) {
        c.mesh.position.x = c.baseX + Math.sin(elapsed * c.speed + c.phase) * c.driftAmp;
        c.mesh.position.y = c.baseY + Math.cos(elapsed * c.speed * 0.8 + c.phase) * 0.16;
      }

      // Soaring tropical seabirds
      for (const bd of env.birds.birds) {
        const a = elapsed * bd.speed * bd.dir + bd.phase;
        const bx = bd.cx + Math.cos(a) * bd.r;
        const bz = bd.cz + Math.sin(a) * bd.r;
        bd.group.position.set(bx, bd.y + Math.sin(elapsed * 1.1 + bd.phase) * 0.25, bz);
        bd.group.rotation.y = -a + (bd.dir > 0 ? 0 : Math.PI);
        const flap = Math.sin(elapsed * 6.5 + bd.phase * 2) * 0.45;
        bd.wL.rotation.z = flap;
        bd.wR.rotation.z = -flap;
      }
    }

    // Smooth camera fly-to tween
    if (activeTween) {
      activeTween.t += dt / activeTween.duration;
      const raw = clamp(activeTween.t, 0, 1);
      // Cubic easeInOut
      const e = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      camera.position.lerpVectors(activeTween.startPos, activeTween.endPos, e);
      controls.target.lerpVectors(activeTween.startTarget, activeTween.endTarget, e);
      if (raw >= 1) activeTween = null;
    }

    controls.update();
    renderer.render(scene, camera);
    updatePinScreenCoords();

    if (!readyFired) {
      readyFired = true;
      if (onReady) onReady();
    }
  }

  rafId = requestAnimationFrame(animate);

  return {
    scene,
    camera,
    renderer,
    controls,
    islandAnchor,
    applyMood,
    flyTo,
    resetView,
    focusLandmark,
    setEnvironmentVisible,
    setAutoRotate,
    setAnimationEnabled,
    setFloatingEnabled,
    exportModel,
    setCameraInstant(pos, target) {
      activeTween = null;
      camera.position.set(...pos);
      controls.target.set(...target);
      controls.update();
      renderer.render(scene, camera);
      updatePinScreenCoords();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    },
  };
}
