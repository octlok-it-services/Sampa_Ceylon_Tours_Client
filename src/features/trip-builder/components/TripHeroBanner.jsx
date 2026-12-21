import { useState } from 'react';

// Trip Hero Banner — cinematic floating-island video at the top of the
// Trip Builder ("Customize Your Trip") page. The still poster image sits
// behind the video, so the banner still looks right if the video cannot
// play. Colors are direct hex (this site's palette has no forest-950).
export default function TripHeroBanner() {
  const [videoOk, setVideoOk] = useState(true);
  return (
    <section className="relative overflow-hidden rounded-[1.75rem] shadow-xl mb-6 ring-1 ring-[#0C2B21]/25 h-[320px] sm:h-[380px] lg:h-[430px] bg-[#0C2B21]">
      <img src="/images/sri-lanka-floating-island.jpg" alt="Sri Lanka — a floating island above the clouds" className="absolute inset-0 w-full h-full object-cover" />
      {videoOk && (
        <video className="absolute inset-0 w-full h-full object-cover" autoPlay muted loop playsInline
          poster="/images/sri-lanka-floating-island.jpg" onError={() => setVideoOk(false)}>
          <source src="/images/sri-lanka-floating-island.mp4" type="video/mp4" />
        </video>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#04150F]/92 via-[#04150F]/40 to-transparent sm:from-[#04150F]/85 sm:via-[#04150F]/10" />
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
        <p className="font-display uppercase tracking-[0.22em] sm:tracking-[0.35em] text-earth-300 text-[10px] sm:text-[11px] drop-shadow">Sampa Ceylon Tours · Smart Trip Builder</p>
        <h2 className="font-display text-white text-[26px] leading-[1.15] sm:text-5xl font-semibold mt-2 drop-shadow-lg">Your Journey. Your Way.</h2>
        <p className="text-white/90 text-[13px] sm:text-[15px] mt-2 max-w-xl leading-relaxed drop-shadow">One island, endless stories. Pick your places on the map below — we craft the route, the days and the price around you.</p>
      </div>
    </section>
  );
}
