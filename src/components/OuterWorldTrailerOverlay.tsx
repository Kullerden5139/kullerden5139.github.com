import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, SkipForward, Volume2, VolumeX } from 'lucide-react';
import gateScene from '../assets/images/outer_trailer_gate_1797290684299.jpg';
import ashlandScene from '../assets/images/outer_trailer_ashland_1797290683984.jpg';
import campScene from '../assets/images/outer_trailer_camp_1797290685085.jpg';
import shuttleScene from '../assets/images/outer_trailer_shuttle_1797290685940.jpg';
import { tx, useAppLang } from '../game/i18n';
import type { PlayerGender } from '../game/types';

interface OuterWorldTrailerOverlayProps {
  playerName?: string;
  playerGender?: PlayerGender;
  initialMuted?: boolean;
  isPreview?: boolean;
  onFinish: () => void;
}

interface TrailerScene {
  id: string;
  image: string;
  alt: string;
  kicker: string;
  title: string;
  subtitle: string;
  kenBurnsFrom: string;
  kenBurnsTo: string;
}

const SCENE_DURATION_MS = 5200;
const OUTER_TRAILER_SCORE_MP3 = './assets/aistudio/outer_trailer_score.mp3';

export const OuterWorldTrailerOverlay: React.FC<OuterWorldTrailerOverlayProps> = ({
  playerName = 'Denek 5139',
  playerGender = 'male',
  initialMuted = false,
  isPreview = false,
  onFinish,
}) => {
  const [lang] = useAppLang();
  const safeName = (playerName || (lang === 'en' ? 'Subject 5139' : 'Denek 5139')).trim();
  const honorific = playerGender === 'female' ? (lang === 'en' ? 'Ms. ' : 'Bayan ') : '';

  const scenes: TrailerScene[] = useMemo(
    () => [
      {
        id: 'gate',
        image: gateScene,
        alt: tx(
          '3 milyar yıllık sığınak kapılarının küllerle kaplı dış dünyaya açılışı',
          '3-billion-year bunker gates opening onto the ash-covered outer world',
          lang
        ),
        kicker: tx('Bölüm 2 · Sığınak Mührü Kırıldı', 'Chapter 2 · Bunker Seal Broken', lang),
        title: tx('Küllerden Dış Dünyaya Adım', 'Step Out From the Ashes', lang),
        subtitle: tx(
          `3 milyar yıllık uykunun ardından dev çelik kapılar aralanıyor, ${honorific}${safeName}.`,
          `After 3 billion years of slumber, the giant steel doors part, ${honorific}${safeName}.`,
          lang
        ),
        kenBurnsFrom: 'scale(1.02) translate3d(0%, 0%, 0)',
        kenBurnsTo: 'scale(1.13) translate3d(-1.5%, -1.5%, 0)',
      },
      {
        id: 'ashland',
        image: ashlandScene,
        alt: tx(
          'Dev kızıl güneş altında küle dönmüş yeryüzü ve antik harabeler',
          'Ash-covered Earth and ancient ruins under a bloated red sun',
          lang
        ),
        kicker: tx('+3 Milyar Yıl · Yeryüzü', '+3 Billion Years · Surface World', lang),
        title: tx('Güneş Şişti, Şehirler Küle Döndü', 'The Sun Swelled, Cities Turned to Ash', lang),
        subtitle: tx(
          'Hastane artık geçmişte kaldı. Kızıl güneşin son 120 gününde vahşi doğa ve harabeler seni bekliyor.',
          'The hospital is behind you now. Wilderness and ruins await during the red sun’s final 120 days.',
          lang
        ),
        kenBurnsFrom: 'scale(1.12) translate3d(1.5%, 0%, 0)',
        kenBurnsTo: 'scale(1.03) translate3d(-1%, -1%, 0)',
      },
      {
        id: 'camp',
        image: campScene,
        alt: tx(
          'Nehir kıyısında kamp ateşi ve ahşap hayatta kalma barınağı',
          'Riverside campfire and wooden survival shelter',
          lang
        ),
        kicker: tx('Hayatta Kal · İnşa Et · Keşfet', 'Survive · Build · Explore', lang),
        title: tx('Ateş Yak, Barınağını Kur', 'Light a Fire, Build Your Shelter', lang),
        subtitle: tx(
          'Nehirlerde balık tut, evini kur, araçları onar ve karanlık bastırmadan önce sığınağını güçlendir.',
          'Fish the rivers, build your home, repair vehicles, and fortify your bunker before night falls.',
          lang
        ),
        kenBurnsFrom: 'scale(1.02) translate3d(-1.5%, 0.5%, 0)',
        kenBurnsTo: 'scale(1.12) translate3d(1.5%, -1%, 0)',
      },
      {
        id: 'shuttle',
        image: shuttleScene,
        alt: tx(
          'Yıldızlı gökyüzü altında küllerden yükselen uzay mekiği',
          'Space shuttle rising from the ashes beneath a starry sky',
          lang
        ),
        kicker: tx('Son Umut · Yörünge', 'Final Hope · Orbit', lang),
        title: tx('Küllerden Yıldızlara Yüksel', 'Rise From the Ashes to the Stars', lang),
        subtitle: tx(
          'Kayıp kasetleri topla, uzay mekiğini onar ve insanlığın kaderini gökyüzüne taşı.',
          'Collect lost cassettes, repair the space shuttle, and carry humanity’s fate into the cosmos.',
          lang
        ),
        kenBurnsFrom: 'scale(1.1) translate3d(-1%, 1%, 0)',
        kenBurnsTo: 'scale(1.01) translate3d(1.5%, -1%, 0)',
      },
    ],
    [honorific, safeName, lang]
  );

  const [sceneIdx, setSceneIdx] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [muted, setMuted] = useState<boolean>(initialMuted);
  const [exiting, setExiting] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const finishedRef = useRef(false);
  const startedAtRef = useRef<number>(performance.now());
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const completeTrailer = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    const audio = audioElRef.current;
    if (audio) {
      audio.volume = 0.25;
      window.setTimeout(() => {
        audio.pause();
      }, 260);
    }
    window.setTimeout(() => {
      onFinish();
    }, 320);
  };

  // Cinematic 1st-trailer orchestral soundtrack synced to mute state & autoplay unlock
  useEffect(() => {
    const audio = audioElRef.current;
    if (!audio) return;

    audio.volume = 0.85;
    audio.muted = mutedRef.current;

    const tryStartAudio = () => {
      if (finishedRef.current || mutedRef.current) return;
      audio.muted = false;
      if (audio.paused) {
        void audio.play().catch(() => {});
      }
    };

    tryStartAudio();
    window.addEventListener('pointerdown', tryStartAudio, { passive: true });
    window.addEventListener('keydown', tryStartAudio, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', tryStartAudio);
      window.removeEventListener('keydown', tryStartAudio);
      audio.pause();
    };
  }, []);

  useEffect(() => {
    const audio = audioElRef.current;
    if (!audio) return;
    audio.muted = muted;
    if (!muted && audio.paused && !finishedRef.current) {
      audio.volume = 0.85;
      void audio.play().catch(() => {});
    }
  }, [muted]);

  // Scene progression timer
  useEffect(() => {
    startedAtRef.current = performance.now();
    let rafId = 0;

    const tick = () => {
      if (finishedRef.current) return;
      const elapsed = performance.now() - startedAtRef.current;
      const totalDuration = scenes.length * SCENE_DURATION_MS;
      const clampedTotal = Math.min(totalDuration, Math.max(0, elapsed));
      const nextScene = Math.min(scenes.length - 1, Math.floor(clampedTotal / SCENE_DURATION_MS));
      setSceneIdx(nextScene);
      setSceneProgress((clampedTotal / totalDuration) * 100);

      if (elapsed >= totalDuration) {
        completeTrailer();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [scenes.length]);

  const jumpToScene = (idx: number) => {
    startedAtRef.current = performance.now() - idx * SCENE_DURATION_MS;
    setSceneIdx(idx);
    setSceneProgress(((idx * SCENE_DURATION_MS) / (scenes.length * SCENE_DURATION_MS)) * 100);
  };

  // Subtle floating ash & embers overlay
  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    let width = (cvs.width = window.innerWidth);
    let height = (cvs.height = window.innerHeight);
    const onResize = () => {
      width = cvs.width = window.innerWidth;
      height = cvs.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const particles = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.1 + (i % 4) * 0.7,
      vx: (Math.random() - 0.35) * 0.45,
      vy: -(0.35 + Math.random() * 0.8),
      ember: i % 3 === 0,
      alpha: 0.25 + Math.random() * 0.55,
    }));

    let rafId = 0;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.ember
          ? `rgba(251, 146, 60, ${p.alpha})`
          : `rgba(226, 232, 240, ${p.alpha * 0.5})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const currentScene = scenes[sceneIdx] ?? scenes[0];

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#040608] text-white transition-opacity duration-300 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <audio
        ref={audioElRef}
        src={OUTER_TRAILER_SCORE_MP3}
        loop
        playsInline
        preload="auto"
        muted={muted}
      />

      {/* Dedicated Top Control Bar (never overlaps images or text) */}
      <div className="relative z-20 flex w-full shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#040608] px-3 pb-2.5 pt-[max(calc(env(safe-area-inset-top,0px)+10px),40px)] sm:px-5 sm:pb-3 sm:pt-3">
        <button
          type="button"
          onClick={() => {
            const next = !muted;
            setMuted(next);
            const audio = audioElRef.current;
            if (audio) {
              audio.muted = next;
              if (!next) {
                audio.volume = 0.85;
                void audio.play().catch(() => {});
              }
            }
          }}
          className="flex h-9 items-center gap-1.5 rounded-lg border border-white/25 bg-black/80 px-2.5 text-xs font-semibold text-white transition-colors hover:border-[#f97316] hover:bg-black sm:h-10 sm:px-3 sm:text-sm"
        >
          {muted ? (
            <>
              <VolumeX className="h-4 w-4 text-[#fbbf24]" />
              <span>{tx('Sesi Aç', 'Unmute', lang)}</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 text-[#4ade80]" />
              <span>{tx('Ses Açık', 'Sound On', lang)}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={completeTrailer}
          className="flex h-9 items-center gap-1.5 rounded-lg border border-[#f97316]/75 bg-[#1a0b04] px-3 text-xs font-bold text-[#fed7aa] transition-all hover:border-[#fb923c] hover:bg-[#2a1207] hover:text-white sm:h-10 sm:px-4 sm:text-sm"
        >
          <span>
            {isPreview
              ? tx('Fragmanı Kapat', 'Close Trailer', lang)
              : tx('Dış Dünyaya Geç', 'Enter Outer World', lang)}
          </span>
          <SkipForward className="h-4 w-4 text-[#fb923c]" />
        </button>
      </div>

      {/* Reserved Media Stage */}
      <div className="relative min-h-0 w-full flex-1 overflow-hidden">
        {/* Crossfading Ken-Burns Scene Backdrop */}
        {scenes.map((scene, idx) => {
          const active = idx === sceneIdx;
          const isBroken = brokenImages[scene.id];
          return (
            <div
              key={scene.id}
              className={`absolute inset-0 transition-opacity duration-1000 ${
                active ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              {isBroken ? (
                <div className="h-full w-full bg-gradient-to-br from-[#1f0c06] via-[#090d11] to-[#081b1e]" />
              ) : (
                <img
                  src={scene.image}
                  alt={scene.alt}
                  referrerPolicy="no-referrer"
                  onError={() => setBrokenImages((prev) => ({ ...prev, [scene.id]: true }))}
                  className="h-full w-full object-cover transition-transform ease-linear"
                  style={{
                    transitionDuration: `${SCENE_DURATION_MS}ms`,
                    transform: active ? scene.kenBurnsTo : scene.kenBurnsFrom,
                  }}
                />
              )}
            </div>
          );
        })}

        {/* Measured Atmospheric Scrim */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/92 via-black/40 to-black/30" />

        {/* Drifting Embers & Ash */}
        <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-10" />

        {/* Bottom Cinematic Storytelling Overlay */}
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 mx-auto flex max-w-2xl flex-col items-center px-5 text-center sm:bottom-9">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.22em] text-[#fbbf24] uppercase sm:text-xs">
            <Flame className="h-3.5 w-3.5 text-[#f97316]" />
            <span>{currentScene.kicker}</span>
          </div>

          <h2 className="font-display mt-2 max-w-xl text-2xl font-black tracking-wide text-[#fffbeb] drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-4xl">
            {currentScene.title}
          </h2>

          <p className="mt-2.5 max-w-lg text-xs leading-relaxed text-[#e2e8f0] drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)] sm:text-base">
            {currentScene.subtitle}
          </p>

          {/* Scene Indicator Stepper */}
          <div className="pointer-events-auto mt-5 flex items-center gap-2">
            {scenes.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`${tx('Sahne', 'Scene', lang)} ${idx + 1}`}
                onClick={() => jumpToScene(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === sceneIdx
                    ? 'w-8 bg-[#f97316]'
                    : idx < sceneIdx
                    ? 'w-3 bg-[#fbbf24]/70'
                    : 'w-3 bg-white/30 hover:bg-white/55'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Subtle Bottom Progress Bar */}
      <div className="pointer-events-none relative z-20 h-1.5 w-full shrink-0 bg-white/15">
        <div
          className="h-full bg-gradient-to-r from-[#f59e0b] via-[#ea580c] to-[#ef4444] transition-[width] duration-150"
          style={{ width: `${sceneProgress}%` }}
        />
      </div>
    </div>
  );
};
