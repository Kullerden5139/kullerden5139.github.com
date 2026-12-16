import React, { useEffect, useState } from 'react';
import { Play, Sparkles, Tv } from 'lucide-react';
import { showRewarded } from '../ads/adService';
import { tx, useAppLang } from '../game/i18n';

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
  const [lang] = useAppLang();
  const [timeLeft, setTimeLeft] = useState(7);
  const [canClaim, setCanClaim] = useState(false);
  const [nativeAttempted, setNativeAttempted] = useState(false);

  const isDeathRevive =
    reason === 'k3d_death_revive' || reason === 'k3d_revive' || reason === 'revive';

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

  const progressPct = ((7 - timeLeft) / 7) * 100;

  return (
    <div className="fixed inset-0 z-[11000] flex items-center justify-center bg-black/92 p-4 backdrop-blur-md animate-fadeIn">
      <div className="relative flex w-full max-w-md flex-col overflow-hidden rounded-2xl border-2 border-[#f59e0b]/75 bg-[#0a0f12] p-5 text-[#f1f5f9] shadow-[0_0_50px_rgba(245,158,11,0.4)]">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-[#223035] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#f59e0b]/50 bg-[#2b1d09] text-[#fde68a]">
              <Tv className="h-4 w-4 animate-pulse" />
            </div>
            <div>
              <div className="text-xs font-bold tracking-wider text-[#fde68a] uppercase">
                {isDeathRevive
                  ? tx('❤️ Canlanma Reklamı · Google AdMob', '❤️ Revive Ad · Google AdMob', lang)
                  : tx('Sponsorlu Ödüllü Video Reklam', 'Sponsored Rewarded Video Ad', lang)}
              </div>
              <div className="text-[10px] text-[#94a3b8]">
                {tx('Küllerden 5139 · Ödüllü Video', 'From the Ashes 5139 · Rewarded Video', lang)}
              </div>
            </div>
          </div>
          <span className="font-mono-num rounded-full bg-[#1b262c] px-2.5 py-0.5 text-xs font-bold text-[#38bdf8]">
            {timeLeft > 0 ? tx(`Kalan: ${timeLeft}s`, `Left: ${timeLeft}s`, lang) : tx('Tamamlandı', 'Completed', lang)}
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
              {isDeathRevive
                ? tx('Öldüğün Yerde Yeniden Canlanma Videosu', 'Respawn on Spot Rewarded Video', lang)
                : reason === 'puzzle_skip' || reason === 'k3d_puzzle_hint' || reason === 'puzzle_hint'
                ? tx('Bulmaca İpucu Videosu', 'Puzzle Hint Video', lang)
                : reason === 'crafting'
                ? tx('Anında Üretim & Ekipman Videosu', 'Instant Craft & Gear Video', lang)
                : tx('Sığınak Can / Su / Pil Yenileme Videosu', 'Bunker Health / Water / Battery Refill Video', lang)}
            </div>
            <p className="mt-1 max-w-[280px] text-[11px] leading-relaxed text-[#94a3b8]">
              {isDeathRevive
                ? tx(
                    'Bu videoyu izleyerek öldüğün yerde tüm can, yemek ve suyun %100 dolu olarak anında hayata dön!',
                    'Watch this video to respawn right where you died with full health, food, and water!',
                    lang
                  )
                : reason === 'puzzle_skip' || reason === 'k3d_puzzle_hint' || reason === 'puzzle_hint'
                ? tx(
                    'Bu videoyu izleyerek sıradaki ipucunu görsel ve yazılı olarak açabilirsin.',
                    'Watch this video to unlock the next visual and written hint.',
                    lang
                  )
                : reason === 'crafting'
                ? tx(
                    'Video izleyerek eşyayı beklemeden anında üretebilirsin.',
                    'Watch video to craft the item instantly without waiting.',
                    lang
                  )
                : tx(
                    '1 video izleyerek can, su veya pil durumunu kısmi olarak doldurabilirsin.',
                    'Watch 1 video to partially refill your health, water, or battery.',
                    lang
                  )}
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
              {canClaim
                ? isDeathRevive
                  ? tx('❤️ Olduğun Yerde Canlan', '❤️ Respawn on Spot', lang)
                  : tx('✓ Ödülü Al ve Devam Et', '✓ Claim Reward & Continue', lang)
                : tx(`Reklam İzleniyor... (${timeLeft}s)`, `Watching Ad... (${timeLeft}s)`, lang)}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="text-center text-[11px] text-[#64748b] hover:text-[#94a3b8]"
          >
            {tx('Reklamı Kapat (Ödülsüz)', 'Close Ad (No Reward)', lang)}
          </button>
        </div>
      </div>
    </div>
  );
};
