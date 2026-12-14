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
} from 'lucide-react';

export type MenuTab = 'main' | 'rate' | 'feedback' | 'contact';

interface GameMenuModalProps {
  isOpen: boolean;
  isPlaying: boolean;
  muted: boolean;
  initialTab?: MenuTab;
  saveFlash?: boolean;
  lastSavedAt?: number | null;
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
  onClose,
  onResume,
  onSave,
  onToggleMute,
  onReturnToMainMenu,
  onRestart,
}) => {
  const [activeTab, setActiveTab] = useState<MenuTab>(initialTab);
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

    const sender = feedbackName.trim() || 'Oyuncu';
    const subject = `Küllerden 5139 - Oyuncu Geri Bildirimi (v1.0.${appVersion})`;
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'Bilinmiyor';
    const dateStr = new Date().toLocaleString('tr-TR');

    const body = 
`Kategori: ${feedbackCategory.toUpperCase()}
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
    const subject = `Küllerden 5139 - Oyuncu Geri Bildirimi (v1.0.${appVersion})`;
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'Bilinmiyor';
    const body = 
`Oyun Sürümü: v1.0.${appVersion}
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
    1: 'Geliştirilmesi gerekiyor',
    2: 'Fena değil, eksikler var',
    3: 'İyi bir gizem deneyimi',
    4: 'Çok başarılı ve sürükleyici!',
    5: 'Mükemmel! Başyapıt bir kaçış oyunu ⭐',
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
                KÜLLERDEN 5139
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-[#7fe0d0] uppercase">
                Oyun &amp; Sistem Menüsü
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Menüyü Kapat"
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
            <span>Genel</span>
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
            <span>Puan Ver</span>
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
            <span>Geri Bildirim</span>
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
            <span>Geliştirici</span>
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
                      <div className="text-sm font-bold sm:text-base">Oyuna Devam Et</div>
                      <div className="text-xs text-[#fed7aa]/90">Kaldığın yerden hemen sürdür</div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-white/80" />
                </button>
              )}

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
                        {saveFlash ? 'İlerleme Kaydedildi!' : 'İlerlemeyi Kaydet'}
                      </div>
                      <div className="text-xs text-[#9bb3af]">
                        {lastSavedAt
                          ? `Son Kayıt: ${new Date(lastSavedAt).toLocaleTimeString('tr-TR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}`
                          : 'Şu anki konum, anahtarlar ve kâğıtları sakla'}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num rounded bg-[#091516] px-2 py-1 text-[11px] font-bold text-[#7fe0d0]">
                    KAYDET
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
                        Oyun Sesleri &amp; Radyo Efektleri
                      </div>
                      <div className="text-[11px] text-[#94a3b8]">
                        {muted ? 'Sesler kapalı (Sessiz mod)' : 'Sesler açık (Atmosferik ses devrede)'}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`rounded px-2.5 py-1 text-xs font-bold ${
                      muted ? 'bg-[#291012] text-[#fca5a5]' : 'bg-[#0f2e24] text-[#86efac]'
                    }`}
                  >
                    {muted ? 'KAPALI' : 'AÇIK'}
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
                    <span className="text-xs font-bold">Puan Ver</span>
                  </div>
                  <span className="text-[11px] text-[#fed7aa]/80">Oyunu 5 yıldızla destekle</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('feedback')}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-[#0e7490]/60 bg-[#081a20] p-3 text-center transition-colors hover:border-[#22d3ee] hover:bg-[#0c262e]"
                >
                  <div className="flex items-center gap-1 text-[#22d3ee]">
                    <MessageSquare className="h-4 w-4" />
                    <span className="text-xs font-bold">Geri Bildirim</span>
                  </div>
                  <span className="text-[11px] text-[#a5f3fc]/80">Öneri veya hata ilet</span>
                </button>
              </div>

              {/* Exit Game / Return to Main Menu Actions */}
              <div className="mt-3 border-t border-[#1f2d30] pt-3">
                <div className="mb-2 text-[11px] font-bold tracking-wider text-[#94a3b8] uppercase">
                  Oyun &amp; Çıkış Yönetimi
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
                          Ana Menüye / Başlangıca Dön
                        </span>
                      </div>
                      <span className="text-[11px] text-[#fcd34d]">İlerleme Kaydedilir</span>
                    </button>
                  )}

                  {onRestart && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Oyun yeniden başlatılsın mı?')) {
                          onRestart();
                        }
                      }}
                      className="flex items-center justify-between rounded-xl border border-[#475569]/50 bg-[#0f172a]/60 p-3 text-left transition-colors hover:border-[#94a3b8] hover:bg-[#1e293b]"
                    >
                      <div className="flex items-center gap-2.5">
                        <RotateCcw className="h-4 w-4 text-[#94a3b8]" />
                        <span className="text-xs font-semibold text-[#cbd5e1] sm:text-sm">
                          Yeniden Başlat
                        </span>
                      </div>
                      <span className="text-[11px] text-[#64748b]">Sıfırla</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Uygulamadan çıkmak istediğinize emin misiniz?')) {
                        handleQuitApplication();
                      }
                    }}
                    className="flex items-center justify-between rounded-xl border border-[#7f1d1d]/60 bg-[#18080a] p-3 text-left transition-colors hover:border-[#ef4444] hover:bg-[#290d10]"
                  >
                    <div className="flex items-center gap-2.5">
                      <LogOut className="h-4 w-4 text-[#f87171]" />
                      <span className="text-xs font-semibold text-[#fecdd3] sm:text-sm">
                        Oyundan / Uygulamadan Çık
                      </span>
                    </div>
                    <span className="text-[11px] text-[#fca5a5]">Kapat</span>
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
                KÜLLERDEN 5139’A PUAN VER
              </h3>
              <p className="mt-1 max-w-sm text-xs text-[#cbd5e1] sm:text-sm">
                Bağımsız Türk yapımı korku &amp; bulmaca oyunumuzu değerlendirerek bize büyük destek olabilirsiniz.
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
                      aria-label={`${starVal} Yıldız`}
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
                {rating > 0 ? ratingDescriptions[rating] : 'Yıldızlara dokunarak puanınızı seçin'}
              </div>

              {ratingSavedToast && (
                <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-[#34d399]/60 bg-[#092b21] px-3.5 py-1.5 text-xs font-bold text-[#6ee7b7] animate-fadeIn">
                  <Check className="h-4 w-4" />
                  <span>Puanınız kaydedildi! Çok teşekkür ederiz.</span>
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
                  <span>Google Play Store Sayfasında Yorum Yap</span>
                </button>
                <span className="text-[11px] text-[#94a3b8]">
                  Yorumlarınız yeni katlar ve sığınak güncellemeleri için doğrudan incelenmektedir.
                </span>
              </div>
            </div>
          )}

          {/* TAB 3: FEEDBACK FORM */}
          {activeTab === 'feedback' && (
            <form onSubmit={handleSendFeedback} className="flex flex-col gap-3">
              <div>
                <div className="font-display text-base font-bold text-[#5eead4]">
                  GÖRÜŞ VE GERİ BİLDİRİMİNİZİ İLETİN
                </div>
                <div className="text-xs text-[#94a3b8]">
                  Karşılaştığınız bir hata, yeni oda önerisi veya genel düşünceleriniz doğrudan kayıt altına alınır.
                </div>
              </div>

              {/* Category Pills */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: 'oneri', label: '💡 Öneri & Fikir' },
                  { id: 'hata', label: '🐞 Hata Bildirimi' },
                  { id: 'bulmaca', label: '🧩 Bulmaca' },
                  { id: 'genel', label: '💬 Genel Yorum' },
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
                  İsminiz / Kimlik Kodunuz (İsteğe bağlı):
                </label>
                <input
                  id="fb-name"
                  type="text"
                  maxLength={40}
                  value={feedbackName}
                  onChange={(e) => setFeedbackName(e.target.value)}
                  placeholder="Örn: Dr. Emir (5139)"
                  className="w-full rounded-lg border border-[#2d3e42] bg-[#071113] px-3 py-2 text-xs text-[#e2ecea] placeholder-[#64748b] focus:border-[#2dd4bf] focus:outline-none"
                />
              </div>

              {/* Feedback Textarea */}
              <div>
                <label htmlFor="fb-text" className="mb-1 block text-xs font-medium text-[#cbd5e1]">
                  Mesajınız: <span className="text-[#f87171]">*</span>
                </label>
                <textarea
                  id="fb-text"
                  required
                  rows={4}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Oyun deneyiminiz, bulmacalar veya bildirmek istediğiniz teknik sorunları buraya yazabilirsiniz..."
                  className="w-full rounded-lg border border-[#2d3e42] bg-[#071113] p-3 text-xs leading-relaxed text-[#e2ecea] placeholder-[#64748b] focus:border-[#2dd4bf] focus:outline-none sm:text-sm"
                />
              </div>

              {feedbackSentToast && (
                <div className="flex items-center gap-2 rounded-lg border border-[#34d399]/70 bg-[#092a20] p-3 text-xs font-bold text-[#6ee7b7] animate-fadeIn">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>E-posta uygulamanız açıldı! Mesajınız cihaz/sürüm bilgisiyle hazırlandı.</span>
                </div>
              )}

              {/* Actions: Mailto send & direct mail button */}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0d9488] via-[#0f766e] to-[#047857] px-4 py-3 text-xs font-bold text-white shadow-[0_0_20px_rgba(13,148,136,0.35)] transition-all hover:scale-[1.01] active:scale-95 sm:text-sm"
                >
                  <Send className="h-4 w-4" />
                  <span>Geri Bildirimi E-posta ile Gönder (kullerden5139@gmail.com)</span>
                </button>

                <div className="flex items-center justify-between rounded-lg border border-[#1e3438] bg-[#071518] px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 text-[#7dd3fc]">
                    <Mail className="h-4 w-4 text-[#38bdf8]" />
                    <span>Resmi Destek: <strong>{CONTACT_EMAIL}</strong></span>
                  </div>
                  <button
                    type="button"
                    onClick={handleDirectEmail}
                    className="rounded bg-[#122b33] px-2.5 py-1 text-[11px] font-semibold text-[#67e8f9] hover:bg-[#1a3b45]"
                  >
                    Doğrudan E-posta Aç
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
                    GELİŞTİRİCİ BİLGİLERİ
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-lg border border-[#7c2d12]/50 bg-[#241108]/90 p-3">
                  <div>
                    <div className="text-[10px] font-bold tracking-wider text-[#fdba74] uppercase">
                      Geliştirici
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
                    <span>İletişim &amp; Destek: <strong className="text-[#fde68a]">{CONTACT_EMAIL}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleDirectEmail}
                      className="flex items-center gap-1 rounded bg-[#7c2d12] px-2.5 py-1 text-[11px] font-bold text-[#fed7aa] hover:bg-[#9a3412]"
                    >
                      <Send className="h-3 w-3" />
                      <span>E-posta Yaz</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      title="E-posta Adresini Kopyala"
                      className="flex items-center gap-1 rounded border border-[#7c2d12] bg-[#2a1309] px-2.5 py-1 text-[11px] font-semibold text-[#fdba74] hover:bg-[#3d1a0b]"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{emailCopiedToast ? 'Kopyalandı!' : 'Kopyala'}</span>
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#cbd5e1]">
                  Küllerden 5139; Emir Arda SAĞLAM tarafından bağımsız olarak geliştirilen hikaye odaklı gerilim, kaçış ve bulmaca oyunudur.
                </p>

                <div className="mt-3.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('feedback')}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0d9488] to-[#0f766e] px-3.5 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:brightness-110 active:scale-95"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Geri Bildirim Formunu Aç</span>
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
                  <span>Küllerden 5139 Hakkında</span>
                </div>
                <p className="mt-2 text-[#94a3b8]">
                  Kıyametin küllerinden 3 milyar yıl sonrasını, Şifa Hastanesi’ndeki gece nöbetlerini ve gizli Oda 5139 sığınağını birleştiren bağımsız hayatta kalma ve bulmaca oyunu.
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between border-t border-[#1f2d30] pt-2.5 text-[11px] text-[#64748b]">
                  <span>Versiyon: <strong className="text-[#cbd5e1]">v1.0.{appVersion}</strong></span>
                  <span>Motor: <strong className="text-[#cbd5e1]">Three.js &amp; Capacitor</strong></span>
                  <span>Geliştirici: <strong className="text-[#fed7aa]">Emir Arda SAĞLAM</strong></span>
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
                Ana Menüye Dönülsün mü?
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#cbd5e1]">
                Şu anki kat ve ilerlemeniz otomatik olarak güvenli bir şekilde kaydedilecek ve başlangıç ekranına yönlendirileceksiniz.
              </p>
              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowExitConfirm(false)}
                  className="flex-1 rounded-lg border border-[#475569] bg-[#1e293b] py-2 text-xs font-semibold text-[#e2e8f0] hover:bg-[#334155]"
                >
                  İptal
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
                  Kaydet ve Çık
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
                Devam Et
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#334155] bg-[#111827] px-3.5 py-1.5 font-semibold text-[#cbd5e1] hover:bg-[#1e293b]"
            >
              Kapat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
