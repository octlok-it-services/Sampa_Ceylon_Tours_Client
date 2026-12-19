import { useEffect, useMemo, useRef, useState } from 'react';

// DroneExplorer — the "Drone" view inside the Trip Builder map card.
// Base: the poster diorama island with every place as a pin.
// Zoom in on a place (click its pin, use the + button, or double-
// click) and past the zoom limit the map crossfades into that
// place's rotating drone video. Zoom back out -> the map returns.
// Places without a drone video yet fall back to their photo with a
// slow cinematic zoom. Nothing here touches the 3D or Poster views.

const POSTER = '/images/sri-lanka-diorama.jpg';
const H = [0.478463, -0.230607, 0.305888, 0.033282, 0.352349, 0.112988, 0.057045, -0.462487];
const NUDGE = { colombo: [-5, 0], negombo: [-5, 0], galle: [8, 0], trincomalee: [5, 0], yala: [-6, 0] };

function projectPoster(lat, lng, key) {
  const a = (lng - 79.70) / 2.18;
  const b = (9.83 - lat) / 3.91;
  const den = H[6] * a + H[7] * b + 1;
  const u = (H[0] * a + H[1] * b + H[2]) / den;
  const v = (H[3] * a + H[4] * b + H[5]) / den;
  let x = u * 100;
  let y = v * 100;
  const n = key ? NUDGE[String(key).toLowerCase()] : null;
  if (n) { x += n[0]; y += n[1]; }
  return { x, y };
}

const DRONE_ON = 2.15; // zoom where the drone video takes over
const DRONE_OFF = 1.8; // zoom where it hands back to the map

function SvgIco({ size = 24, className, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{children}</svg>
  );
}
function Plus(props) { return <SvgIco {...props}><path d="M12 5v14M5 12h14" /></SvgIco>; }
function Minus(props) { return <SvgIco {...props}><path d="M5 12h14" /></SvgIco>; }
function Expand(props) { return <SvgIco {...props}><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M16 3h3a2 2 0 0 1 2 2v3" /><path d="M8 21H5a2 2 0 0 1-2-2v-3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></SvgIco>; }
function XClose(props) { return <SvgIco {...props}><path d="M18 6 6 18M6 6l12 12" /></SvgIco>; }

export default function DroneExplorer({ places, focusId, onFocus }) {
  const stageRef = useRef(null);
  const dragRef = useRef(null);
  const [zoom, setZoom] = useState({ s: 1, tx: 0, ty: 0 });
  const [droneId, setDroneId] = useState(null);
  const [videoOk, setVideoOk] = useState(true);

  const pts = useMemo(
    () => (places || []).map((p) => ({ ...p, xy: projectPoster(p.lat, p.lng, p.key) })),
    [places]
  );
  const dronePlace = droneId ? pts.find((p) => p.id === droneId) : null;

  useEffect(() => { setVideoOk(true); }, [droneId]);

  function wrapSize() {
    const el = stageRef.current;
    if (!el) return { w: 0, h: 0 };
    const h = el.clientHeight * 0.97;
    return { w: h * (1136 / 2032), h };
  }
  function clampT(s, tx, ty) {
    const el = stageRef.current;
    if (!el) return { tx, ty };
    const mx = ((s - 1) * el.clientWidth) / 2 + 80;
    const my = ((s - 1) * el.clientHeight) / 2 + 80;
    return { tx: Math.max(-mx, Math.min(mx, tx)), ty: Math.max(-my, Math.min(my, ty)) };
  }
  function applyZoom(s, tx, ty) {
    const ns = Math.max(1, Math.min(3.2, s));
    if (ns === 1) {
      const z = { s: 1, tx: 0, ty: 0 };
      setZoom(z);
      return z;
    }
    const c = clampT(ns, tx, ty);
    const z = { s: ns, tx: c.tx, ty: c.ty };
    setZoom(z);
    return z;
  }
  function centrePlace(z) {
    const { w, h } = wrapSize();
    if (!w || z.s < 1.05) return null;
    const qx = w / 2 - z.tx / z.s;
    const qy = h / 2 - z.ty / z.s;
    let best = null;
    let bestD = Infinity;
    pts.forEach((p) => {
      const d = Math.hypot((p.xy.x / 100) * w - qx, (p.xy.y / 100) * h - qy);
      if (d < bestD) { bestD = d; best = p; }
    });
    return best && bestD < w * 0.17 ? best : null;
  }
  function evaluate(z) {
    if (z.s >= DRONE_ON) {
      const c = centrePlace(z);
      if (c) { setDroneId(c.id); return; }
    }
    if (z.s <= DRONE_OFF) setDroneId(null);
  }
  function zoomStep(f) {
    const z = applyZoom(zoom.s * f, zoom.tx * f, zoom.ty * f);
    evaluate(z);
  }
  function zoomToPlace(p) {
    const { w, h } = wrapSize();
    const s = 2.6;
    const z = applyZoom(s, -s * ((p.xy.x / 100) * w - w / 2), -s * ((p.xy.y / 100) * h - h / 2));
    if (onFocus) onFocus(p.id);
    setDroneId(p.id);
    return z;
  }
  function resetAll() {
    applyZoom(1, 0, 0);
    setDroneId(null);
  }

  function onDown(e) {
    if (droneId) return;
    dragRef.current = { x: e.clientX, y: e.clientY, tx: zoom.tx, ty: zoom.ty, moved: false };
  }
  function onMove(e) {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    if (d.moved) applyZoom(zoom.s, d.tx + dx, d.ty + dy);
  }
  function onUp() {
    const d = dragRef.current;
    dragRef.current = null;
    if (d && d.moved) evaluate(zoom);
  }
  function onDouble() {
    if (droneId) { resetAll(); return; }
    zoomStep(1.6);
  }

  return (
    <div
      ref={stageRef}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerLeave={onUp}
      onDoubleClick={onDouble}
      className="relative w-full h-full overflow-hidden touch-none select-none"
      style={{ background: 'radial-gradient(120% 120% at 50% 30%, #14334d 0%, #0a2233 55%, #051523 100%)' }}
    >
      <style>{'@keyframes droneFade{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:scale(1)}}@keyframes droneKen{from{transform:scale(1)}to{transform:scale(1.14) rotate(1.2deg)}}'}</style>

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[62%] aspect-square rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(233,200,134,0.16) 0%, rgba(233,200,134,0.05) 45%, transparent 68%)' }} />
      <div className="absolute inset-3 rounded-[1.15rem] border border-earth-300/15 pointer-events-none z-10" />

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative h-[97%]" style={{ aspectRatio: '1136 / 2032', transform: 'translate(' + zoom.tx + 'px,' + zoom.ty + 'px) scale(' + zoom.s + ')', transition: dragRef.current ? 'none' : 'transform 0.35s ease-out' }}>
          <img src={POSTER} alt="Poster map of Sri Lanka" draggable={false}
            className="absolute inset-0 w-full h-full object-cover rounded-[1rem] shadow-[0_35px_60px_-15px_rgba(0,0,0,0.85)]" />
          {pts.map((p) => {
            const focused = focusId === p.id;
            return (
              <button key={p.id} type="button" title={p.name}
                onClick={() => zoomToPlace(p)}
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute z-20 flex flex-col items-center group"
                style={{ left: p.xy.x + '%', top: p.xy.y + '%', transform: 'translate(-50%,-100%)' }}>
                <span className={'relative flex items-center justify-center rounded-full shadow-lg ring-2 transition-all duration-300 ' +
                  (focused
                    ? 'w-6 h-6 bg-earth-400 ring-earth-100 scale-110'
                    : 'w-4 h-4 bg-gradient-to-b from-earth-300 to-earth-500 ring-earth-200/70 group-hover:scale-125')}>
                  {focused && <span className="absolute inset-0 rounded-full bg-earth-400/50 animate-ping" />}
                </span>
                <span className={'block w-[2.5px] rounded bg-gradient-to-b from-earth-200 to-earth-500/50 ' + (focused ? 'h-6' : 'h-4')} />
                <span className="block w-3.5 h-[4px] -mt-[2px] rounded-[50%] bg-black/50 blur-[2px]" />
                <span className={'mt-1 whitespace-nowrap rounded-full bg-[#0C2B21]/80 backdrop-blur px-2 py-0.5 text-[9px] font-display uppercase tracking-wider text-earth-100 ring-1 ring-white/15 transition ' + (focused ? 'opacity-100' : 'opacity-0 group-hover:opacity-100')}>
                  {p.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {!dronePlace && (
        <span className="absolute left-3 bottom-3 z-10 text-[11px] text-white/75 bg-[#0C2B21]/65 backdrop-blur ring-1 ring-white/15 rounded-full px-3 py-1.5 pointer-events-none">
          Zoom into a place — its drone shot takes over
        </span>
      )}

      {!dronePlace && (
        <div className="absolute right-3 bottom-3 z-20 flex flex-col gap-1.5">
          <button type="button" title="Zoom in" onClick={() => zoomStep(1.4)} className="w-9 h-9 rounded-full bg-[#0C2B21]/70 backdrop-blur ring-1 ring-white/20 text-white flex items-center justify-center hover:bg-[#0C2B21]/90"><Plus size={16} /></button>
          <button type="button" title="Zoom out" onClick={() => zoomStep(1 / 1.4)} className="w-9 h-9 rounded-full bg-[#0C2B21]/70 backdrop-blur ring-1 ring-white/20 text-white flex items-center justify-center hover:bg-[#0C2B21]/90"><Minus size={16} /></button>
          <button type="button" title="Reset view" onClick={resetAll} className="w-9 h-9 rounded-full bg-[#0C2B21]/70 backdrop-blur ring-1 ring-white/20 text-white flex items-center justify-center hover:bg-[#0C2B21]/90"><Expand size={15} /></button>
        </div>
      )}

      {dronePlace && (
        <div className="absolute inset-0 z-30" style={{ animation: 'droneFade 0.6s ease both' }}>
          {videoOk ? (
            <video key={dronePlace.id} src={'/videos/drone-' + dronePlace.key + '.mp4'}
              autoPlay loop muted playsInline
              className="absolute inset-0 w-full h-full object-cover"
              onError={() => setVideoOk(false)} />
          ) : dronePlace.photo ? (
            <img src={dronePlace.photo} alt={dronePlace.name} draggable={false}
              className="absolute inset-0 w-full h-full object-cover"
              style={{ animation: 'droneKen 14s ease-in-out infinite alternate' }} />
          ) : (
            <div className="absolute inset-0 bg-[#0C2B21]" />
          )}
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/55 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent pointer-events-none" />
          <div className="absolute left-4 top-4 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0C2B21]/75 backdrop-blur ring-1 ring-earth-300/40 px-3 py-1.5">
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
              <span className="text-[11px] font-display uppercase tracking-[0.2em] text-earth-100">Drone view</span>
            </span>
            <span className="text-sm font-display uppercase tracking-[0.25em] text-white drop-shadow">{dronePlace.name}</span>
          </div>
          <button type="button" title="Back to the map" onClick={resetAll}
            className="absolute right-4 top-4 w-9 h-9 rounded-full bg-[#0C2B21]/75 backdrop-blur ring-1 ring-white/25 text-white flex items-center justify-center hover:bg-[#0C2B21]">
            <XClose size={16} />
          </button>
          <span className="absolute left-1/2 bottom-4 -translate-x-1/2 text-[11px] text-white/85 bg-[#0C2B21]/60 backdrop-blur ring-1 ring-white/15 rounded-full px-3 py-1.5 pointer-events-none whitespace-nowrap">
            Zoom out to return to the map
          </span>
        </div>
      )}
    </div>
  );
}
