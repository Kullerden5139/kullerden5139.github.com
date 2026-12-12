import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Dices,
  Eye,
  Flame,
  Footprints,
  Shield,
  Stethoscope,
  UserCheck,
  Zap,
} from 'lucide-react';
import type {
  PlayerAvatarId,
  PlayerOutfitId,
  PlayerProfile,
  PlayerTraitId,
} from '../game/types';

export const AVATAR_OPTIONS: Array<{
  id: PlayerAvatarId;
  label: string;
  role: string;
  icon: typeof Compass;
}> = [
  { id: 'arastirmaci', label: 'Araştırmacı', role: 'Arşiv & Şifre Uzmanı', icon: Compass },
  { id: 'cerrah', label: 'Acil Cerrah', role: 'Kat 4 Travma Ekibi', icon: Stethoscope },
  { id: 'nobetci', label: 'Gece Nöbetçisi', role: 'Vardiya Gözlemcisi', icon: Shield },
  { id: 'anka', label: 'Anka Kaşifi', role: '5139 Zaman Yolcusu', icon: Flame },
];

export const OUTFIT_OPTIONS: Array<{
  id: PlayerOutfitId;
  label: string;
  swatchCss: string;
  borderCss: string;
}> = [
  { id: 'cerrahi_turkuaz', label: 'Turkuaz Cerrahi', swatchCss: '#0f766e', borderCss: '#2dd4bf' },
  { id: 'karantina_amber', label: 'Amber Karantina', swatchCss: '#b45309', borderCss: '#fbbf24' },
  { id: 'anka_kizil', label: 'Kızıl Anka', swatchCss: '#991b1b', borderCss: '#fb7185' },
  { id: 'gece_antrasit', label: 'Gece Siyahı', swatchCss: '#1e293b', borderCss: '#94a3b8' },
];

export const SKIN_TONE_OPTIONS: Array<{ color: string; label: string }> = [
  { color: '#f3d2bd', label: 'Açık Ten' },
  { color: '#d9b094', label: 'Buğday Ten' },
  { color: '#b9835c', label: 'Bronz Ten' },
  { color: '#8a5838', label: 'Esmer Ten' },
  { color: '#593724', label: 'Koyu Ten' },
];

export const TRAIT_OPTIONS: Array<{
  id: PlayerTraitId;
  label: string;
  desc: string;
  icon: typeof Zap;
}> = [
  { id: 'enerjik', label: 'Yedek Pil', desc: 'Fener %44 daha yavaş tükenir', icon: Zap },
  { id: 'hizli', label: 'Atik Adım', desc: '+%14 yürüme & koşma hızı', icon: Footprints },
  { id: 'dikkatli', label: 'Soğukkanlı', desc: 'Daha gizli + geniş etkileşim', icon: Eye },
];

const RANDOM_NAMES = [
  'Denek 5139',
  'Dr. Deniz',
  'Kuzey Kaya',
  'Defne Aras',
  'Atlas Demir',
  'Mira Akın',
  'Umut Yıldız',
];

interface CharacterCustomizeCardProps {
  profile: PlayerProfile;
  onChange: (patch: Partial<PlayerProfile>) => void;
}

export const CharacterCustomizeCard: React.FC<CharacterCustomizeCardProps> = ({
  profile,
  onChange,
}) => {
  const [expanded, setExpanded] = useState(true);
  const activeAvatar = AVATAR_OPTIONS.find((a) => a.id === profile.avatar) ?? AVATAR_OPTIONS[0];
  const activeOutfit = OUTFIT_OPTIONS.find((o) => o.id === profile.outfit) ?? OUTFIT_OPTIONS[0];
  const activeTrait = TRAIT_OPTIONS.find((t) => t.id === profile.trait) ?? TRAIT_OPTIONS[0];
  const AvatarIcon = activeAvatar.icon;

  const handleRandomize = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const randNum = String(Math.floor(10 + Math.random() * 89));
    onChange({
      name: pick(RANDOM_NAMES),
      avatar: pick(AVATAR_OPTIONS).id,
      outfit: pick(OUTFIT_OPTIONS).id,
      skinTone: pick(SKIN_TONE_OPTIONS).color,
      trait: pick(TRAIT_OPTIONS).id,
      badgeNo: `5139-${randNum}`,
    });
  };

  return (
    <div className="mt-5 w-full max-w-2xl rounded-2xl border border-[#ea580c]/40 bg-[#0b1012]/90 text-left shadow-[0_0_28px_rgba(234,88,12,0.14)] backdrop-blur-md">
      {/* Compact Preview Header / Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-white shadow-inner"
            style={{
              backgroundColor: activeOutfit.swatchCss,
              borderColor: activeOutfit.borderCss,
            }}
          >
            <AvatarIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-[#fb923c] uppercase">
                <UserCheck className="h-3 w-3" />
                Karakter Kişiselleştirme
              </span>
              <span className="font-mono-num rounded bg-[#1b2729] px-1.5 py-0.5 text-[10px] font-semibold text-[#7fe0d0]">
                {profile.badgeNo}
              </span>
            </div>
            <div className="truncate text-sm font-bold text-[#f8fafc]">
              {profile.name || 'Denek 5139'}{' '}
              <span className="text-xs font-normal text-[#9cb4b1]">
                · {activeAvatar.label} · {activeTrait.label}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRandomize}
            title="Rastgele Karakter Oluştur"
            className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-[#11191d] px-2.5 py-1.5 text-[11px] font-semibold text-[#e2e8f0] transition-colors hover:border-[#fbbf24]/60 hover:text-[#fde68a]"
          >
            <Dices className="h-3.5 w-3.5 text-[#fbbf24]" />
            <span>Rastgele</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#2a3f3d] bg-[#0e1718] px-2.5 py-1.5 text-[11px] font-semibold text-[#cbd5e1] hover:border-[#4fd1c5]"
          >
            <span>{expanded ? 'Gizle' : 'Düzenle'}</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3.5 border-t border-[#1e2d2e] px-4 py-3.5">
          {/* Name + Badge Number */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
                İsim / Takma Ad
              </span>
              <input
                type="text"
                maxLength={24}
                value={profile.name}
                onChange={(e) => onChange({ name: e.target.value })}
                onBlur={() => {
                  if (!profile.name.trim()) onChange({ name: 'Denek 5139' });
                }}
                placeholder="Örn: Dr. Deniz veya Denek 5139"
                className="w-full rounded-lg border border-[#2d4240] bg-[#070d0e] px-3 py-2 text-xs font-semibold text-[#f1f5f9] outline-none transition-colors focus:border-[#f97316]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
                Kimlik / Oda Kodu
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
                className="font-mono-num w-full rounded-lg border border-[#2d4240] bg-[#070d0e] px-3 py-2 text-xs font-bold tracking-wider text-[#7fe0d0] uppercase outline-none transition-colors focus:border-[#2dd4bf]"
              />
            </label>
          </div>

          {/* Role / Avatar */}
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
              Kimlik &amp; Rol
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {AVATAR_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = profile.avatar === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ avatar: opt.id })}
                    className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-all ${
                      active
                        ? 'border-[#f97316] bg-[#241008] text-white shadow-[0_0_12px_rgba(249,115,22,0.25)]'
                        : 'border-[#1f2e30] bg-[#091012] text-[#9cb4b1] hover:border-[#375254] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#fb923c]' : 'text-[#5eead4]'}`} />
                      <span>{opt.label}</span>
                    </div>
                    <span className="mt-0.5 text-[10px] opacity-80">{opt.role}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Outfit Color & Skin Tone (reflected on 3D hands!) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
                Önlük / Kıyafet Rengi
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {OUTFIT_OPTIONS.map((o) => {
                  const active = profile.outfit === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => onChange({ outfit: o.id })}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-[#fde68a] bg-[#172124] text-white'
                          : 'border-[#1f2e30] bg-[#080e10] text-[#9cb4b1] hover:border-[#3b5255]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/30"
                        style={{ backgroundColor: o.swatchCss }}
                      />
                      <span className="truncate">{o.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
                Görünüm · Ten Rengi (3D El)
              </span>
              <div className="flex items-center gap-2 rounded-lg border border-[#1f2e30] bg-[#080e10] px-3 py-2">
                {SKIN_TONE_OPTIONS.map((sk) => {
                  const active = profile.skinTone.toLowerCase() === sk.color.toLowerCase();
                  return (
                    <button
                      key={sk.color}
                      type="button"
                      title={sk.label}
                      aria-label={sk.label}
                      onClick={() => onChange({ skinTone: sk.color })}
                      className={`h-6 w-6 rounded-full border-2 transition-transform ${
                        active ? 'scale-110 border-[#fde68a] ring-2 ring-[#f97316]/50' : 'border-white/25 hover:scale-105'
                      }`}
                      style={{ backgroundColor: sk.color }}
                    />
                  );
                })}
                <span className="ml-auto text-[10px] text-[#8ba3a0]">
                  {SKIN_TONE_OPTIONS.find((s) => s.color.toLowerCase() === profile.skinTone.toLowerCase())?.label ??
                    'Özel'}
                </span>
              </div>
            </div>
          </div>

          {/* Starting Specialty / Trait */}
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold tracking-wide text-[#9cb4b1] uppercase">
              Başlangıç Özelliği
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {TRAIT_OPTIONS.map((t) => {
                const Icon = t.icon;
                const active = profile.trait === t.id;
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
                    <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${active ? 'text-[#5eead4]' : 'text-[#64748b]'}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold">{t.label}</div>
                      <div className="text-[10px] opacity-80">{t.desc}</div>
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
