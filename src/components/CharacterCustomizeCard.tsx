import React, { useState } from 'react';
import {
  Compass,
  ChevronDown,
  ChevronUp,
  Dices,
  Eye,
  Flame,
  Footprints,
  Rocket,
  Shield,
  Stethoscope,
  Sun,
  UserCheck,
  Zap,
} from 'lucide-react';
import { tx, useAppLang } from '../game/i18n';
import type {
  HairStyleId,
  PlayerAvatarId,
  PlayerGender,
  PlayerOutfitId,
  PlayerProfile,
  PlayerTraitId,
} from '../game/types';

export const AVATAR_OPTIONS: Array<{
  id: PlayerAvatarId;
  label: string;
  role: string;
  outerLabel: string;
  outerRole: string;
  icon: typeof Compass;
  outerIcon: typeof Compass;
}> = [
  {
    id: 'arastirmaci',
    label: 'Araştırmacı',
    role: 'Arşiv & Şifre Uzmanı',
    outerLabel: 'Kül Kaşifi',
    outerRole: 'Yeryüzü & Harabe İzci',
    icon: Compass,
    outerIcon: Compass,
  },
  {
    id: 'cerrah',
    label: 'Acil Cerrah',
    role: 'Kat 4 Travma Ekibi',
    outerLabel: 'Doğa Şifacısı',
    outerRole: 'Bitki & Hayatta Kalma',
    icon: Stethoscope,
    outerIcon: Sun,
  },
  {
    id: 'nobetci',
    label: 'Gece Nöbetçisi',
    role: 'Vardiya Gözlemcisi',
    outerLabel: 'Sığınak Muhafızı',
    outerRole: 'Kamp & Gece Koruyucu',
    icon: Shield,
    outerIcon: Shield,
  },
  {
    id: 'anka',
    label: 'Anka Kaşifi',
    role: '5139 Zaman Yolcusu',
    outerLabel: 'Mekik Pilotu',
    outerRole: 'Yörünge & Uzay Kaşifi',
    icon: Flame,
    outerIcon: Rocket,
  },
];

export const AVATAR_EN: Record<
  PlayerAvatarId,
  { label: string; role: string; outerLabel: string; outerRole: string }
> = {
  arastirmaci: {
    label: 'Investigator',
    role: 'Archive & Cipher Specialist',
    outerLabel: 'Ash Explorer',
    outerRole: 'Surface & Ruins Scout',
  },
  cerrah: {
    label: 'ER Surgeon',
    role: 'Floor 4 Trauma Team',
    outerLabel: 'Wild Healer',
    outerRole: 'Herbs & Survival',
  },
  nobetci: {
    label: 'Night Watch',
    role: 'Shift Observer',
    outerLabel: 'Bunker Warden',
    outerRole: 'Camp & Night Guard',
  },
  anka: {
    label: 'Phoenix Scout',
    role: '5139 Time Traveler',
    outerLabel: 'Shuttle Pilot',
    outerRole: 'Orbital & Space Explorer',
  },
};

export const OUTFIT_OPTIONS: Array<{
  id: PlayerOutfitId;
  label: string;
  outerLabel: string;
  swatchCss: string;
  outerSwatchCss: string;
  borderCss: string;
}> = [
  {
    id: 'cerrahi_turkuaz',
    label: 'Turkuaz Cerrahi',
    outerLabel: 'Kül Laciverti',
    swatchCss: '#0f766e',
    outerSwatchCss: '#2f5f7a',
    borderCss: '#2dd4bf',
  },
  {
    id: 'karantina_amber',
    label: 'Amber Karantina',
    outerLabel: 'Çöl Kehribarı',
    swatchCss: '#b45309',
    outerSwatchCss: '#b46228',
    borderCss: '#fbbf24',
  },
  {
    id: 'anka_kizil',
    label: 'Kızıl Anka',
    outerLabel: 'Gül & Kızıl',
    swatchCss: '#991b1b',
    outerSwatchCss: '#a04a78',
    borderCss: '#fb7185',
  },
  {
    id: 'gece_antrasit',
    label: 'Gece Siyahı',
    outerLabel: 'Kül Antrasit',
    swatchCss: '#1e293b',
    outerSwatchCss: '#28323c',
    borderCss: '#94a3b8',
  },
];

export const OUTFIT_EN: Record<PlayerOutfitId, { label: string; outerLabel: string }> = {
  cerrahi_turkuaz: { label: 'Surgical Teal', outerLabel: 'Ash Navy' },
  karantina_amber: { label: 'Quarantine Amber', outerLabel: 'Desert Amber' },
  anka_kizil: { label: 'Crimson Phoenix', outerLabel: 'Rose & Crimson' },
  gece_antrasit: { label: 'Night Slate', outerLabel: 'Ash Charcoal' },
};

export const SKIN_TONE_OPTIONS: Array<{ color: string; label: string; enLabel: string }> = [
  { color: '#f3d2bd', label: 'Açık Ten', enLabel: 'Fair' },
  { color: '#d9b094', label: 'Buğday Ten', enLabel: 'Warm Light' },
  { color: '#b9835c', label: 'Bronz Ten', enLabel: 'Tan' },
  { color: '#8a5838', label: 'Esmer Ten', enLabel: 'Medium Deep' },
  { color: '#593724', label: 'Koyu Ten', enLabel: 'Deep' },
];

export const HAIR_COLOR_OPTIONS: Array<{ color: string; label: string; enLabel: string }> = [
  { color: '#1b1614', label: 'Kuzgun Siyah', enLabel: 'Jet Black' },
  { color: '#5a3320', label: 'Kestane', enLabel: 'Chestnut' },
  { color: '#8b5a2b', label: 'Açık Kumral', enLabel: 'Light Brown' },
  { color: '#c49a45', label: 'Altın Sarı', enLabel: 'Golden Blonde' },
  { color: '#9c3623', label: 'Bakır Kızıl', enLabel: 'Auburn Red' },
];

export const TRAIT_OPTIONS: Array<{
  id: PlayerTraitId;
  label: string;
  desc: string;
  outerLabel: string;
  outerDesc: string;
  icon: typeof Zap;
}> = [
  {
    id: 'enerjik',
    label: 'Yedek Pil',
    desc: 'Fener %44 daha yavaş tükenir',
    outerLabel: 'Dayanıklı Enerji',
    outerDesc: 'Gece feneri & dayanıklılık desteği',
    icon: Zap,
  },
  {
    id: 'hizli',
    label: 'Atik Adım',
    desc: '+%14 yürüme & koşma hızı',
    outerLabel: 'Çevik Kaşif',
    outerDesc: 'Açık dünyada hızlı hareket temposu',
    icon: Footprints,
  },
  {
    id: 'dikkatli',
    label: 'Soğukkanlı',
    desc: 'Daha gizli + geniş etkileşim',
    outerLabel: 'Keskin Göz',
    outerDesc: 'Kayıp kaset & kaynak tarama odaklı',
    icon: Eye,
  },
];

export const TRAIT_EN: Record<
  PlayerTraitId,
  { label: string; desc: string; outerLabel: string; outerDesc: string }
> = {
  enerjik: {
    label: 'Spare Battery',
    desc: 'Flashlight drains 44% slower',
    outerLabel: 'Endurance Core',
    outerDesc: 'Night lantern & stamina support',
  },
  hizli: {
    label: 'Swift Stride',
    desc: '+14% walk & sprint speed',
    outerLabel: 'Agile Scout',
    outerDesc: 'Faster movement across the open world',
  },
  dikkatli: {
    label: 'Cool-Headed',
    desc: 'Quieter + wider interaction',
    outerLabel: 'Sharp Eye',
    outerDesc: 'Focused on lost tapes & resource scans',
  },
};

const MALE_NAMES = ['Kuzey Kaya', 'Atlas Demir', 'Deniz Aras', 'Ege Yılmaz', 'Umut Yıldız'];
const FEMALE_NAMES = ['Defne Aras', 'Mira Akın', 'Selin Yıldız', 'Ada Karahan', 'Eylül Demir'];

interface CharacterCustomizeCardProps {
  profile: PlayerProfile;
  isOuterWorld?: boolean;
  onChange: (patch: Partial<PlayerProfile>) => void;
}

const CharacterSilhouetteBadge: React.FC<{
  gender: PlayerGender;
  skinTone: string;
  hairColor: string;
  shirtColor: string;
  hairStyle?: HairStyleId;
}> = ({ gender, skinTone, hairColor, shirtColor, hairStyle }) => {
  const isFemale = gender === 'female';
  const effectiveStyle = hairStyle || (isFemale ? 'uzun' : 'kisa');
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-11 w-11 shrink-0 rounded-xl border border-white/15 bg-[#070b0d]"
      aria-hidden="true"
    >
      {/* Shoulders / Shirt */}
      <path d="M8 46 C8 35, 15 31, 24 31 C33 31, 40 35, 40 46 Z" fill={shirtColor} />
      {/* Back long hair for female */}
      {effectiveStyle === 'uzun' && (
        <path
          d="M12 18 C11 26, 10 35, 13 40 L35 40 C38 35, 37 26, 36 18 Z"
          fill={hairColor}
        />
      )}
      {effectiveStyle === 'at_kuyrugu' && (
        <path
          d="M24 14 C19 18, 12 21, 10 27 C9 32, 13 35, 15 35 C16 30, 19 23, 24 19 Z"
          fill={hairColor}
        />
      )}
      {/* Neck */}
      <rect x="20.5" y="25" width="7" height="7" rx="2" fill={skinTone} />
      {/* Head */}
      <ellipse cx="24" cy="18.5" rx="7.2" ry="8" fill={skinTone} />
      {/* Top & Side Hair */}
      {effectiveStyle !== 'kel' && (
        effectiveStyle === 'uzun' || effectiveStyle === 'at_kuyrugu' ? (
          <path
            d="M15.8 18.5 C15.8 11.2, 20.5 8.8, 24 8.8 C27.5 8.8, 32.2 11.2, 32.2 18.5 C31.2 14.5, 28.5 13, 24 13 C19.5 13, 16.8 14.5, 15.8 18.5 Z"
            fill={hairColor}
          />
        ) : effectiveStyle === 'kisa_kadin' ? (
          <path
            d="M15.2 20 C15 11.2, 20.5 8.8, 24 8.8 C27.5 8.8, 32.8 11.2, 32.8 20 C31.8 19, 31 15, 24 13 C17 15, 16 19, 15.2 20 Z"
            fill={hairColor}
          />
        ) : effectiveStyle === 'daginik' ? (
          <path
            d="M15 17 C15.5 9.5, 19 8, 24 8 C29 8, 32.5 9.5, 33 17 C31 12, 28 11, 24 11 C20 11, 17 12, 15 17 Z"
            fill={hairColor}
          />
        ) : (
          <path
            d="M16.5 16.5 C16.8 10.5, 20.5 8.8, 24 8.8 C27.5 8.8, 31.2 10.5, 31.5 16.5 C30 13.5, 27.5 12.6, 24 12.6 C20.5 12.6, 18 13.5, 16.5 16.5 Z"
            fill={hairColor}
          />
        )
      )}
      {/* Eyes */}
      <circle cx="21.4" cy="18.5" r="0.9" fill="#181210" />
      <circle cx="26.6" cy="18.5" r="0.9" fill="#181210" />
    </svg>
  );
};

export const CharacterCustomizeCard: React.FC<CharacterCustomizeCardProps> = ({
  profile,
  isOuterWorld = false,
  onChange,
}) => {
  const [lang] = useAppLang();
  const [expanded, setExpanded] = useState(false);
  const activeAvatar = AVATAR_OPTIONS.find((a) => a.id === profile.avatar) ?? AVATAR_OPTIONS[0];
  const activeAvatarEn = AVATAR_EN[activeAvatar.id];
  const activeOutfit = OUTFIT_OPTIONS.find((o) => o.id === profile.outfit) ?? OUTFIT_OPTIONS[0];
  const gender: PlayerGender = profile.gender === 'female' ? 'female' : 'male';
  const hairColor = profile.hairColor || (gender === 'female' ? '#5a3320' : '#2a2018');
  const hairStyle = profile.hairStyle || (gender === 'female' ? 'uzun' : 'kisa');
  const shirtColor = isOuterWorld ? activeOutfit.outerSwatchCss : activeOutfit.swatchCss;

  const handleRandomize = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const nextGender: PlayerGender = Math.random() < 0.5 ? 'female' : 'male';
    const randNum = String(Math.floor(10 + Math.random() * 89));
    const nextStyle: HairStyleId =
      nextGender === 'female'
        ? pick<HairStyleId>(['uzun', 'at_kuyrugu', 'kisa_kadin'])
        : pick<HairStyleId>(['kisa', 'daginik', 'kel']);
    onChange({
      gender: nextGender,
      name: pick(nextGender === 'female' ? FEMALE_NAMES : MALE_NAMES),
      avatar: pick(AVATAR_OPTIONS).id,
      outfit: pick(OUTFIT_OPTIONS).id,
      skinTone: pick(SKIN_TONE_OPTIONS).color,
      hairColor: pick(HAIR_COLOR_OPTIONS).color,
      hairStyle: nextStyle,
      trait: pick(TRAIT_OPTIONS).id,
      badgeNo: `5139-${randNum}`,
    });
  };

  const handleGenderChange = (nextGender: PlayerGender) => {
    const patch: Partial<PlayerProfile> = {
      gender: nextGender,
      hairStyle: nextGender === 'female' ? 'uzun' : 'kisa',
    };
    if (nextGender === 'female' && (!profile.hairColor || profile.hairColor === '#2a2018')) {
      patch.hairColor = '#5a3320';
    } else if (nextGender === 'male' && (!profile.hairColor || profile.hairColor === '#5a3320')) {
      patch.hairColor = '#2a2018';
    }
    onChange(patch);
  };

  return (
    <div
      className={`mt-5 w-full max-w-2xl rounded-2xl border bg-[#0b1012]/92 text-left backdrop-blur-md transition-colors ${
        isOuterWorld
          ? 'border-[#f59e0b]/50 shadow-[0_0_28px_rgba(245,158,11,0.18)]'
          : 'border-[#2dd4bf]/35 shadow-[0_0_24px_rgba(13,148,136,0.12)]'
      }`}
    >
      {/* Header / Compact Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <CharacterSilhouetteBadge
            gender={gender}
            skinTone={profile.skinTone || '#d9b094'}
            hairColor={hairColor}
            shirtColor={shirtColor}
            hairStyle={hairStyle}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tracking-wide uppercase">
              <span
                className={`inline-flex items-center gap-1 ${
                  isOuterWorld ? 'text-[#fbbf24]' : 'text-[#5eead4]'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                {isOuterWorld
                  ? tx('Dış Dünya · Karakter Özelleştirme', 'Outer World · Character Customization', lang)
                  : tx('Hastane · Karakter Özelleştirme', 'Hospital · Character Customization', lang)}
              </span>
              {!isOuterWorld && (
                <span className="font-mono-num text-[#7fe0d0]">· {profile.badgeNo}</span>
              )}
            </div>
            <div className="truncate text-sm font-bold text-[#f8fafc]">
              {profile.name || tx('Denek 5139', 'Subject 5139', lang)}{' '}
              <span className="text-xs font-normal text-[#9cb4b1]">
                · {gender === 'female' ? tx('Bayan (Uzun Saç)', 'Female (Long Hair)', lang) : tx('Bay', 'Male', lang)} ·{' '}
                {lang === 'en'
                  ? isOuterWorld
                    ? activeAvatarEn.outerLabel
                    : activeAvatarEn.label
                  : isOuterWorld
                  ? activeAvatar.outerLabel
                  : activeAvatar.label}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRandomize}
            title={tx('Rastgele Karakter Oluştur', 'Randomize Character', lang)}
            className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-[#334155] bg-[#11191d] px-3 text-xs font-semibold text-[#e2e8f0] transition-colors hover:border-[#fbbf24]/60 hover:text-[#fde68a]"
          >
            <Dices className="h-3.5 w-3.5 text-[#fbbf24]" />
            <span>{tx('Rastgele', 'Random', lang)}</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex h-9 items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-[#2a3f3d] bg-[#0e1718] px-3 text-xs font-semibold text-[#cbd5e1] hover:border-[#4fd1c5]"
          >
            <span>{expanded ? tx('Gizle', 'Hide', lang) : tx('Düzenle', 'Edit', lang)}</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-4 border-t border-[#1e2d2e] px-4 py-4">
          {/* Gender (Bay / Bayan) + Name */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
                {tx('Karakter Seçimi (Bay / Bayan)', 'Gender Selection (Male / Female)', lang)}
              </span>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#1f2e30] bg-[#070d0e] p-1">
                <button
                  type="button"
                  onClick={() => handleGenderChange('male')}
                  className={`flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-bold transition-colors ${
                    gender === 'male'
                      ? 'bg-[#173038] text-[#7fe0d0] border border-[#2dd4bf]/60'
                      : 'text-[#94a3b8] hover:text-white'
                  }`}
                >
                  <span>{tx('Bay', 'Male', lang)}</span>
                  <span className="text-[10px] font-normal opacity-80">· {tx('Kısa Saç', 'Short Hair', lang)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGenderChange('female')}
                  className={`flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-bold transition-colors ${
                    gender === 'female'
                      ? 'bg-[#331727] text-[#fbcfe8] border border-[#f472b6]/60'
                      : 'text-[#94a3b8] hover:text-white'
                  }`}
                >
                  <span>{tx('Bayan', 'Female', lang)}</span>
                  <span className="text-[10px] font-normal opacity-80">· {tx('Uzun Saç', 'Long Hair', lang)}</span>
                </button>
              </div>
            </div>

            <label className={isOuterWorld ? 'block sm:col-span-7' : 'block sm:col-span-4'}>
              <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
                {tx('İsim Ekleme', 'Character Name', lang)}
              </span>
              <input
                type="text"
                maxLength={24}
                value={profile.name}
                onChange={(e) => onChange({ name: e.target.value })}
                onBlur={() => {
                  if (!profile.name.trim()) onChange({ name: lang === 'en' ? 'Subject 5139' : 'Denek 5139' });
                }}
                placeholder={tx('Karakter adını yaz...', 'Enter character name...', lang)}
                className="h-11 w-full rounded-xl border border-[#2d4240] bg-[#070d0e] px-3 text-xs font-semibold text-[#f1f5f9] outline-none transition-colors focus:border-[#f97316]"
              />
            </label>

            {!isOuterWorld && (
              <label className="block sm:col-span-3">
                <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
                  {tx('Kimlik Kodu', 'Badge ID', lang)}
                </span>
                <input
                  type="text"
                  maxLength={12}
                  value={profile.badgeNo}
                  onChange={(e) => onChange({ badgeNo: e.target.value.toUpperCase() })}
                  onBlur={() => {
                    if (!profile.badgeNo.trim()) onChange({ badgeNo: '5139-01' });
                  }}
                  placeholder="5139-01"
                  className="font-mono-num h-11 w-full rounded-xl border border-[#2d4240] bg-[#070d0e] px-3 text-xs font-bold tracking-wider text-[#7fe0d0] uppercase outline-none transition-colors focus:border-[#2dd4bf]"
                />
              </label>
            )}
          </div>

          {gender === 'female' && isOuterWorld && (
            <div className="rounded-lg border border-[#f472b6]/30 bg-[#25121d]/70 px-3 py-2 text-[11px] text-[#fbcfe8]">
              {tx(
                'Bayan seçili: Dış dünyada 3. şahıs görünümünde karakterinin saçları uzun ve omuzlarından aşağı dökülecek şekilde görünür.',
                'Female selected: In Outer World 3rd-person view, your character wears long flowing hair past the shoulders.',
                lang
              )}
            </div>
          )}

          {/* Role / Class (changes completely between Hospital and Outer World!) */}
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
              {isOuterWorld
                ? tx('Dış Dünya Sınıfı & Uzmanlık', 'Outer World Class & Specialty', lang)
                : tx('Hastane Kimliği & Rolü', 'Hospital Identity & Role', lang)}
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {AVATAR_OPTIONS.map((opt) => {
                const Icon = isOuterWorld ? opt.outerIcon : opt.icon;
                const active = profile.avatar === opt.id;
                const en = AVATAR_EN[opt.id];
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ avatar: opt.id })}
                    className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-all ${
                      active
                        ? isOuterWorld
                          ? 'border-[#f59e0b] bg-[#241608] text-white'
                          : 'border-[#2dd4bf] bg-[#0b2321] text-white'
                        : 'border-[#1f2e30] bg-[#091012] text-[#9cb4b1] hover:border-[#375254] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <Icon
                        className={`h-3.5 w-3.5 ${
                          active
                            ? isOuterWorld
                              ? 'text-[#fbbf24]'
                              : 'text-[#5eead4]'
                            : 'text-[#64748b]'
                        }`}
                      />
                      <span>{lang === 'en' ? (isOuterWorld ? en.outerLabel : en.label) : isOuterWorld ? opt.outerLabel : opt.label}</span>
                    </div>
                    <span className="mt-0.5 text-[10px] opacity-80">
                      {lang === 'en' ? (isOuterWorld ? en.outerRole : en.role) : isOuterWorld ? opt.outerRole : opt.role}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Outfit Color + Skin Tone + Hair Color */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
                {isOuterWorld
                  ? tx('Dış Dünya Kıyafet Rengi', 'Outer World Outfit Color', lang)
                  : tx('Önlük / Kıyafet Rengi', 'Scrub / Coat Color', lang)}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {OUTFIT_OPTIONS.map((o) => {
                  const active = profile.outfit === o.id;
                  const swatch = isOuterWorld ? o.outerSwatchCss : o.swatchCss;
                  const oEn = OUTFIT_EN[o.id];
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => onChange({ outfit: o.id })}
                      className={`flex h-9 items-center gap-2 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-[#fde68a] bg-[#172124] text-white'
                          : 'border-[#1f2e30] bg-[#080e10] text-[#9cb4b1] hover:border-[#3b5255]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/30"
                        style={{ backgroundColor: swatch }}
                      />
                      <span className="truncate">
                        {lang === 'en' ? (isOuterWorld ? oEn.outerLabel : oEn.label) : isOuterWorld ? o.outerLabel : o.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <span className="mb-1 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
                  {tx('Ten Rengi', 'Skin Tone', lang)}
                </span>
                <div className="flex items-center gap-2 rounded-lg border border-[#1f2e30] bg-[#080e10] px-3 py-1.5">
                  {SKIN_TONE_OPTIONS.map((sk) => {
                    const active = profile.skinTone.toLowerCase() === sk.color.toLowerCase();
                    const lbl = lang === 'en' ? sk.enLabel : sk.label;
                    return (
                      <button
                        key={sk.color}
                        type="button"
                        title={lbl}
                        aria-label={lbl}
                        onClick={() => onChange({ skinTone: sk.color })}
                        className={`h-6 w-6 rounded-full border-2 transition-transform ${
                          active
                            ? 'scale-110 border-[#fde68a] ring-2 ring-[#f97316]/50'
                            : 'border-white/25 hover:scale-105'
                        }`}
                        style={{ backgroundColor: sk.color }}
                      />
                    );
                  })}
                  <span className="ml-auto text-[10px] text-[#8ba3a0]">
                    {(() => {
                      const found = SKIN_TONE_OPTIONS.find(
                        (s) => s.color.toLowerCase() === profile.skinTone.toLowerCase()
                      );
                      return found ? (lang === 'en' ? found.enLabel : found.label) : tx('Özel', 'Custom', lang);
                    })()}
                  </span>
                </div>
              </div>

              <div>
                <span className="mb-1 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
                  {gender === 'female'
                    ? tx('Uzun Saç Rengi (Dış Dünya)', 'Long Hair Color (Outer World)', lang)
                    : tx('Saç Rengi (Dış Dünya)', 'Hair Color (Outer World)', lang)}
                </span>
                <div className="flex items-center gap-2 rounded-lg border border-[#1f2e30] bg-[#080e10] px-3 py-1.5">
                  {HAIR_COLOR_OPTIONS.map((hc) => {
                    const active = hairColor.toLowerCase() === hc.color.toLowerCase();
                    const lbl = lang === 'en' ? hc.enLabel : hc.label;
                    return (
                      <button
                        key={hc.color}
                        type="button"
                        title={lbl}
                        aria-label={lbl}
                        onClick={() => onChange({ hairColor: hc.color })}
                        className={`h-6 w-6 rounded-full border-2 transition-transform ${
                          active
                            ? 'scale-110 border-[#fde68a] ring-2 ring-[#f97316]/50'
                            : 'border-white/25 hover:scale-105'
                        }`}
                        style={{ backgroundColor: hc.color }}
                      />
                    );
                  })}
                  <span className="ml-auto text-[10px] text-[#8ba3a0]">
                    {(() => {
                      const found = HAIR_COLOR_OPTIONS.find(
                        (h) => h.color.toLowerCase() === hairColor.toLowerCase()
                      );
                      return found ? (lang === 'en' ? found.enLabel : found.label) : tx('Doğal', 'Natural', lang);
                    })()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Hair Style Selection (Different for Male vs Female) */}
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
              {tx('Saç Modeli Stili', 'Hair Style Style', lang)}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(gender === 'female'
                ? [
                    { id: 'uzun', label: 'Uzun Dökümlü', enLabel: 'Long Flowing' },
                    { id: 'at_kuyrugu', label: 'At Kuyruğu', enLabel: 'Ponytail' },
                    { id: 'kisa_kadin', label: 'Kısa Bob', enLabel: 'Short Bob' },
                  ]
                : [
                    { id: 'kisa', label: 'Kısa Düz', enLabel: 'Short Crop' },
                    { id: 'daginik', label: 'Dağınık / Dalgalı', enLabel: 'Messy / Wavy' },
                    { id: 'kel', label: 'Kel / Subay', enLabel: 'Buzz Cut' },
                  ]
              ).map((hs) => {
                const active = (profile.hairStyle || (gender === 'female' ? 'uzun' : 'kisa')) === hs.id;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => onChange({ hairStyle: hs.id as any })}
                    className={`rounded-lg border px-2.5 py-2 text-center text-xs font-bold transition-all ${
                      active
                        ? 'border-[#2dd4bf] bg-[#0c2e29] text-[#5eead4]'
                        : 'border-[#26373a] bg-[#0d1618] text-[#94a3b8] hover:border-[#475569]'
                    }`}
                  >
                    {lang === 'en' ? hs.enLabel : hs.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Starting / World Trait */}
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
              {isOuterWorld
                ? tx('Dış Dünya Hayatta Kalma Özelliği', 'Outer World Survival Trait', lang)
                : tx('Başlangıç Özelliği', 'Starting Trait', lang)}
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {TRAIT_OPTIONS.map((t) => {
                const Icon = t.icon;
                const active = profile.trait === t.id;
                const tEn = TRAIT_EN[t.id];
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChange({ trait: t.id })}
                    className={`flex items-start gap-2 rounded-xl border px-2.5 py-2 text-left transition-all ${
                      active
                        ? 'border-[#2dd4bf] bg-[#0b2321] text-white'
                        : 'border-[#1f2e30] bg-[#091012] text-[#9cb4b1] hover:border-[#375254] hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        active ? 'text-[#5eead4]' : 'text-[#64748b]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold">
                        {lang === 'en' ? (isOuterWorld ? tEn.outerLabel : tEn.label) : isOuterWorld ? t.outerLabel : t.label}
                      </div>
                      <div className="text-[10px] opacity-80">
                        {lang === 'en' ? (isOuterWorld ? tEn.outerDesc : tEn.desc) : isOuterWorld ? t.outerDesc : t.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
