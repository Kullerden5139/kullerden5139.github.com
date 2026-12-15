import React from 'react';
import { tx, useAppLang } from '../game/i18n';
import type { CutscenePhase } from '../game/types';

interface ComaCutsceneOverlayProps {
  phase: CutscenePhase;
  yearsElapsed: number;
}

export const ComaCutsceneOverlay: React.FC<ComaCutsceneOverlayProps> = ({
  phase,
  yearsElapsed,
}) => {
  const [lang] = useAppLang();
  if (phase === 'none') return null;

  const formattedYears = yearsElapsed.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR');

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
            {tx('BİLİNÇ KAYBI', 'LOSS OF CONSCIOUSNESS', lang)}
          </div>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-wider text-[#ffe4e6] sm:text-4xl">
            {tx('GÖZLERİN KARARIYOR...', 'YOUR VISION FADES...', lang)}
          </h2>
          <p className="mt-3 text-sm text-[#fecdd3]/85 sm:text-base">
            {tx(
              'Ensende soğuk bir darbe ve ardından kulaklarını dolduran derin bir çınlama hissediyorsun...',
              'You feel a cold strike at the back of your neck, followed by a deep ringing in your ears...',
              lang
            )}
          </p>
        </div>
      )}

      {phase === 'time_warp' && (
        <div className="relative z-10 max-w-xl">
          <div className="font-mono-num text-xs uppercase tracking-[0.35em] text-[#5eead4]">
            {tx('KRİYO-KOMA KAPSÜLÜ #5139', 'CRYO-COMA CAPSULE #5139', lang)}
          </div>
          <div className="font-mono-num mt-4 text-4xl font-extrabold tracking-wider text-[#fde68a] sm:text-6xl">
            {formattedYears}
          </div>
          <div className="font-display mt-2 text-lg font-semibold tracking-[0.22em] text-[#e2ecea] sm:text-2xl">
            {tx('YIL SONRA...', 'YEARS LATER...', lang)}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#94a3b8] sm:text-sm">
            {tx(
              'Şifa Hastanesi yerin altına gömüldü. Çağlar geçti, şehirler silindi.',
              'Sifa Hospital was buried beneath the earth. Ages passed, cities vanished.',
              lang
            )}
            <br />
            {tx(
              'Koma kapsülünün acil durum kilidi 3 milyar yıl sonra kendiliğinden açılıyor.',
              'The coma capsule’s emergency lock automatically disengages after 3 billion years.',
              lang
            )}
          </p>
        </div>
      )}

      {phase === 'waking' && (
        <div className="relative z-10 max-w-md">
          <div className="font-mono-num text-xs uppercase tracking-[0.3em] text-[#7fe0d0]">
            {tx('UYANIŞ · YERALTI BODRUMU', 'AWAKENING · UNDERGROUND BASEMENT', lang)}
          </div>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-wider text-[#e6f0ee] sm:text-4xl">
            {tx('KOMADAN UYANDIN', 'WOKE FROM COMA', lang)}
          </h2>
          <p className="mt-3 text-sm text-[#cbd5e1]">
            {tx(
              '3 milyar yıl sonra karanlık bir bodrumda gözlerini açtın. Buradan çıkmak için şifreleri ve gizli yolları bulmalısın.',
              'You opened your eyes in a dark basement 3 billion years later. Find the codes and hidden passages to escape.',
              lang
            )}
          </p>
        </div>
      )}
    </div>
  );
};
