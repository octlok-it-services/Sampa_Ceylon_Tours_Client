// DioramaMap.jsx (v2) — the diorama module as the Trip Builder map,
// with the module's own controls and every builder connection wired.
//
// Connections:
//  - trip route (start + selected destinations) drawn on the island
//    as a gold tube with numbered stop badges; unselected places
//    show as small white dots
//  - focusing a place flies the camera to it on the island
//  - the module's parchment pins: tapping one that matches a
//    builder destination selects it (its drone shot opens through
//    TripMap); other pins (Jaffna, Trincomalee, Aluvihare) fly only
//  - ZOOM-TO-DRONE: zoom right in toward a place (camera closer
//    than ~4.3 units with the view centred near it) and that
//    place's drone video opens; zoom back out past ~6 to re-arm
//  - the module's control dock replaces the old place-name chips:
//    Gold / Day / Night moods, guided Tour, Pins on/off, World
//    (ocean & clouds) on/off, auto-orbit, reset view
//  - WebGL failure -> onError -> TripMap's poster fallback
//
// Same props as TripMap3D: { points, dots, focusId, onPick, onError }

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createSriLankaScene } from '../diorama/createSriLankaScene.js';
import { LANDMARKS } from '../diorama/landmarksData.js';

// ---- where each place sits on THIS island ----
const LM_POS = {};
const LM_LL = {
  jaffna: [9.6615, 80.0255], sigiriya: [7.9570, 80.7603], dambulla: [7.8567, 80.6492],
  trincomalee: [8.5922, 81.2148], aluvihare: [7.4979, 80.6222], knuckles: [7.5417, 80.7167],
  colombo: [6.9271, 79.8612], kandy: [7.2936, 80.6413], ambuluwawa: [7.0909, 80.5453],
  nuwara_eliya: [6.9497, 80.7891], ella: [6.8768, 81.0617], yala: [6.4400, 81.5000],
  galle: [6.0329, 80.2168],
};
LANDMARKS.forEach((lm) => {
  LM_POS[lm.id] = { x: lm.camTarget[0], y: lm.camTarget[1], z: lm.camTarget[2] };
});

const NAME_TO_LM = [
  ['ambuluwawa', 'ambuluwawa'], ['sigiriya', 'sigiriya'], ['dambulla', 'dambulla'],
  ['knuckles', 'knuckles'], ['nuwara', 'nuwara_eliya'], ['nine arch', 'ella'],
  ['ella', 'ella'], ['kandy', 'kandy'], ['colombo', 'colombo'], ['galle', 'galle'],
  ['jaffna', 'jaffna'], ['trincomalee', 'trincomalee'], ['aluvihare', 'aluvihare'],
];

function resolvePos(p) {
  const n = (p.name || '').toLowerCase();
  if (n.includes('peradeniya')) {
    const k = LM_POS.kandy;
    return { x: k.x - 0.22, y: 0.7, z: k.z + 0.12, lmId: null };
  }
  for (let i = 0; i < NAME_TO_LM.length; i++) {
    if (n.includes(NAME_TO_LM[i][0])) {
      const id = NAME_TO_LM[i][1];
      const pos = LM_POS[id];
      return { x: pos.x, y: pos.y, z: pos.z, lmId: id };
    }
  }
  if (n.includes('negombo')) return { x: -4.5, y: 0.6, z: 1.55, lmId: null };
  if (n.includes('katunayake') || n.includes('airport')) return { x: -4.42, y: 0.6, z: 1.42, lmId: null };
  let best = null, bestD = 1e9;
  Object.keys(LM_LL).forEach((id) => {
    const d = Math.hypot(LM_LL[id][0] - p.lat, LM_LL[id][1] - p.lng);
    if (d < bestD) { bestD = d; best = id; }
  });
  if (best && bestD < 0.55) {
    const pos = LM_POS[best];
    return { x: pos.x, y: pos.y, z: pos.z, lmId: best };
  }
  return { x: -4.55 + (p.lng - 79.86) * 5.1, y: 0.7, z: -9.45 + (p.lat - 9.66) * -4.48, lmId: null };
}

function makeLabelSprite(text) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.beginPath();
  g.arc(64, 64, 46, 0, Math.PI * 2);
  g.fillStyle = '#d9a441';
  g.fill();
  g.lineWidth = 7;
  g.strokeStyle = '#fff7e0';
  g.stroke();
  g.fillStyle = '#123B2C';
  g.font = '700 56px Oswald, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 68);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set(0.52, 0.52, 1);
  sp.renderOrder = 999;
  return sp;
}

function disposeGroup(gr) {
  gr.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    }
  });
}

const dockBtn = 'shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-display uppercase tracking-wider text-white/85 hover:bg-white/15 transition';
const dockBtnOn = 'shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-display uppercase tracking-wider bg-earth-400 text-[#123B2C] font-semibold transition';
const moodBtn = 'shrink-0 rounded-full px-2.5 py-1.5 text-white/85 hover:bg-white/15 transition';
const moodBtnOn = 'shrink-0 rounded-full px-2.5 py-1.5 bg-earth-400 text-[#123B2C] transition';

export default function DioramaMap({ points, dots, focusId, onPick, onError, droneOpen }) {
  const mountRef = useRef(null);
  const pinsRef = useRef(null);
  const apiRef = useRef(null);
  const routeRef = useRef(null);
  const pinElsRef = useRef(new Map());
  const propsRef = useRef({ points, dots, onPick });
  propsRef.current = { points, dots, onPick };
  const lastFocusRef = useRef(undefined);
  const readyRef = useRef(false);
  const zoomLatchRef = useRef(null);
  const tourRef = useRef(null);

  const [mood, setMood] = useState('golden');
  const [pinsOn, setPinsOn] = useState(true);
  const [worldOn, setWorldOn] = useState(true);
  const [orbitOn, setOrbitOn] = useState(false);
  const [tourOn, setTourOn] = useState(false);

  const stopTour = () => {
    if (tourRef.current) {
      clearInterval(tourRef.current);
      tourRef.current = null;
    }
    setTourOn(false);
  };

  const startTour = () => {
    const api = apiRef.current;
    if (!api) return;
    const { points: pts, dots: dts } = propsRef.current;
    const destStops = (pts || []).concat(dts || []).map((d) => ({ dest: d, r: resolvePos(d) }));
    let stops;
    if (destStops.length >= 2) stops = destStops;
    else stops = LANDMARKS.map((lm) => ({ dest: null, r: { x: LM_POS[lm.id].x, y: LM_POS[lm.id].y, z: LM_POS[lm.id].z, lmId: lm.id } }));
    let i = 0;
    const step = () => {
      const s = stops[i % stops.length];
      i += 1;
      if (s.r.lmId) api.focusLandmark(s.r.lmId);
      else api.flyTo([s.r.x + 2.4, 2.5, s.r.z + 3.3], [s.r.x, 0.5, s.r.z], 1.4);
    };
    step();
    tourRef.current = setInterval(step, 4600);
    setTourOn(true);
  };

  // ---- route + markers ----
  const buildRoute = () => {
    const api = apiRef.current;
    if (!api || !readyRef.current) return;
    if (routeRef.current) {
      api.islandAnchor.remove(routeRef.current);
      disposeGroup(routeRef.current);
      routeRef.current = null;
    }
    const { points: pts, dots: dts } = propsRef.current;
    const g = new THREE.Group();
    g.name = 'TripRoute';
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.35, metalness: 0.5, emissive: 0x7a5410, emissiveIntensity: 0.55 });
    const nodes = (pts || []).map((p) => {
      const r = resolvePos(p);
      return { x: r.x, y: Math.max(0.72, r.y * 0.55), z: r.z, label: p.label, isStart: p.isStart };
    });
    nodes.forEach((nd) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(nd.isStart ? 0.1 : 0.115, 14, 12), gold);
      s.position.set(nd.x, nd.y, nd.z);
      g.add(s);
      const label = makeLabelSprite(nd.label || '');
      label.position.set(nd.x, nd.y + 0.48, nd.z);
      g.add(label);
    });
    if (nodes.length > 1) {
      const curvePts = [];
      for (let i = 0; i < nodes.length; i++) {
        if (i > 0) {
          const a = nodes[i - 1], b = nodes[i];
          const dist = Math.hypot(b.x - a.x, b.z - a.z);
          curvePts.push(new THREE.Vector3((a.x + b.x) / 2, Math.max(a.y, b.y) + 0.5 + dist * 0.22, (a.z + b.z) / 2));
        }
        curvePts.push(new THREE.Vector3(nodes[i].x, nodes[i].y, nodes[i].z));
      }
      const curve = new THREE.CatmullRomCurve3(curvePts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 140, 0.045, 8, false), gold);
      g.add(tube);
    }
    (dts || []).forEach((d) => {
      const r = resolvePos(d);
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0x555555, emissiveIntensity: 0.4 })
      );
      s.position.set(r.x, Math.max(0.6, r.y * 0.5), r.z);
      g.add(s);
    });
    api.islandAnchor.add(g);
    routeRef.current = g;
  };

  // ---- mount scene + pins once ----
  useEffect(() => {
    const mount = mountRef.current;
    const pinsLayer = pinsRef.current;
    if (!mount) return undefined;

    const pinEls = pinElsRef.current;
    LANDMARKS.forEach((lm) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.cssText = 'position:absolute;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);background:none;border:none;cursor:pointer;pointer-events:auto;padding:8px;';
      const chip = document.createElement('span');
      chip.style.cssText = 'display:flex;align-items:center;gap:5px;background:rgba(245,233,201,0.96);border-radius:999px;padding:3px 9px 3px 4px;box-shadow:0 4px 14px rgba(0,0,0,0.35);white-space:nowrap;';
      const badge = document.createElement('span');
      badge.style.cssText = 'display:inline-flex;width:18px;height:18px;border-radius:999px;align-items:center;justify-content:center;color:#fff;flex:none;';
      badge.style.background = lm.accent;
      badge.innerHTML = lm.icon.replace('<svg ', '<svg width="11" height="11" ');
      const text = document.createElement('span');
      text.textContent = lm.label;
      text.style.cssText = "font-family:Oswald,sans-serif;font-size:10px;letter-spacing:0.12em;color:#123B2C;font-weight:600;";
      chip.appendChild(badge);
      chip.appendChild(text);
      const stem = document.createElement('span');
      stem.style.cssText = 'width:2px;height:11px;background:rgba(245,233,201,0.85);';
      const dot = document.createElement('span');
      dot.style.cssText = 'width:7px;height:7px;border-radius:999px;background:#e9c766;box-shadow:0 0 0 2px rgba(0,0,0,0.25);margin-top:-2px;';
      btn.appendChild(chip);
      btn.appendChild(stem);
      btn.appendChild(dot);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        stopTour();
        const { points: pts, dots: dts, onPick: pick } = propsRef.current;
        const all = (pts || []).concat(dts || []);
        const dest = all.find((d) => resolvePos(d).lmId === lm.id);
        if (dest && pick) pick(dest.id);
        else if (apiRef.current) apiRef.current.focusLandmark(lm.id);
      });
      pinsLayer.appendChild(btn);
      pinEls.set(lm.id, btn);
    });

    let api = null;
    try {
      api = createSriLankaScene(mount, {
        initialMood: 'golden',
        autoRotate: false,
        onReady: () => {
          readyRef.current = true;
          buildRoute();
        },
        onCameraInteract: () => {
          stopTour();
        },
        onPinPositions: (coords) => {
          coords.forEach((c) => {
            const el = pinEls.get(c.id);
            if (!el) return;
            if (!c.visible) {
              el.style.display = 'none';
            } else {
              el.style.display = 'flex';
              el.style.left = c.x.toFixed(1) + 'px';
              el.style.top = c.y.toFixed(1) + 'px';
              el.style.zIndex = String(Math.round((1 - c.z) * 1000));
            }
          });
        },
      });
    } catch (err) {
      if (onError) onError();
      return undefined;
    }
    apiRef.current = api;
    if (api.controls) {
      api.controls.maxPolarAngle = Math.PI * 0.495;
      api.controls.minPolarAngle = Math.PI * 0.08;
    }

    // zoom-to-drone watcher
    const zoomTimer = setInterval(() => {
      if (!apiRef.current || tourRef.current) return;
      const cam = apiRef.current.camera;
      const tgt = apiRef.current.controls.target;
      const dist = cam.position.distanceTo(tgt);
      if (zoomLatchRef.current && dist > 6.0) zoomLatchRef.current = null;
      if (dist >= 4.3 || zoomLatchRef.current) return;
      const { points: pts, dots: dts, onPick: pick } = propsRef.current;
      if (!pick) return;
      const all = (pts || []).concat(dts || []);
      let bestDest = null, bestD = 1e9;
      all.forEach((d) => {
        const r = resolvePos(d);
        const dd = Math.hypot(r.x - tgt.x, r.z - tgt.z);
        if (dd < bestD) { bestD = dd; bestDest = d; }
      });
      if (bestDest && bestD < 1.7) {
        zoomLatchRef.current = bestDest.id;
        pick(bestDest.id);
      }
    }, 300);

    return () => {
      clearInterval(zoomTimer);
      stopTour();
      readyRef.current = false;
      if (routeRef.current) {
        disposeGroup(routeRef.current);
        routeRef.current = null;
      }
      pinEls.forEach((el) => el.remove());
      pinEls.clear();
      api.dispose();
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- route follows the selection ----
  const routeSig = (points || []).map((p) => p.id).join(',') + '|' + (dots || []).map((d) => d.id).join(',');
  useEffect(() => {
    buildRoute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeSig]);

  // ---- focus flies the camera ----
  useEffect(() => {
    if (focusId === undefined || focusId === null) return;
    if (lastFocusRef.current === focusId) return;
    const api = apiRef.current;
    if (!api) return;
    const all = (propsRef.current.points || []).concat(propsRef.current.dots || []);
    const dest = all.find((d) => d.id === focusId);
    if (!dest) return;
    lastFocusRef.current = focusId;
    stopTour();
    const r = resolvePos(dest);
    if (r.lmId) api.focusLandmark(r.lmId);
    else api.flyTo([r.x + 2.4, 2.5, r.z + 3.3], [r.x, 0.5, r.z], 1.2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusId, points, dots]);

  // ---- dock actions ----
  const applyMood = (m) => { setMood(m); if (apiRef.current) apiRef.current.applyMood(m); };
  const togglePins = () => {
    const next = !pinsOn;
    setPinsOn(next);
    if (pinsRef.current) pinsRef.current.style.display = next ? '' : 'none';
  };
  const toggleWorld = () => {
    const next = !worldOn;
    setWorldOn(next);
    if (apiRef.current) apiRef.current.setEnvironmentVisible(next);
  };
  const toggleOrbit = () => {
    const next = !orbitOn;
    setOrbitOn(next);
    if (apiRef.current) apiRef.current.setAutoRotate(next);
  };

  return (
    <div className="absolute inset-0">
      <div ref={mountRef} className="absolute inset-0 touch-none" />
      <div ref={pinsRef} className="absolute inset-0 z-[5] overflow-hidden pointer-events-none" style={{ display: droneOpen ? 'none' : undefined }} />
      <div className="absolute left-1/2 top-2 -translate-x-1/2 z-10 sm:hidden flex items-center gap-1 rounded-full bg-[#0C2B21]/70 backdrop-blur px-2 py-1.5 ring-1 ring-white/20" style={{ display: droneOpen ? 'none' : undefined }}>
        <button type="button" aria-label="Gold" title="Gold" className={mood === 'golden' ? moodBtnOn : moodBtn} onClick={() => applyMood('golden')}><svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24"><path d="M6 18a6 6 0 0 1 12 0"/><path d="M12 6V3M5.6 8.6 3.5 6.5M18.4 8.6l2.1-2.1M3 21h18M7 21h10"/></svg></button>
        <button type="button" aria-label="Day" title="Day" className={mood === 'midday' ? moodBtnOn : moodBtn} onClick={() => applyMood('midday')}><svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>
        <button type="button" aria-label="Night" title="Night" className={mood === 'twilight' ? moodBtnOn : moodBtn} onClick={() => applyMood('twilight')}><svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg></button>
      </div>
      <div className="absolute left-2 right-2 bottom-2 sm:left-1/2 sm:right-auto sm:bottom-3 sm:-translate-x-1/2 z-10 flex flex-nowrap overflow-x-auto sm:overflow-visible items-center justify-start sm:justify-center gap-1 rounded-2xl sm:rounded-full bg-[#0C2B21]/70 backdrop-blur px-2 py-1.5 ring-1 ring-white/20" style={{ display: droneOpen ? 'none' : undefined }}>
        <button type="button" className={(mood === 'golden' ? dockBtnOn : dockBtn) + ' hidden sm:inline-block'} onClick={() => applyMood('golden')}>Gold</button>
        <button type="button" className={(mood === 'midday' ? dockBtnOn : dockBtn) + ' hidden sm:inline-block'} onClick={() => applyMood('midday')}>Day</button>
        <button type="button" className={(mood === 'twilight' ? dockBtnOn : dockBtn) + ' hidden sm:inline-block'} onClick={() => applyMood('twilight')}>Night</button>
        <span className="hidden sm:block w-px h-4 bg-white/25 mx-0.5" />
        <button type="button" className={tourOn ? dockBtnOn : dockBtn} onClick={() => (tourOn ? stopTour() : startTour())}>{tourOn ? 'Stop' : 'Tour'}</button>
        <button type="button" className={pinsOn ? dockBtnOn : dockBtn} onClick={togglePins}>Pins</button>
        <button type="button" className={worldOn ? dockBtnOn : dockBtn} onClick={toggleWorld}>World</button>
        <button type="button" className={orbitOn ? dockBtnOn : dockBtn} onClick={toggleOrbit}>Orbit</button>
        <button type="button" className={dockBtn} onClick={() => { stopTour(); if (apiRef.current) apiRef.current.resetView(); }}>Reset</button>
      </div>
    </div>
  );
}
