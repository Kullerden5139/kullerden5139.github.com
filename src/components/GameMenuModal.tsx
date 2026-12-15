import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  Flame,
  Info,
  LogOut,
  Mail,
  MessageSquare,
  Play,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Star,
  User,
  Volume2,
  VolumeX,
  X,
  Globe,
} from 'lucide-react';
import { setAppLang, tx, useAppLang, type AppLang } from '../game/i18n';

export type MenuTab = 'main' | 'rate' | 'feedback' | 'contact';

interface GameMenuModalProps {
  isOpen: boolean;
  isPlaying: boolean;
  muted: boolean;
  initialTab?: MenuTab;
  saveFlash?: boolean;
  lastSavedAt?: number | null;
  onLanguageChange?: (lang: AppLang) => void;
  onClose: () => void;
  onResume?: () => void;
  onSave?: () => void;
  onToggleMute?: () => void;
  onReturnToMainMenu?: () => void;
  onRestart?: () => void;
}

const RATING_STORAGE_KEY = 'kullerden_user_rating';
const FEEDBACK_STORAGE_KEY = 'kullerden_user_feedbacks';
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.kullerden.oyun';
export const CONTACT_EMAIL = 'kullerden5139@gmail.com';

export const GameMenuModal: React.FC<GameMenuModalProps> = ({
  isOpen,
  isPlaying,
  muted,
  initialTab = 'main',
  saveFlash = false,
  lastSavedAt = null,
  onLanguageChange,
  onClose,
  onResume,
  onSave,
  onToggleMute,
  onReturnToMainMenu,
  onRestart,
}) => {
  const [lang, setLangState] = useAppLang();
  const [activeTab, setActiveTab] = useState<MenuTab>(initialTab);
  const handleSelectLang = (next: AppLang) => {
    setAppLang(next);
    setLangState(next);
    onLanguageChange?.(next);
  };
  const [rating, setRating] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(RATING_STORAGE_KEY);
      return saved ? Number(saved) : 0;
    } catch {
      return 0;
    }
  });
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [ratingSavedToast, setRatingSavedToast] = useState(false);

  // Feedback Form State
  const [feedbackCategory, setFeedbackCategory] = useState<'hata' | 'oneri' | 'bulmaca' | 'genel'>('oneri');
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackName, setFeedbackName] = useState('');
  const [feedbackSentToast, setFeedbackSentToast] = useState(false);
  const [emailCopiedToast, setEmailCopiedToast] = useState(false);

  // Exit Confirmation Modal inside Menu
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) {
      setShowExitConfirm(false);
      setRatingSavedToast(false);
      setFeedbackSentToast(false);
      setEmailCopiedToast(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const appVersion = import.meta.env.VITE_APP_VERSION || 'dev';

  const handleRate = (stars: number) => {
    setRating(stars);
    try {
      localStorage.setItem(RATING_STORAGE_KEY, String(stars));
    } catch {
      // ignore
    }
    setRatingSavedToast(true);
    setTimeout(() => setRatingSavedToast(false), 3000);
  };

  const handleSendFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    const sender = feedbackName.trim() || tx('Oyuncu', 'Player', lang);
    const subject =
      lang === 'en'
        ? `From the Ashes 5139 - Player Feedback (v1.0.${appVersion})`
        : `Küllerden 5139 - Oyuncu Geri Bildirimi (v1.0.${appVersion})`;
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : tx('Bilinmiyor', 'Unknown', lang);
    const dateStr = new Date().toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR');

    const body =
      lang === 'en'
        ? `Category: ${feedbackCategory.toUpperCase()}
Sender: ${sender}
Game Version: v1.0.${appVersion}
Device / Browser: ${userAgent}
Date: ${dateStr}

--- PLAYER FEEDBACK ---
${feedbackText.trim()}
`
        : `Kategori: ${feedbackCategory.toUpperCase()}
Gönderen: ${sender}
Oyun Sürümü: v1.0.${appVersion}
Cihaz / Tarayıcı: ${userAgent}
Tarih: ${dateStr}

--- OYUNCU GERİ BİLDİRİMİ ---
${feedbackText.trim()}
`;

    // Automatically open device email app with pre-filled subject and body
    const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;

    const newFeedback = {
      id: Date.now(),
      category: feedbackCategory,
      text: feedbackText.trim(),
      name: sender,
      date: new Date().toISOString(),
    };

    try {
      const existingRaw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      existing.push(newFeedback);
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(existing));
    } catch {
      // ignore
    }

    setFeedbackSentToast(true);
    setTimeout(() => setFeedbackSentToast(false), 5000);
  };

  const handleDirectEmail = () => {
    const subject =
      lang === 'en'
        ? `From the Ashes 5139 - Player Feedback (v1.0.${appVersion})`
        : `Küllerden 5139 - Oyuncu Geri Bildirimi (v1.0.${appVersion})`;
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : tx('Bilinmiyor', 'Unknown', lang);
    const body =
      lang === 'en'
        ? `Game Version: v1.0.${appVersion}
Device / Browser: ${userAgent}
Date: ${new Date().toLocaleString('en-US')}

Write your feedback or message below:
`
        : `Oyun Sürümü: v1.0.${appVersion}
Cihaz / Tarayıcı: ${userAgent}
Tarih: ${new Date().toLocaleString('tr-TR')}

Geri bildirim ve mesajınızı buraya yazabilirsiniz:
`;
    const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
  };

  const handleCopyEmail = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(CONTACT_EMAIL);
      setEmailCopiedToast(true);
      setTimeout(() => setEmailCopiedToast(false), 3000);
    }
  };

  const handleOpenStore = () => {
    window.open(PLAY_STORE_URL, '_blank');
  };

  const handleQuitApplication = () => {
    // Check if running inside Capacitor Android app
    const cap = (window as unknown as { Capacitor?: { Plugins?: { App?: { exitApp: () => void } } } }).Capacitor;
    if (cap?.Plugins?.App?.exitApp) {
      cap.Plugins.App.exitApp();
    } else if (onReturnToMainMenu) {
      onReturnToMainMenu();
      onClose();
    } else {
      window.close();
    }
  };

  const ratingDescriptions: Record<number, string> = {
    1: tx('Geliştirilmesi gerekiyor', 'Needs improvement', lang),
    2: tx('Fena değil, eksikler var', 'Not bad, has a few gaps', lang),
    3: tx('İyi bir gizem deneyimi', 'A good mystery experience', lang),
    4: tx('Çok başarılı ve sürükleyici!', 'Very polished and immersive!', lang),
    5: tx('Mükemmel! Başyapıt bir kaçış oyunu ⭐', 'Masterpiece escape adventure! ⭐', lang),
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/85 p-3.5 backdrop-blur-md sm:p-5">
      <div className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border-2 border-[#f97316]/50 bg-[#090e10] text-[#e2ecea] shadow-[0_0_50px_rgba(234,88,12,0.3)]">
        {/* Ambient Top Glow */}
        <div className="pointer-events-none absolute -left-12 -right-12 top-0 h-32 bg-gradient-to-b from-[#f97316]/15 via-[#ea580c]/5 to-transparent blur-xl" />

        {/* Modal Header */}
        <div className="relative flex items-center justify-between border-b border-[#243336] bg-[#0c1517]/90 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#f97316]/60 bg-[#261007]/90 text-[#fb923c] shadow-[0_0_15px_rgba(249,115,22,0.4)]">
              <Flame className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <div className="font-display text-base font-bold tracking-wider text-[#fed7aa] uppercase sm:text-lg">
                {tx('KÜLLERDEN 5139', 'FROM THE ASHES 5139', lang)}
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-[#7fe0d0] uppercase">
                {tx('Oyun & Sistem Menüsü', 'Game & System Menu', lang)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tx('Menüyü Kapat', 'Close Menu', lang)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#304447] bg-[#101b1d] text-[#cbd5e1] transition-colors hover:border-[#f97316] hover:bg-[#20100a] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#1f2d30] bg-[#070c0e] px-2 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('main')}
            className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-bold transition-all sm:text-sm ${
              activeTab === 'main'
                ? 'border-[#f97316] bg-[#1a110a]/50 text-[#fed7aa]'
                : 'border-transparent text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{tx('Genel', 'General', lang)}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rate')}
            className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-bold transition-all sm:text-sm ${
              activeTab === 'rate'
                ? 'border-[#fbbf24] bg-[#1d1808]/50 text-[#fef08a]'
                : 'border-transparent text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <Star className="h-3.5 w-3.5 fill-current text-[#fbbf24]" />
            <span>{tx('Puan Ver', 'Rate', lang)}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('feedback')}
            className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-bold transition-all sm:text-sm ${
              activeTab === 'feedback'
                ? 'border-[#2dd4bf] bg-[#071917]/50 text-[#5eead4]'
                : 'border-transparent text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>{tx('Geri Bildirim', 'Feedback', lang)}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contact')}
            className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-xs font-bold transition-all sm:text-sm ${
              activeTab === 'contact'
                ? 'border-[#ea580c] bg-[#1a0e07]/50 text-[#fed7aa]'
                : 'border-transparent text-[#94a3b8] hover:text-[#e2e8f0]'
            }`}
          >
            <User className="h-3.5 w-3.5 text-[#fb923c]" />
            <span>{tx('Geliştirici', 'Developer', lang)}</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {/* TAB 1: MAIN ACTIONS */}
          {activeTab === 'main' && (
            <div className="flex flex-col gap-3">
              {isPlaying && (
                <button
                  type="button"
                  onClick={() => {
                    if (onResume) onResume();
                    onClose();
                  }}
                  className="flex items-center justify-between rounded-xl bg-gradient-to-r from-[#d97706] via-[#ea580c] to-[#dc2626] p-3.5 text-left text-white shadow-[0_0_25px_rgba(234,88,12,0.4)] transition-all hover:scale-[1.01] hover:shadow-[0_0_35px_rgba(249,115,22,0.6)] active:scale-95"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-black/30">
                      <Play className="h-5 w-5 fill-current" />
                    </div>
                    <div>
                      <div className="text-sm font-bold sm:text-base">{tx('Oyuna Devam Et', 'Resume Game', lang)}</div>
                      <div className="text-xs text-[#fed7aa]/90">
                        {tx('Kaldığın yerden hemen sürdür', 'Continue right where you left off', lang)}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-white/80" />
                </button>
              )}

              {/* Language Selector (Strictly Türkçe & English) */}
              <div className="flex items-center justify-between rounded-xl border border-[#233538] bg-[#0c181a] p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2b4447] bg-[#112326] text-[#5eead4]">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#f1f5f9] sm:text-sm">
                      {tx('Oyun Dili / Language', 'Language / Oyun Dili', lang)}
                    </div>
                    <div className="text-[11px] text-[#94a3b8]">
                      {tx('Tüm menü ve hikaye metinleri', 'All menus & story texts', lang)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 rounded-lg border border-[#283c3f] bg-[#070f10] p-1">
                  <button
                    type="button"
                    onClick={() => handleSelectLang('tr')}
                    className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                      lang === 'tr' ? 'bg-[#ea580c] text-white' : 'text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    Türkçe
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectLang('en')}
                    className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                      lang === 'en' ? 'bg-[#ea580c] text-white' : 'text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              {/* Save Game Button */}
              {isPlaying && onSave && (
                <button
                  type="button"
                  onClick={onSave}
                  className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all hover:scale-[1.01] active:scale-95 ${
                    saveFlash
                      ? 'border-[#34d399] bg-[#0b291e] text-[#6ee7b7]'
                      : 'border-[#27403b] bg-[#0f1d1f] text-[#e2ecea] hover:border-[#34d399] hover:bg-[#142629]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
                        saveFlash ? 'border-[#34d399] bg-[#124231]' : 'border-[#33534d] bg-[#132527]'
                      }`}
                    >
                      {saveFlash ? <Check className="h-5 w-5 text-[#34d399]" /> : <Save className="h-5 w-5 text-[#4fd1c5]" />}
                    </div>
                    <div>
                      <div className="text-sm font-bold sm:text-base">
                        {saveFlash ? tx('İlerleme Kaydedildi!', 'Progress Saved!', lang) : tx('İlerlemeyi Kaydet', 'Save Progress', lang)}
                      </div>
                      <div className="text-xs text-[#9bb3af]">
                        {lastSavedAt
                          ? `${tx('Son Kayıt:', 'Last Save:', lang)} ${new Date(lastSavedAt).toLocaleTimeString(lang === 'en' ? 'en-US' : 'tr-TR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : tx('Şu anki konum, anahtarlar ve kâğıtları sakla', 'Store current position, keys, and papers', lang)}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num rounded bg-[#091516] px-2 py-1 text-[11px] font-bold text-[#7fe0d0]">
                    {tx('KAYDET', 'SAVE', lang)}
                  </span>
                </button>
              )}

              {/* Audio Toggle */}
              {onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="flex items-center justify-between rounded-xl border border-[#233538] bg-[#0c181a] p-3 text-left transition-colors hover:border-[#38bdf8] hover:bg-[#102225]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2b4447] bg-[#112326] text-[#7dd3fc]">
                      {muted ? <VolumeX className="h-5 w-5 text-[#f87171]" /> : <Volume2 className="h-5 w-5 text-[#4ade80]" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#f1f5f9] sm:text-sm">
                        {tx('Oyun Sesleri & Radyo Efektleri', 'Game Audio & Radio SFX', lang)}
                      </div>
                      <div className="text-[11px] text-[#94a3b8]">
                        {muted
                          ? tx('Sesler kapalı (Sessiz mod)', 'Sound muted (Silent mode)', lang)
                          : tx('Sesler açık (Atmosferik ses devrede)', 'Sound enabled (Atmospheric audio active)', lang)}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`rounded px-2.5 py-1 text-xs font-bold ${
                      muted ? 'bg-[#291012] text-[#fca5a5]' : 'bg-[#0f2e24] text-[#86efac]'
                    }`}
                  >
                    {muted ? tx('KAPALI', 'OFF', lang) : tx('AÇIK', 'ON', lang)}
                  </span>
                </button>
              )}

              {/* Rate & Feedback Quick Shortcuts */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('rate')}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-[#854d0e]/60 bg-[#1f1707] p-3 text-center transition-colors hover:border-[#f59e0b] hover:bg-[#2b200b]"
                >
                  <div className="flex items-center gap-1 text-[#fbbf24]">
                    <Star className="h-4 w-4 fill-current" />
                    <span className="text-xs font-bold">{tx('Puan Ver', 'Rate Game', lang)}</span>
                  </div>
                  <span className="text-[11px] text-[#fed7aa]/80">
                    {tx('Oyunu 5 yıldızla destekle', 'Support with 5 stars', lang)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('feedback')}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-[#0e7490]/60 bg-[#081a20] p-3 text-center transition-colors hover:border-[#22d3ee] hover:bg-[#0c262e]"
                >
                  <div className="flex items-center gap-1 text-[#22d3ee]">
                    <MessageSquare className="h-4 w-4" />
                    <span className="text-xs font-bold">{tx('Geri Bildirim', 'Feedback', lang)}</span>
                  </div>
                  <span className="text-[11px] text-[#a5f3fc]/80">
                    {tx('Öneri veya hata ilet', 'Send suggestions or bugs', lang)}
                  </span>
                </button>
              </div>

              {/* Exit Game / Return to Main Menu Actions */}
              <div className="mt-3 border-t border-[#1f2d30] pt-3">
                <div className="mb-2 text-[11px] font-bold tracking-wider text-[#94a3b8] uppercase">
                  {tx('Oyun & Çıkış Yönetimi', 'Game & Exit Controls', lang)}
                </div>

                <div className="flex flex-col gap-2">
                  {isPlaying && onReturnToMainMenu && (
                    <button
                      type="button"
                      onClick={() => setShowExitConfirm(true)}
                      className="flex items-center justify-between rounded-xl border border-[#78350f]/60 bg-[#1c1208] p-3 text-left transition-colors hover:border-[#d97706] hover:bg-[#2a1a0c]"
                    >
                      <div className="flex items-center gap-2.5">
                        <LogOut className="h-4 w-4 text-[#fb923c]" />
                        <span className="text-xs font-bold text-[#fed7aa] sm:text-sm">
                          {tx('Ana Menüye / Başlangıca Dön', 'Return to Main Menu', lang)}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#fcd34d]">{tx('İlerleme Kaydedilir', 'Progress Saved', lang)}</span>
                    </button>
                  )}

                  {onRestart && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(tx('Oyun yeniden başlatılsın mı?', 'Restart the game?', lang))) {
                          onRestart();
                        }
                      }}
                      className="flex items-center justify-between rounded-xl border border-[#475569]/50 bg-[#0f172a]/60 p-3 text-left transition-colors hover:border-[#94a3b8] hover:bg-[#1e293b]"
                    >
                      <div className="flex items-center gap-2.5">
                        <RotateCcw className="h-4 w-4 text-[#94a3b8]" />
                        <span className="text-xs font-semibold text-[#cbd5e1] sm:text-sm">
                          {tx('Yeniden Başlat', 'Restart', lang)}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#64748b]">{tx('Sıfırla', 'Reset', lang)}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(tx('Uygulamadan çıkmak istediğinize emin misiniz?', 'Are you sure you want to quit?', lang))) {
                        handleQuitApplication();
                      }
                    }}
                    className="flex items-center justify-between rounded-xl border border-[#7f1d1d]/60 bg-[#18080a] p-3 text-left transition-colors hover:border-[#ef4444] hover:bg-[#290d10]"
                  >
                    <div className="flex items-center gap-2.5">
                      <LogOut className="h-4 w-4 text-[#f87171]" />
                      <span className="text-xs font-semibold text-[#fecdd3] sm:text-sm">
                        {tx('Oyundan / Uygulamadan Çık', 'Quit Game / App', lang)}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#fca5a5]">{tx('Kapat', 'Quit', lang)}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RATE THE GAME */}
          {activeTab === 'rate' && (
            <div className="flex flex-col items-center py-2 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#fbbf24]/70 bg-[#291f08] text-[#fde047] shadow-[0_0_25px_rgba(251,191,36,0.4)]">
                <Star className="h-8 w-8 fill-current animate-bounce" />
              </div>

              <h3 className="mt-3 font-display text-xl font-bold tracking-wide text-[#fef08a] sm:text-2xl">
                {tx('KÜLLERDEN 5139’A PUAN VER', 'RATE FROM THE ASHES 5139', lang)}
              </h3>
              <p className="mt-1 max-w-sm text-xs text-[#cbd5e1] sm:text-sm">
                {tx(
                  'Bağımsız Türk yapımı korku & bulmaca oyunumuzu değerlendirerek bize büyük destek olabilirsiniz.',
                  'Support our indie horror & puzzle adventure by rating the game.',
                  lang
                )}
              </p>

              {/* 5-Star Interactive Rating Widget */}
              <div className="my-5 flex items-center justify-center gap-2 sm:gap-3">
                {[1, 2, 3, 4, 5].map((starVal) => {
                  const active = (hoverRating || rating) >= starVal;
                  return (
                    <button
                      key={starVal}
                      type="button"
                      onMouseEnter={() => setHoverRating(starVal)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => handleRate(starVal)}
                      className="group flex p-1 transition-transform hover:scale-125 active:scale-95"
                      aria-label={`${starVal} ${tx('Yıldız', 'Stars', lang)}`}
                    >
                      <Star
                        className={`h-9 w-9 transition-colors sm:h-11 sm:w-11 ${
                          active
                            ? 'fill-[#f59e0b] text-[#fbbf24] drop-shadow-[0_0_12px_rgba(245,158,11,0.8)]'
                            : 'text-[#475569] hover:text-[#94a3b8]'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="min-h-[22px] text-xs font-bold text-[#fde68a]">
                {rating > 0
                  ? ratingDescriptions[rating]
                  : tx('Yıldızlara dokunarak puanınızı seçin', 'Tap the stars to choose your rating', lang)}
              </div>

              {ratingSavedToast && (
                <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-[#34d399]/60 bg-[#092b21] px-3.5 py-1.5 text-xs font-bold text-[#6ee7b7] animate-fadeIn">
                  <Check className="h-4 w-4" />
                  <span>{tx('Puanınız kaydedildi! Çok teşekkür ederiz.', 'Rating saved! Thank you so much.', lang)}</span>
                </div>
              )}

              {/* Google Play / Store Link */}
              <div className="mt-6 flex w-full flex-col gap-2.5 border-t border-[#1e293b] pt-5">
                <button
                  type="button"
                  onClick={handleOpenStore}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d97706] to-[#b45309] px-5 py-3 text-xs font-bold text-white shadow-lg transition-all hover:scale-[1.02] active:scale-95 sm:text-sm"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>{tx('Google Play Store Sayfasında Yorum Yap', 'Leave a Review on Google Play Store', lang)}</span>
                </button>
                <span className="text-[11px] text-[#94a3b8]">
                  {tx(
                    'Yorumlarınız yeni katlar ve sığınak güncellemeleri için doğrudan incelenmektedir.',
                    'Your reviews are read directly for upcoming floors and bunker updates.',
                    lang
                  )}
                </span>
              </div>
            </div>
          )}

          {/* TAB 3: FEEDBACK FORM */}
          {activeTab === 'feedback' && (
            <form onSubmit={handleSendFeedback} className="flex flex-col gap-3">
              <div>
                <div className="font-display text-base font-bold text-[#5eead4]">
                  {tx('GÖRÜŞ VE GERİ BİLDİRİMİNİZİ İLETİN', 'SEND YOUR FEEDBACK', lang)}
                </div>
                <div className="text-xs text-[#94a3b8]">
                  {tx(
                    'Karşılaştığınız bir hata, yeni oda önerisi veya genel düşünceleriniz doğrudan kayıt altına alınır.',
                    'Any bug report, room idea, or feedback is recorded directly.',
                    lang
                  )}
                </div>
              </div>

              {/* Category Pills */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: 'oneri', label: tx('💡 Öneri & Fikir', '💡 Suggestion', lang) },
                  { id: 'hata', label: tx('🐞 Hata Bildirimi', '🐞 Bug Report', lang) },
                  { id: 'bulmaca', label: tx('🧩 Bulmaca', '🧩 Puzzle', lang) },
                  { id: 'genel', label: tx('💬 Genel Yorum', '💬 General', lang) },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFeedbackCategory(cat.id as 'hata' | 'oneri' | 'bulmaca' | 'genel')}
                    className={`rounded-lg border px-2.5 py-2 text-center text-xs font-bold transition-all ${
                      feedbackCategory === cat.id
                        ? 'border-[#2dd4bf] bg-[#0c2e29] text-[#5eead4]'
                        : 'border-[#26373a] bg-[#0d1618] text-[#94a3b8] hover:border-[#475569]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Name / Badge input */}
              <div>
                <label htmlFor="fb-name" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
                  {tx('İsminiz / Kimlik Kodunuz (İsteğe bağlı):', 'Your Name / Badge Code (Optional):', lang)}
                </label>
                <input
                  id="fb-name"
                  type="text"
                  maxLength={40}
                  value={feedbackName}
                  onChange={(e) => setFeedbackName(e.target.value)}
                  placeholder={tx('Örn: Dr. Emir (5139)', 'e.g. Dr. Emir (5139)', lang)}
                  className="w-full rounded-lg border border-[#2d3e42] bg-[#071113] px-3 py-2 text-xs text-[#e2ecea] placeholder-[#64748b] focus:border-[#2dd4bf] focus:outline-none"
                />
              </div>

              {/* Feedback Textarea */}
              <div>
                <label htmlFor="fb-text" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
                  {tx('Mesajınız:', 'Your Message:', lang)} <span className="text-[#f87171]">*</span>
                </label>
                <textarea
                  id="fb-text"
                  required
                  rows={4}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder={tx(
                    'Oyun deneyiminiz, bulmacalar veya bildirmek istediğiniz teknik sorunları buraya yazabilirsiniz...',
                    'Share your experience, puzzle thoughts, or any technical issues here...',
                    lang
                  )}
                  className="w-full rounded-lg border border-[#2d3e42] bg-[#071113] p-3 text-xs leading-relaxed text-[#e2ecea] placeholder-[#64748b] focus:border-[#2dd4bf] focus:outline-none sm:text-sm"
                />
              </div>

              {feedbackSentToast && (
                <div className="flex items-center gap-2 rounded-lg border border-[#34d399]/70 bg-[#092a20] p-3 text-xs font-bold text-[#6ee7b7] animate-fadeIn">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>
                    {tx(
                      'E-posta uygulamanız açıldı! Mesajınız cihaz/sürüm bilgisiyle hazırlandı.',
                      'Your email app opened! Your message has been pre-filled with device and version details.',
                      lang
                    )}
                  </span>
                </div>
              )}

              {/* Actions: Mailto send & direct mail button */}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0d9488] via-[#0f766e] to-[#047857] px-4 py-3 text-xs font-bold text-white shadow-[0_0_20px_rgba(13,148,136,0.35)] transition-all hover:scale-[1.01] active:scale-95 sm:text-sm"
                >
                  <Send className="h-4 w-4" />
                  <span>
                    {tx(
                      'Geri Bildirimi E-posta ile Gönder (kullerden5139@gmail.com)',
                      'Send Feedback via Email (kullerden5139@gmail.com)',
                      lang
                    )}
                  </span>
                </button>

                <div className="flex items-center justify-between rounded-lg border border-[#1e3438] bg-[#071518] px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 text-[#7dd3fc]">
                    <Mail className="h-4 w-4 text-[#38bdf8]" />
                    <span>
                      {tx('Resmi Destek:', 'Official Support:', lang)} <strong>{CONTACT_EMAIL}</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleDirectEmail}
                    className="rounded bg-[#122b33] px-2.5 py-1 text-[11px] font-semibold text-[#67e8f9] hover:bg-[#1a3b45]"
                  >
                    {tx('Doğrudan E-posta Aç', 'Open Email Directly', lang)}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* TAB 4: DEVELOPER & ABOUT */}
          {activeTab === 'contact' && (
            <div className="flex flex-col gap-4 py-1">
              <div className="rounded-xl border border-[#ea580c]/40 bg-[#160c07]/80 p-4 shadow-[0_0_20px_rgba(234,88,12,0.15)]">
                <div className="flex items-center gap-2 text-[#fb923c]">
                  <User className="h-5 w-5 text-[#f97316]" />
                  <span className="font-display text-base font-bold uppercase sm:text-lg">
                    {tx('GELİŞTİRİCİ BİLGİLERİ', 'DEVELOPER INFO', lang)}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-lg border border-[#7c2d12]/50 bg-[#241108]/90 p-3">
                  <div>
                    <div className="text-[10px] font-bold tracking-wider text-[#fdba74] uppercase">
                      {tx('Geliştirici', 'Developer', lang)}
                    </div>
                    <div className="text-base font-bold text-[#fef08a] sm:text-lg">
                      Emir Arda SAĞLAM
                    </div>
                  </div>
                  <span className="rounded border border-[#ea580c]/40 bg-[#ea580c]/20 px-2.5 py-1 text-xs font-bold text-[#fed7aa]">
                    Küllerden Studio
                  </span>
                </div>

                {/* Official Contact Email Card */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#ea580c]/30 bg-[#1f1008] p-3 text-xs">
                  <div className="flex items-center gap-2 text-[#fed7aa]">
                    <Mail className="h-4 w-4 text-[#fb923c]" />
                    <span>
                      {tx('İletişim & Destek:', 'Contact & Support:', lang)}{' '}
                      <strong className="text-[#fde68a]">{CONTACT_EMAIL}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleDirectEmail}
                      className="flex items-center gap-1 rounded bg-[#7c2d12] px-2.5 py-1 text-[11px] font-bold text-[#fed7aa] hover:bg-[#9a3412]"
                    >
                      <Send className="h-3 w-3" />
                      <span>{tx('E-posta Yaz', 'Write Email', lang)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      title={tx('E-posta Adresini Kopyala', 'Copy Email Address', lang)}
                      className="flex items-center gap-1 rounded border border-[#7c2d12] bg-[#2a1309] px-2.5 py-1 text-[11px] font-semibold text-[#fdba74] hover:bg-[#3d1a0b]"
                    >
                      <Copy className="h-3 w-3" />
                      <span>
                        {emailCopiedToast ? tx('Kopyalandı!', 'Copied!', lang) : tx('Kopyala', 'Copy', lang)}
                      </span>
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#cbd5e1]">
                  {tx(
                    'Küllerden 5139; Emir Arda SAĞLAM tarafından bağımsız olarak geliştirilen hikaye odaklı gerilim, kaçış ve bulmaca oyunudur.',
                    'From the Ashes 5139 is an indie story-driven thriller, escape, and puzzle game developed by Emir Arda SAĞLAM.',
                    lang
                  )}
                </p>

                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('feedback')}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0d9488] to-[#0f766e] px-3.5 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:brightness-110 active:scale-95"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{tx('Geri Bildirim Formunu Aç', 'Open Feedback Form', lang)}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenStore}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-[#f59e0b]/60 bg-[#241a09] px-3.5 py-2.5 text-xs font-bold text-[#fde68a] transition-colors hover:bg-[#38280f]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Google Play</span>
                  </button>
                </div>
              </div>

              {/* Game Lore / Credits Card */}
              <div className="rounded-xl border border-[#233538] bg-[#0b1719]/80 p-4 text-xs leading-relaxed text-[#cbd5e1]">
                <div className="flex items-center gap-1.5 font-bold text-[#fed7aa]">
                  <Info className="h-4 w-4 text-[#f97316]" />
                  <span>{tx('Küllerden 5139 Hakkında', 'About From the Ashes 5139', lang)}</span>
                </div>
                <p className="mt-2 text-[#94a3b8]">
                  {tx(
                    'Kıyametin küllerinden 3 milyar yıl sonrasını, Şifa Hastanesi’ndeki gece nöbetlerini ve gizli Oda 5139 sığınağını birleştiren bağımsız hayatta kalma ve bulmaca oyunu.',
                    'An indie survival puzzle game uniting 3 billion years after the apocalypse, night shifts inside Healing Hospital, and the secret Room 5139 bunker.',
                    lang
                  )}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between border-t border-[#1f2d30] pt-2.5 text-[11px] text-[#64748b]">
                  <span>{tx('Versiyon:', 'Version:', lang)} <strong className="text-[#cbd5e1]">v1.0.{appVersion}</strong></span>
                  <span>{tx('Motor:', 'Engine:', lang)} <strong className="text-[#cbd5e1]">Three.js &amp; Capacitor</strong></span>
                  <span>{tx('Geliştirici:', 'Developer:', lang)} <strong className="text-[#fed7aa]">Emir Arda SAĞLAM</strong></span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Exit Confirmation Dialog */}
        {showExitConfirm && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/90 p-4 text-center animate-fadeIn">
            <div className="max-w-sm rounded-xl border-2 border-[#ea580c] bg-[#140b07] p-5 shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ea580c]/20 text-[#fb923c]">
                <LogOut className="h-6 w-6" />
              </div>
              <h4 className="mt-3 font-display text-lg font-bold text-[#fef3c7]">
                {tx('Ana Menüye Dönülsün mü?', 'Return to Main Menu?', lang)}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#cbd5e1]">
                {tx(
                  'Şu anki kat ve ilerlemeniz otomatik olarak güvenli bir şekilde kaydedilecek ve başlangıç ekranına yönlendirileceksiniz.',
                  'Your current floor and progress will be saved safely before returning to the start screen.',
                  lang
                )}
              </p>
              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowExitConfirm(false)}
                  className="flex-1 rounded-lg border border-[#475569] bg-[#1e293b] py-2 text-xs font-semibold text-[#e2e8f0] hover:bg-[#334155]"
                >
                  {tx('İptal', 'Cancel', lang)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowExitConfirm(false);
                    if (onReturnToMainMenu) onReturnToMainMenu();
                    onClose();
                  }}
                  className="flex-1 rounded-lg bg-gradient-to-r from-[#ea580c] to-[#dc2626] py-2 text-xs font-bold text-white shadow-md hover:brightness-110"
                >
                  {tx('Kaydet ve Çık', 'Save & Exit', lang)}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-[#1e293b] bg-[#070b0d] px-4 py-2.5 text-xs text-[#64748b] sm:px-5">
          <div className="flex items-center gap-1 font-mono-num text-[11px]">
            <Sparkles className="h-3.5 w-3.5 text-[#f59e0b]" />
            <span>v1.0.{appVersion}</span>
          </div>

          <div className="flex items-center gap-2">
            {isPlaying && onResume && (
              <button
                type="button"
                onClick={() => {
                  onResume();
                  onClose();
                }}
                className="rounded-lg bg-[#f97316] px-3.5 py-1.5 font-bold text-black transition-transform hover:scale-105 active:scale-95"
              >
                {tx('Devam Et', 'Resume', lang)}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#334155] bg-[#111827] px-3.5 py-1.5 font-semibold text-[#cbd5e1] hover:bg-[#1e293b]"
            >
              {tx('Kapat', 'Close', lang)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
