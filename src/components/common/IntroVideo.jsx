import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../config/api.js';

const STORAGE_KEY = 'sltg.intro_seen_v1';

function hasSeenIntro() {
  try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch { return false; }
}

export function IntroVideo() {
  const [hasSeen, setHasSeen] = useState(hasSeenIntro);
  const [showOverlay, setShowOverlay] = useState(!hasSeenIntro());
  const [videoUrl, setVideoUrl] = useState('');
  const [brandName, setBrandName] = useState('Sampa Ceylon Tours');
  const [brandSubtitle, setBrandSubtitle] = useState('Sri Lanka Tour Guide');
  const [logoUrl, setLogoUrl] = useState('');
  const [buttonText, setButtonText] = useState('Enter Site');
  const [skipAfter, setSkipAfter] = useState(4);
  const [canSkip, setCanSkip] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [fading, setFading] = useState(false);
  const [progress, setProgress] = useState(0);
  const videoRef = useRef(null);

  const settingsQ = useQuery({
    queryKey: ['settings', 'public'],
    queryFn: async () => (await api.get('/public/settings')).data.data,
  });

  useEffect(() => {
    if (hasSeen) return;
    if (!settingsQ.data) return;
    const s = settingsQ.data;
    const enabled = s.intro_video_enabled === 'true';
    const isMobile = window.matchMedia('(max-width: 767px)').matches || window.innerHeight > window.innerWidth;
    const url = isMobile
      ? (s.intro_video_mobile_url || s.intro_video_url)
      : s.intro_video_url;
    if (!enabled || !url) {
      setShowOverlay(false);
      return;
    }
    setVideoUrl(url);
    setBrandName(s.intro_brand_name || 'Sampa Ceylon Tours');
    setBrandSubtitle(s.intro_brand_subtitle || 'Sri Lanka Tour Guide');
    setLogoUrl(s.site_logo_url || '');
    setButtonText(s.intro_video_button || 'Enter Site');
    setSkipAfter(Math.max(2, parseInt(s.intro_video_skip_after || '4', 10) || 4));
    document.body.style.overflow = 'hidden';
  }, [hasSeen, settingsQ.data]);

  useEffect(() => {
    if (!showOverlay || !videoUrl) return;
    const t = setTimeout(() => setCanSkip(true), skipAfter * 1000);
    return () => clearTimeout(t);
  }, [showOverlay, videoUrl, skipAfter]);

  // Track progress for subtle bottom bar
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    function onTime() {
      if (v.duration > 0) setProgress((v.currentTime / v.duration) * 100);
    }
    v.addEventListener('timeupdate', onTime);
    return () => v.removeEventListener('timeupdate', onTime);
  }, [videoUrl]);

  function dismiss() {
    setFading(true);
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch { /* ignore */ }
    setHasSeen(true);
    setTimeout(() => {
      setShowOverlay(false);
      document.body.style.overflow = '';
    }, 600);
  }

  if (!showOverlay) return null;

  if (!videoUrl && !videoError) {
    return <div className="fixed inset-0 z-[100] bg-black" />;
  }

  return (
    <div
      className={
        'fixed inset-0 z-[100] bg-black transition-opacity duration-500 ' +
        (fading ? 'opacity-0 pointer-events-none' : 'opacity-100')
      }
    >
      {!videoError ? (
        <video
          ref={videoRef}
          src={videoUrl}
          autoPlay
          muted
          playsInline
          controls={false}
          preload="auto"
          onEnded={dismiss}
          onError={() => setVideoError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-white p-8">
          <div className="text-center">
            <p className="text-lg mb-6">Video could not be loaded.</p>
            <button
              onClick={dismiss}
              className="px-6 py-3 rounded-full bg-white/10 backdrop-blur border border-white/30 hover:bg-white/20 transition text-sm font-medium"
            >
              {buttonText} →
            </button>
          </div>
        </div>
      )}

      {/* Cinematic vignette — subtle dark edges */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70" />

      {/* Brand — top-left */}
      <div className="absolute top-6 left-6 sm:top-10 sm:left-10 animate-[fadeIn_1.2s_ease-out_0.3s_both]">
        {logoUrl && (
          <img
            src={logoUrl}
            alt=""
            className="h-10 sm:h-12 mb-3 object-contain"
            onError={() => setLogoUrl('')}
          />
        )}
        <div className="text-white">
          <div className="font-display font-semibold text-2xl sm:text-3xl tracking-tight leading-none mb-1.5 drop-shadow-lg">
            {brandName}
          </div>
          {brandSubtitle && (
            <div className="text-[10px] sm:text-xs uppercase tracking-[0.25em] text-white/70">
              {brandSubtitle}
            </div>
          )}
        </div>
      </div>

      {/* Enter Site — bottom-right */}
      {canSkip && !fading && (
        <button
          onClick={dismiss}
          className="absolute bottom-8 right-6 sm:bottom-12 sm:right-12 group inline-flex items-center gap-3 px-7 py-3.5 rounded-full bg-white/10 backdrop-blur-md border border-white/25 text-white hover:bg-white/20 hover:border-white/40 transition-all animate-[fadeIn_0.8s_ease-out_both]"
        >
          <span className="text-sm sm:text-base font-medium tracking-wide">
            {buttonText}
          </span>
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/15 group-hover:bg-white/25 group-hover:translate-x-0.5 transition-all">
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
              <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
      )}

      {/* Progress line at the bottom */}
      {!videoError && (
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/10">
          <div
            className="h-full bg-white/60 transition-[width] duration-300 ease-linear"
            style={{ width: progress + '%' }}
          />
        </div>
      )}
    </div>
  );
}
