import React, { useState } from 'react';
import { Clock, FileText, Save, Tv, Zap, Wrench, Heart, Droplets } from 'lucide-react';
import { AdPlayerModal } from './AdPlayerModal';
import { PDA_CLUES, formatHourRange } from '../game/floors';
import { translateHospitalText } from '../game/hospitalEn';
import { tx, useAppLang } from '../game/i18n';
import type {
  BasementClue,
  FloorId,
  KeyDef,
  Paper5139Def,
  PlayerProfile,
  StaffItemDef,
  StaffScheduleItem,
} from '../game/types';
import {
  AVATAR_EN,
  AVATAR_OPTIONS,
  OUTFIT_EN,
  OUTFIT_OPTIONS,
  TRAIT_EN,
  TRAIT_OPTIONS,
} from './CharacterCustomizeCard';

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
  const [lang] = useAppLang();
  const [adBusy, setAdBusy] = useState(false);
  const [adNotice, setAdNotice] = useState<string | null>(null);
  const [showRefillAd, setShowRefillAd] = useState(false);
  const [showCraftingAd, setShowCraftingAd] = useState(false);
  const [craftingAdsWatched, setCraftingAdsWatched] = useState(0);
  const avatarInfo = AVATAR_OPTIONS.find((a) => a.id === playerProfile.avatar) ?? AVATAR_OPTIONS[0];
  const outfitInfo = OUTFIT_OPTIONS.find((o) => o.id === playerProfile.outfit) ?? OUTFIT_OPTIONS[0];
  const traitInfo = TRAIT_OPTIONS.find((t) => t.id === playerProfile.trait) ?? TRAIT_OPTIONS[0];
  const avatarLabel = lang === 'en' ? AVATAR_EN[avatarInfo.id].label : avatarInfo.label;
  const outfitLabel = lang === 'en' ? OUTFIT_EN[outfitInfo.id].label : outfitInfo.label;
  const traitLabel = lang === 'en' ? TRAIT_EN[traitInfo.id].label : traitInfo.label;
  const traitDesc = lang === 'en' ? TRAIT_EN[traitInfo.id].desc : traitInfo.desc;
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
        setAdNotice(
          tx('El feneri pili %100 dolduruldu.', 'Flashlight battery recharged to 100%.', lang)
        );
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
              {tx('Çanta, Nöbet Çizelgesi & Notlar', 'Bag, Shift Schedule & Notes', lang)}
            </h2>
            <div className="font-mono-num mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#8ba3a0]">
              <span>
                {tx('Saat:', 'Time:', lang)} <strong className="text-[#fde68a]">{hospitalTimeStr}</strong>{' '}
                <span className="text-[#cbd5e1]">({dayPhaseLabel})</span>
              </span>
              <span>·</span>
              <span>
                {tx('Gizli Kapı:', 'Hidden Doors:', lang)} {hiddenDoorsFound}/{hiddenDoorsTotal}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={onSaveGame}
              className="flex items-center gap-1 rounded-lg border border-[#34d399]/50 bg-[#0c231b] px-2.5 py-1.5 text-xs font-semibold text-[#6ee7b7] hover:bg-[#123428]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{tx('Oyunu Kaydet', 'Save Game', lang)}</span>
            </button>
            <button
              onClick={() => onAdvanceHours(1)}
              className="flex items-center gap-1 rounded-lg border border-[#fbbf24]/50 bg-[#1f1a0c] px-2.5 py-1.5 text-xs font-semibold text-[#fde68a] hover:bg-[#2f2711]"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{tx('+1 Saat', '+1 Hour', lang)}</span>
            </button>
            <button
              onClick={() => onAdvanceHours(3)}
              className="flex items-center gap-1 rounded-lg border border-[#38bdf8]/45 bg-[#0c1a24] px-2.5 py-1.5 text-xs font-semibold text-[#bae6fd] hover:bg-[#132938]"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{tx('+3 Saat', '+3 Hours', lang)}</span>
            </button>
            {onWatchAdRecharge && (
              <button
                type="button"
                disabled={adBusy || flashlightBattery >= 100}
                onClick={handleAdRecharge}
                title={tx(
                  '3 aşamalı ödüllü reklam sistemi: 1. video %33, 2. video %66, 3. video %100 pil şarjı sağlar',
                  '3-step rewarded ad system: 1st video grants 33%, 2nd 66%, 3rd 100% battery charge',
                  lang
                )}
                className="flex items-center gap-1 rounded-lg border border-[#f59e0b]/55 bg-[#261a08] px-2.5 py-1.5 text-xs font-semibold text-[#fde68a] transition-colors hover:bg-[#38260c] disabled:opacity-50"
              >
                <Tv className="h-3.5 w-3.5 text-[#fbbf24]" />
                <Zap className="h-3 w-3 text-[#fde047]" />
                <span>
                  {adBusy
                    ? tx('Yükleniyor...', 'Loading...', lang)
                    : flashlightBattery >= 100
                    ? tx('✓ Pil Tam Dolu', '✓ Battery Full', lang)
                    : tx('📺 Reklam İzle (3 Aşama)', '📺 Watch Ad (3 Steps)', lang)}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowRefillAd(true)}
              title={tx(
                'Can, su, enerji veya pili %50 kısmi doldurmak için 1 reklam izle (25 sn)',
                'Watch 1 ad (25s) to partially refill health, water, energy, or battery by 50%',
                lang
              )}
              className="flex items-center gap-1 rounded-lg border border-[#34d399]/50 bg-[#0d2820] px-2.5 py-1.5 text-xs font-semibold text-[#6ee7b7] hover:bg-[#12382b]"
            >
              <Heart className="h-3.5 w-3.5 text-[#f87171]" />
              <Droplets className="h-3.5 w-3.5 text-[#38bdf8]" />
              <span>{tx('Can/Su Doldur (1 Reklam)', 'Refill Health/Water (1 Ad)', lang)}</span>
            </button>
            <button
              type="button"
              disabled={craftingAdsWatched >= 2}
              onClick={() => setShowCraftingAd(true)}
              title={tx(
                'Bazı eşyaları anında üretmek veya onarmak için 2 video reklam izle (her biri 25 sn)',
                'Watch 2 video ads (25s each) to instantly craft or repair items',
                lang
              )}
              className="flex items-center gap-1 rounded-lg border border-[#38bdf8]/50 bg-[#0c222b] px-2.5 py-1.5 text-xs font-semibold text-[#bae6fd] hover:bg-[#12313d] disabled:opacity-50"
            >
              <Wrench className="h-3.5 w-3.5 text-[#38bdf8]" />
              <span>
                {craftingAdsWatched === 0
                  ? tx('Anında Üret (2 Reklam · 0/2)', 'Instant Craft (2 Ads · 0/2)', lang)
                  : craftingAdsWatched === 1
                  ? tx('Anında Üret (2 Reklam · 1/2)', 'Instant Craft (2 Ads · 1/2)', lang)
                  : tx('✓ Anında Üretim Tamam', '✓ Instant Craft Ready', lang)}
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
                {avatarLabel} · {outfitLabel}
              </div>
            </div>
          </div>
          <div className="rounded border border-[#2dd4bf]/30 bg-[#0b201f] px-2 py-1 text-[11px] font-semibold text-[#5eead4]">
            {tx('Özellik:', 'Trait:', lang)} {traitLabel} ({traitDesc})
          </div>
        </div>

        {/* Kaçırılmaması Gereken Anahtarlar */}
        <div className="mb-5">
          <h3 className="text-sm font-semibold text-[#e2ecea]">
            {tx('Kaçırılmaması Gereken Anahtarlar', 'Essential Floor Keys', lang)} ({keys.filter((k) => k.found).length}/{keys.length})
          </h3>
          <p className="mt-0.5 text-xs text-[#839c99]">
            {tx(
              'Her kattaki gizli kapının arkasında saklıdır. 11. kattaki son teras tahliye kapısı için tamamı şarttır.',
              'Hidden behind each floor’s secret door. All keys are required for the final rooftop evacuation gate on Floor 11.',
              lang
            )}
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
                    {k.found ? k.name : tx(`Kat ${k.floor} · Gizli Anahtar`, `Floor ${k.floor} · Secret Key`, lang)}
                  </span>
                  <span className={`font-mono-num ${k.found ? 'text-[#4ade80]' : 'text-[#64748b]'}`}>
                    {k.found ? tx('ALINDI', 'FOUND', lang) : tx('KAYIP', 'MISSING', lang)}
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
              {tx('Doktor & Hemşire Odaları', 'Doctor & Nurse Rooms', lang)} ({collectedStaffCount}/{staffSchedules.length})
            </h3>
            <span className="text-[11px] text-[#839c99]">
              {tx(
                'Çıkma saatlerinde odaları boşalır; girip masalarından eşya/pil alabilirsin.',
                'Their rooms empty during break hours; slip inside to grab supplies/batteries from their desks.',
                lang
              )}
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
                    {st.staffName} · {tx(`Oda ${st.roomNum}`, `Room ${st.roomNum}`, lang)}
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
                    {st.itemFound
                      ? tx('EŞYA ALINDI', 'COLLECTED', lang)
                      : st.isCurrentlyOut
                      ? tx('ODA BOŞ (GİR)', 'EMPTY (ENTER)', lang)
                      : tx('ODADA', 'OCCUPIED', lang)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#839c99]">
                  <span>{st.roleLabel}</span>
                  <span className="font-mono-num text-[#cbd5e1]">
                    {tx('Çıkış:', 'Break:', lang)} {formatHourRange(st.outStartHour, st.outEndHour)}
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
                {tx('5139 Kâğıtları & 6 Haneli Şifre', '5139 Papers & 6-Digit Code', lang)} ({foundPapersCount}/{papers5139.length})
              </h3>
              <p className="mt-0.5 text-[11px] text-[#839c99]">
                {tx(
                  'Personel odalarındaki masalardan topladığın kâğıtlara tıklayıp tekrar okuyabilirsin.',
                  'Click any paper collected from staff desks to re-read it.',
                  lang
                )}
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
                      {tx(`Kat ${p.floor} · Oda ${p.roomNum}`, `Floor ${p.floor} · Room ${p.roomNum}`, lang)} · {p.author}
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 text-xs font-bold text-[#fde68a]">
                    {p.cipherDigit !== undefined ? `[${p.cipherIndex! + 1}:${p.cipherDigit}]` : tx('OKU', 'READ', lang)}
                  </span>
                </button>
              ) : (
                <div
                  key={p.id}
                  className="rounded-lg border border-[#1d2a29] bg-[#0c1213] px-3 py-2 text-xs text-[#6e8582]"
                >
                  {tx(
                    `Kat ${p.floor} · Oda ${p.roomNum}: Masa kâğıdı henüz okunmadı.`,
                    `Floor ${p.floor} · Room ${p.roomNum}: Desk paper not read yet.`,
                    lang
                  )}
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
                {tx(
                  'Kat 11 · Oda 5132 (Zaman Yankısı · 01:53)',
                  'Floor 11 · Room 5132 (Time Echo · 01:53)',
                  lang
                )}{' '}
                {hasEcho5132 ? '✓' : ''}
              </h3>
              <p className="mt-0.5 text-[11px] text-[#839c99]">
                {tx(
                  '5139’un karşısındaki lazer mühürlü oda. Güç Matrisi duvar ekranındaki 4 haneli şifreyi açar.',
                  'Laser-sealed room across from 5139. The Power Matrix reveals the 4-digit code on the wall display.',
                  lang
                )}
              </p>
            </div>
            <span className="font-mono-num rounded-md border border-[#22d3ee]/40 bg-[#071820] px-3 py-1 text-base font-bold tracking-widest text-[#67e8f9]">
              {code5132Revealed ? code5132Value : '____'}
            </span>
          </div>
          <div className="mt-2 rounded-lg border border-[#1d2a29] bg-[#0c1315] px-3 py-2 text-xs text-[#a5c0bd]">
            {hasEcho5132
              ? tx(
                  '5132 Zaman Yankısı Kristali & Kara Kutu (01:53) ele geçirildi! Yörünge sinyali bir sonraki güncellemeye kilitli.',
                  '5132 Time Echo Crystal & Black Box (01:53) acquired! Orbital signal locked.',
                  lang
                )
              : code5132Revealed
              ? tx(
                  `Duvar ekranı aktif! 5132 Kara Kutu kodu: ${code5132Value}. Kriyo Halka kilidini de çözüp ortadaki terminale gir.`,
                  `Wall display active! 5132 Black Box code: ${code5132Value}. Also solve the Cryo Ring lock and enter it on the center terminal.`,
                  lang
                )
              : tx(
                  'Önce Oda 5132’nin lazer prizma kapısını aç, ardından Batıdaki Güç Matrisi ile Doğu Halka kilidini çöz.',
                  'First unlock Room 5132’s laser prism door, then solve the West Power Matrix and East Ring lock.',
                  lang
                )}
          </div>
        </div>

        {/* PDA İpuçları */}
        <div className="mb-5 border-t border-[#1d2c2b] pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#e2ecea]">
              {tx('Hastane PDA Kayıtları', 'Hospital PDA Logs', lang)} ({pdaFound.length}/4)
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
                    ? translateHospitalText(clue.text, lang)
                    : tx(
                        `Kat ${clue.floor} (${clue.roomName}): Henüz okunmadı.`,
                        `Floor ${clue.floor} (${translateHospitalText(clue.roomName, lang)}): Not read yet.`,
                        lang
                      )}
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
                  {tx('3 Milyar Yıl Sonra · Bodrum Şifreleri', '3 Billion Years Later · Basement Codes', lang)}{' '}
                  {worldsMerged ? tx('(BİRLEŞTİRİLDİ ✓)', '(MERGED ✓)', lang) : ''}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#7fb5a6]">
                  {tx(
                    'Çıkış geçidi için 3 şifre parçası + Zaman Çekirdeği + Gizli Sığınak Anahtarı gerekir.',
                    'Requires 3 code segments + Time Core + Secret Bunker Key for the exit portal.',
                    lang
                  )}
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
                    {bc.found
                      ? tx(`Doğrulanan kod parçası: ${bc.codePart}`, `Verified code segment: ${bc.codePart}`, lang)
                      : tx('Bodrum bölmelerinde keşfedilmeyi bekliyor.', 'Waiting to be discovered in the basement sectors.', lang)}
                  </div>
                </div>
              ))}
              <div className="rounded-lg border border-[#1d2a29] bg-[#0c1314] px-3 py-2 text-xs text-[#9cb4b1]">
                <div className="flex items-center justify-between font-semibold">
                  <span>{tx('Zaman Çekirdeği (Bölme B)', 'Time Core (Sector B)', lang)}</span>
                  <span className={basementCoreFound ? 'text-[#4ade80]' : 'text-[#fbbf24]'}>
                    {basementCoreFound ? tx('ALINDI', 'FOUND', lang) : tx('EKSİK', 'MISSING', lang)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between font-semibold">
                  <span>{tx('Gizli Sığınak Anahtarı (Bölme C)', 'Secret Bunker Key (Sector C)', lang)}</span>
                  <span className={basementHiddenKeyFound ? 'text-[#4ade80]' : 'text-[#fbbf24]'}>
                    {basementHiddenKeyFound ? tx('ALINDI', 'FOUND', lang) : tx('EKSİK', 'MISSING', lang)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Asansör Erişimleri */}
        <div className="border-t border-[#1d2c2b] pt-3 text-xs text-[#8ba3a0]">
          {tx('Açık Asansör Katları:', 'Unlocked Elevator Floors:', lang)}{' '}
          <span className="font-mono-num text-[#7fe0d0]">
            {unlockedFloors.map((f) => tx(`Kat ${f}`, `Floor ${f}`, lang)).join(' · ')}
          </span>
        </div>

        <div className="mt-4 flex justify-end border-t border-[#1d2c2b] pt-3">
          <button
            onClick={onClose}
            className="rounded-lg border border-[#2d4240] bg-[#0e1718] px-5 py-2 text-sm font-medium text-[#b8cac7] hover:text-white"
          >
            {tx('Kapat', 'Close', lang)}
          </button>
        </div>
      </div>

      {showRefillAd && (
        <AdPlayerModal
          reason="refill_stats"
          onClose={() => setShowRefillAd(false)}
          onReward={() => {
            setShowRefillAd(false);
            setAdNotice(
              tx(
                '1 reklam izlendi (25+ sn): Can, su, enerji ve pil durumu %50 kısmi oranda dolduruldu.',
                '1 ad watched (25+ sec): Health, water, energy, and battery partially refilled by 50%.',
                lang
              )
            );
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
              setAdNotice(
                tx(
                  '2 video reklam izlendi (25+ sn): Seçilen eşya/sığınak parçası beklemeden anında üretildi!',
                  '2 video ads watched (25+ sec): Selected item/bunker part crafted instantly without waiting!',
                  lang
                )
              );
            } else {
              setAdNotice(
                tx(
                  '1. video reklam tamamlandı (25+ sn). Ödülü tamamlamak için 1 reklam daha izle.',
                  '1st video ad completed (25+ sec). Watch 1 more ad to claim the reward.',
                  lang
                )
              );
            }
          }}
        />
      )}
    </div>
  );
};
