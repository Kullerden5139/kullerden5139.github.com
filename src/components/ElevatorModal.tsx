import React from 'react';
import { FLOOR_META } from '../game/floors';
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
  onSelectFloor: (floor: FloorId) => void;
  onSelectBasement: () => void;
  onSelectKullerden: () => void;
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
  onSelectFloor,
  onSelectBasement,
  onSelectKullerden,
  onClose,
}) => {
  const floors: FloorId[] = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#030506]/90 p-3 sm:p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#2a3f3d] bg-[#0a1112] p-4 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-baseline justify-between border-b border-[#1d2c2b] pb-3">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-wide text-[#7fe0d0]">
              {worldsMerged ? 'Birleşik Zaman Asansörü' : 'Hastane Asansörü'}
            </h2>
            <p className="text-xs text-[#8ba3a0]">
              Şu anki konum:{' '}
              {inBasement ? 'Bodrum · +3.000.000.000 Yıl' : FLOOR_META[currentFloor].name}
            </p>
          </div>
          <span className="font-mono-num text-xs text-[#fbbf24]">
            Anahtar: {keys.filter((k) => k.found).length}/10
          </span>
        </div>

        {worldsMerged && (
          <button
            onClick={onSelectKullerden}
            className="mb-2.5 flex w-full items-center justify-between rounded-lg border border-[#f0a830]/75 bg-[#241908] px-4 py-3 text-left transition-colors hover:border-[#ffd9a0] hover:bg-[#33230b]"
          >
            <div className="min-w-0 pr-3">
              <div className="text-sm font-semibold text-[#ffe4ad]">
                [K] Küllerden 3D · Dış Dünya (Bodrum Çıkışı)
              </div>
              <div className="mt-0.5 text-[11px] text-[#d6b376]">
                Bodrum çıkış geçidinden 3 milyar yıl sonraki dış dünyaya geç
              </div>
            </div>
            <div className="shrink-0 font-mono-num text-xs font-bold text-[#f0a830]">
              Aç →
            </div>
          </button>
        )}

        {(worldsMerged || basementVisited) && (
          <button
            onClick={() => !inBasement && onSelectBasement()}
            disabled={inBasement}
            className={`mb-3 flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors ${
              inBasement
                ? 'cursor-default border-[#34d399] bg-[#0b241d]'
                : 'border-[#2dd4bf]/60 bg-[#0d1f1b] hover:border-[#5eead4] hover:bg-[#122a24]'
            }`}
          >
            <div className="min-w-0 pr-3">
              <div className="text-sm font-semibold text-[#a7f3d0]">
                [B] Bodrum · 3.000.000.000 Yıl Sonra
              </div>
              <div className="mt-0.5 text-[11px] text-[#7fb5a6]">
                Zaman Sığınağı · {worldsMerged ? 'İki Oyun Birleşti' : 'Yeraltı Geçidi'}
              </div>
            </div>
            <div className="shrink-0 text-right font-mono-num text-[11px]">
              <div className="text-[#fde68a]">
                Çekirdek {basementCoreFound ? '✓' : '·'} · Anahtar {basementHiddenKeyFound ? '✓' : '·'}
              </div>
              {inBasement && <div className="mt-0.5 text-[10px] text-[#34d399]">Buradasın</div>}
            </div>
          </button>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {floors.map((fid) => {
            const meta = FLOOR_META[fid];
            const unlocked = unlockedFloors.includes(fid);
            const isCurrent = !inBasement && fid === currentFloor;
            const floorKey = keys.find((k) => k.floor === fid);

            return (
              <button
                key={fid}
                onClick={() => !isCurrent && onSelectFloor(fid)}
                disabled={isCurrent}
                className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                  isCurrent
                    ? 'cursor-default border-[#4fd1c5] bg-[#112625]'
                    : unlocked
                    ? 'border-[#253a38] bg-[#0e1819] hover:border-[#7fe0d0] hover:bg-[#132224]'
                    : 'border-[#241b1e] bg-[#0c0d0e] opacity-65 hover:border-[#7f1d1d]'
                }`}
              >
                <div className="min-w-0 pr-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#e6f0ee] sm:text-sm">
                    <span className="truncate">{unlocked ? meta.name : `Kilitli · ${meta.name}`}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-[#8aa29f]">
                    {meta.medicalTheme} · {meta.difficultyLabel}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div
                    className={`font-mono-num text-[11px] font-medium ${
                      floorKey?.found ? 'text-[#4ade80]' : 'text-[#f59e0b]'
                    }`}
                  >
                    {floorKey?.found ? 'Anahtar ✓' : 'Anahtar Eksik'}
                  </div>
                  {isCurrent && (
                    <div className="mt-0.5 text-[10px] text-[#7fe0d0]">Buradasın</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex justify-end border-t border-[#1d2c2b] pt-3">
          <button
            onClick={onClose}
            className="rounded-lg border border-[#2d4240] bg-[#0e1718] px-5 py-2 text-sm font-medium text-[#b8cac7] hover:text-white"
          >
            Vazgeç
          </button>
        </div>
      </div>
    </div>
  );
};
