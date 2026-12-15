import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Clock,
  Flame,
  Flashlight,
  KeyRound,
  Layers,
  Loader2,
  Moon,
  Play,
  Radio,
  Save,
  Sun,
  Sunset,
  Trash2,
  Volume2,
  VolumeX,
  Zap,
  Menu,
  Globe,
} from 'lucide-react';
import { setAppLang, tx, useAppLang, type AppLang } from './game/i18n';
import kullerdenLogo from './assets/images/kullerden_phoenix_logo_1796582588622.jpg';
import soaringPhoenix from './assets/images/kullerden_soaring_phoenix_1796583511238.jpg';
import {
  disposeAds,
  hideMenuBanner,
  initAds,
  showInterstitial,
  showMenuBanner,
  showRewarded,
} from './ads/adService';
import { CharacterCustomizeCard } from './components/CharacterCustomizeCard';
import { ComaCutsceneOverlay } from './components/ComaCutsceneOverlay';
import { ConfrontationModal } from './components/ConfrontationModal';
import { ElevatorModal } from './components/ElevatorModal';
import { GameMenuModal, type MenuTab } from './components/GameMenuModal';
import { IntroTrailerOverlay } from './components/IntroTrailerOverlay';
import { JournalModal } from './components/JournalModal';
import { KullerdenOverlay } from './components/KullerdenOverlay';
import { OuterWorldTrailerOverlay } from './components/OuterWorldTrailerOverlay';
import { PaperModal } from './components/PaperModal';
import { PuzzleModal } from './components/PuzzleModal';
import { TouchControls } from './components/TouchControls';
import { HospitalEngine } from './game/HospitalEngine';
import type { GameSnapshot } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<HospitalEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [saveFlash, setSaveFlash] = useState(false);
  const [showIntroTrailer, setShowIntroTrailer] = useState(true);
  const [showOuterTrailerPreview, setShowOuterTrailerPreview] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuInitialTab, setMenuInitialTab] = useState<MenuTab>('main');
  const [lang, setLangState] = useAppLang();

  const handleSelectLanguage = (next: AppLang) => {
    setAppLang(next);
    setLangState(next);
    engineRef.current?.refreshLanguage();
  };

  const handleToggleMenu = (open?: boolean, tab?: MenuTab) => {
    if (tab) setMenuInitialTab(tab);
    const next = open !== undefined ? open : !(menuOpen || snap?.menuOpen);
    setMenuOpen(next);
    engineRef.current?.toggleMenu(next);
  };

  useEffect(() => {
    (window as any).__k3dShowRewarded = showRewarded;
    void initAds();
    const el = mountRef.current;
    if (!el) return;
    const engine = new HospitalEngine(el, (nextSnap) => {
      setSnap(nextSnap);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
      disposeAds();
    };
  }, []);

  // Show bottom banner strictly on Start or Game Over screens (never during active play, loading, or trailer)
  const shouldShowMenuBanner = Boolean(
    snap &&
      (!snap.started || snap.over) &&
      !snap.sceneLoading &&
      !showIntroTrailer &&
      !showOuterTrailerPreview &&
      !snap.outerTrailerPending
  );
  useEffect(() => {
    if (shouldShowMenuBanner) {
      void showMenuBanner();
    } else {
      void hideMenuBanner();
    }
  }, [shouldShowMenuBanner]);

  const handleRestartAfterEnding = () => {
    void showInterstitial('game_over_restart').finally(() => {
      engineRef.current?.restart();
    });
  };

  const [batteryAdWatchedCount, setBatteryAdWatchedCount] = useState<number>(0);

  const handleWatchBatteryAd = async () => {
    const res = await showRewarded('battery_recharge');
    if (res.rewarded) {
      const nextCount = batteryAdWatchedCount + 1;
      setBatteryAdWatchedCount(nextCount);
      if (nextCount === 1) {
        engineRef.current?.grantAdBatteryBoost(33);
      } else if (nextCount === 2) {
        engineRef.current?.grantAdBatteryBoost(66);
      } else {
        engineRef.current?.grantAdBatteryBoost(100);
      }
    }
    return res;
  };

  const handleManualSave = () => {
    const ok = engineRef.current?.saveGame(false);
    if (ok) {
      setSaveFlash(true);
      window.setTimeout(() => setSaveFlash(false), 3200);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const keysFound = snap ? snap.keys.filter((k) => k.found).length : 0;
  const staffItemsFound = snap ? snap.staffItems.filter((s) => s.found).length : 0;
  const papersFound = snap ? snap.papers5139.filter((p) => p.found).length : 0;
  const vignetteStrength = snap?.isHiding
    ? 'radial-gradient(ellipse at center, transparent 14%, rgba(0,0,0,0.92) 82%)'
    : snap?.isDaytime
    ? 'radial-gradient(ellipse at center, transparent 62%, rgba(0,0,0,0.28) 100%)'
    : 'radial-gradient(ellipse at center, transparent 48%, rgba(0,0,0,0.72) 100%)';

  const renderPhaseIcon = () => {
    if (!snap) return <Sun className="h-3.5 w-3.5 text-[#fde68a]" />;
    if (snap.hospitalHour >= 17 && snap.hospitalHour < 20) {
      return <Sunset className="h-3.5 w-3.5 text-[#fb923c]" />;
    }
    if (snap.isDaytime) {
      return <Sun className="h-3.5 w-3.5 text-[#fde047]" />;
    }
    return <Moon className="h-3.5 w-3.5 text-[#93c5fd]" />;
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#040708]">
      {/* Isolated WebGL Viewport */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Atmospheric Dark Vignette & Blackout Overlay */}
      <div
        style={{ background: vignetteStrength }}
        className="pointer-events-none fixed inset-0 z-10 transition-[background] duration-300"
      />
      <div
        style={{ opacity: snap?.blackoutOpacity ?? 0 }}
        className="pointer-events-none fixed inset-0 z-30 bg-black transition-opacity duration-500"
      />

      {/* In-Game Responsive HUD */}
      {snap?.started && !snap.over && snap.cutscenePhase === 'none' && (
        <>
          {/* Responsive Top Header Stack (never overlaps center crosshair) */}
          <div className="pointer-events-none fixed inset-x-3 top-2.5 z-20 flex flex-col gap-2 sm:inset-x-4 sm:top-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              {/* Status Readout (high-contrast card works over both bright daylight sky & dark rooms) */}
              <div className="flex min-w-0 max-w-full flex-col gap-0.5 rounded-lg border border-[#2a3f3d]/70 bg-[#070f10]/72 px-3 py-2 sm:max-w-[65%]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#e6f0ee] sm:text-sm">
                  <span>
                    {snap.inBasement
                      ? tx('Bodrum · +3 Milyar Yıl', 'Basement · +3 Billion Years', lang)
                      : snap.outsideHospital
                      ? tx('Hastane Bahçesi', 'Hospital Courtyard', lang)
                      : snap.floorMeta.name}
                  </span>
                  <span className="text-[#5e7874]" aria-hidden="true">·</span>
                  <span style={{ color: snap.inBasement ? '#34d399' : snap.floorMeta.accentCss }}>
                    {snap.inBasement
                      ? snap.worldsMerged
                        ? tx('Birleşik Zaman Sığınağı', 'Merged Time Bunker', lang)
                        : tx('Zaman Sığınağı', 'Time Bunker', lang)
                      : snap.outsideHospital
                      ? tx('112 Girişi', '112 Entrance', lang)
                      : snap.floorMeta.difficultyLabel}
                  </span>
                  {snap.worldsMerged && !snap.inBasement && (
                    <span className="text-[11px] font-semibold text-[#34d399]">
                      · {tx('Birleşik Boyut', 'Merged Dimension', lang)}
                    </span>
                  )}
                  <span className="font-mono-num rounded bg-[#112423] px-1 py-0.5 text-[9px] font-semibold text-[#7fe0d0] sm:px-1.5 sm:text-[10px]">
                    {snap.playerProfile.name} · {snap.playerProfile.badgeNo}
                  </span>
                </div>

                <div className="font-mono-num flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-[#bfd2cf] sm:gap-x-2.5 sm:text-xs">
                  <span className="inline-flex items-center gap-1 text-[#fde68a]">
                    {renderPhaseIcon()}
                    <span>{snap.hospitalTimeStr}</span>
                    <span className="text-[#cbd5e1]">({snap.dayPhaseLabel})</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#fbbf24]">
                    {tx('Anahtar', 'Keys', lang)} {keysFound}/{snap.keys.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {tx('Kapı', 'Doors', lang)} {snap.hiddenDoorsFound}/{snap.hiddenDoorsTotal}
                  </span>
                  <span className="hidden sm:inline" aria-hidden="true">·</span>
                  <span className="hidden sm:inline text-[#fde68a]">
                    {tx('5139 Kâğıdı', '5139 Papers', lang)} {papersFound}/{snap.papers5139.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {tx('Oda', 'Rooms', lang)} {staffItemsFound}/{snap.staffItems.length}
                  </span>
                </div>

                <div className="mt-0.5 line-clamp-1 max-w-[210px] text-[10px] font-medium text-[#7fe0d0] sm:line-clamp-2 sm:max-w-md sm:text-xs">
                  {tx('Hedef', 'Goal', lang)}: {snap.currentObjective}
                </div>

                {(snap.trippedBreakerFloors.includes(snap.floor) || snap.emergencyCodeActive) && (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold sm:gap-2 sm:text-[11px]">
                    {snap.trippedBreakerFloors.includes(snap.floor) && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#f59e0b]/50 bg-[#271806]/90 px-1.5 py-0.5 text-[#fde68a] sm:px-2">
                        <Zap className="h-3 w-3 text-[#f59e0b]" />
                        <span>{tx('Sigorta Attı · Asansör panosu', 'Breaker Tripped · Elevator panel', lang)}</span>
                      </span>
                    )}
                    {snap.emergencyCodeActive && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#ef4444]/60 bg-[#2a090d]/90 px-1.5 py-0.5 text-[#fecdd3] sm:px-2">
                        <AlertTriangle className="h-3 w-3 text-[#f87171]" />
                        <span>
                          {snap.emergencyCodeActive === 'blue'
                            ? tx('Mavi Kod Aktif', 'Code Blue Active', lang)
                            : snap.emergencyCodeActive === 'crimson'
                            ? tx('Kırmızı Kod 5139', 'Code Red 5139', lang)
                            : tx('Sarı Kod · Güç Uyarısı', 'Code Amber · Power Alert', lang)}
                        </span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Top-Right Utility Controls */}
              <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:gap-2">
                <button
                  onClick={handleManualSave}
                  title={tx('İlerlemeyi Kaydet', 'Save Progress', lang)}
                  className={`flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border px-2 text-[11px] font-medium transition-colors sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs ${
                    saveFlash
                      ? 'border-[#34d399] bg-[#0d2e22] text-[#6ee7b7]'
                      : 'border-[#2a3f3d] bg-[#0a1213]/85 text-[#cfe0dd] hover:border-[#34d399] hover:text-white'
                  }`}
                >
                  {saveFlash ? <Check className="h-3.5 w-3.5 text-[#34d399]" /> : <Save className="h-3.5 w-3.5" />}
                  <span className="hidden xs:inline sm:inline">
                    {saveFlash ? tx('Kaydedildi', 'Saved', lang) : tx('Kaydet', 'Save', lang)}
                  </span>
                </button>

                <button
                  onClick={() => engineRef.current?.toggleJournal()}
                  title={tx('Çanta, Nöbet Saatleri & Notlar (Tab)', 'Journal, Duty Hours & Notes (Tab)', lang)}
                  className="flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-[#2a3f3d] bg-[#0a1213]/85 px-2 text-[11px] font-medium text-[#cfe0dd] hover:border-[#4fd1c5] hover:text-white sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>{tx('Çanta', 'Journal', lang)}</span>
                </button>

                <button
                  onClick={() => engineRef.current?.toggleFlashlight()}
                  title={tx('El Feneri (L / F)', 'Flashlight (L / F)', lang)}
                  className={`flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border px-2 text-[11px] font-medium transition-colors sm:h-9 sm:px-3 sm:text-xs ${
                    snap.flashlightOn
                      ? 'border-[#fbbf24]/60 bg-[#1a180d]/85 text-[#fde68a]'
                      : 'border-[#2a3f3d] bg-[#0a1213]/85 text-[#8ba3a0]'
                  }`}
                >
                  <Flashlight className="h-3.5 w-3.5" />
                  <span className="font-mono-num">{snap.flashlightBattery}%</span>
                </button>

                <button
                  onClick={() => engineRef.current?.toggleMute()}
                  title={snap.muted ? tx('Sesi Aç', 'Unmute', lang) : tx('Sesi Kapat', 'Mute', lang)}
                  aria-label={snap.muted ? tx('Sesi Aç', 'Unmute', lang) : tx('Sesi Kapat', 'Mute', lang)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#2a3f3d] bg-[#0a1213]/85 text-[#cfe0dd] hover:border-[#4fd1c5] sm:h-9 sm:w-9"
                >
                  {snap.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>

                <button
                  onClick={() => handleToggleMenu(true)}
                  title={tx('Oyun & Sistem Menüsü (ESC)', 'Game & System Menu (ESC)', lang)}
                  aria-label={tx('Oyun & Sistem Menüsü (ESC)', 'Game & System Menu (ESC)', lang)}
                  className="flex h-8 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-[#ea580c]/60 bg-[#1e0a05]/90 px-2 text-[11px] font-semibold text-[#fed7aa] shadow-md transition-colors hover:border-[#fb923c] hover:bg-[#2c1007] sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs"
                >
                  <Menu className="h-4 w-4 text-[#fb923c]" />
                  <span>{tx('Menü', 'Menu', lang)}</span>
                </button>
              </div>
            </div>

            {/* Dynamic Day-Night PA Announcement / Night Emergency Code Banner */}
            {snap.activeAnnouncement && (
              <div
                key={snap.activeAnnouncement.id}
                className={`mx-auto flex w-full max-w-[86vw] items-start gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] shadow-lg sm:max-w-xl sm:gap-2.5 sm:px-3.5 sm:py-2 sm:text-sm ${
                  snap.activeAnnouncement.mode === 'night_code'
                    ? 'border-[#ef4444]/70 bg-[#1c070b]/92 text-[#fecdd3]'
                    : snap.activeAnnouncement.mode === 'breaker'
                    ? 'border-[#f59e0b]/70 bg-[#1d1406]/92 text-[#fef3c7]'
                    : 'border-[#2dd4bf]/55 bg-[#081718]/90 text-[#d1fae5]'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {snap.activeAnnouncement.mode === 'night_code' ? (
                    <AlertTriangle className="h-3.5 w-3.5 text-[#f87171] sm:h-4 sm:w-4" />
                  ) : snap.activeAnnouncement.mode === 'breaker' ? (
                    <Zap className="h-3.5 w-3.5 text-[#fbbf24] sm:h-4 sm:w-4" />
                  ) : (
                    <Radio className="h-3.5 w-3.5 text-[#5eead4] sm:h-4 sm:w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider sm:gap-2 sm:text-[11px]">
                    <span>
                      {snap.activeAnnouncement.mode === 'day_pa'
                        ? `${tx('Hastane Hoparlörü', 'Hospital PA', lang)} · ${snap.activeAnnouncement.title}`
                        : snap.activeAnnouncement.title}
                    </span>
                    {snap.activeAnnouncement.floorTag && (
                      <span className="font-mono-num opacity-75">
                        · {snap.activeAnnouncement.floorTag}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug opacity-95 sm:text-xs">
                    {snap.activeAnnouncement.text}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Live Elevator Ride Floor Indicator */}
          {(snap.elevatorPhase === 'closing' || snap.elevatorPhase === 'moving') && (
            <div className="pointer-events-none fixed left-1/2 top-24 z-20 -translate-x-1/2 rounded-xl border-2 border-[#f59e0b]/70 bg-[#080d0e]/92 px-4 py-2 text-center shadow-[0_0_25px_rgba(245,158,11,0.35)] sm:top-28 sm:px-5 sm:py-2.5">
              <div className="text-[10px] font-bold tracking-[0.22em] text-[#fbbf24] uppercase">
                {snap.elevatorPhase === 'closing'
                  ? tx('Kapılar Kapanıyor', 'Doors Closing', lang)
                  : tx('Asansör Hareket Halinde', 'Elevator Moving', lang)}
              </div>
              <div className="font-mono-num mt-0.5 flex items-center justify-center gap-2.5 text-base font-black text-[#fde68a] sm:text-xl">
                <span>
                  {snap.elevatorDisplayFloor === 'B'
                    ? tx('BODRUM', 'BASEMENT', lang)
                    : `${tx('KAT', 'FLOOR', lang)} ${snap.elevatorDisplayFloor}`}
                </span>
                <span className="animate-pulse text-[#fbbf24]">
                  {snap.elevatorDirection === 'up'
                    ? '▲'
                    : snap.elevatorDirection === 'down'
                    ? '▼'
                    : '●'}
                </span>
                {snap.elevatorTargetFloor !== null && (
                  <span className="text-xs font-semibold text-[#7fe0d0] sm:text-sm">
                    →{' '}
                    {snap.elevatorTargetFloor === 'B'
                      ? tx('BODRUM', 'BASEMENT', lang)
                      : `${tx('KAT', 'FLOOR', lang)} ${snap.elevatorTargetFloor}`}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Center Crosshair */}
          {!snap.paused && (
            <div className="pointer-events-none fixed left-1/2 top-1/2 z-20 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/60" />
          )}

          {/* Interaction Prompt */}
          {snap.promptText && !snap.paused && (
            <button
              type="button"
              onClick={() => engineRef.current?.triggerInteract()}
              className="pointer-events-auto fixed bottom-44 left-1/2 z-20 max-w-[78vw] -translate-x-1/2 truncate rounded-md border border-[#3a5c58] bg-[#081011]/90 px-2.5 py-1 text-[11px] font-medium text-[#e8f5f3] sm:bottom-36 sm:px-3.5 sm:py-1.5 sm:text-sm"
            >
              {snap.promptText}
            </button>
          )}

          {/* Dialogue / Narration Bar (sits cleanly above joystick & radial buttons) */}
          {snap.dialogue && (
            <div
              className={`pointer-events-none fixed bottom-36 left-1/2 z-20 w-[min(360px,84vw)] -translate-x-1/2 rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug sm:bottom-20 sm:w-[min(480px,90vw)] sm:px-4 sm:py-3 sm:text-sm sm:leading-relaxed ${
                snap.dialogue.isWhisper
                  ? 'border-[#7f1d1d] bg-[#14070a]/95 text-[#fecdd3]'
                  : 'border-[#2d4a47] bg-[#091213]/95 text-[#dbe8e6]'
              }`}
            >
              <span className="font-semibold text-[#7fe0d0]">{snap.dialogue.speaker}: </span>
              <span>{snap.dialogue.text}</span>
            </div>
          )}

          {/* Touch Controls (Mobile / Tablet only; desktop uses keyboard + mouse) */}
          {snap.touchDevice && !snap.paused && !snap.inKullerden && (
            <TouchControls
              hasPrompt={Boolean(snap.promptText)}
              promptText={snap.promptText}
              flashlightOn={snap.flashlightOn}
              onJoystick={(x, z) => engineRef.current?.setVirtualJoystick(x, z)}
              onInteract={() => engineRef.current?.triggerInteract()}
              onFlashlight={() => engineRef.current?.toggleFlashlight()}
              onSprint={(down) => engineRef.current?.setTouchKey('ShiftLeft', down)}
            />
          )}
        </>
      )}

      {/* Dynamic Animated Start Screen Overlay */}
      {snap && !snap.started && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-[#030607]/95 px-4 pt-4 pb-40 sm:px-6 sm:pt-6 sm:pb-44">
          {/* Top-Right Start Screen Language & Menu Controls */}
          <div className="fixed right-3 top-[calc(10px+env(safe-area-inset-top,0px))] z-50 flex items-center gap-1.5">
            <div className="flex h-9 items-center rounded-xl border border-[#2a3f3d] bg-[#0a1214]/90 p-0.5 text-[11px] font-bold shadow-md backdrop-blur-md">
              <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 text-[#5eead4]" />
              <button
                type="button"
                onClick={() => handleSelectLanguage('tr')}
                className={`h-7 rounded-lg px-2 transition-colors ${
                  lang === 'tr' ? 'bg-[#ea580c] text-white' : 'text-[#9cb4b1] hover:text-white'
                }`}
              >
                TR
              </button>
              <button
                type="button"
                onClick={() => handleSelectLanguage('en')}
                className={`h-7 rounded-lg px-2 transition-colors ${
                  lang === 'en' ? 'bg-[#ea580c] text-white' : 'text-[#9cb4b1] hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleToggleMenu(true)}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-[#ea580c]/60 bg-[#160a06]/90 px-3 text-xs font-bold text-[#fed7aa] shadow-[0_0_15px_rgba(234,88,12,0.35)] backdrop-blur-md transition-all hover:border-[#fb923c] hover:bg-[#280e06] active:scale-95"
            >
              <Menu className="h-4 w-4 text-[#fb923c]" />
              <span>{tx('Menü', 'Menu', lang)}</span>
            </button>
          </div>

          {/* Ambient Glowing Fire Backdrop */}
          <div
            className="pointer-events-none fixed inset-0 opacity-80"
            style={{
              background:
                'radial-gradient(ellipse at 50% 25%, rgba(234, 88, 12, 0.28) 0%, rgba(220, 38, 38, 0.12) 40%, transparent 75%)',
            }}
          />

          {/* Floating Ember Particles */}
          <div className="pointer-events-none fixed inset-0 overflow-hidden">
            <div className="animate-ember-1 absolute bottom-1/4 left-1/3 h-2 w-2 rounded-full bg-[#f97316] blur-[1px]" />
            <div className="animate-ember-2 absolute bottom-1/3 left-1/2 h-2.5 w-2.5 rounded-full bg-[#fbbf24] blur-[1px]" />
            <div className="animate-ember-3 absolute bottom-1/4 right-1/3 h-1.5 w-1.5 rounded-full bg-[#ef4444] blur-[0.5px]" />
            <div className="animate-ember-4 absolute bottom-1/5 right-1/4 h-2 w-2 rounded-full bg-[#f59e0b] blur-[1px]" />
            <div className="animate-ember-2 absolute bottom-1/3 left-1/4 h-1.5 w-1.5 rounded-full bg-[#ea580c] blur-[1px]" />
            <div className="animate-ember-3 absolute bottom-1/6 right-2/5 h-2 w-2 rounded-full bg-[#fb923c] blur-[1px]" />
          </div>

          <div className="relative mx-auto my-auto flex min-h-full w-full max-w-3xl flex-col items-center justify-center py-6 text-center">
            {/* Top Brand Banner */}
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#ea580c]/40 bg-[#1e0a05]/90 px-4 py-1.5 shadow-[0_0_20px_rgba(234,88,12,0.35)]">
              <Flame className="h-4 w-4 animate-pulse text-[#f97316]" />
              <span className="text-[11px] font-bold tracking-[0.25em] text-[#fed7aa] uppercase sm:text-xs">
                {tx('KÜLLERDEN DOĞUŞ · PROTOKOL 5139', 'RISE FROM THE ASHES · PROTOCOL 5139', lang)}
              </span>
            </div>

            {/* Large Soaring Phoenix with Wing Flap & Rise Animation */}
            <div className="relative mb-5 flex items-center justify-center">
              <div className="absolute -inset-8 rounded-full bg-gradient-to-t from-[#ea580c]/35 via-[#f97316]/25 to-transparent blur-3xl" />
              <div className="animate-phoenix-soar relative h-64 w-44 sm:h-80 sm:w-56 md:h-96 md:w-64 overflow-hidden rounded-3xl border-2 border-[#f97316]/80 shadow-[0_0_35px_rgba(249,115,22,0.65)]">
                <img
                  src={soaringPhoenix}
                  alt={tx('Küllerden Alevler İçinde Kanat Çırpan Anka Kuşu', 'Phoenix soaring from the ashes', lang)}
                  className="animate-wing-pulse h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#030607] via-[#030607]/60 to-transparent" />
                <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#030607]/40 to-transparent" />
              </div>
            </div>

            {/* Game Title with Fiery Shimmer */}
            <h1 className="animate-title-pulse font-display text-5xl font-black tracking-[0.2em] uppercase text-transparent bg-clip-text bg-gradient-to-b from-[#fffbeb] via-[#fbbf24] to-[#ea580c] sm:text-7xl">
              {tx('KÜLLERDEN', 'FROM THE ASHES', lang)}
            </h1>
            <div className="mt-1 font-mono-num text-sm font-bold tracking-[0.35em] text-[#fca5a5] sm:text-base">
              {tx('ODA 5139 · GİZLİ ZAMAN SIĞINAĞI', 'ROOM 5139 · SECRET TIME BUNKER', lang)}
            </div>

            {/* Lore Card */}
            <p className="mt-4 max-w-xl text-xs leading-relaxed text-[#d4dedc] sm:mt-5 sm:text-sm">
              {lang === 'en' ? (
                <>
                  3 billion years after the ashes of apocalypse, one sealed chamber remains inside frozen Healing Hospital:{' '}
                  <strong className="text-[#fde68a]">Room 5139</strong>. Survive day-night shifts across 11 floors, synthesize the formula in Floor 10’s{' '}
                  <strong className="text-[#22d3ee]">5139 Bio-Lab</strong>, collect{' '}
                  <strong className="text-[#fbbf24]">11 hidden keys</strong>, and break Floor 11’s final seals!
                </>
              ) : (
                <>
                  Kıyametin küllerinden 3 milyar yıl sonra, zamanın donduğu Şifa Hastanesi’nde tek bir oda kaldı:{' '}
                  <strong className="text-[#fde68a]">Oda 5139</strong>. 11 kat boyunca gece-gündüz nöbetlerini atlat, Kat 10’daki{' '}
                  <strong className="text-[#22d3ee]">5139 Biyo-Laboratuvarında</strong> sentez görevini çöz,{' '}
                  <strong className="text-[#fbbf24]">11 gizli anahtarı</strong> topla ve 11. kattaki mühürleri kır!
                </>
              )}
            </p>

            {/* 3 Atmospheric Feature Cards */}
            <div className="mt-5 grid w-full grid-cols-1 gap-2.5 sm:mt-6 sm:grid-cols-3 sm:gap-3">
              <div className="flex flex-col items-center rounded-xl border border-[#7c2d12]/50 bg-[#160a07]/80 p-3 text-center shadow-[inset_0_1px_0_rgba(251,146,60,0.15)] transition-transform hover:scale-[1.02]">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ea580c]/20 text-[#fb923c]">
                  <Flame className="h-4 w-4" />
                </div>
                <div className="mt-2 text-xs font-bold text-[#fde047]">
                  {tx('Küllerden Dış Boyut', 'Outer Ashes Dimension', lang)}
                </div>
                <div className="mt-1 text-[11px] text-[#cbd5e1]/80">
                  {tx(
                    '+3 Milyar yıl sonraki açık dünya, nükleer fırtına ve zaman sığınağı geçidi',
                    '+3B-year open world, nuclear storms, and the time bunker gateway',
                    lang
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center rounded-xl border border-[#0f766e]/40 bg-[#061816]/80 p-3 text-center shadow-[inset_0_1px_0_rgba(45,212,191,0.15)] transition-transform hover:scale-[1.02]">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0d9488]/20 text-[#2dd4bf]">
                  <Clock className="h-4 w-4" />
                </div>
                <div className="mt-2 text-xs font-bold text-[#5eead4]">
                  {tx('Gece / Gündüz Döngüsü', 'Day / Night Cycle', lang)}
                </div>
                <div className="mt-1 text-[11px] text-[#cbd5e1]/80">
                  {tx(
                    'Doktor & hemşire vardiyaları, gece 02:00 mühürleri ve acil durum kodları',
                    'Doctor & nurse shifts, 02:00 AM seals, and emergency codes',
                    lang
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center rounded-xl border border-[#9a3412]/50 bg-[#190a07]/80 p-3 text-center shadow-[inset_0_1px_0_rgba(251,146,60,0.15)] transition-transform hover:scale-[1.02]">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ea580c]/20 text-[#fb923c]">
                  <Layers className="h-4 w-4" />
                </div>
                <div className="mt-2 text-xs font-bold text-[#fde047]">
                  {tx('11 Kat · 15 Sığınak Bölmesi', '11 Floors · 15 Bunker Sectors', lang)}
                </div>
                <div className="mt-1 text-[11px] text-[#cbd5e1]/80">
                  {tx(
                    'Pirinç ok sürgüleri, su kazanları, lazer aynaları ve 6 şifre kâğıdı',
                    'Brass arrow slides, pressure boilers, laser mirrors, and 6 cipher papers',
                    lang
                  )}
                </div>
              </div>
            </div>

            {/* Quick Controls Hint */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-lg border border-[#2a3836]/60 bg-[#081112]/70 px-3 py-1.5 text-[11px] text-[#9cb4b1] sm:mt-5 sm:text-xs">
              {snap.touchDevice ? (
                <>
                  <span className="font-semibold text-[#fde68a]">{tx('Dokunmatik:', 'Touch:', lang)}</span>
                  <span>{tx('Sol Joystick ile Yürü', 'Move with Left Stick', lang)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tx('Ekranı Kaydırarak Bak', 'Swipe to Look', lang)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tx('E: Aç / İncele', 'E: Open / Inspect', lang)}</span>
                </>
              ) : (
                <>
                  <span className="font-semibold text-[#fde68a]">{tx('Klavye & Fare:', 'Keyboard & Mouse:', lang)}</span>
                  <span>{tx('WASD: Yürü', 'WASD: Walk', lang)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tx('Fare: Bak', 'Mouse: Look', lang)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tx('E: Etkileşim', 'E: Interact', lang)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tx('Shift: Koş', 'Shift: Sprint', lang)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{tx('F: Fener', 'F: Flashlight', lang)}</span>
                </>
              )}
            </div>

            {/* Player Identity & Appearance Customization (switches automatically for Outer World!) */}
            <CharacterCustomizeCard
              profile={snap.playerProfile}
              isOuterWorld={Boolean(snap.saveSummary?.worldsMerged)}
              onChange={(patch) => engineRef.current?.setPlayerProfile(patch)}
            />

            {/* Action Buttons: Continue or New Game */}
            {snap.hasSave && snap.saveSummary ? (
              <div className="mt-6 flex w-full max-w-lg flex-col items-center gap-3 sm:mt-7">
                <div className="w-full rounded-xl border border-[#f97316]/50 bg-[#160a06]/95 p-3.5 text-left shadow-[0_0_20px_rgba(234,88,12,0.2)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#fdba74]">
                      <Save className="h-3.5 w-3.5 text-[#fb923c]" />
                      {tx('Kayıtlı İlerleme', 'Saved Progress', lang)}
                      {snap.saveSummary.playerName ? ` · ${snap.saveSummary.playerName}` : ''}
                    </span>
                    <span className="font-mono-num text-[11px] text-[#9cb4b1]">
                      {new Date(snap.saveSummary.savedAt).toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#e2ecea]">
                    <span className="font-semibold text-[#fde68a]">{snap.saveSummary.locationLabel}</span>
                    <span className="text-[#5e7874]" aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#fbbf24]">
                      {tx('Anahtar:', 'Keys:', lang)} {snap.saveSummary.keysFound}/{snap.keys.length}
                    </span>
                    <span className="text-[#5e7874]" aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#9cb4b1]">
                      {tx('Süre:', 'Time:', lang)} {formatTime(snap.saveSummary.elapsedSeconds)}
                    </span>
                    {snap.saveSummary.worldsMerged && (
                      <span className="rounded bg-[#7c2d12] px-1.5 py-0.5 text-[10px] font-bold text-[#fed7aa]">
                        {tx('2. BÖLÜM · DIŞ DÜNYA', 'CHAPTER 2 · OUTER WORLD', lang)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => { void engineRef.current?.continueFromSave(); }}
                    className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d97706] via-[#ea580c] to-[#dc2626] px-7 py-3.5 text-sm font-bold text-white shadow-[0_0_30px_rgba(234,88,12,0.6)] transition-all hover:scale-105 hover:shadow-[0_0_45px_rgba(249,115,22,0.85)] active:scale-95 sm:text-base"
                  >
                    <Play className="h-5 w-5 fill-current" />
                    <span>{tx('Kayıtlı Oyuna Devam Et', 'Continue Saved Game', lang)}</span>
                  </button>

                  <button
                    onClick={() => { void engineRef.current?.startNewGame(snap.playerProfile); }}
                    className="flex items-center gap-2 rounded-xl border border-[#4fd1c5]/60 bg-[#0e2725] px-5 py-3.5 text-sm font-semibold text-[#dbe8e6] transition-all hover:bg-[#153a37] active:scale-95"
                  >
                    <KeyRound className="h-4 w-4 text-[#4fd1c5]" />
                    <span>{tx('Yeni Oyun', 'New Game', lang)}</span>
                  </button>

                  <button
                    onClick={() => engineRef.current?.deleteSave()}
                    title={tx('Kayıtlı Oyunu Sil', 'Delete Saved Game', lang)}
                    className="flex items-center gap-1.5 rounded-xl border border-[#7f1d1d]/60 bg-[#1a080a] px-3.5 py-3.5 text-xs font-semibold text-[#fca5a5] transition-colors hover:bg-[#2c0e11]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>{tx('Kaydı Sil', 'Delete Save', lang)}</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => { void engineRef.current?.startNewGame(snap.playerProfile); }}
                className="mt-6 flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#d97706] via-[#ea580c] to-[#dc2626] px-9 py-4 text-base font-bold text-white shadow-[0_0_35px_rgba(234,88,12,0.7)] transition-all hover:scale-105 hover:shadow-[0_0_55px_rgba(249,115,22,0.95)] active:scale-95 sm:mt-7 sm:px-11 sm:text-lg"
              >
                <Flame className="h-5 w-5 animate-bounce text-[#fef08a]" />
                <span>{tx('Küllerden Dünyasına Gir', 'Enter From the Ashes', lang)}</span>
              </button>
            )}

            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setShowIntroTrailer(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#334155]/80 bg-[#0a1214]/80 px-3.5 py-1.5 text-xs font-medium text-[#cbd5e1] transition-colors hover:border-[#f97316]/70 hover:text-white"
              >
                <Play className="h-3.5 w-3.5 text-[#fb923c]" />
                <span>{tx('Fragmanı Tekrar İzle', 'Replay Trailer', lang)}</span>
              </button>

              {snap.saveSummary?.worldsMerged && (
                <button
                  type="button"
                  onClick={() => setShowOuterTrailerPreview(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#f59e0b]/60 bg-[#1a1007]/85 px-3.5 py-1.5 text-xs font-semibold text-[#fde68a] transition-colors hover:border-[#fbbf24] hover:text-white"
                >
                  <Flame className="h-3.5 w-3.5 text-[#f97316]" />
                  <span>{tx('Dış Dünya Fragmanı', 'Outer World Trailer', lang)}</span>
                </button>
              )}
            </div>

            {/* Version Display in start screen flow (always visible above banner) */}
            <div className="mt-3 text-center font-mono-num text-xs font-medium text-white/45">
              v1.0.{import.meta.env.VITE_APP_VERSION || 'dev'}
            </div>

            {/* Generous bottom clearance spacer so all buttons scroll comfortably above the bottom AdMob banner */}
            <div className="h-32 w-full shrink-0 pointer-events-none" aria-hidden="true" />
          </div>
        </div>
      )}

      {/* Orientation-Aware Intro Trailer Overlay */}
      {showIntroTrailer && (!snap || !snap.started) && (
        <IntroTrailerOverlay onFinish={() => setShowIntroTrailer(false)} />
      )}

      {/* Outer World Trailer Preview from Start Screen */}
      {showOuterTrailerPreview && snap && !snap.started && (
        <OuterWorldTrailerOverlay
          playerName={snap.playerProfile.name}
          playerGender={snap.playerProfile.gender}
          initialMuted={snap.muted}
          isPreview
          onFinish={() => setShowOuterTrailerPreview(false)}
        />
      )}

      {/* Hospital Scene Chunked Loading Overlay */}
      {snap?.sceneLoading && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#030607]/98 px-6 text-center backdrop-blur-md">
          <div className="flex w-full max-w-sm flex-col items-center rounded-2xl border border-[#ea580c]/45 bg-[#0c1112]/95 p-6 shadow-[0_0_40px_rgba(234,88,12,0.22)]">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#f97316]/50 bg-[#1c0b05]">
              <Loader2 className="h-7 w-7 animate-spin text-[#fb923c]" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold tracking-wide text-[#fde68a]">
              {tx('Yükleniyor...', 'Loading...', lang)}
            </h2>
            <p className="mt-1 text-xs font-medium text-[#cbd5e1]">
              {snap.loadingMessage || tx('Hastane sahnesi hazırlanıyor...', 'Preparing hospital scene...', lang)}
            </p>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#1a2426]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#ea580c] via-[#f59e0b] to-[#fbbf24] transition-[width] duration-200"
                style={{ width: `${Math.max(5, Math.min(100, snap.loadingProgress))}%` }}
              />
            </div>
            <div className="mt-2 font-mono-num text-[11px] font-semibold text-[#94a3b8]">
              {Math.round(snap.loadingProgress)}%
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {snap?.elevatorOpen && (
        <ElevatorModal
          currentFloor={snap.floor}
          inBasement={snap.inBasement}
          worldsMerged={snap.worldsMerged}
          basementVisited={snap.basementVisited}
          basementCoreFound={snap.basementCoreFound}
          basementHiddenKeyFound={snap.basementHiddenKeyFound}
          unlockedFloors={snap.unlockedFloors}
          keys={snap.keys}
          elevatorAdPending={snap.elevatorAdPending}
          elevatorAdWatchedFloors={snap.elevatorAdWatchedFloors}
          onSelectFloor={(f) => { void engineRef.current?.selectElevatorFloor(f); }}
          onSelectBasement={() => engineRef.current?.selectBasementElevator()}
          onClose={() => engineRef.current?.closeElevator()}
        />
      )}

      {snap?.journalOpen && (
        <JournalModal
          playerProfile={snap.playerProfile}
          hospitalTimeStr={snap.hospitalTimeStr}
          dayPhaseLabel={snap.dayPhaseLabel}
          flashlightBattery={snap.flashlightBattery}
          keys={snap.keys}
          pdaFound={snap.pdaFound}
          papers5139={snap.papers5139}
          staffItems={snap.staffItems}
          staffSchedules={snap.staffSchedules}
          unlockedFloors={snap.unlockedFloors}
          hiddenDoorsFound={snap.hiddenDoorsFound}
          hiddenDoorsTotal={snap.hiddenDoorsTotal}
          basementVisited={snap.basementVisited}
          worldsMerged={snap.worldsMerged}
          basementClues={snap.basementClues}
          basementCoreFound={snap.basementCoreFound}
          basementHiddenKeyFound={snap.basementHiddenKeyFound}
          hasEcho5132={snap.hasEcho5132}
          code5132Revealed={snap.code5132Revealed}
          code5132Value={snap.code5132Value}
          onAdvanceHours={(h) => engineRef.current?.advanceTimeHours(h)}
          onOpenPaper={(id) => engineRef.current?.openPaper(id)}
          onSaveGame={handleManualSave}
          onWatchAdRecharge={handleWatchBatteryAd}
          onClose={() => engineRef.current?.toggleJournal()}
        />
      )}

      {snap?.activePaper && (
        <PaperModal
          paper={snap.activePaper}
          collectedCount={papersFound}
          totalCount={snap.papers5139.length}
          onClose={() => engineRef.current?.closePaper()}
        />
      )}

      {snap?.activePuzzle && (
        <PuzzleModal
          puzzle={snap.activePuzzle}
          onSolve={() => engineRef.current?.solveActivePuzzle()}
          onClose={() => engineRef.current?.closePuzzle()}
          onSound={(type, pitch) => engineRef.current?.playSound(type, pitch)}
        />
      )}

      {snap?.confrontationOpen && (
        <ConfrontationModal
          stage={snap.confrontationStage}
          replyText={snap.confrontationReply}
          playerName={snap.playerProfile.name}
          onChoose={(c) => engineRef.current?.chooseConfrontation(c)}
        />
      )}

      {snap && snap.cutscenePhase !== 'none' && (
        <ComaCutsceneOverlay phase={snap.cutscenePhase} yearsElapsed={snap.cutsceneYears} />
      )}

      {snap?.started && snap?.inKullerden && !snap.over && snap.outerTrailerPending && (
        <OuterWorldTrailerOverlay
          playerName={snap.playerProfile.name}
          playerGender={snap.playerProfile.gender}
          initialMuted={snap.muted}
          onFinish={() => engineRef.current?.dismissOuterTrailer()}
        />
      )}

      {snap?.started && snap?.inKullerden && !snap.over && !snap.outerTrailerPending && (
        <KullerdenOverlay
          playerProfile={snap.playerProfile}
          onUpdateProfile={(patch) => engineRef.current?.setPlayerProfile(patch)}
          onExitToMainMenu={() => {
            engineRef.current?.exitToMainMenu();
            handleToggleMenu(false);
          }}
          onOpenGameMenu={(tab) => {
            handleToggleMenu(true, tab);
          }}
        />
      )}

      {/* Ending Overlay */}
      {snap?.over && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#030506]/95 px-4 pt-4 pb-32 text-center sm:px-6 sm:pt-6 sm:pb-36">
          <div className="my-auto flex max-w-lg flex-col items-center rounded-xl border border-[#2a3f3d] bg-[#0a1112] p-6 sm:p-8">
            <h1 className="font-display text-3xl font-bold tracking-wider text-[#7fe0d0] sm:text-4xl">
              {snap.endingTitle}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#c6d6d3] sm:text-base">
              {snap.endingText}
            </p>
            <div className="font-mono-num mt-5 flex flex-wrap items-center justify-center gap-3 text-xs text-[#8aa3a0]">
              <span>{tx('Anahtar:', 'Keys:', lang)} {keysFound}/{snap.keys.length}</span>
              <span aria-hidden="true">·</span>
              <span>{tx('5139 Kâğıdı:', '5139 Papers:', lang)} {papersFound}/{snap.papers5139.length}</span>
              <span aria-hidden="true">·</span>
              <span>{tx('Oda Eşyası:', 'Room Items:', lang)} {staffItemsFound}/{snap.staffItems.length}</span>
              <span aria-hidden="true">·</span>
              <span>{tx('Gizli Kapı:', 'Secret Doors:', lang)} {snap.hiddenDoorsFound}/{snap.hiddenDoorsTotal}</span>
              <span aria-hidden="true">·</span>
              <span>{tx('Süre:', 'Time:', lang)} {formatTime(snap.elapsedSeconds)}</span>
            </div>
            <button
              onClick={handleRestartAfterEnding}
              className="mt-7 rounded-lg border border-[#4fd1c5] bg-[#11423e] px-7 py-2.5 text-sm font-semibold text-white hover:bg-[#175953]"
            >
              {tx('Tekrar Oyna', 'Play Again', lang)}
            </button>
          </div>
        </div>
      )}
      {/* Collapsible Game & System Menu Modal */}
      <GameMenuModal
        isOpen={Boolean(menuOpen || snap?.menuOpen)}
        initialTab={menuInitialTab}
        isPlaying={Boolean(snap?.started && !snap.over)}
        muted={Boolean(snap?.muted)}
        saveFlash={saveFlash}
        lastSavedAt={snap?.lastSavedAt}
        onLanguageChange={() => engineRef.current?.refreshLanguage()}
        onClose={() => handleToggleMenu(false)}
        onResume={() => handleToggleMenu(false)}
        onSave={handleManualSave}
        onToggleMute={() => engineRef.current?.toggleMute()}
        onReturnToMainMenu={() => {
          engineRef.current?.exitToMainMenu();
          handleToggleMenu(false);
        }}
        onRestart={handleRestartAfterEnding}
      />

      {/* Version Display in bottom-right corner during active gameplay */}
      {snap?.started && !snap.over && (
        <div className="fixed bottom-2 right-3 z-30 pointer-events-none font-mono-num text-[11px] text-white/30">
          v1.0.{import.meta.env.VITE_APP_VERSION || 'dev'}
        </div>
      )}
    </div>
  );
}
