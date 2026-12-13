import React, { useEffect, useState } from 'react';
import { Play, Sparkles, Tv, Zap } from 'lucide-react';
import { showRewarded } from '../ads/adService';

interface AdPlayerModalProps {
  reason: string;
  onReward: () => void;
  onClose: () => void;
}

export const AdPlayerModal: React.FC<AdPlayerModalProps> = ({
  reason,
  onReward,
  onClose,
}) => {
  const [timeLeft, setTimeLeft] = useState(25);
  const [canClaim, setCanClaim] = useState(false);
  const [nativeAttempted, setNativeAttempted] = useState(false);

  useEffect(() => {
    // Try native AdMob rewarded video if available
    if (!nativeAttempted) {
      setNativeAttempted(true);
      void showRewarded(reason).then((res) => {
        if (res.rewarded) {
          setTimeLeft(0);
          setCanClaim(true);
        }
      });
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanClaim(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [nativeAttempted, reason]);

  const progressPct = ((25 - timeLeft) / 25) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-md animate-fadeIn">
      <div className="relative flex w-full max-w-md flex-col overflow-hidden rounded-2xl border-2 border-[#f59e0b]/75 bg-[#0a0f12] p-5 text-[#f1f5f9] shadow-[0_0_50px_rgba(245,158,11,0.4)]">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-[#223035] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#f59e0b]/50 bg-[#2b1d09] text-[#fde68a]">
              <Tv className="h-4 w-4 animate-pulse" />
            </div>
            <div>
              <div className="text-xs font-bold tracking-wider text-[#fde68a] uppercase">
                Sponsorlu Ödüllü Video Reklam
              </div>
              <div className="text-[10px] text-[#94a3b8]">Küllerden 5139 · Google AdMob</div>
            </div>
          </div>
          <span className="font-mono-num rounded-full bg-[#1b262c] px-2.5 py-0.5 text-xs font-bold text-[#38bdf8]">
            {timeLeft > 0 ? `Kalan: ${timeLeft}s` : 'Tamamlandı'}
          </span>
        </div>

        {/* Simulated Video Ad Player Area */}
        <div className="relative my-4 flex h-48 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-[#23353b] bg-[#040709] p-4 text-center">
          <div className="absolute inset-0 bg-gradient-to-t from-[#160d04] via-[#091217] to-[#040709]" />
          
          <div className="relative z-10 flex flex-col items-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#f59e0b]/60 bg-[#291b07] text-[#fbbf24] shadow-[0_0_20px_rgba(245,158,11,0.5)] animate-bounce">
              <Play className="h-6 w-6 fill-current" />
            </div>
            <div className="mt-3 font-display text-sm font-bold tracking-wide text-[#fed7aa] sm:text-base">
              {reason === 'puzzle_skip'
                ? 'Bulmaca İpucu & Çözüm Videosu'
                : reason === 'crafting'
                ? 'Anında Üretim & Ekipman Videosu'
                : 'Sığınak Can / Su / Pil Yenileme Videosu'}
            </div>
            <p className="mt-1 max-w-[280px] text-[11px] leading-relaxed text-[#94a3b8]">
              {reason === 'puzzle_skip'
                ? 'Bu videoyu en az 25 saniye izleyerek sıradaki ipucunu veya çözüm adımını anında açabilirsin.'
                : reason === 'crafting'
                ? '2 video izleyerek eşyayı beklemeden anında üretebilirsin.'
                : '1 video izleyerek can, su veya pil durumunu kısmi olarak doldurabilirsin.'}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-[#142025]">
            <div
              className="h-full bg-gradient-to-r from-[#f59e0b] to-[#34d399] transition-all duration-1000"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Claim / Close Action */}
        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            disabled={!canClaim}
            onClick={() => {
              onReward();
              onClose();
            }}
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition-all sm:text-sm ${
              canClaim
                ? 'bg-gradient-to-r from-[#0d9488] via-[#0f766e] to-[#10b981] text-white shadow-[0_0_25px_rgba(52,211,153,0.4)] hover:brightness-110 active:scale-95'
                : 'cursor-not-allowed border border-[#334155] bg-[#111827] text-[#64748b]'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {canClaim ? '✓ Ödülü Al ve Devam Et' : `Reklam İzleniyor... (${timeLeft}s)`}
            </span>
          </button>
          
          <button
            type="button"
            onClick={onClose}
            className="text-center text-[11px] text-[#64748b] hover:text-[#94a3b8]"
          >
            Reklamı Kapat (Ödülsüz)
          </button>
        </div>
      </div>
    </div>
  );
};
