import React, { useState } from 'react';
import { Clock, FileText, Save, Tv, Zap, Wrench, Heart, Droplets } from 'lucide-react';
import { AdPlayerModal } from './AdPlayerModal';
import { PDA_CLUES, formatHourRange } from '../game/floors';
import type {
  BasementClue,
  FloorId,
  KeyDef,
  Paper5139Def,
  PlayerProfile,
  StaffItemDef,
  StaffScheduleItem,
} from '../game/types';
import { AVATAR_OPTIONS, OUTFIT_OPTIONS, TRAIT_OPTIONS } from './CharacterCustomizeCard';

interface JournalModalProps {
  playerProfile: PlayerProfile;
  hospitalTimeStr: string;
  dayPhaseLabel: string;
  flashlightBattery: number;
  keys: KeyDef[];
  pdaFound: number[];
  papers5139: Paper5139Def[];
  staffItems: StaffItemDef[];
  staffSchedules: StaffScheduleItem[];
  unlockedFloors: FloorId[];
  hiddenDoorsFound: number;
  hiddenDoorsTotal: number;
  basementVisited: boolean;
  worldsMerged: boolean;
  basementClues: BasementClue[];
  basementCoreFound: boolean;
  basementHiddenKeyFound: boolean;
  hasEcho5132: boolean;
  code5132Revealed: boolean;
  code5132Value: string;
  onAdvanceHours: (hours: number) => void;
  onOpenPaper: (paperId: string) => void;
  onSaveGame: () => void;
  onWatchAdRecharge?: () => Promise<{ rewarded: boolean; message?: string }>;
  onClose: () => void;
}

export const JournalModal: React.FC<JournalModalProps> = ({
  playerProfile,
  hospitalTimeStr,
  dayPhaseLabel,
  flashlightBattery,
  keys,
  pdaFound,
  papers5139,
  staffItems,
  staffSchedules,
  unlockedFloors,
  hiddenDoorsFound,
  hiddenDoorsTotal,
  basementVisited,
  worldsMerged,
  basementClues,
  basementCoreFound,
  basementHiddenKeyFound,
  hasEcho5132,
  code5132Revealed,
  code5132Value,
  onAdvanceHours,
  onOpenPaper,
  onSaveGame,
  onWatchAdRecharge,
  onClose,
}) => {
  const [adBusy, setAdBusy] = useState(false);
  const [adNotice, setAdNotice] = useState<string | null>(null);
  const [showRefillAd, setShowRefillAd] = useState(false);
  const [showCraftingAd, setShowCraftingAd] = useState(false);
  const [craftingAdsWatched, setCraftingAdsWatched] = useState(0);
  const avatarInfo = AVATAR_OPTIONS.find((a) => a.id === playerProfile.avatar) ?? AVATAR_OPTIONS[0];
  const outfitInfo = OUTFIT_OPTIONS.find((o) => o.id === playerProfile.outfit) ?? OUTFIT_OPTIONS[0];
  const traitInfo = TRAIT_OPTIONS.find((t) => t.id === playerProfile.trait) ?? TRAIT_OPTIONS[0];
  const AvatarIcon = avatarInfo.icon;
  const cipherDigits = [0, 1, 2, 3, 4, 5].map((idx) => {
    const foundPaper = papers5139.find((p) => p.found && p.cipherIndex === idx);
    return foundPaper?.cipherDigit ?? '_';
  });
  const codeDisplay = cipherDigits.join(' ');
  const foundPapersCount = papers5139.filter((p) => p.found).length;
  const collectedStaffCount = staffItems.filter((s) => s.found).length;
  const basementCodeDisplay = basementClues.map((c) => (c.found ? c.codePart : '__')).join(' ');

  const handleAdRecharge = async () => {
    if (!onWatchAdRecharge || adBusy || flashlightBattery >= 100) return;
    setAdBusy(true);
    setAdNotice(null);
    try {
      const res = await onWatchAdRecharge();
      if (res.rewarded) {
        setAdNotice('El feneri pili %100 dolduruldu.');
      } else if (res.message) {
        setAdNotice(res.message);
      }
    } finally {
      setAdBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#030506]/90 p-3 sm:p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#2a3f3d] bg-[#0a1112] p-4 shadow-2xl sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#1d2c2b] pb-3">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-wide text-[#7fe0d0] sm:text-2xl">
              Çanta, Nöbet Çizelgesi & Notlar
            </h2>
            <div className="font-mono-num mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#8ba3a0]">
              <span>
                Saat: <strong className="text-[#fde68a]">{hospitalTimeStr}</strong>{' '}
                <span className="text-[#cbd5e1]">({dayPhaseLabel})</span>
              </span>
              <span>·</span>
              <span>Gizli Kapı: {hiddenDoorsFound}/{hiddenDoorsTotal}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={onSaveGame}
              className="flex items-center gap-1 rounded-lg border border-[#34d399]/50 bg-[#0c231b] px-2.5 py-1.5 text-xs font-semibold text-[#6ee7b7] hover:bg-[#123428]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Oyunu Kaydet</span>
            </button>
            <button
              onClick={() => onAdvanceHours(1)}
              className="flex items-center gap-1 rounded-lg border border-[#fbbf24]/50 bg-[#1f1a0c] px-2.5 py-1.5 text-xs font-semibold text-[#fde68a] hover:bg-[#2f2711]"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>+1 Saat</span>
            </button>
            <button
              onClick={() => onAdvanceHours(3)}
              className="flex items-center gap-1 rounded-lg border border-[#38bdf8]/45 bg-[#0c1a24] px-2.5 py-1.5 text-xs font-semibold text-[#bae6fd] hover:bg-[#132938]"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>+3 Saat</span>
            </button>
            {onWatchAdRecharge && (
              <button
                type="button"
                disabled={adBusy || flashlightBattery >= 100}
                onClick={handleAdRecharge}
                title="3 aşamalı ödüllü reklam sistemi: 1. video %33, 2. video %66, 3. video %100 pil şarjı sağlar"
                className="flex items-center gap-1 rounded-lg border border-[#f59e0b]/55 bg-[#261a08] px-2.5 py-1.5 text-xs font-semibold text-[#fde68a] transition-colors hover:bg-[#38260c] disabled:opacity-50"
              >
                <Tv className="h-3.5 w-3.5 text-[#fbbf24]" />
                <Zap className="h-3 w-3 text-[#fde047]" />
                <span>
                  {adBusy
                    ? 'Yükleniyor...'
                    : flashlightBattery >= 100
                    ? '✓ Pil Tam Dolu'
                    : '📺 Reklam İzle (3 Aşama)'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowRefillAd(true)}
              title="Can, su, enerji veya pili %50 kısmi doldurmak için 1 reklam izle (25 sn)"
              className="flex items-center gap-1 rounded-lg border border-[#34d399]/50 bg-[#0d2820] px-2.5 py-1.5 text-xs font-semibold text-[#6ee7b7] hover:bg-[#12382b]"
            >
              <Heart className="h-3.5 w-3.5 text-[#f87171]" />
              <Droplets className="h-3.5 w-3.5 text-[#38bdf8]" />
              <span>Can/Su Doldur (1 Reklam)</span>
            </button>
            <button
              type="button"
              disabled={craftingAdsWatched >= 2}
              onClick={() => setShowCraftingAd(true)}
              title="Bazı eşyaları anında üretmek veya onarmak için 2 video reklam izle (her biri 25 sn)"
              className="flex items-center gap-1 rounded-lg border border-[#38bdf8]/50 bg-[#0c222b] px-2.5 py-1.5 text-xs font-semibold text-[#bae6fd] hover:bg-[#12313d] disabled:opacity-50"
            >
              <Wrench className="h-3.5 w-3.5 text-[#38bdf8]" />
              <span>
                {craftingAdsWatched === 0
                  ? 'Anında Üret (2 Reklam · 0/2)'
                  : craftingAdsWatched === 1
                  ? 'Anında Üret (2 Reklam · 1/2)'
                  : '✓ Anında Üretim Tamam'}
              </span>
            </button>
          </div>
        </div>

        {adNotice && (
          <div className="mb-4 rounded-lg border border-[#f59e0b]/40 bg-[#1c1407] px-3 py-2 text-xs text-[#fde68a]">
            {adNotice}
          </div>
        )}

        {/* Hastane Kimlik Kartı */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1f3432] bg-[#071112] px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg border text-white"
              style={{ backgroundColor: outfitInfo.swatchCss, borderColor: outfitInfo.borderCss }}
            >
              <AvatarIcon className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#e6f0ee]">
                {playerProfile.name}{' '}
                <span className="font-mono-num ml-1 rounded bg-[#142423] px-1.5 py-0.5 text-[10px] text-[#7fe0d0]">
                  {playerProfile.badgeNo}
                </span>
              </div>
              <div className="text-[11px] text-[#8ba3a0]">
                {avatarInfo.label} · {outfitInfo.label}
              </div>
            </div>
          </div>
          <div className="rounded border border-[#2dd4bf]/30 bg-[#0b201f] px-2 py-1 text-[11px] font-semibold text-[#5eead4]">
            Özellik: {traitInfo.label} ({traitInfo.desc})
          </div>
        </div>

        {/* Kaçırılmaması Gereken Anahtarlar */}
        <div className="mb-5">
          <h3 className="text-sm font-semibold text-[#e2ecea]">
            Kaçırılmaması Gereken Anahtarlar ({keys.filter((k) => k.found).length}/{keys.length})
          </h3>
          <p className="mt-0.5 text-xs text-[#839c99]">
            Her kattaki gizli kapının arkasında saklıdır. 11. kattaki son teras tahliye kapısı için tamamı şarttır.
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {keys.map((k) => (
              <div
                key={k.id}
                className={`rounded-lg border px-3 py-2 ${
                  k.found
                    ? 'border-[#2dd4bf]/50 bg-[#0d2422]'
                    : 'border-[#1d2a29] bg-[#0d1415]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className={k.found ? 'text-[#5eead4]' : 'text-[#8ea3a0]'}>
                    {k.found ? k.name : `Kat ${k.floor} · Gizli Anahtar`}
                  </span>
                  <span className={`font-mono-num ${k.found ? 'text-[#4ade80]' : 'text-[#64748b]'}`}>
                    {k.found ? 'ALINDI' : 'KAYIP'}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-[#758d8a]">{k.subtitle}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Doktor & Hemşire Odaları + Çıkma Saatleri */}
        <div className="mb-5 border-t border-[#1d2c2b] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#e2ecea]">
              Doktor & Hemşire Odaları ({collectedStaffCount}/{staffSchedules.length})
            </h3>
            <span className="text-[11px] text-[#839c99]">
              Çıkma saatlerinde odaları boşalır; girip masalarından eşya/pil alabilirsin.
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {staffSchedules.map((st) => (
              <div
                key={`${st.floor}_${st.roomNum}`}
                className={`rounded-lg border px-3 py-2 ${
                  st.isCurrentlyOut
                    ? 'border-[#34d399]/40 bg-[#0b1f1a]'
                    : 'border-[#1d2a29] bg-[#0c1213]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="text-[#e6f0ee]">
                    {st.staffName} · Oda {st.roomNum}
                  </span>
                  <span
                    className={`font-mono-num shrink-0 text-[11px] ${
                      st.itemFound
                        ? 'text-[#5eead4]'
                        : st.isCurrentlyOut
                        ? 'text-[#4ade80]'
                        : 'text-[#fbbf24]'
                    }`}
                  >
                    {st.itemFound ? 'EŞYA ALINDI' : st.isCurrentlyOut ? 'ODA BOŞ (GİR)' : 'ODADA'}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#839c99]">
                  <span>{st.roleLabel}</span>
                  <span className="font-mono-num text-[#cbd5e1]">
                    Çıkış: {formatHourRange(st.outStartHour, st.outEndHour)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 5139 Kâğıtları & 6 Haneli Şifre */}
        <div className="mb-5 border-t border-[#1d2c2b] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#e2ecea]">
                5139 Kâğıtları & 6 Haneli Şifre ({foundPapersCount}/{papers5139.length})
              </h3>
              <p className="mt-0.5 text-[11px] text-[#839c99]">
                Personel odalarındaki masalardan topladığın kâğıtlara tıklayıp tekrar okuyabilirsin.
              </p>
            </div>
            <span className="font-mono-num rounded-md border border-[#fb7185]/40 bg-[#1f0b10] px-3 py-1 text-base font-bold tracking-widest text-[#fb7185]">
              {codeDisplay}
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {papers5139.map((p) =>
              p.found ? (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenPaper(p.id)}
                  className="flex items-center justify-between rounded-lg border border-[#d4a373]/40 bg-[#1a1510] px-3 py-2 text-left transition-colors hover:border-[#fbbf24] hover:bg-[#241d15]"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#fef3c7]">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
                      <span className="truncate">{p.title}</span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[#cbb89d]">
                      Kat {p.floor} · Oda {p.roomNum} · {p.author}
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 text-xs font-bold text-[#fde68a]">
                    {p.cipherDigit !== undefined ? `[${p.cipherIndex! + 1}:${p.cipherDigit}]` : 'OKU'}
                  </span>
                </button>
              ) : (
                <div
                  key={p.id}
                  className="rounded-lg border border-[#1d2a29] bg-[#0c1213] px-3 py-2 text-xs text-[#6e8582]"
                >
                  Kat {p.floor} · Oda {p.roomNum}: Masa kâğıdı henüz okunmadı.
                </div>
              )
            )}
          </div>
        </div>

        {/* Oda 5132 · Kayıp Prototip (01:53) */}
        <div className="mb-5 border-t border-[#1d2c2b] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#67e8f9]">
                Kat 11 · Oda 5132 (Zaman Yankısı · 01:53) {hasEcho5132 ? '✓' : ''}
              </h3>
              <p className="mt-0.5 text-[11px] text-[#839c99]">
                5139’un karşısındaki lazer mühürlü oda. Güç Matrisi duvar ekranındaki 4 haneli şifreyi açar.
              </p>
            </div>
            <span className="font-mono-num rounded-md border border-[#22d3ee]/40 bg-[#071820] px-3 py-1 text-base font-bold tracking-widest text-[#67e8f9]">
              {code5132Revealed ? code5132Value : '____'}
            </span>
          </div>
          <div className="mt-2 rounded-lg border border-[#1d2a29] bg-[#0c1315] px-3 py-2 text-xs text-[#a5c0bd]">
            {hasEcho5132
              ? '5132 Zaman Yankısı Kristali & Kara Kutu (01:53) ele geçirildi! Yörünge sinyali bir sonraki güncellemeye kilitli.'
              : code5132Revealed
              ? `Duvar ekranı aktif! 5132 Kara Kutu kodu: ${code5132Value}. Kriyo Halka kilidini de çözüp ortadaki terminale gir.`
              : 'Önce Oda 5132’nin lazer prizma kapısını aç, ardından Batıdaki Güç Matrisi ile Doğu Halka kilidini çöz.'}
          </div>
        </div>

        {/* PDA İpuçları */}
        <div className="mb-5 border-t border-[#1d2c2b] pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#e2ecea]">
              Hastane PDA Kayıtları ({pdaFound.length}/4)
            </h3>
          </div>
          <div className="mt-2 flex flex-col gap-1.5">
            {PDA_CLUES.map((clue, idx) => {
              const found = pdaFound.includes(idx);
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-[#1d2a29] bg-[#0c1314] px-3 py-2 text-xs text-[#9cb4b1]"
                >
                  {found
                    ? clue.text
                    : `Kat ${clue.floor} (${clue.roomName}): Henüz okunmadı.`}
                </div>
              );
            })}
          </div>
        </div>

        {/* 3 Milyar Yıl Sonra · Bodrum Şifreleri & Eşyaları */}
        {basementVisited && (
          <div className="mb-5 border-t border-[#1d2c2b] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#a7f3d0]">
                  3 Milyar Yıl Sonra · Bodrum Şifreleri {worldsMerged ? '(BİRLEŞTİRİLDİ ✓)' : ''}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#7fb5a6]">
                  Çıkış geçidi için 3 şifre parçası + Zaman Çekirdeği + Gizli Sığınak Anahtarı gerekir.
                </p>
              </div>
              <span className="font-mono-num rounded-md border border-[#34d399]/40 bg-[#081d18] px-3 py-1 text-base font-bold tracking-widest text-[#34d399]">
                {basementCodeDisplay}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {basementClues.map((bc) => (
                <div
                  key={bc.id}
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    bc.found
                      ? 'border-[#34d399]/45 bg-[#09201a] text-[#d1fae5]'
                      : 'border-[#1d2a29] bg-[#0c1213] text-[#6e8582]'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>{bc.label}</span>
                    <span className="font-mono-num text-[#34d399]">
                      {bc.found ? bc.codePart : '??'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] opacity-85">
                    {bc.found ? `Doğrulanan kod parçası: ${bc.codePart}` : 'Bodrum bölmelerinde keşfedilmeyi bekliyor.'}
                  </div>
                </div>
              ))}
              <div className="rounded-lg border border-[#1d2a29] bg-[#0c1314] px-3 py-2 text-xs text-[#9cb4b1]">
                <div className="flex items-center justify-between font-semibold">
                  <span>Zaman Çekirdeği (Bölme B)</span>
                  <span className={basementCoreFound ? 'text-[#4ade80]' : 'text-[#fbbf24]'}>
                    {basementCoreFound ? 'ALINDI' : 'EKSİK'}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between font-semibold">
                  <span>Gizli Sığınak Anahtarı (Bölme C)</span>
                  <span className={basementHiddenKeyFound ? 'text-[#4ade80]' : 'text-[#fbbf24]'}>
                    {basementHiddenKeyFound ? 'ALINDI' : 'EKSİK'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Asansör Erişimleri */}
        <div className="border-t border-[#1d2c2b] pt-3 text-xs text-[#8ba3a0]">
          Açık Asansör Katları:{' '}
          <span className="font-mono-num text-[#7fe0d0]">
            {unlockedFloors.map((f) => `Kat ${f}`).join(' · ')}
          </span>
        </div>

        <div className="mt-4 flex justify-end border-t border-[#1d2c2b] pt-3">
          <button
            onClick={onClose}
            className="rounded-lg border border-[#2d4240] bg-[#0e1718] px-5 py-2 text-sm font-medium text-[#b8cac7] hover:text-white"
          >
            Kapat
          </button>
        </div>
      </div>

      {showRefillAd && (
        <AdPlayerModal
          reason="refill_stats"
          onClose={() => setShowRefillAd(false)}
          onReward={() => {
            setShowRefillAd(false);
            setAdNotice('1 reklam izlendi (25+ sn): Can, su, enerji ve pil durumu %50 kısmi oranda dolduruldu.');
          }}
        />
      )}

      {showCraftingAd && (
        <AdPlayerModal
          reason="crafting"
          onClose={() => setShowCraftingAd(false)}
          onReward={() => {
            const nextWatched = craftingAdsWatched + 1;
            setCraftingAdsWatched(nextWatched);
            if (nextWatched >= 2) {
              setShowCraftingAd(false);
              setAdNotice('2 video reklam izlendi (25+ sn): Seçilen eşya/sığınak parçası beklemeden anında üretildi!');
            } else {
              setAdNotice('1. video reklam tamamlandı (25+ sn). Ödülü tamamlamak için 1 reklam daha izle.');
            }
          }}
        />
      )}
    </div>
  );
};
