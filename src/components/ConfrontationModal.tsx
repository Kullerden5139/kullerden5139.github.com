import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { tx, useAppLang } from '../game/i18n';

interface ConfrontationModalProps {
  stage: 'prompt' | 'reply';
  replyText: string;
  playerName?: string;
  onChoose: (choice: 'defy' | 'plead') => void;
}

export const ConfrontationModal: React.FC<ConfrontationModalProps> = ({
  stage,
  replyText,
  playerName,
  onChoose,
}) => {
  const [lang] = useAppLang();

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040203]/85 p-4">
      <div className="w-full max-w-lg rounded-xl border border-[#7f1d1d]/80 bg-[#110608] p-5 shadow-2xl sm:p-7">
        <div className="mb-4 flex items-center gap-3 border-b border-[#3a1218] pb-3">
          <div className="rounded-lg border border-[#ef4444]/40 bg-[#2a0a10] p-2.5 text-[#fda4af]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono-num text-[11px] uppercase tracking-widest text-[#fb7185]">
              {tx('ODA 5139 · GİZEMLİ ADAM', 'ROOM 5139 · MYSTERIOUS MAN', lang)}
            </div>
            <h2 className="font-display text-xl font-semibold text-[#ffe4e6] sm:text-2xl">
              {tx('5139’un Sır Tutucusu', 'Keeper of 5139', lang)}
            </h2>
          </div>
        </div>

        {stage === 'prompt' ? (
          <>
            <p className="rounded-lg border border-[#3f161d] bg-[#1a090d] p-4 text-sm leading-relaxed text-[#fecdd3] sm:text-base">
              {lang === 'en' ? (
                <>
                  “Stop{playerName ? `, ${playerName}` : ''}... You are the first to manage to open this door. I can see it in your eyes...{' '}
                  <strong className="text-white">You know our secret.</strong>{' '}
                  You saw the 02:00 AM experiment and what we buried beneath the hospital.”
                </>
              ) : (
                <>
                  “Dur{playerName ? `, ${playerName}` : ''}... Bu kapıyı açmayı başaran ilk kişisin. Gözlerinden anlıyorum...{' '}
                  <strong className="text-white">Sen bizim sırrımızı biliyorsun.</strong>{' '}
                  02:00 deneyini ve hastanenin altında sakladığımız şeyi gördün.”
                </>
              )}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onChoose('defy')}
                className="rounded-lg border border-[#fb7185]/60 bg-[#2c0d14] px-4 py-3 text-left text-sm font-semibold text-[#ffe4e6] transition-colors hover:border-[#fda4af] hover:bg-[#3f121c]"
              >
                {tx(
                  '1) “Gerçeği herkes öğrenecek — beni durduramazsın!”',
                  '1) “Everyone will learn the truth — you can’t stop me!”',
                  lang
                )}
              </button>
              <button
                type="button"
                onClick={() => onChoose('plead')}
                className="rounded-lg border border-[#64748b]/60 bg-[#12161c] px-4 py-3 text-left text-sm font-semibold text-[#e2e8f0] transition-colors hover:border-[#94a3b8] hover:bg-[#1e2530]"
              >
                {tx(
                  '2) “Kimseye tek kelime etmeyeceğim, bırak gideyim!”',
                  '2) “I won’t breathe a word to anyone, let me go!”',
                  lang
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="rounded-lg border border-[#7f1d1d]/70 bg-[#1a080c] p-4 text-sm leading-relaxed text-[#fecdd3] sm:text-base">
            <p className="font-medium">“{replyText}”</p>
            <div className="font-mono-num mt-3 text-xs uppercase tracking-wider text-[#fb7185]">
              {tx('Görüşün kararıyor...', 'Your vision fades to black...', lang)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
