import React, { useEffect, useRef, useState } from 'react';
import { CassetteTape } from 'lucide-react';
import { showInterstitial, showRewarded } from '../ads/adService';
import { FamilyCassettesModal, LORE_RECORDS, type LoreRecord } from './FamilyCassettesModal';
import { HorrorAudioEngine } from '../game/audio';

interface KullerdenOverlayProps {
  onExitToMainMenu?: () => void;
  onOpenGameMenu?: (tab?: 'main' | 'rate' | 'feedback' | 'contact') => void;
}

const readInitialFoundIds = (): string[] => {
  try {
    const raw = localStorage.getItem('k3d_found_tapes');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    // ignore
  }
  return [];
};

const readInitialMuted = (): boolean => {
  try {
    return localStorage.getItem('k3d_muted') === '1';
  } catch {
    return false;
  }
};

export const KullerdenOverlay: React.FC<KullerdenOverlayProps> = ({
  onExitToMainMenu,
  onOpenGameMenu,
}) => {
  const [cassettesOpen, setCassettesOpen] = useState(false);
  const [foundIds, setFoundIds] = useState<string[]>(readInitialFoundIds);
  const [muted, setMuted] = useState<boolean>(readInitialMuted);
  const [newBadge, setNewBadge] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const audioRef = useRef<HorrorAudioEngine | null>(null);

  useEffect(() => {
    const audio = new HorrorAudioEngine();
    audio.init();
    audio.setMuted(readInitialMuted());
    audioRef.current = audio;
    return () => {
      audio.dispose();
    };
  }, []);

  useEffect(() => {
    const handleMessage = (ev: MessageEvent) => {
      const d = ev.data;
      if (!d || typeof d !== 'object') return;
      if (d.type === 'k3d-tapes-update') {
        if (Array.isArray(d.foundIds)) {
          setFoundIds(d.foundIds.filter((x: unknown): x is string => typeof x === 'string'));
        }
        if (typeof d.muted === 'boolean') {
          setMuted(d.muted);
          audioRef.current?.setMuted(d.muted);
        }
        if (d.unlockedRecord) {
          setNewBadge(true);
        }
      } else if (d.type === 'k3d-exit-to-menu') {
        onExitToMainMenu?.();
      } else if (d.type === 'k3d-open-game-menu') {
        const tab = d.tab === 'rate' || d.tab === 'feedback' || d.tab === 'contact' ? d.tab : 'main';
        onOpenGameMenu?.(tab);
      } else if (d.type === 'k3d-quit-app') {
        const cap = (window as unknown as { Capacitor?: { Plugins?: { App?: { exitApp: () => void } } } }).Capacitor;
        if (cap?.Plugins?.App?.exitApp) {
          cap.Plugins.App.exitApp();
        } else if (onExitToMainMenu) {
          onExitToMainMenu();
        } else {
          window.close();
        }
      } else if (d.type === 'k3d-ad-request' && typeof d.reqId === 'string') {
        const reqId = d.reqId;
        const adKind = d.adKind === 'rewarded' ? 'rewarded' : 'interstitial';
        const reason = typeof d.reason === 'string' ? d.reason : 'kullerden_3d';
        const reply = (payload: Record<string, unknown>) => {
          iframeRef.current?.contentWindow?.postMessage(
            { type: 'k3d-ad-result', reqId, adKind, ...payload },
            '*'
          );
        };
        if (adKind === 'rewarded') {
          void showRewarded(reason).then((res) =>
            reply({ rewarded: res.rewarded, message: res.message })
          );
        } else {
          void showInterstitial(reason).then((shown) => reply({ shown }));
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onExitToMainMenu, onOpenGameMenu]);

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    audioRef.current?.setMuted(nextMuted);
    iframeRef.current?.contentWindow?.postMessage({ type: 'k3d-toggle-mute', muted: nextMuted }, '*');
  };

  const handlePlayAudio = (_rec: LoreRecord) => {
    if (muted) return;
    iframeRef.current?.contentWindow?.postMessage({ type: 'k3d-stop-audio' }, '*');
  };

  const handleStopAudio = () => {
    iframeRef.current?.contentWindow?.postMessage({ type: 'k3d-stop-audio' }, '*');
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#0b0d10]">
      <iframe
        ref={iframeRef}
        src="/assets/aistudio/K_llerden_3D_v126_1c098273.html"
        title="Küllerden 5139"
        allow="autoplay; fullscreen"
        onLoad={() => {
          iframeRef.current?.contentWindow?.postMessage({ type: 'k3d-request-tapes' }, '*');
        }}
        className="h-full w-full border-0"
      />

      {/* Reserved Top-Left Header Slot (8px top, 36px high -> clears #hud & #tm starting at 54px and #k3dSoundToggle at top-right) */}
      <button
        type="button"
        onClick={() => {
          setNewBadge(false);
          if (!muted) audioRef.current?.playCassetteTape();
          iframeRef.current?.contentWindow?.postMessage({ type: 'k3d-request-tapes' }, '*');
          setCassettesOpen(true);
        }}
        className={`fixed left-2.5 top-[calc(8px+env(safe-area-inset-top,0px))] z-50 flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-xs font-bold shadow-lg transition-colors ${
          newBadge
            ? 'animate-pulse border-[#fbbf24] bg-[#2a210a]/95 text-[#fde68a]'
            : 'border-[#34d399]/65 bg-[#0a1b18]/95 text-[#a7f3d0] hover:bg-[#0f2924]'
        }`}
      >
        <CassetteTape className="h-4 w-4 shrink-0 text-[#34d399]" />
        <span>Kasetler &amp; Notlar</span>
        <span className="rounded bg-[#064e3b] px-1.5 py-0.5 font-mono text-[11px] text-[#6ee7b7]">
          {foundIds.length}/{LORE_RECORDS.length}
        </span>
      </button>

      {cassettesOpen && (
        <FamilyCassettesModal
          foundIds={foundIds}
          muted={muted}
          onToggleMute={handleToggleMute}
          onClose={() => setCassettesOpen(false)}
          onPlayAudio={handlePlayAudio}
          onStopAudio={handleStopAudio}
        />
      )}
    </div>
  );
};
