import { useEffect, useMemo, useRef, useState } from 'react';
import { useTripBuilder } from '../hooks/useTripBuilder';
import { getCoords } from '../data/placeCoords';
import DioramaMap from './DioramaMap';

// Inline icons (no lucide-react dependency — same look, zero imports)
function SvgIco({ size = 24, className, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{children}</svg>
  );
}
function MapPin(props) { return <SvgIco {...props}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></SvgIco>; }
function Clock(props) { return <SvgIco {...props}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></SvgIco>; }
function Sparkles(props) { return <SvgIco {...props}><path d="M12 3l1.9 5.7 5.7 1.9-5.7 1.9L12 18.2l-1.9-5.7L4.4 10.6l5.7-1.9L12 3Z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></SvgIco>; }
function Navigation(props) { return <SvgIco {...props}><polygon points="3 11 22 2 13 21 11 13 3 11" /></SvgIco>; }
function Flag(props) { return <SvgIco {...props}><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></SvgIco>; }
function Plus(props) { return <SvgIco {...props}><path d="M12 5v14M5 12h14" /></SvgIco>; }
function Minus(props) { return <SvgIco {...props}><path d="M5 12h14" /></SvgIco>; }
function Expand(props) { return <SvgIco {...props}><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M16 3h3a2 2 0 0 1 2 2v3" /><path d="M8 21H5a2 2 0 0 1-2-2v-3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></SvgIco>; }
function XClose(props) { return <SvgIco {...props}><path d="M18 6 6 18M6 6l12 12" /></SvgIco>; }

// Trip Map — REBUILT as one clean file (2026-11-30). No patches on
// patches: this whole file is replaced in one go by
// setup-trip-map-rebuild.js, so the site runs exactly this code.
//   Card 1: "Your Journey Map" — focused place, route legs, totals
//           (distances are estimates: straight-line x 1.4, ~38 km/h).
//   Card 2: ONE map — the 3D island. Place-name buttons across the
//           top open that place's rotating drone video; pin clicks
//           and list selections fly in and open it too. If WebGL
//           fails, the poster island appears instead (pins + route).

const PLATE = '/images/sri-lanka-island-3d.png';   // real satellite island (766x1344)
const POSTER = '/images/sri-lanka-diorama.jpg'; // poster diorama render (1136x2032)
const POSTER_RATIO = 2032 / 1136;
const PLATE_RATIO = 1344 / 766; // height / width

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

const CAL = { bx: 11.75, bw: 76.5, by: 4.46, bh: 82.89, lngW: 79.70, lngE: 81.88, latN: 9.83, latS: 5.92 };
function projectFlat(lat, lng) {
  return {
    x: CAL.bx + ((lng - CAL.lngW) / (CAL.lngE - CAL.lngW)) * CAL.bw,
    y: CAL.by + ((CAL.latN - lat) / (CAL.latN - CAL.latS)) * CAL.bh,
  };
}
const ISLAND_PATH = 'M46.5,2.5 C50,2 53,3.5 54.5,6 L55,10 C58,11 60.5,13.5 61.5,17 L64,20 C67,22.5 68,26 67.5,30 L69,34 C71,37 71.5,40.5 70,44 L68,50 C68.5,55 67,60 64,65 L60,72 C57,78 53,84 47,88 L42,91 C36,93 30,91 26,86 L20,76 C16,68 14,58 15,48 L16,36 C16.5,28 19,20 24,14 L30,7 C35,3.5 41,2 46.5,2.5 Z M20,15 C17,13 14.5,13.5 13,16 L16,20 C18,19 20,17 20,15 Z';

const ROAD_FACTOR = 1.4;
const AVG_SPEED = 38;

function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}
function fmtMins(m) {
  if (!m && m !== 0) return '';
  if (m < 60) return m + ' min';
  const h = Math.floor(m / 60);
  const r = Math.round(m % 60);
  return r ? h + 'h ' + r + 'm' : h + 'h';
}
function ptName(p) { return p.dest ? p.dest.name : p.name; }

function StandingPin({ x, y, focused, start, label, title, onClick }) {
  const stemH = focused ? 40 : 24;
  return (
    <button type="button" title={title} onClick={onClick} onPointerDown={(e) => e.stopPropagation()}
      className="absolute z-20 flex flex-col items-center group"
      style={{ left: x + '%', top: y + '%', transform: 'translate(-50%,-100%)' }}>
      <span className={'relative flex items-center justify-center rounded-full font-display font-semibold shadow-lg transition-all duration-300 ' +
        (start
          ? 'bg-white text-[#123B2C] ring-2 ring-white/70 ' + (focused ? 'w-9 h-9 text-[11px]' : 'w-7 h-7 text-[9px]')
          : 'bg-gradient-to-b from-earth-300 to-earth-500 text-[#0C2B21] ring-2 ring-earth-200/70 group-hover:scale-110 ' + (focused ? 'w-9 h-9 text-sm scale-110' : 'w-7 h-7 text-xs'))}>
        {focused && <span className="absolute inset-0 rounded-full bg-earth-400/50 animate-ping" />}
        <span className="relative">{label}</span>
      </span>
      <span className="relative flex justify-center" style={{ height: stemH, width: 16 }}>
        {focused && <span className="absolute top-0 w-7 rounded-full bg-earth-300/25 blur-[4px]" style={{ height: stemH }} />}
        <span className={'block w-[2.5px] rounded ' + (start ? 'bg-gradient-to-b from-white/95 to-white/30' : 'bg-gradient-to-b from-earth-200 to-earth-500/50')} style={{ height: stemH }} />
      </span>
      <span className="block w-4 h-[5px] -mt-[2px] rounded-[50%] bg-black/50 blur-[2px]" />
      <span className={'block w-[7px] h-[7px] -mt-[5px] rounded-full ring-2 ' + (start ? 'bg-white ring-white/60' : 'bg-earth-300 ring-earth-100/70')} />
    </button>
  );
}

export default function TripMap() {
  const { data, destinations, focusPlace, setFocusPlace } = useTripBuilder();
  const [mode, setMode] = useState('poster'); // WebGL-fallback stage only: poster -> plate -> flat
  const [glFailed, setGlFailed] = useState(false);
  const [droneDest, setDroneDest] = useState(null);
  const [droneVidOk, setDroneVidOk] = useState(true);
  const droneTimer = useRef(null);
  const openDrone = (d) => { setDroneVidOk(true); setDroneDest(d); };
  const openDroneSoon = (d) => {
    if (droneTimer.current) clearTimeout(droneTimer.current);
    droneTimer.current = setTimeout(() => openDrone(d), 900);
  };
  const closeDrone = () => {
    if (droneTimer.current) clearTimeout(droneTimer.current);
    setDroneDest(null);
  };
  useEffect(() => {
    if (window.__droneLastFocus === undefined) { window.__droneLastFocus = focusPlace; return; }
    if (window.__droneLastFocus === focusPlace) return;
    window.__droneLastFocus = focusPlace;
    const d = (destinations || []).find((x) => x.id === focusPlace);
    if (d) openDroneSoon(d);
  }, [focusPlace]);
  const [zoom, setZoom] = useState({ s: 1, tx: 0, ty: 0 });
  const stageRef = useRef(null);
  const dragRef = useRef(null);

  const destById = useMemo(() => {
    const m = new Map();
    (destinations || []).forEach((d) => m.set(d.id, d));
    return m;
  }, [destinations]);

  const selected = useMemo(
    () => (data.destinationIds || []).map((id) => destById.get(id)).filter(Boolean),
    [data.destinationIds, destById]
  );

  const startCoords = getCoords(null, data.startingLocation || 'Kandy');
  const startPt = startCoords
    ? { id: '__start', name: data.startingLocation || 'Kandy', ...startCoords, key: (data.startingLocation || 'kandy').toLowerCase() }
    : null;

  const selPts = selected
    .map((d) => {
      const c = getCoords(d);
      return c ? { id: d.id, dest: d, key: d.slug || d.name, ...c } : null;
    })
    .filter(Boolean);

  const routePts = [];
  (startPt ? [startPt] : []).concat(selPts).forEach((p) => {
    const prev = routePts[routePts.length - 1];
    if (!prev || haversineKm(prev, p) > 1.5) routePts.push(p);
  });
  const startInRoute = startPt && routePts[0] && routePts[0].id === '__start';

  const legs = [];
  for (let i = 0; i + 1 < routePts.length; i++) {
    const km = haversineKm(routePts[i], routePts[i + 1]) * ROAD_FACTOR;
    legs.push({ from: routePts[i], to: routePts[i + 1], km, mins: Math.round((km / AVG_SPEED) * 60) });
  }
  const totalKm = legs.reduce((s, l) => s + l.km, 0);
  const totalMins = legs.reduce((s, l) => s + l.mins, 0);

  const focusedDest = focusPlace ? destById.get(focusPlace) : null;
  const focusIdx = focusedDest ? selected.findIndex((d) => d.id === focusedDest.id) : -1;
  const focusLeg = focusedDest ? legs.find((l) => l.from.id === focusedDest.id) : null;
  const photo = focusedDest?.mainImageUrl || selected[0]?.mainImageUrl || selPts[0]?.dest?.mainImageUrl;

  const project = mode === 'poster' ? projectPoster : projectFlat;
  const disp = (p) => project(p.lat, p.lng, p.key);
  const routeXY = routePts.map(disp);
  const routeViewH = mode === 'plate' ? 100 * PLATE_RATIO : mode === 'poster' ? 100 * POSTER_RATIO : 100;
  const routeY = (p) => (mode === 'poster' ? p.y * POSTER_RATIO : p.y);
  const wrapAspect = mode === 'plate' ? '766 / 1344' : mode === 'poster' ? '1136 / 2032' : '1100 / 1010';
  const wrapRatioWH = mode === 'plate' ? 766 / 1344 : mode === 'poster' ? 1136 / 2032 : 1100 / 1010;

  const focusCoords = focusedDest ? getCoords(focusedDest) : null;
  const focusXY = focusCoords ? project(focusCoords.lat, focusCoords.lng, focusedDest.slug || focusedDest.name) : null;

  // ---- Zoom & pan ----
  const clampPan = (s, tx, ty) => {
    const el = stageRef.current;
    if (!el) return { tx, ty };
    const mx = ((s - 1) * el.clientWidth) / 2 + 80;
    const my = ((s - 1) * el.clientHeight) / 2 + 80;
    return { tx: Math.max(-mx, Math.min(mx, tx)), ty: Math.max(-my, Math.min(my, ty)) };
  };
  const setScale = (s) => {
    const ns = Math.max(1, Math.min(3, s));
    setZoom((z) => {
      if (ns === 1) return { s: 1, tx: 0, ty: 0 };
      const c = clampPan(ns, z.tx, z.ty);
      return { s: ns, tx: c.tx, ty: c.ty };
    });
  };
  const zoomToPoint = (p) => {
    const el = stageRef.current;
    if (!el || !p) return;
    const s = Math.max(zoom.s, 1.8);
    const wrapH = el.clientHeight * 0.97;
    const wrapW = wrapH * wrapRatioWH;
    const c = clampPan(s, -((p.x - 50) / 100) * wrapW * s, -((p.y - 50) / 100) * wrapH * s);
    setZoom({ s, tx: c.tx, ty: c.ty });
  };
  const onDown = (e) => {
    if (zoom.s <= 1) return;
    dragRef.current = { x: e.clientX, y: e.clientY, tx: zoom.tx, ty: zoom.ty };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const c = clampPan(zoom.s, d.tx + (e.clientX - d.x), d.ty + (e.clientY - d.y));
    setZoom((z) => ({ ...z, tx: c.tx, ty: c.ty }));
  };
  const onUp = () => { dragRef.current = null; };
  const onDouble = () => { if (zoom.s > 1.05) setScale(1); else setScale(2); };
  const pickPlace = (d) => {
    setFocusPlace(d.id);
    const c = getCoords(d);
    if (c) zoomToPoint(project(c.lat, c.lng, d.slug || d.name));
  };

  const ctlBtn = 'w-10 h-10 flex items-center justify-center rounded-full bg-[#0C2B21]/75 backdrop-blur ring-1 ring-white/25 text-white hover:bg-earth-500 hover:text-[#0C2B21] transition';

  return (
    <>
      <style>{'@keyframes tripZoom{from{transform:scale(1)}to{transform:scale(1.09)}}@keyframes tripDash{to{stroke-dashoffset:-26}}@keyframes tripPop{0%{opacity:0;transform:translateY(14px) scale(0.9)}60%{opacity:1;transform:translateY(-3px) scale(1.02)}100%{opacity:1;transform:translateY(0) scale(1)}}'}</style>

      {/* ===== CARD 1 — DETAILS (split: solid text panel + clear photo) ===== */}
      <section className="relative overflow-hidden rounded-[1.75rem] bg-[#0C2B21] text-white shadow-xl mb-6">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-earth-500/10 blur-3xl pointer-events-none" />
        <div className="relative p-5 sm:p-8 grid lg:grid-cols-[1.12fr_0.88fr] gap-6 lg:gap-8 items-stretch">
          <div className="flex flex-col">
            <p className="font-display uppercase tracking-[0.3em] text-earth-300 text-[11px] flex items-center gap-2">
              <Sparkles size={13} /> Your Journey Map
            </p>
            <h3 className="font-display text-3xl sm:text-4xl font-semibold mt-2">Sri Lanka — Your Route</h3>

            {focusedDest ? (
              <div className="mt-5 rounded-2xl bg-white/5 ring-1 ring-white/10 p-5">
                <p className="font-display uppercase tracking-[0.2em] text-earth-300 text-[10px]">
                  {focusIdx >= 0 ? 'Stop ' + (focusIdx + 1) + ' of ' + selected.length : 'Destination'}
                </p>
                <h4 className="font-display text-2xl font-semibold mt-1">{focusedDest.name}</h4>
                {focusedDest.shortDescription && <p className="text-white/85 text-sm mt-1.5 leading-relaxed">{focusedDest.shortDescription}</p>}
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-3 text-[13px] text-white/90">
                  {focusedDest.openingHours && (
                    <span className="inline-flex items-center gap-1.5"><Clock size={13} className="text-earth-300" /> {focusedDest.openingHours}</span>
                  )}
                  {focusedDest.estimatedVisitMinutes ? (
                    <span className="inline-flex items-center gap-1.5"><Sparkles size={13} className="text-earth-300" /> Suggested visit {fmtMins(focusedDest.estimatedVisitMinutes)}</span>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5"><MapPin size={13} className="text-earth-300" /> {focusedDest.region || 'Sri Lanka'}</span>
                </div>
                {focusLeg && (
                  <p className="mt-3 pt-3 border-t border-white/15 text-[13px] text-earth-200 inline-flex items-center gap-1.5">
                    <Navigation size={13} /> Next: {ptName(focusLeg.to)} · ~{Math.round(focusLeg.km)} km · ~{fmtMins(focusLeg.mins)} drive
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-4 text-white/85 text-[15px] leading-relaxed rounded-2xl bg-white/5 ring-1 ring-white/10 p-5">
                Pick places in this step — they rise up on the island in the map card below, with your route, distances and drive times. Click any place on the map and its details pop up right there.
              </p>
            )}

            <div className="mt-5">
              {legs.length > 0 && (
                <ul className="space-y-1.5 text-sm">
                  {legs.map((l, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-white/5 ring-1 ring-white/10 px-3.5 py-2.5">
                      <span className="text-white truncate">{i + 1}. {ptName(l.from)} → {ptName(l.to)}</span>
                      <span className="text-earth-300 whitespace-nowrap">~{Math.round(l.km)} km · ~{fmtMins(l.mins)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex flex-wrap gap-2 text-[12px] font-display uppercase tracking-wider">
                <span className="rounded-full bg-earth-400/15 ring-1 ring-earth-300/40 text-earth-200 px-3 py-1.5">Total ~{Math.round(totalKm)} km</span>
                <span className="rounded-full bg-earth-400/15 ring-1 ring-earth-300/40 text-earth-200 px-3 py-1.5">Drive ~{fmtMins(totalMins)}</span>
                <span className="rounded-full bg-earth-400/15 ring-1 ring-earth-300/40 text-earth-200 px-3 py-1.5">{selected.length} stop{selected.length === 1 ? '' : 's'}</span>
              </div>
              <p className="mt-2.5 text-[11px] text-white/50">Distances & drive times are estimates for planning — your final quotation confirms exact routing.</p>
            </div>
          </div>

          <div className="relative min-h-[230px] lg:min-h-[430px]">
            {photo ? (
              <>
                <img key={photo} src={photo} alt={(focusedDest || selected[0]) ? (focusedDest || selected[0]).name : 'Sri Lanka'} className="absolute inset-0 w-full h-full object-cover rounded-[1.25rem] ring-1 ring-white/15 shadow-2xl" />
                <span className="absolute left-3 bottom-3 inline-flex items-center gap-1.5 text-[11px] font-display uppercase tracking-widest text-white bg-[#0C2B21]/70 backdrop-blur ring-1 ring-white/20 rounded-full px-3 py-1.5">
                  <MapPin size={11} className="text-earth-300" /> {(focusedDest || selected[0]) ? (focusedDest || selected[0]).name : 'Sri Lanka'}
                </span>
              </>
            ) : (
              <div className="absolute inset-0 rounded-[1.25rem] ring-1 ring-white/10 bg-gradient-to-br from-[#17452F] to-[#0C2B21] flex flex-col items-center justify-center gap-2 text-white/50">
                <MapPin size={26} className="text-earth-300/70" />
                <p className="text-xs font-display uppercase tracking-widest">Your journey photo appears here</p>
              </div>
            )}
          </div>
        </div>
      </section>
      {/* ===== CARD 2 — THE MAP (one map: the 3D island + drone) ===== */}
      <section className="relative rounded-[1.75rem] overflow-hidden shadow-xl mb-6 ring-1 ring-[#0C2B21]/20 bg-[#07182b] text-white">
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 pt-4">
          <p className="font-display uppercase tracking-[0.3em] text-earth-300 text-[11px] flex items-center gap-2">
            <MapPin size={13} /> Sri Lanka — Interactive Map
          </p>
          <span className="hidden sm:inline-flex items-center rounded-full bg-white/10 ring-1 ring-white/15 px-3 py-1 text-[11px] font-display uppercase tracking-wider text-earth-100">3D Island</span>
        </div>

        {glFailed && (
        <div
          ref={stageRef}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
          onDoubleClick={onDouble}
          className={'relative m-4 mt-3 h-[480px] sm:h-[720px] lg:h-[840px] rounded-[1.4rem] overflow-hidden ring-1 ring-white/10 touch-none select-none ' + (zoom.s > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default')}
          style={{ background: 'radial-gradient(120% 120% at 50% 30%, #14334d 0%, #0a2233 55%, #051523 100%)' }}
        >
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[62%] aspect-square rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(233,200,134,0.16) 0%, rgba(233,200,134,0.05) 45%, transparent 68%)' }} />
          <div className="absolute inset-3 rounded-[1.15rem] border border-earth-300/15 pointer-events-none z-10" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative h-[97%]" style={{ aspectRatio: wrapAspect, transform: 'translate(' + zoom.tx + 'px,' + zoom.ty + 'px) scale(' + zoom.s + ')', transition: dragRef.current ? 'none' : 'transform 0.3s ease-out' }}>
              {mode === 'plate' && (
                <img src={PLATE} alt="Sri Lanka — real satellite island" draggable={false}
                  onError={() => setMode('poster')}
                  className="absolute inset-0 w-full h-full object-cover drop-shadow-[0_30px_35px_rgba(0,0,0,0.6)]" />
              )}
              {mode === 'poster' && (
                <img src={POSTER} alt="Poster map of Sri Lanka" draggable={false}
                  onError={() => setMode('plate')}
                  className="absolute inset-0 w-full h-full object-cover rounded-[1rem] shadow-[0_35px_60px_-15px_rgba(0,0,0,0.85)]" />
              )}
              {mode === 'flat' && (
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full drop-shadow-[0_25px_25px_rgba(0,0,0,0.55)]">
                  <path d={ISLAND_PATH} fill="#2f5d3a" stroke="#d9b36c" strokeWidth="0.8" />
                </svg>
              )}

              {routeXY.length > 1 && (
                <svg viewBox={'0 0 100 ' + routeViewH} preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
                  <polyline
                    points={routeXY.map((p) => p.x + ',' + routeY(p)).join(' ')}
                    fill="none" stroke="#e9c886" strokeWidth={mode === 'poster' ? 1.1 : 0.9} strokeDasharray="4 3" strokeLinecap="round" strokeLinejoin="round"
                    style={{ animation: 'tripDash 1.4s linear infinite', filter: 'drop-shadow(0 0 3px rgba(233,200,134,0.8))' }}
                  />
                </svg>
              )}

              {(destinations || []).map((d) => {
                const c = getCoords(d);
                if (!c || selected.some((s) => s.id === d.id)) return null;
                const p = project(c.lat, c.lng, d.slug || d.name);
                return (
                  <button key={d.id} type="button" title={d.name} onClick={() => pickPlace(d)} onPointerDown={(e) => e.stopPropagation()}
                    className="absolute z-10 w-2.5 h-2.5 -ml-[5px] -mt-[5px] rounded-full bg-white/70 ring-2 ring-white/30 hover:bg-earth-300 transition"
                    style={{ left: p.x + '%', top: p.y + '%' }} />
                );
              })}

              {startInRoute && (() => {
                const p = disp(startPt);
                return (
                  <StandingPin x={p.x} y={p.y} start label="S" title={'Start · ' + startPt.name}
                    focused={selected.length === 0} onClick={() => zoomToPoint(p)} />
                );
              })()}

              {selPts.map((p, i) => {
                if (!routePts.some((r) => r.id === p.id)) return null;
                const xy = disp(p);
                return (
                  <StandingPin key={p.id} x={xy.x} y={xy.y} label={String(i + 1)} title={p.dest.name}
                    focused={focusPlace === p.id}
                    onClick={() => pickPlace(p.dest)} />
                );
              })}

              {routeXY.length === 0 && (
                <span className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 text-[11px] font-display uppercase tracking-widest text-white/85 bg-[#0C2B21]/55 ring-1 ring-white/20 rounded-full px-3 py-1.5">
                  <Flag size={11} /> Start · {data.startingLocation || 'Kandy'}
                </span>
              )}

              {/* ---- POPUP: details rise from the focused pin ---- */}
              {focusedDest && focusXY && (
                <div key={focusedDest.id} className="absolute z-30 pointer-events-none"
                  style={{ left: focusXY.x + '%', top: focusXY.y + '%', transform: 'translate(-50%,-100%)' }}>
                  <div style={{ transform: 'scale(' + 1 / zoom.s + ')', transformOrigin: '50% 100%' }}>
                    <div style={{ height: 82 * zoom.s + 12 }} />
                    <div className="pointer-events-auto relative w-[232px] rounded-2xl bg-[#0C2B21]/90 backdrop-blur-md ring-1 ring-earth-300/40 shadow-[0_25px_45px_rgba(0,0,0,0.65)] overflow-hidden"
                      style={{ animation: 'tripPop 0.38s cubic-bezier(0.22,1.2,0.36,1) both' }}>
                      {focusedDest.mainImageUrl && (
                        <img src={focusedDest.mainImageUrl} alt="" className="w-full h-[76px] object-cover" />
                      )}
                      <button type="button" aria-label="Close" onClick={() => setFocusPlace(null)} onPointerDown={(e) => e.stopPropagation()}
                        className="absolute right-2 top-2 w-6 h-6 flex items-center justify-center rounded-full bg-[#0C2B21]/70 text-white/85 hover:bg-earth-500 hover:text-[#0C2B21] transition">
                        <XClose size={12} />
                      </button>
                      <div className="p-3">
                        <p className="font-display uppercase tracking-[0.2em] text-earth-300 text-[9px]">
                          {focusIdx >= 0 ? 'Stop ' + (focusIdx + 1) + ' of ' + selected.length : 'Destination'}
                        </p>
                        <h5 className="font-display text-[17px] leading-tight font-semibold mt-0.5">{focusedDest.name}</h5>
                        <div className="mt-1.5 space-y-1 text-[12px] text-white/85">
                          {focusedDest.openingHours && (
                            <p className="flex items-center gap-1.5"><Clock size={11} className="text-earth-300" /> {focusedDest.openingHours}</p>
                          )}
                          {focusedDest.estimatedVisitMinutes ? (
                            <p className="flex items-center gap-1.5"><Sparkles size={11} className="text-earth-300" /> Suggested visit {fmtMins(focusedDest.estimatedVisitMinutes)}</p>
                          ) : null}
                          <p className="flex items-center gap-1.5"><MapPin size={11} className="text-earth-300" /> {focusedDest.region || 'Sri Lanka'}</p>
                        </div>
                        {focusLeg && (
                          <p className="mt-2 pt-2 border-t border-white/15 text-[12px] text-earth-200 flex items-center gap-1.5">
                            <Navigation size={11} /> Next: {ptName(focusLeg.to)} · ~{Math.round(focusLeg.km)} km · ~{fmtMins(focusLeg.mins)}
                          </p>
                        )}
                      </div>
                      <span className="absolute left-1/2 -translate-x-1/2 -bottom-[5px] w-[10px] h-[10px] rotate-45 bg-[#0C2B21]/90 ring-1 ring-earth-300/40" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="absolute right-3 top-3 z-30 flex flex-col gap-2">
            <button type="button" aria-label="Zoom in" className={ctlBtn} onClick={() => setScale(zoom.s + 0.5)} onPointerDown={(e) => e.stopPropagation()}><Plus size={18} /></button>
            <button type="button" aria-label="Zoom out" className={ctlBtn} onClick={() => setScale(zoom.s - 0.5)} onPointerDown={(e) => e.stopPropagation()}><Minus size={18} /></button>
            <button type="button" aria-label="Reset zoom" className={ctlBtn} onClick={() => setScale(1)} onPointerDown={(e) => e.stopPropagation()}><Expand size={16} /></button>
          </div>

          <span className="absolute left-3 bottom-3 z-30 text-[11px] text-white/75 bg-[#0C2B21]/65 backdrop-blur ring-1 ring-white/15 rounded-full px-3 py-1.5 pointer-events-none">
            {zoom.s > 1 ? 'Drag to move · double-click to reset' : 'Click a place — its details pop up · + to zoom'}
          </span>
          {zoom.s > 1 && (
            <span className="absolute right-3 bottom-3 z-30 text-[11px] font-display text-earth-200 bg-[#0C2B21]/65 backdrop-blur ring-1 ring-white/15 rounded-full px-3 py-1.5 pointer-events-none">
              {zoom.s.toFixed(1)}×
            </span>
          )}
        </div>
        )}
        {!glFailed && (
          <div className="relative m-4 mt-3 h-[480px] sm:h-[720px] lg:h-[840px] rounded-[1.4rem] overflow-hidden ring-1 ring-white/10" style={{ background: 'radial-gradient(120% 120% at 50% 30%, #14334d 0%, #0a2233 55%, #051523 100%)' }}>
            <DioramaMap
              points={routePts.map((p) => ({ id: p.id, name: ptName(p), lat: p.lat, lng: p.lng, isStart: p.id === '__start', label: p.id === '__start' ? 'S' : String(selPts.findIndex((s) => s.id === p.id) + 1) }))}
              dots={(destinations || []).filter((d) => !selected.some((s) => s.id === d.id)).map((d) => { const c = getCoords(d); return c ? { id: d.id, name: d.name, lat: c.lat, lng: c.lng } : null; }).filter(Boolean)}
              focusId={focusPlace}
              onPick={(id) => { const d = destById.get(id); if (d) { setFocusPlace(d.id); openDroneSoon(d); } }}
              droneOpen={!!droneDest}
              onError={() => setGlFailed(true)}
            />
            
            {!droneDest && focusedDest && (
              <button type="button" onClick={() => openDrone(focusedDest)} className="absolute left-1/2 bottom-14 -translate-x-1/2 z-20 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-earth-300 to-earth-500 text-[#123B2C] font-display uppercase tracking-wider text-[12px] font-semibold px-5 py-2.5 shadow-[0_10px_30px_rgba(212,175,55,0.45)] ring-1 ring-earth-200/70 hover:scale-105 transition">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                Watch {focusedDest.name} drone shot
              </button>
            )}
            {droneDest && (
              <div className="absolute inset-0 z-20" style={{ animation: 'droneFade 0.6s ease both' }}>
                <style>{'@keyframes droneFade{from{opacity:0}to{opacity:1}}@keyframes droneKen{from{transform:scale(1)}to{transform:scale(1.14) rotate(1.2deg)}}'}</style>
                {droneVidOk ? (
                  <video key={droneDest.id} src={'/videos/drone-' + (droneDest.slug || droneDest.name || '').toLowerCase().replace(/\s+/g, '-') + '.mp4'} autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover" onError={() => setDroneVidOk(false)} />
                ) : droneDest.mainImageUrl ? (
                  <img src={droneDest.mainImageUrl} alt={droneDest.name} draggable={false} className="absolute inset-0 w-full h-full object-cover" style={{ animation: 'droneKen 14s ease-in-out infinite alternate' }} />
                ) : (
                  <div className="absolute inset-0 bg-[#0C2B21] flex items-center justify-center p-6">
                    <p className="text-center text-sm leading-6 text-white/85">Drone video could not load.<br />Place: {droneDest.name}<br />Slug: {droneDest.slug || '(none)'}<br />Photo: {droneDest.mainImageUrl ? 'yes' : 'NO'}</p>
                  </div>
                )}
                <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/55 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent pointer-events-none" />
                <div className="absolute left-4 top-4 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0C2B21]/75 backdrop-blur ring-1 ring-earth-300/40 px-3 py-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                    <span className="text-[11px] font-display uppercase tracking-[0.2em] text-earth-100">Drone view</span>
                  </span>
                  <span className="text-sm font-display uppercase tracking-[0.25em] text-white drop-shadow">{droneDest.name}</span>
                </div>
                <button type="button" title="Back to the 3D island" onClick={closeDrone} className="absolute right-4 top-4 rounded-full bg-[#0C2B21]/75 backdrop-blur ring-1 ring-white/25 text-white px-3.5 py-2 text-[11px] font-display uppercase tracking-wider hover:bg-[#0C2B21]">Back to map</button>
                <span className="absolute left-1/2 bottom-4 -translate-x-1/2 text-[11px] text-white/85 bg-[#0C2B21]/60 backdrop-blur ring-1 ring-white/15 rounded-full px-3 py-1.5 pointer-events-none whitespace-nowrap">You flew into {droneDest.name} — back to the map any time</span>
              </div>
            )}
            <span className="absolute left-3 bottom-3 z-10 hidden sm:block text-[11px] text-white/75 bg-[#0C2B21]/65 backdrop-blur ring-1 ring-white/15 rounded-full px-3 py-1.5 pointer-events-none">Drag to orbit · scroll to zoom · zoom right into a place for its drone shot</span>
          </div>
        )}
      </section>
    </>
  );
}
