import React, { useEffect, useRef, useState } from 'react';
import { Play, SkipForward, Volume2, VolumeX } from 'lucide-react';

interface IntroTrailerOverlayProps {
  onFinish: () => void;
}

const PORTRAIT_TRAILER = './assets/aistudio/fragman_dikey_yuksek_kalite_0f20a3eb.mp4';
const LANDSCAPE_TRAILER = './assets/aistudio/fragman_yatay_yuksek_kalite_544b4dbe.mp4';

// Pure 1x1 black PNG poster prevents Android WebView from ever showing its default grey play-button poster
const BLACK_POSTER =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

export const IntroTrailerOverlay: React.FC<IntroTrailerOverlayProps> = ({ onFinish }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const savedTimeRef = useRef<number>(0);
  const finishedRef = useRef<boolean>(false);

  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const isMutedRef = useRef<boolean>(true);
  const [isFrameVisible, setIsFrameVisible] = useState<boolean>(false);
  const [needsTapToPlay, setNeedsTapToPlay] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [exiting, setExiting] = useState<boolean>(false);

  const videoSrc = isPortrait ? PORTRAIT_TRAILER : LANDSCAPE_TRAILER;

  const completeTrailer = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onFinish();
    }, 320);
  };

  // Track viewport orientation so vertical/horizontal trailer stays matched even on rotation
  useEffect(() => {
    const syncOrientation = () => {
      const nextPortrait = window.innerHeight > window.innerWidth;
      setIsPortrait((prev) => {
        if (prev !== nextPortrait && videoRef.current) {
          savedTimeRef.current = videoRef.current.currentTime || 0;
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

  // Start playback smoothly without triggering WebView's blocked-autoplay placeholder icon
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    let cancelled = false;
    setIsFrameVisible(false);

    const startPlayback = async () => {
      // First attempt unmuted only if user already unmuted; otherwise start muted for instant autoplay on Android/iOS/Desktop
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

    startPlayback();
    return () => {
      cancelled = true;
    };
  }, [videoSrc]);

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
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !isMuted;
    v.muted = nextMuted;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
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
    setProgress(Math.min(100, Math.max(0, (v.currentTime / v.duration) * 100)));
    savedTimeRef.current = v.currentTime;
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#040708] transition-opacity duration-300 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle dark backdrop while first frame buffers (hides native WebView placeholder completely) */}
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
        onClick={() => {
          if (isMuted) handleToggleMute();
        }}
        className={`h-full w-full object-contain transition-opacity duration-300 ${
          isFrameVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Fallback play button if device blocks both unmuted & muted autoplay */}
      {needsTapToPlay && (
        <button
          type="button"
          onClick={handleManualPlay}
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#040708]/90 text-white"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#f97316] bg-[#ea580c]/90 shadow-[0_0_30px_rgba(249,115,22,0.7)]">
            <Play className="h-7 w-7 fill-current pl-0.5" />
          </span>
          <span className="text-sm font-bold tracking-wider uppercase text-[#fde68a]">
            Fragmanı Başlat
          </span>
        </button>
      )}

      {/* Top Controls: Mute/Unmute & Skip */}
      <div className="pointer-events-none fixed inset-x-3 top-3 z-20 flex items-center justify-between gap-2 sm:inset-x-5 sm:top-5">
        <button
          type="button"
          onClick={handleToggleMute}
          className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-white/25 bg-black/70 px-3 py-2 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:border-[#f97316] hover:bg-black/85 sm:text-sm"
        >
          {isMuted ? (
            <>
              <VolumeX className="h-4 w-4 text-[#fbbf24]" />
              <span>Sesi Aç</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 text-[#4ade80]" />
              <span>Ses Açık</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={completeTrailer}
          className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-[#f97316]/70 bg-black/75 px-3.5 py-2 text-xs font-bold text-[#fed7aa] backdrop-blur-sm transition-all hover:border-[#fb923c] hover:bg-[#1f0d05]/90 hover:text-white sm:px-4 sm:text-sm"
        >
          <span>Fragmanı Geç</span>
          <SkipForward className="h-4 w-4 text-[#fb923c]" />
        </button>
      </div>

      {/* Subtle Bottom Progress Bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-1 bg-white/15">
        <div
          className="h-full bg-gradient-to-r from-[#f59e0b] via-[#ea580c] to-[#ef4444] transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};
