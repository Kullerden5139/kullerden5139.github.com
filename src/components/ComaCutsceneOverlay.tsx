import React from 'react';
import type { CutscenePhase } from '../game/types';

interface ComaCutsceneOverlayProps {
  phase: CutscenePhase;
  yearsElapsed: number;
}

export const ComaCutsceneOverlay: React.FC<ComaCutsceneOverlayProps> = ({
  phase,
  yearsElapsed,
}) => {
  if (phase === 'none') return null;

  const formattedYears = yearsElapsed.toLocaleString('tr-TR');

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center transition-colors duration-700 ${
        phase === 'knockout'
          ? 'bg-[#090204]/78'
          : phase === 'time_warp'
          ? 'bg-[#020305]'
          : 'bg-[#040708]/68'
      }`}
    >
      {/* Top & bottom closing eyelid bars during knockout / waking */}
      {phase === 'knockout' && (
        <>
          <div className="pointer-events-none fixed inset-x-0 top-0 h-[34%] bg-black/95 transition-all duration-1000" />
          <div className="pointer-events-none fixed inset-x-0 bottom-0 h-[34%] bg-black/95 transition-all duration-1000" />
        </>
      )}

      {phase === 'knockout' && (
        <div className="relative z-10 max-w-md">
          <div className="font-mono-num text-xs uppercase tracking-[0.3em] text-[#fb7185]">
            BİLİNÇ KAYBI
          </div>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-wider text-[#ffe4e6] sm:text-4xl">
            GÖZLERİN KARARIYOR...
          </h2>
          <p className="mt-3 text-sm text-[#fecdd3]/85 sm:text-base">
            Ensende soğuk bir darbe ve ardından kulaklarını dolduran derin bir çınlama hissediyorsun...
          </p>
        </div>
      )}

      {phase === 'time_warp' && (
        <div className="relative z-10 max-w-xl">
          <div className="font-mono-num text-xs uppercase tracking-[0.35em] text-[#5eead4]">
            KRİYO-KOMA KAPSÜLÜ #5139
          </div>
          <div className="font-mono-num mt-4 text-4xl font-extrabold tracking-wider text-[#fde68a] sm:text-6xl">
            {formattedYears}
          </div>
          <div className="font-display mt-2 text-lg font-semibold tracking-[0.22em] text-[#e2ecea] sm:text-2xl">
            YIL SONRA...
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#94a3b8] sm:text-sm">
            Şifa Hastanesi yerin altına gömüldü. Çağlar geçti, şehirler silindi.
            <br />
            Koma kapsülünün acil durum kilidi 3 milyar yıl sonra kendiliğinden açılıyor.
          </p>
        </div>
      )}

      {phase === 'waking' && (
        <div className="relative z-10 max-w-md">
          <div className="font-mono-num text-xs uppercase tracking-[0.3em] text-[#7fe0d0]">
            UYANIŞ · YERALTI BODRUMU
          </div>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-wider text-[#e6f0ee] sm:text-4xl">
            KOMADAN UYANDIN
          </h2>
          <p className="mt-3 text-sm text-[#cbd5e1]">
            3 milyar yıl sonra karanlık bir bodrumda gözlerini açtın. Buradan çıkmak için şifreleri ve gizli yolları bulmalısın.
          </p>
        </div>
      )}
    </div>
  );
};
