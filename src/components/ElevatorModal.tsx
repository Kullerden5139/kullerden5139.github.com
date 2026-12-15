import React from 'react';
import { ArrowDown, ArrowUp, KeyRound, Loader2, Lock, PlayCircle } from 'lucide-react';
import { FLOOR_META } from '../game/floors';
import { translateHospitalFloorMeta } from '../game/hospitalEn';
import { tx, useAppLang } from '../game/i18n';
import type { FloorId, KeyDef } from '../game/types';

interface ElevatorModalProps {
  currentFloor: FloorId;
  inBasement: boolean;
  worldsMerged: boolean;
  basementVisited: boolean;
  basementCoreFound: boolean;
  basementHiddenKeyFound: boolean;
  unlockedFloors: FloorId[];
  keys: KeyDef[];
  elevatorAdPending?: boolean;
  elevatorAdWatchedFloors?: FloorId[];
  onSelectFloor: (floor: FloorId) => void;
  onSelectBasement: () => void;
  onClose: () => void;
}

export const ElevatorModal: React.FC<ElevatorModalProps> = ({
  currentFloor,
  inBasement,
  worldsMerged,
  basementVisited,
  basementCoreFound,
  basementHiddenKeyFound,
  unlockedFloors,
  keys,
  elevatorAdPending = false,
  elevatorAdWatchedFloors,
  onSelectFloor,
  onSelectBasement,
  onClose,
}) => {
  const [lang] = useAppLang();
  const floors: FloorId[] = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#030506]/88 p-3 backdrop-blur-sm sm:p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border-2 border-[#475569]/70 bg-gradient-to-b from-[#1e2629] via-[#12191b] to-[#0a1012] p-4 shadow-[0_0_50px_rgba(0,0,0,0.85)] sm:p-6">
        {/* Brushed Steel Header + Digital 7-Segment Style Display */}
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#334155] bg-[#070d0e] p-3.5 shadow-inner">
          <div>
            <div className="text-[11px] font-bold tracking-[0.2em] text-[#7fe0d0] uppercase">
              {worldsMerged
                ? tx('BİRLEŞİK ZAMAN ASANSÖRÜ', 'MERGED TIME ELEVATOR', lang)
                : tx('ŞİFA HASTANESİ ASANSÖR PANELİ', 'SIFA HOSPITAL ELEVATOR PANEL', lang)}
            </div>
            <div className="mt-0.5 text-xs text-[#94a3b8]">
              {tx('Gitmek istediğin katın numarasına bas', 'Press the floor number you want to go to', lang)}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-lg border border-[#f59e0b]/40 bg-[#140e04] px-3 py-1.5 font-mono-num">
              {!inBasement && currentFloor < 11 && <ArrowUp className="h-3.5 w-3.5 text-[#fbbf24]" />}
              {!inBasement && currentFloor > 1 && <ArrowDown className="h-3.5 w-3.5 text-[#fbbf24]" />}
              <span className="text-lg font-black tracking-wider text-[#fde68a]">
                {inBasement ? 'B' : tx(`KAT ${currentFloor}`, `FL ${currentFloor}`, lang)}
              </span>
            </div>
            <div className="hidden text-right font-mono-num text-[11px] text-[#fbbf24] sm:block">
              <KeyRound className="mr-1 inline h-3 w-3" />
              {keys.filter((k) => k.found).length}/{keys.length}
            </div>
          </div>
        </div>

        {elevatorAdPending && (
          <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-[#f59e0b]/60 bg-[#1f1407] px-3.5 py-2.5 text-xs font-semibold text-[#fde68a]">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#fbbf24]" />
            <span>{tx('Ödüllü video reklam hazırlanıyor...', 'Preparing rewarded video ad...', lang)}</span>
          </div>
        )}

        {/* Special Dimension / Basement Buttons */}
        {(worldsMerged || basementVisited) && (
          <button
            onClick={() => !inBasement && !elevatorAdPending && onSelectBasement()}
            disabled={inBasement || elevatorAdPending}
            className={`mb-3 flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all ${
              inBasement
                ? 'cursor-default border-[#34d399] bg-[#0b241d]'
                : elevatorAdPending
                ? 'cursor-not-allowed border-[#2dd4bf]/30 bg-[#0d1f1b]/60 opacity-60'
                : 'border-[#2dd4bf]/60 bg-[#0d1f1b] hover:border-[#5eead4] hover:bg-[#122a24] active:scale-[0.99]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3 pr-2">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 font-mono-num text-base font-black ${
                  inBasement
                    ? 'border-[#34d399] bg-[#064e3b] text-[#a7f3d0] shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                    : 'border-[#2dd4bf] bg-[#091c18] text-[#5eead4]'
                }`}
              >
                B
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#a7f3d0]">
                  {tx('Bodrum · +3 Milyar Yıl', 'Basement · +3 Billion Years', lang)}
                </div>
                <div className="truncate text-[11px] text-[#7fb5a6]">
                  {tx('Zaman Sığınağı · Çekirdek', 'Time Bunker · Core', lang)}{' '}
                  {basementCoreFound ? '✓' : '·'} · {tx('Anahtar', 'Key', lang)}{' '}
                  {basementHiddenKeyFound ? '✓' : '·'}
                </div>
              </div>
            </div>
            {inBasement && (
              <span className="shrink-0 text-[10px] font-bold text-[#34d399]">
                {tx('BURADASIN', 'YOU ARE HERE', lang)}
              </span>
            )}
          </button>
        )}

        {/* Tactile Numbered Elevator Button Matrix (11 down to 1) */}
        <div className="grid grid-cols-2 gap-2.5">
          {floors.map((fid) => {
            const meta = translateHospitalFloorMeta(FLOOR_META[fid], lang);
            const unlocked = unlockedFloors.includes(fid);
            const isCurrent = !inBasement && fid === currentFloor;
            const floorKey = keys.find((k) => k.floor === fid);
            const needsFirstAscentAd =
              unlocked &&
              fid > 1 &&
              !isCurrent &&
              Boolean(elevatorAdWatchedFloors && !elevatorAdWatchedFloors.includes(fid));

            return (
              <button
                key={fid}
                onClick={() => !isCurrent && !elevatorAdPending && onSelectFloor(fid)}
                disabled={isCurrent || elevatorAdPending}
                className={`group flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                  isCurrent
                    ? 'cursor-default border-[#4fd1c5] bg-[#102927] shadow-[0_0_16px_rgba(79,209,197,0.22)]'
                    : elevatorAdPending
                    ? 'cursor-not-allowed border-[#334155]/50 bg-[#0d1416] opacity-55'
                    : unlocked
                    ? 'border-[#334155] bg-[#10181b] hover:border-[#fbbf24] hover:bg-[#172226] active:scale-[0.98]'
                    : 'border-[#261c20] bg-[#0b0d0f] opacity-65 hover:border-[#7f1d1d]'
                }`}
              >
                {/* Illuminated Metallic Round Floor Number Button */}
                <span
                  className={`font-mono-num flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-base font-black transition-all ${
                    isCurrent
                      ? 'border-[#4fd1c5] bg-[#0b3b37] text-[#a7f3d0] shadow-[0_0_12px_rgba(79,209,197,0.5)]'
                      : unlocked
                      ? 'border-[#94a3b8] bg-gradient-to-b from-[#2b363b] to-[#171f22] text-[#fde68a] group-hover:border-[#fbbf24] group-hover:text-white group-hover:shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                      : 'border-[#3f2c32] bg-[#131416] text-[#64748b]'
                  }`}
                >
                  {unlocked ? fid : <Lock className="h-4 w-4 text-[#f87171]" />}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-bold text-[#e6f0ee] sm:text-sm">
                      {unlocked ? meta.medicalTheme : tx(`Kilitli · Kat ${fid}`, `Locked · Floor ${fid}`, lang)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px]">
                    <span className={`truncate ${unlocked ? 'text-[#8aa29f]' : 'text-[#f87171]'}`}>
                      {unlocked ? meta.difficultyLabel : tx('Erişim Kartı Gerekli', 'Keycard Required', lang)}
                    </span>
                    <span
                      className={`font-mono-num inline-flex shrink-0 items-center gap-0.5 font-semibold ${
                        isCurrent
                          ? 'text-[#4fd1c5]'
                          : !unlocked
                          ? 'text-[#94a3b8]'
                          : needsFirstAscentAd
                          ? 'text-[#fbbf24]'
                          : floorKey?.found
                          ? 'text-[#4ade80]'
                          : 'text-[#f59e0b]'
                      }`}
                    >
                      {isCurrent ? (
                        tx('Mevcut', 'Current', lang)
                      ) : !unlocked ? (
                        tx('Kilitli', 'Locked', lang)
                      ) : needsFirstAscentAd ? (
                        <>
                          <PlayCircle className="h-3 w-3" />
                          <span>{tx('İlk Çıkış', 'First Trip', lang)}</span>
                        </>
                      ) : floorKey?.found ? (
                        tx('Anahtar ✓', 'Key ✓', lang)
                      ) : (
                        tx('Anahtar ·', 'Key ·', lang)
                      )}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#263338] pt-3">
          <span className="text-[11px] text-[#7c9491]">
            {tx(
              'İpucu: Kabin içindeyken klavyeden 1–9 / 0 / - tuşlarına da basabilirsin.',
              'Tip: Inside the cab, you can also press keys 1–9 / 0 / -.',
              lang
            )}
          </span>
          <button
            onClick={onClose}
            disabled={elevatorAdPending}
            className="rounded-lg border border-[#334155] bg-[#0e1718] px-4 py-2 text-xs font-semibold text-[#cbd5e1] transition-colors hover:border-[#94a3b8] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            {tx('Paneli Kapat', 'Close Panel', lang)}
          </button>
        </div>
      </div>
    </div>
  );
};
