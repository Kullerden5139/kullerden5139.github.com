import React from 'react';
import { FileText, KeyRound } from 'lucide-react';
import { tx, useAppLang } from '../game/i18n';
import type { Paper5139Def } from '../game/types';

interface PaperModalProps {
  paper: Paper5139Def;
  collectedCount: number;
  totalCount: number;
  onClose: () => void;
}

export const PaperModal: React.FC<PaperModalProps> = ({
  paper,
  collectedCount,
  totalCount,
  onClose,
}) => {
  const [lang] = useAppLang();

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#030506]/88 p-3 sm:p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#8b7355]/50 bg-[#1a1611] p-5 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#3d3325] pb-3">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 rounded-lg border border-[#fbbf24]/30 bg-[#2a2216] p-2 text-[#fde68a]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="font-mono-num text-[11px] uppercase tracking-wider text-[#d4a373]">
                {tx(
                  `Şifa Hastanesi · Gizli Belge (${collectedCount}/${totalCount})`,
                  `Sifa Hospital · Classified File (${collectedCount}/${totalCount})`,
                  lang
                )}
              </div>
              <h2 className="font-display mt-0.5 text-xl font-semibold text-[#fef3c7] sm:text-2xl">
                {paper.title}
              </h2>
              <div className="mt-0.5 text-xs text-[#cbb89d]">
                {tx('Yazan:', 'Author:', lang)} <strong className="text-[#fde68a]">{paper.author}</strong> · {paper.dateLabel}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#3a2f22] bg-[#f5ecd9] p-4 text-sm leading-relaxed text-[#241b12] shadow-inner sm:p-5 sm:text-base">
          <p className="whitespace-pre-line font-medium">{paper.body}</p>

          {paper.cipherIndex !== undefined && paper.cipherDigit !== undefined && (
            <div className="mt-4 flex items-center justify-between rounded-md border border-[#991b1b]/35 bg-[#fee2e2] px-3.5 py-2.5 text-[#7f1d1d]">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide sm:text-sm">
                <KeyRound className="h-4 w-4 shrink-0" />
                <span>
                  {tx(
                    `Oda 5139 Şifre Kâğıdı · ${paper.cipherIndex + 1}. Hane`,
                    `Room 5139 Code Paper · Digit #${paper.cipherIndex + 1}`,
                    lang
                  )}
                </span>
              </div>
              <span className="font-mono-num text-2xl font-extrabold">{paper.cipherDigit}</span>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#3d3325] pt-3">
          <span className="text-xs text-[#a8957c]">
            {tx(
              'Bu kâğıt Çanta’daki "5139 Kâğıtları" bölümüne kaydedildi.',
              'This paper has been saved under "5139 Papers" in your Bag.',
              lang
            )}
          </span>
          <button
            onClick={onClose}
            className="rounded-lg border border-[#d4a373]/50 bg-[#2b2217] px-5 py-2 text-sm font-semibold text-[#fef3c7] hover:bg-[#3b2e1e]"
          >
            {tx('Kapat', 'Close', lang)}
          </button>
        </div>
      </div>
    </div>
  );
};
