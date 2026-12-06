import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Flame,
  Flashlight,
  KeyRound,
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
} from 'lucide-react';
import { ComaCutsceneOverlay } from './components/ComaCutsceneOverlay';
import { ConfrontationModal } from './components/ConfrontationModal';
import { ElevatorModal } from './components/ElevatorModal';
import { JournalModal } from './components/JournalModal';
import { KullerdenOverlay } from './components/KullerdenOverlay';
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

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new HospitalEngine(el, (nextSnap) => {
      setSnap(nextSnap);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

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
                      ? 'Bodrum · +3 Milyar Yıl'
                      : snap.outsideHospital
                      ? 'Hastane Bahçesi'
                      : snap.floorMeta.name}
                  </span>
                  <span className="text-[#5e7874]" aria-hidden="true">·</span>
                  <span style={{ color: snap.inBasement ? '#34d399' : snap.floorMeta.accentCss }}>
                    {snap.inBasement
                      ? snap.worldsMerged
                        ? 'Birleşik Zaman Sığınağı'
                        : 'Zaman Sığınağı'
                      : snap.outsideHospital
                      ? '112 Girişi'
                      : snap.floorMeta.difficultyLabel}
                  </span>
                  {snap.worldsMerged && !snap.inBasement && (
                    <span className="text-[11px] font-semibold text-[#34d399]">· Birleşik Boyut</span>
                  )}
                </div>

                <div className="font-mono-num flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#bfd2cf] sm:text-xs">
                  <span className="inline-flex items-center gap-1 text-[#fde68a]">
                    {renderPhaseIcon()}
                    <span>{snap.hospitalTimeStr}</span>
                    <span className="text-[#cbd5e1]">({snap.dayPhaseLabel})</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#fbbf24]">Anahtar {keysFound}/10</span>
                  <span aria-hidden="true">·</span>
                  <span>Kapı {snap.hiddenDoorsFound}/{snap.hiddenDoorsTotal}</span>
                  <span className="hidden sm:inline" aria-hidden="true">·</span>
                  <span className="hidden sm:inline text-[#fde68a]">5139 Kâğıdı {papersFound}/10</span>
                  <span aria-hidden="true">·</span>
                  <span>Oda {staffItemsFound}/10</span>
                </div>

                <div className="mt-0.5 line-clamp-2 max-w-md text-[11px] font-medium text-[#7fe0d0] sm:text-xs">
                  Hedef: {snap.currentObjective}
                </div>

                {(snap.trippedBreakerFloors.includes(snap.floor) || snap.emergencyCodeActive) && (
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    {snap.trippedBreakerFloors.includes(snap.floor) && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#f59e0b]/50 bg-[#271806]/90 px-2 py-0.5 text-[#fde68a]">
                        <Zap className="h-3 w-3 text-[#f59e0b]" />
                        <span>Sigorta Attı · Asansör yanındaki panoyu kaldır</span>
                      </span>
                    )}
                    {snap.emergencyCodeActive && (
                      <span className="inline-flex items-center gap-1 rounded border border-[#ef4444]/60 bg-[#2a090d]/90 px-2 py-0.5 text-[#fecdd3]">
                        <AlertTriangle className="h-3 w-3 text-[#f87171]" />
                        <span>
                          {snap.emergencyCodeActive === 'blue'
                            ? 'Mavi Kod Aktif'
                            : snap.emergencyCodeActive === 'crimson'
                            ? 'Kırmızı Kod 5139'
                            : 'Sarı Kod · Güç Uyarısı'}
                        </span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Top-Right Utility Controls */}
              <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                {snap.worldsMerged && (
                  <button
                    onClick={() => engineRef.current?.enterKullerden()}
                    title="Küllerden 3D Dış Dünyasına Geç"
                    className="flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#f0a830]/75 bg-[#241908]/90 px-2.5 text-xs font-semibold text-[#ffe4ad] transition-colors hover:border-[#ffd9a0] hover:bg-[#33230b] sm:px-3"
                  >
                    <Flame className="h-3.5 w-3.5 text-[#f0a830]" />
                    <span>Dış Dünya</span>
                  </button>
                )}

                <button
                  onClick={handleManualSave}
                  title="İlerlemeyi Kaydet"
                  className={`flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-2.5 text-xs font-medium transition-colors sm:px-3 ${
                    saveFlash
                      ? 'border-[#34d399] bg-[#0d2e22] text-[#6ee7b7]'
                      : 'border-[#2a3f3d] bg-[#0a1213]/85 text-[#cfe0dd] hover:border-[#34d399] hover:text-white'
                  }`}
                >
                  {saveFlash ? <Check className="h-3.5 w-3.5 text-[#34d399]" /> : <Save className="h-3.5 w-3.5" />}
                  <span>{saveFlash ? 'Kaydedildi' : 'Kaydet'}</span>
                </button>

                <button
                  onClick={() => engineRef.current?.toggleJournal()}
                  title="Çanta, Nöbet Saatleri & Notlar (Tab)"
                  className="flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#2a3f3d] bg-[#0a1213]/85 px-2.5 text-xs font-medium text-[#cfe0dd] hover:border-[#4fd1c5] hover:text-white sm:px-3"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Çanta</span>
                </button>

                <button
                  onClick={() => engineRef.current?.toggleFlashlight()}
                  title="El Feneri (L / F)"
                  className={`flex h-9 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border px-2.5 text-xs font-medium transition-colors sm:px-3 ${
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
                  title={snap.muted ? 'Sesi Aç' : 'Sesi Kapat'}
                  aria-label={snap.muted ? 'Sesi Aç' : 'Sesi Kapat'}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#2a3f3d] bg-[#0a1213]/85 text-[#cfe0dd] hover:border-[#4fd1c5]"
                >
                  {snap.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Dynamic Day-Night PA Announcement / Night Emergency Code Banner */}
            {snap.activeAnnouncement && (
              <div
                key={snap.activeAnnouncement.id}
                className={`mx-auto flex w-full max-w-xl items-start gap-2.5 rounded-lg border px-3.5 py-2 text-xs shadow-lg sm:text-sm ${
                  snap.activeAnnouncement.mode === 'night_code'
                    ? 'border-[#ef4444]/70 bg-[#1c070b]/92 text-[#fecdd3]'
                    : snap.activeAnnouncement.mode === 'breaker'
                    ? 'border-[#f59e0b]/70 bg-[#1d1406]/92 text-[#fef3c7]'
                    : 'border-[#2dd4bf]/55 bg-[#081718]/90 text-[#d1fae5]'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {snap.activeAnnouncement.mode === 'night_code' ? (
                    <AlertTriangle className="h-4 w-4 text-[#f87171]" />
                  ) : snap.activeAnnouncement.mode === 'breaker' ? (
                    <Zap className="h-4 w-4 text-[#fbbf24]" />
                  ) : (
                    <Radio className="h-4 w-4 text-[#5eead4]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                    <span>
                      {snap.activeAnnouncement.mode === 'day_pa'
                        ? `Hastane Hoparlörü · ${snap.activeAnnouncement.title}`
                        : snap.activeAnnouncement.title}
                    </span>
                    {snap.activeAnnouncement.floorTag && (
                      <span className="font-mono-num opacity-75">
                        · {snap.activeAnnouncement.floorTag}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs leading-snug opacity-95">
                    {snap.activeAnnouncement.text}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Center Crosshair */}
          {!snap.paused && (
            <div className="pointer-events-none fixed left-1/2 top-1/2 z-20 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/60" />
          )}

          {/* Interaction Prompt */}
          {snap.promptText && !snap.paused && (
            <button
              type="button"
              onClick={() => engineRef.current?.triggerInteract()}
              className="pointer-events-auto fixed bottom-44 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#3a5c58] bg-[#081011]/90 px-3.5 py-1.5 text-xs font-medium text-[#e8f5f3] sm:bottom-36 sm:text-sm"
            >
              {snap.promptText}
            </button>
          )}

          {/* Dialogue / Narration Bar (sits cleanly above joystick & radial buttons) */}
          {snap.dialogue && (
            <div
              className={`pointer-events-none fixed bottom-32 left-1/2 z-20 w-[min(480px,90vw)] -translate-x-1/2 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed sm:bottom-20 sm:px-4 sm:py-3 sm:text-sm ${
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

      {/* Start Screen Overlay (scrollable on small mobile viewports) */}
      {snap && !snap.started && (
        <div className="fixed inset-0 z-40 flex overflow-y-auto bg-[#040708]/88 p-4 sm:p-6">
          <div className="m-auto flex w-full max-w-2xl flex-col items-center py-4 text-center">
            <div className="mb-1.5 flex items-center gap-2 text-[11px] font-medium tracking-widest text-[#7fe0d0] sm:text-xs">
              <span>ŞİFA HASTANESİ</span>
              <span aria-hidden="true">·</span>
              <span>10 KATLI KAÇIŞ</span>
            </div>

            <h1 className="font-display text-5xl font-bold tracking-[0.22em] text-[#e8f5f3] sm:text-7xl">
              5139
            </h1>

            <p className="mt-3 max-w-xl text-xs leading-relaxed text-[#acc0bd] sm:mt-4 sm:text-base">
              112 ambulans avlusundan otomatik cam kapıyla içeri gir. Gerçekçi{' '}
              <strong className="text-[#fde68a]">gündüz–gece döngüsü</strong> ilerlerken 10 kat boyunca{' '}
              <strong className="text-[#fbbf24]">10 gizli kapıyı</strong> ve{' '}
              <strong className="text-[#fbbf24]">10 anahtarı</strong> topla. Doktor ve hemşirelerin çıkma saatlerinde odalarına girip{' '}
              <strong className="text-[#7fe0d0]">5139 şifre kâğıtlarını</strong> oku; 10. kattaki{' '}
              <strong className="text-[#fb7185]">2 zorlu mührü</strong> kırıp Oda 5139’u aç!
            </p>

            {/* 10 Floor Progression Summary */}
            <div className="mt-5 grid w-full grid-cols-2 gap-1.5 text-left sm:mt-6 sm:grid-cols-5 sm:gap-2">
              {[
                { f: 'Kat 1 · Acil', d: 'Boru Ağı' },
                { f: 'Kat 2 · Radyoloji', d: 'Röntgen Kodu' },
                { f: 'Kat 3 · Yoğun Bakım', d: 'Çark Kilidi' },
                { f: 'Kat 4 · Ameliyathane', d: 'Boru Ağı' },
                { f: 'Kat 5 · Psikiyatri', d: '02:00 Çarkı' },
                { f: 'Kat 6 · Biyokimya', d: 'Boru & Vana Ağı' },
                { f: 'Kat 7 · Karantina', d: 'Çark Kilidi' },
                { f: 'Kat 8 · Nöroloji', d: 'Boru Ağı' },
                { f: 'Kat 9 · Başhekimlik', d: 'Arşiv Şifresi' },
                { f: 'Kat 10 · 3 Oda Final', d: 'Boru & Çark + 5139' },
              ].map((item) => (
                <div
                  key={item.f}
                  className="rounded-lg border border-[#1d2e2c] bg-[#091112]/90 px-2.5 py-1.5"
                >
                  <div className="text-[11px] font-semibold text-[#dcebe8]">{item.f}</div>
                  <div className="mt-0.5 text-[10px] text-[#7c9995]">{item.d}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] text-[#88a39f] sm:mt-5 sm:gap-3 sm:text-xs">
              {snap.touchDevice ? (
                <>
                  <span>Sol Joystick: Yürü</span>
                  <span aria-hidden="true">·</span>
                  <span>Ekran Sürükle: Bak</span>
                  <span aria-hidden="true">·</span>
                  <span>E: Aç / Saklan</span>
                  <span aria-hidden="true">·</span>
                  <span>Koş & Fener</span>
                </>
              ) : (
                <>
                  <span>WASD: Yürü</span>
                  <span aria-hidden="true">·</span>
                  <span>Fare: Bak</span>
                  <span aria-hidden="true">·</span>
                  <span>E: Aç / Saklan</span>
                  <span aria-hidden="true">·</span>
                  <span>Shift: Koş</span>
                  <span aria-hidden="true">·</span>
                  <span>F: Fener</span>
                  <span aria-hidden="true">·</span>
                  <span>Tab / C: Çanta</span>
                </>
              )}
            </div>

            {snap.hasSave && snap.saveSummary ? (
              <div className="mt-5 flex w-full max-w-lg flex-col items-center gap-3 sm:mt-7">
                <div className="w-full rounded-xl border border-[#34d399]/50 bg-[#081a15]/95 p-3.5 text-left">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6ee7b7]">
                      Kayıtlı İlerleme Bulundu
                    </span>
                    <span className="font-mono-num text-[11px] text-[#9cb4b1]">
                      {new Date(snap.saveSummary.savedAt).toLocaleString('tr-TR', {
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
                    <span className="font-mono-num text-[#fbbf24]">Anahtar: {snap.saveSummary.keysFound}/10</span>
                    <span className="text-[#5e7874]" aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#9cb4b1]">Süre: {formatTime(snap.saveSummary.elapsedSeconds)}</span>
                    {snap.saveSummary.worldsMerged && (
                      <span className="rounded bg-[#064e3b] px-1.5 py-0.5 text-[10px] font-bold text-[#6ee7b7]">
                        BİRLEŞİK EVREN
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    onClick={() => engineRef.current?.continueFromSave()}
                    className="flex items-center gap-2 rounded-lg border border-[#34d399] bg-[#0e4231] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#145c45] sm:text-base"
                  >
                    <Play className="h-4 w-4" />
                    <span>Kayıtlı Oyuna Devam Et</span>
                  </button>

                  <button
                    onClick={() => engineRef.current?.start()}
                    className="flex items-center gap-2 rounded-lg border border-[#4fd1c5]/70 bg-[#11312e] px-5 py-3 text-sm font-semibold text-[#dbe8e6] transition-colors hover:bg-[#174642]"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>Yeni Oyun</span>
                  </button>

                  <button
                    onClick={() => engineRef.current?.deleteSave()}
                    title="Kayıtlı Oyunu Sil"
                    className="flex items-center gap-1.5 rounded-lg border border-[#7f1d1d]/70 bg-[#1c090b] px-3.5 py-3 text-xs font-semibold text-[#fca5a5] transition-colors hover:bg-[#2c0e11]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Kaydı Sil</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => engineRef.current?.start()}
                className="mt-5 flex items-center gap-2 rounded-lg border border-[#4fd1c5] bg-[#11423e] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#175953] sm:mt-7 sm:px-8 sm:text-base"
              >
                <KeyRound className="h-4 w-4" />
                <span>Hastaneye Gir</span>
              </button>
            )}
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
          onSelectFloor={(f) => engineRef.current?.selectElevatorFloor(f)}
          onSelectBasement={() => engineRef.current?.selectBasementElevator()}
          onSelectKullerden={() => engineRef.current?.enterKullerden()}
          onClose={() => engineRef.current?.closeElevator()}
        />
      )}

      {snap?.journalOpen && (
        <JournalModal
          hospitalTimeStr={snap.hospitalTimeStr}
          dayPhaseLabel={snap.dayPhaseLabel}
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
          onAdvanceHours={(h) => engineRef.current?.advanceTimeHours(h)}
          onOpenPaper={(id) => engineRef.current?.openPaper(id)}
          onSaveGame={handleManualSave}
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
          onChoose={(c) => engineRef.current?.chooseConfrontation(c)}
        />
      )}

      {snap && snap.cutscenePhase !== 'none' && (
        <ComaCutsceneOverlay phase={snap.cutscenePhase} yearsElapsed={snap.cutsceneYears} />
      )}

      {snap?.inKullerden && !snap.over && (
        <KullerdenOverlay
          onReturnToHospital={() => engineRef.current?.returnFromKullerden('hospital')}
          onReturnToBasement={() => engineRef.current?.returnFromKullerden('basement')}
        />
      )}

      {/* Ending Overlay */}
      {snap?.over && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#030506]/95 p-4 text-center sm:p-6">
          <div className="flex max-w-lg flex-col items-center rounded-xl border border-[#2a3f3d] bg-[#0a1112] p-6 sm:p-8">
            <h1 className="font-display text-3xl font-bold tracking-wider text-[#7fe0d0] sm:text-4xl">
              {snap.endingTitle}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#c6d6d3] sm:text-base">
              {snap.endingText}
            </p>
            <div className="font-mono-num mt-5 flex flex-wrap items-center justify-center gap-3 text-xs text-[#8aa3a0]">
              <span>Anahtar: {keysFound}/10</span>
              <span aria-hidden="true">·</span>
              <span>5139 Kâğıdı: {papersFound}/10</span>
              <span aria-hidden="true">·</span>
              <span>Oda Eşyası: {staffItemsFound}/10</span>
              <span aria-hidden="true">·</span>
              <span>Gizli Kapı: {snap.hiddenDoorsFound}/{snap.hiddenDoorsTotal}</span>
              <span aria-hidden="true">·</span>
              <span>Süre: {formatTime(snap.elapsedSeconds)}</span>
            </div>
            <button
              onClick={() => engineRef.current?.restart()}
              className="mt-7 rounded-lg border border-[#4fd1c5] bg-[#11423e] px-7 py-2.5 text-sm font-semibold text-white hover:bg-[#175953]"
            >
              Tekrar Oyna
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
