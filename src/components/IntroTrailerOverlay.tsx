import React, { useEffect, useRef, useState } from 'react';
import { Languages, Play, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { tx, useAppLang } from '../game/i18n';
import corridorImg from '../assets/images/scene_hospital_corridor_1796649776699.jpg';
import elevatorImg from '../assets/images/scene_double_elevator_1796649778514.jpg';
import watchmanImg from '../assets/images/scene_night_watchman_1796649778987.jpg';
import puzzleImg from '../assets/images/scene_hidden_puzzle_1796649779277.jpg';
import room5139Img from '../assets/images/scene_room_5139_1796649779492.jpg';
import outerWorldImg from '../assets/images/scene_kullerden_world_1796649779710.jpg';
import phoenixImg from '../assets/images/kullerden_soaring_phoenix_1796583511238.jpg';

interface IntroTrailerOverlayProps {
  onFinish: () => void;
}

const PORTRAIT_TRAILER = './assets/aistudio/fragman_dikey_yuksek_kalite_0f20a3eb.mp4';
const LANDSCAPE_TRAILER = './assets/aistudio/fragman_yatay_yuksek_kalite_544b4dbe.mp4';
const TRAILER_SCORE_MP3 = './assets/aistudio/trailer_score.mp3';
const TOTAL_TRAILER_DURATION = 45.9;

// Pure 1x1 black PNG poster prevents Android WebView from ever showing its default grey play-button poster
const BLACK_POSTER =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

interface ShowcaseScene {
  id: string;
  start: number;
  end: number;
  kicker: string;
  subKicker: string;
  image: string;
  title: string;
  desc: string;
}

const ENGLISH_SHOWCASE_SCENES: ShowcaseScene[] = [
  {
    id: 'corridors',
    start: 15.0,
    end: 20.5,
    kicker: 'IN-GAME FOOTAGE',
    subKicker: 'SCENE 01 / 06 · FLOORS 01 – 09',
    image: corridorImg,
    title: 'DARK CORRIDORS',
    desc: 'Explore the abandoned Healing Hospital',
  },
  {
    id: 'elevator',
    start: 20.5,
    end: 25.0,
    kicker: 'IN-GAME FOOTAGE',
    subKicker: 'SCENE 02 / 06 · DOUBLE ELEVATOR',
    image: elevatorImg,
    title: '11 SEALED KEYS & ARCHIVES',
    desc: 'Unlock forbidden floors and decipher lost medical logs',
  },
  {
    id: 'watchman',
    start: 25.0,
    end: 29.5,
    kicker: 'IN-GAME FOOTAGE',
    subKicker: 'SCENE 03 / 06 · NIGHT SHIFT',
    image: watchmanImg,
    title: 'HIDE IN LOCKERS',
    desc: 'Stay silent while the night watchman patrols',
  },
  {
    id: 'puzzle',
    start: 31.8,
    end: 34.4,
    kicker: 'IN-GAME FOOTAGE',
    subKicker: 'SCENE 04 / 06 · CODE 5139 CIPHERS',
    image: puzzleImg,
    title: '6 CIPHER PAPERS',
    desc: 'Unite the scattered codes to crack the synthesis console',
  },
  {
    id: 'room5139',
    start: 34.4,
    end: 38.4,
    kicker: 'IN-GAME FOOTAGE',
    subKicker: 'SCENE 05 / 06 · ROOM 5139',
    image: room5139Img,
    title: 'THE ANTIDOTE PROTOCOL',
    desc: 'Breach Vault 5139 before the deep-sleep lockdown seals',
  },
  {
    id: 'outer',
    start: 38.4,
    end: 42.2,
    kicker: 'IN-GAME FOOTAGE',
    subKicker: 'SCENE 06 / 06 · +3 BILLION YEARS',
    image: outerWorldImg,
    title: 'WORLD OF ASHES',
    desc: 'Step through the time portal into the scorched outer world',
  },
];

interface FloorCardBeat {
  floor: number;
  floorStr: string;
  wing: string;
  sub: string;
  levelNote: string;
}

const ENGLISH_FLOOR_BEATS: FloorCardBeat[] = [
  { floor: 11, floorStr: 'FLOOR 11', wing: 'BIO-ARCHIVE & ROOF', sub: 'Restricted Chief Physician Wing', levelNote: 'Level 11 · Highest Clearance' },
  { floor: 9, floorStr: 'FLOOR 09', wing: 'QUARANTINE LABS', sub: 'Cryo-Serum Synthesis Vault', levelNote: 'Level 9 · Biohazard Zone' },
  { floor: 5, floorStr: 'FLOOR 05', wing: 'PSYCHIATRY WARD', sub: '02:00 AM & The Mind Clinic', levelNote: 'Level 5 · Upper-Mid' },
  { floor: 2, floorStr: 'FLOOR 02', wing: 'NIGHT ER & MORGUE', sub: 'Time Bunker Access Below', levelNote: 'Level 2 · Deep Lockdown' },
];

export const IntroTrailerOverlay: React.FC<IntroTrailerOverlayProps> = ({ onFinish }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const enAudioRef = useRef<HTMLAudioElement>(null);
  const emberCanvasRef = useRef<HTMLCanvasElement>(null);
  const savedTimeRef = useRef<number>(0);
  const finishedRef = useRef<boolean>(false);

  const [lang, setLang] = useAppLang();
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const isMutedRef = useRef<boolean>(true);
  const [isFrameVisible, setIsFrameVisible] = useState<boolean>(false);
  const [needsTapToPlay, setNeedsTapToPlay] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [exiting, setExiting] = useState<boolean>(false);

  const isEnglish = lang === 'en';
  const videoSrc = isPortrait ? PORTRAIT_TRAILER : LANDSCAPE_TRAILER;

  const completeTrailer = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onFinish();
    }, 320);
  };

  // Track viewport orientation so vertical/horizontal Turkish trailer stays matched
  useEffect(() => {
    const syncOrientation = () => {
      const nextPortrait = window.innerHeight > window.innerWidth;
      setIsPortrait((prev) => {
        if (prev !== nextPortrait && videoRef.current) {
          savedTimeRef.current = videoRef.current.currentTime || savedTimeRef.current;
          setIsFrameVisible(false);
        }
        return nextPortrait;
      });
    };

    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
    };
  }, []);

  // Subtle floating embers canvas for English cinematic trailer sequence
  useEffect(() => {
    if (!isEnglish) return;
    const cvs = emberCanvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    let w = (cvs.width = window.innerWidth);
    let h = (cvs.height = window.innerHeight);
    const onResize = () => {
      w = cvs.width = window.innerWidth;
      h = cvs.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const pts = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.9 + (i % 4) * 0.6,
      vy: -(0.25 + Math.random() * 0.65),
      vx: (Math.random() - 0.5) * 0.35,
      a: 0.25 + Math.random() * 0.6,
      red: i % 3 === 0,
    }));

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.red ? `rgba(239,68,68,${p.a})` : `rgba(251,191,36,${p.a})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [isEnglish]);

  // Playback controller for Turkish native MP4 video
  useEffect(() => {
    if (isEnglish) return;
    const v = videoRef.current;
    if (!v) return;

    let cancelled = false;
    setIsFrameVisible(false);

    const startPlayback = async () => {
      if (savedTimeRef.current > 0 && savedTimeRef.current < TOTAL_TRAILER_DURATION - 0.5) {
        try {
          v.currentTime = savedTimeRef.current;
        } catch {
          // wait for metadata
        }
      }
      v.muted = isMutedRef.current;
      try {
        await v.play();
        if (!cancelled) setNeedsTapToPlay(false);
      } catch {
        if (cancelled) return;
        v.muted = true;
        isMutedRef.current = true;
        setIsMuted(true);
        try {
          await v.play();
          if (!cancelled) setNeedsTapToPlay(false);
        } catch {
          if (!cancelled) setNeedsTapToPlay(true);
        }
      }
    };

    void startPlayback();
    return () => {
      cancelled = true;
    };
  }, [videoSrc, isEnglish]);

  // Playback & timeline clock for 100% English trailer sequence + extracted soundtrack
  useEffect(() => {
    if (!isEnglish) return;
    const audio = enAudioRef.current;
    setNeedsTapToPlay(false);
    setIsFrameVisible(true);

    const startOffset = Math.min(TOTAL_TRAILER_DURATION - 0.5, Math.max(0, savedTimeRef.current));
    let startWall = performance.now() - startOffset * 1000;

    if (audio) {
      audio.muted = isMutedRef.current;
      try {
        audio.currentTime = startOffset;
      } catch {
        // ignore seek before ready
      }
      void audio.play().catch(() => {
        // Audio stays synced once user taps unmute; visual timeline still runs smoothly
      });
    }

    let rafId = 0;
    const tick = () => {
      if (finishedRef.current) return;
      let t = (performance.now() - startWall) / 1000;
      if (audio && !audio.paused && audio.currentTime > 0.05) {
        t = audio.currentTime;
        startWall = performance.now() - t * 1000;
      }
      const clamped = Math.min(TOTAL_TRAILER_DURATION, Math.max(0, t));
      savedTimeRef.current = clamped;
      setCurrentTime(clamped);
      setProgress(Math.min(100, Math.max(0, (clamped / TOTAL_TRAILER_DURATION) * 100)));
      if (clamped >= TOTAL_TRAILER_DURATION) {
        completeTrailer();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (audio) {
        audio.pause();
      }
    };
  }, [isEnglish]);

  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    if (savedTimeRef.current > 0 && savedTimeRef.current < (v.duration || Infinity)) {
      v.currentTime = savedTimeRef.current;
    }
  };

  const handlePlaying = () => {
    setNeedsTapToPlay(false);
    setIsFrameVisible(true);
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);

    if (isEnglish) {
      const a = enAudioRef.current;
      if (a) {
        a.muted = nextMuted;
        if (!nextMuted) {
          try {
            if (Math.abs(a.currentTime - savedTimeRef.current) > 0.6) {
              a.currentTime = savedTimeRef.current;
            }
          } catch {
            // ignore
          }
          void a.play().catch(() => {});
        }
      }
      return;
    }

    const v = videoRef.current;
    if (!v) return;
    v.muted = nextMuted;
    if (v.paused) {
      v.play()
        .then(() => {
          setNeedsTapToPlay(false);
          setIsFrameVisible(true);
        })
        .catch(() => {});
    }
  };

  const handleManualPlay = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = false;
    isMutedRef.current = false;
    setIsMuted(false);
    v.play()
      .then(() => {
        setNeedsTapToPlay(false);
        setIsFrameVisible(true);
      })
      .catch(() => {
        v.muted = true;
        isMutedRef.current = true;
        setIsMuted(true);
        v.play()
          .then(() => {
            setNeedsTapToPlay(false);
            setIsFrameVisible(true);
          })
          .catch(() => {});
      });
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    if (!isFrameVisible && v.currentTime > 0.02) {
      setIsFrameVisible(true);
    }
    setCurrentTime(v.currentTime);
    setProgress(Math.min(100, Math.max(0, (v.currentTime / v.duration) * 100)));
    savedTimeRef.current = v.currentTime;
  };

  const handleLanguageSwitch = () => {
    const nextLang = isEnglish ? 'tr' : 'en';
    if (isEnglish && enAudioRef.current) {
      enAudioRef.current.pause();
    } else if (!isEnglish && videoRef.current) {
      savedTimeRef.current = videoRef.current.currentTime || savedTimeRef.current;
      videoRef.current.pause();
    }
    setLang(nextLang);
  };

  // Compute English cinematic visual stage based on currentTime (0 .. 45.9s)
  const renderEnglishTrailerStage = () => {
    const t = currentTime;

    // 1) Cryo-coma counter card (0 .. 6.8s)
    if (t < 6.8) {
      const countRatio = Math.min(1, t / 3.4);
      const rawYear = Math.round(2550201416 + (3000000000 - 2550201416) * countRatio);
      const formattedYear = rawYear.toLocaleString('en-US');
      const showAfter = t >= 3.2;

      return (
        <div className="relative flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_45%,rgba(120,30,15,0.22),#040608_70%)] px-6 text-center">
          <div className="font-mono text-[11px] font-semibold tracking-[0.42em] text-[#5eead4] uppercase sm:text-sm">
            CRYO-COMA CAPSULE #5139
          </div>
          <div className="mt-6 font-mono text-4xl font-black tracking-wider text-[#fcd34d] drop-shadow-[0_0_24px_rgba(245,158,11,0.55)] sm:text-6xl md:text-7xl">
            {formattedYear}
          </div>
          <div
            className={`mt-4 text-xl font-black tracking-[0.22em] text-white uppercase transition-all duration-700 sm:text-3xl ${
              showAfter ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
            }`}
          >
            YEARS LATER...
          </div>
          <p
            className={`mt-5 max-w-md text-xs leading-relaxed text-[#cbd5e1] transition-opacity duration-700 sm:text-base ${
              showAfter ? 'opacity-100' : 'opacity-0'
            }`}
          >
            Healing Hospital was buried beneath the earth.
            <br />
            Ages passed. Cities vanished.
          </p>
        </div>
      );
    }

    // 2) 11-Floor Descent Card (6.8 .. 15.0s)
    if (t < 15.0) {
      const beatIdx = Math.min(
        ENGLISH_FLOOR_BEATS.length - 1,
        Math.floor(((t - 6.8) / (15.0 - 6.8)) * ENGLISH_FLOOR_BEATS.length)
      );
      const floorBeat = ENGLISH_FLOOR_BEATS[beatIdx];

      return (
        <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_48%,rgba(127,29,29,0.28),#050609_74%)] px-6 text-center">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(248,113,113,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(248,113,113,0.25) 1px, transparent 1px)',
              backgroundSize: '42px 42px',
            }}
          />
          <div className="relative z-10 rounded border border-white/15 bg-black/75 px-4 py-1.5 font-mono text-[11px] font-semibold tracking-[0.28em] text-[#e2e8f0] uppercase sm:text-xs">
            HEALING HOSPITAL · 11 FLOORS
          </div>

          <div className="relative z-10 mt-2 select-none text-[135px] font-black leading-none text-[#dc2626]/35 sm:text-[190px]">
            {floorBeat.floor}
          </div>

          <div className="relative z-10 -mt-6 flex flex-col items-center">
            <div className="font-mono text-xs font-bold tracking-[0.35em] text-[#fb7185] uppercase sm:text-sm">
              {floorBeat.floorStr}
            </div>
            <h2 className="mt-1.5 text-2xl font-black tracking-wide text-[#fff1f2] uppercase drop-shadow-[0_0_18px_rgba(244,63,94,0.45)] sm:text-4xl">
              {floorBeat.wing}
            </h2>
            <p className="mt-2 text-xs text-[#cbd5e1] sm:text-base">{floorBeat.sub}</p>

            {/* 11-floor indicator bars */}
            <div className="mt-5 flex items-center gap-1.5">
              {Array.from({ length: 11 }, (_, idx) => {
                const active = idx < floorBeat.floor;
                return (
                  <span
                    key={idx}
                    className={`h-1.5 w-3.5 rounded-[1px] transition-colors ${
                      active ? 'bg-[#fb7185]' : 'bg-white/20'
                    }`}
                  />
                );
              })}
            </div>
            <div className="mt-2 font-mono text-[11px] text-[#94a3b8]">{floorBeat.levelNote}</div>
          </div>
        </div>
      );
    }

    // 3) Code Red 02:00:00 Alarm Card (29.5 .. 31.8s)
    if (t >= 29.5 && t < 31.8) {
      const atTwo = t >= 30.25;
      return (
        <div className="relative flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_50%,rgba(185,28,28,0.34),#050507_72%)] px-6 text-center">
          <div className="font-mono text-[11px] font-semibold tracking-[0.35em] text-[#cbd5e1] uppercase sm:text-xs">
            HEALING HOSPITAL · NIGHT WATCH
          </div>
          <div
            className={`mt-6 font-mono text-5xl font-black tracking-wider transition-colors sm:text-7xl ${
              atTwo
                ? 'text-[#fb7185] drop-shadow-[0_0_28px_rgba(244,63,94,0.75)]'
                : 'text-[#fef3c7] drop-shadow-[0_0_20px_rgba(251,191,36,0.5)]'
            }`}
          >
            {atTwo ? '02:00:00' : '01:59:51'}
          </div>
          <div
            className={`mt-5 text-2xl font-black tracking-[0.14em] uppercase transition-all duration-300 sm:text-4xl ${
              atTwo ? 'scale-100 text-white opacity-100' : 'scale-95 text-white/40 opacity-60'
            }`}
          >
            CODE RED 5139
          </div>
          <p className="mt-4 max-w-md text-xs leading-relaxed text-[#cbd5e1] sm:text-base">
            The 02:00 AM seals are closing.
            <br />
            Learn the shifts. Outsmart the guards.
          </p>
        </div>
      );
    }

    // 4) Finale Card (42.2 .. 45.9s)
    if (t >= 42.2) {
      return (
        <div className="relative flex h-full w-full flex-col items-center justify-end overflow-hidden bg-[#040507] pb-14 text-center sm:pb-20">
          <img
            src={phoenixImg}
            alt="From the Ashes"
            className="absolute inset-0 h-full w-full scale-105 object-cover object-top opacity-95 transition-transform duration-[3800ms] ease-out"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040507] via-[#040507]/35 to-black/45" />
          <div className="relative z-10 flex flex-col items-center px-4">
            <h1 className="font-display text-4xl font-black tracking-[0.06em] text-[#fef3c7] uppercase drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)] sm:text-6xl">
              FROM THE ASHES
            </h1>
            <div className="mt-2 rounded bg-black/80 px-4 py-1 font-mono text-[11px] font-bold tracking-[0.26em] text-[#fda4af] uppercase sm:text-xs">
              ROOM 5139 &amp; 5132 · TIME BUNKER
            </div>
            <p className="mt-3 text-sm font-medium tracking-wider text-[#e2e8f0] sm:text-base">
              Horror · Puzzle · Escape
            </p>
          </div>
        </div>
      );
    }

    // 5) Showcase In-Game Footage Scenes (Scenes 01..06)
    const activeScene =
      ENGLISH_SHOWCASE_SCENES.find((s) => t >= s.start && t < s.end) ?? ENGLISH_SHOWCASE_SCENES[0];
    const sceneLocalRatio = Math.min(
      1,
      Math.max(0, (t - activeScene.start) / Math.max(1, activeScene.end - activeScene.start))
    );

    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_46%,rgba(120,53,15,0.2),#040608_74%)] px-4 py-16 text-center">
        <div className="font-mono text-[11px] font-bold tracking-[0.28em] text-[#34d399] uppercase sm:text-xs">
          {activeScene.kicker}
        </div>
        <div className="mt-1 font-mono text-[11px] font-semibold tracking-[0.2em] text-[#fb923c] uppercase sm:text-xs">
          {activeScene.subKicker}
        </div>

        <div className="mt-4 w-full max-w-2xl overflow-hidden rounded-md border border-[#ea580c]/75 bg-black shadow-[0_0_40px_rgba(0,0,0,0.9)]">
          <div className="aspect-video w-full overflow-hidden">
            <img
              key={activeScene.id}
              src={activeScene.image}
              alt={activeScene.title}
              className="h-full w-full object-cover transition-transform duration-300 ease-linear"
              style={{ transform: `scale(${(1.02 + sceneLocalRatio * 0.08).toFixed(3)})` }}
            />
          </div>
        </div>

        <h2 className="mt-5 text-xl font-black tracking-[0.1em] text-[#fde68a] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-3xl">
          {activeScene.title}
        </h2>
        <p className="mt-1.5 max-w-md text-xs text-[#cbd5e1] sm:text-base">{activeScene.desc}</p>
      </div>
    );
  };

  return (
    <div
      onClick={() => {
        if (isMuted) handleToggleMute();
      }}
      className={`fixed inset-0 z-50 flex flex-col bg-[#040708] transition-opacity duration-300 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Dedicated Top Control Bar (never overlaps video or images; keeps APK status-bar clearance) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-20 flex w-full shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#040708] px-3 pb-2.5 pt-[max(calc(env(safe-area-inset-top,0px)+10px),40px)] sm:px-5 sm:pb-3 sm:pt-3"
      >
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            className="flex items-center gap-1.5 rounded-lg border border-white/25 bg-black/80 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:border-[#f97316] hover:bg-black sm:px-3 sm:py-2 sm:text-sm"
          >
            {isMuted ? (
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
            onClick={handleLanguageSwitch}
            className="flex items-center gap-1.5 rounded-lg border border-white/25 bg-black/80 px-2.5 py-1.5 text-xs font-semibold text-[#f8fafc] transition-colors hover:border-[#38bdf8] hover:bg-black sm:py-2 sm:text-sm"
            title={tx('Dili Değiştir', 'Change Language', lang)}
          >
            <Languages className="h-3.5 w-3.5 text-[#38bdf8]" />
            <span className="font-bold tracking-wide">{lang === 'en' ? 'EN' : 'TR'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={completeTrailer}
          className="flex items-center gap-1.5 rounded-lg border border-[#f97316]/75 bg-[#1a0b04] px-3 py-1.5 text-xs font-bold text-[#fed7aa] transition-all hover:border-[#fb923c] hover:bg-[#2a1207] hover:text-white sm:px-4 sm:py-2 sm:text-sm"
        >
          <span>{tx('Fragmanı Geç', 'Skip Trailer', lang)}</span>
          <SkipForward className="h-4 w-4 text-[#fb923c]" />
        </button>
      </div>

      {/* Reserved Media Stage (buttons never cover video or images) */}
      <div className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
        {isEnglish ? (
          <>
            <audio
              ref={enAudioRef}
              src={TRAILER_SCORE_MP3}
              preload="auto"
              playsInline
              muted={isMuted}
              onEnded={completeTrailer}
            />
            <canvas ref={emberCanvasRef} className="pointer-events-none absolute inset-0 z-[5]" />
            <div className="relative z-[2] h-full w-full">{renderEnglishTrailerStage()}</div>
          </>
        ) : (
          <>
            {!isFrameVisible && !needsTapToPlay && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#040708]">
                <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#f97316]/30 border-t-[#f97316]" />
              </div>
            )}

            <video
              ref={videoRef}
              key={videoSrc}
              src={videoSrc}
              poster={BLACK_POSTER}
              autoPlay
              playsInline
              preload="auto"
              muted={isMuted}
              controls={false}
              disablePictureInPicture
              disableRemotePlayback
              onLoadedMetadata={handleLoadedMetadata}
              onPlaying={handlePlaying}
              onTimeUpdate={handleTimeUpdate}
              onEnded={completeTrailer}
              onError={completeTrailer}
              className={`h-full w-full object-contain transition-opacity duration-300 ${
                isFrameVisible ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {needsTapToPlay && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleManualPlay();
                }}
                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#040708]/90 text-white"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#f97316] bg-[#ea580c]/90 shadow-[0_0_30px_rgba(249,115,22,0.7)]">
                  <Play className="h-7 w-7 fill-current pl-0.5" />
                </span>
                <span className="text-sm font-bold tracking-wider uppercase text-[#fde68a]">
                  {tx('Fragmanı Başlat', 'Start Trailer', lang)}
                </span>
              </button>
            )}
          </>
        )}
      </div>

      {/* Dedicated Bottom Progress Bar */}
      <div className="pointer-events-none relative z-20 h-1.5 w-full shrink-0 bg-white/15">
        <div
          className="h-full bg-gradient-to-r from-[#f59e0b] via-[#ea580c] to-[#ef4444] transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};
