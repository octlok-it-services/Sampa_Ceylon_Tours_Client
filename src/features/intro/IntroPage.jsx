import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './IntroPage.css';

const SCENES = [
  {
    image: '/intro/sigiriya.jpg',
    title: 'Sigiriya',
    subtitle: 'The Lion Rock Fortress',
    effect: 'zoom-in',
  },
  {
    image: '/intro/dalada-maligawa.jpg',
    title: 'Kandy',
    subtitle: 'Temple of the Sacred Tooth Relic',
    effect: 'zoom-out',
  },
  {
    image: '/intro/ambuluwawa.jpg',
    title: 'Ambuluwawa',
    subtitle: 'The Spiral Tower',
    effect: 'zoom-in',
  },
  {
    image: '/intro/kandy-lake.jpg',
    title: 'Kandy Lake',
    subtitle: 'Heart of the Hill Capital',
    effect: 'zoom-out',
  },
  {
    image: '/intro/knuckles.jpg',
    title: 'Knuckles Range',
    subtitle: 'Misty Mountain Trails',
    effect: 'zoom-in',
  },
];

const SCENE_DURATION = 4800;

export default function IntroPage() {
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const [phase, setPhase] = useState('playing');
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    SCENES.forEach((s) => {
      const img = new Image();
      img.src = s.image;
    });
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;

    if (activeIndex >= SCENES.length - 1) {
      const t = setTimeout(() => setPhase('final'), SCENE_DURATION - 1200);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setActiveIndex((i) => i + 1), SCENE_DURATION);
    return () => clearTimeout(t);
  }, [activeIndex, phase]);

  const handleEnter = () => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => navigate('/'), 1000);
  };

  return (
    <div className={`intro-page ${exiting ? 'is-exiting' : ''}`}>
      <div className="intro-scenes">
        {SCENES.map((s, i) => {
          const isPlaying = phase === 'playing' && i === activeIndex;
          const isFinal = phase === 'final' && i === SCENES.length - 1;
          return (
            <div
              key={i}
              className={`intro-scene ${isPlaying || isFinal ? 'is-active' : ''}`}
            >
              <div
                className={`intro-bg ${s.effect}`}
                style={{
                  backgroundImage: `url(${s.image}), linear-gradient(135deg, #0a1410 0%, #1a2e1f 50%, #0a1410 100%)`,
                }}
              />
            </div>
          );
        })}
      </div>

      <div className="intro-vignette" />
      <div className="intro-grain" />
      <div className="intro-bar intro-bar-top" />
      <div className="intro-bar intro-bar-bottom" />

      {phase === 'playing' && (
        <>
          <div className="intro-caption" key={activeIndex}>
            <h2>{SCENES[activeIndex].title}</h2>
            <p>{SCENES[activeIndex].subtitle}</p>
          </div>

          <div className="intro-dots">
            {SCENES.map((_, i) => (
              <span
                key={i}
                className={`intro-dot ${i === activeIndex ? 'active' : ''}`}
              />
            ))}
          </div>

          <button className="intro-skip" onClick={handleEnter}>
            Skip Intro ›
          </button>
        </>
      )}

      {phase === 'final' && (
        <div className="intro-final">
          <div className="intro-final-inner">
            <span className="intro-eyebrow">Sri Lanka · Private Tour Guide</span>
            <h1>
              Discover Sri Lanka <em>Your Way</em>
            </h1>
            <p>
              Personalized journeys through Sigiriya, Kandy, Ambuluwawa and
              beyond — crafted just for you.
            </p>
            <button className="intro-enter" onClick={handleEnter}>
              Enter Website
            </button>
          </div>
        </div>
      )}
    </div>
  );
}