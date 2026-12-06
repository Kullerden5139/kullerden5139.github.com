import React, { useEffect, useRef, useState } from 'react';
import { CassetteTape, FileText, Lock, Play, Radio, Square, Train, Cpu, Volume2, VolumeX, X } from 'lucide-react';

export interface LoreRecord {
  id: string;
  title: string;
  category: 'family' | 'train' | 'alien' | 'time';
  dateLabel: string;
  author: string;
  locationHint: string;
  content: string;
  voiceText: string;
  tone: number[];
  hasPuzzle?: boolean;
}

export const LORE_RECORDS: LoreRecord[] = [
  {
    id: 'fam_1',
    title: 'Kaset #01 · Annemin Son Sesi',
    category: 'family',
    dateLabel: 'Yıl 0 · Büyük Küller Öncesi',
    author: 'Anne (Elena)',
    locationHint: 'Kırılmış Başlangıç Evi (İstasyon / Ev Yakını)',
    content:
      '“Eğer bu kaset bir gün eline geçerse, bil ki seni çok sevdik. Şifa Hastanesi’ndeki o uzun gecelerde bile umudumuzu hiç kaybetmedik. 5139 numaralı protokol tamamlandığında yeniden buluşacağız.”',
    voiceText:
      'Eğer bu kaset eline geçerse bil ki seni çok sevdik. 5139 numaralı protokol tamamlandığında yeniden buluşacağız.',
    tone: [330, 293.66, 261.63, 293.66, 220],
  },
  {
    id: 'time_1',
    title: 'Zaman Kalibrasyon Günlüğü · Neden 3 Milyar Yıl?',
    category: 'time',
    dateLabel: 'Yıl 3.000.000.000 · Kırık Ev Terminali',
    author: 'Ana Sığınak Bilgisayarı',
    locationHint: 'Yıkık Kasaba Evleri & Harabeler',
    content:
      '“Kriyojenik uyku odası ve zaman çekirdeği anomali dalgalanması nedeniyle 3 milyar yıllık bir zaman dilimini kapattı. Duvarlardaki karbon-sürtünme izleri ve yıldız haritaları bu devasa zaman atlamasını kanıtlıyor.”',
    voiceText:
      'Kriyojenik uyku ve zaman çekirdeği dalgalanması üç milyar yıllık bir boşluk oluşturdu. Yıldız haritaları ve karbon saatleri bunu doğruluyor.',
    tone: [220, 277.18, 329.63, 207.65, 164.81],
  },
  {
    id: 'fam_2',
    title: 'Kırılmış Ev #3 · Mutfak Tezgahı Notu',
    category: 'family',
    dateLabel: 'Yıl 2 · Sığınak Dönemi',
    author: 'Baba (Kaan)',
    locationHint: 'Kırılmış Ev Enkazları',
    content:
      '“Çocuklar, eğer dışarıdaki kül fırtınası dindiğinde buraya dönerseniz eski kırılmış evlerin içine bakın. İstasyonlarda saklanan roket parçalarını bulmaca konsollarını çözerek birleştirmelisiniz.”',
    voiceText:
      'Çocuklar, kül fırtınası dindiğinde eski evlerin içine bakın. İstasyonlarda saklanan roket parçalarını birleştirmelisiniz.',
    tone: [261.63, 246.94, 220, 196, 174.61],
  },
  {
    id: 'train_1',
    title: 'Bozulmuş Tren İstasyonu Arşivi · Hat #7',
    category: 'train',
    dateLabel: 'Yıl 12 · Yeraltı Demiryolu',
    author: 'İstasyon Şefi Kaan',
    locationHint: 'Kırılmış İstasyon Yakını Evler',
    content:
      '“Tren rayları elektromanyetik fırtınalar ve sığınak patlaması yüzünden büküldü. Açık kapıdan istasyon binasının içine girip bulmaca konsolunu çözmeden roket parçaları açılmayacak.”',
    voiceText:
      'Raylar elektromanyetik fırtınayla büküldü. İstasyon binasının içindeki bulmaca konsolunu çözmeden roket parçaları açılmayacak.',
    tone: [146.83, 196, 220, 146.83, 110],
    hasPuzzle: true,
  },
  {
    id: 'alien_1',
    title: 'Xeno-Arkeoloji Kaydı #904 · Uzaylı Sinyali',
    category: 'alien',
    dateLabel: 'Bilinmeyen Dönem · Derin Uzay',
    author: 'Bilinmeyen Frekans',
    locationHint: 'Yosunlu Büyük Yıkıntı Evler',
    content:
      '“Kzzz... Bu gezegenin zaman döngüsü kırıldı. 3 milyar yıllık sessizlikten sonra karbon bazlı yaşam sinyalleri tespit edildi. Protokol 5139 evrenler arası bir köprüdür...”',
    voiceText:
      'Zaman döngüsü kırıldı. Üç milyar yıllık sessizlikten sonra yaşam sinyali tespit edildi. Protokol 5139 evrenler arası köprüdür.',
    tone: [523.25, 415.3, 622.25, 311.13, 466.16],
  },
  {
    id: 'fam_3',
    title: 'Kardeşimin Çizim Defteri · Yıldız Kulesi',
    category: 'family',
    dateLabel: 'Yıl 4 · Büyük Göç Öncesi',
    author: 'Kardeş (Deniz)',
    locationHint: 'Çökmüş Mahalle Evleri',
    content:
      '“Ağabey, gece yıldızların yeri tamamen değişmiş. Perondaki paslı robotlar bile gökyüzünü artık tanıyamıyor ama bizim döneceğimiz günü bekliyorlar.”',
    voiceText:
      'Ağabey, gece yıldızların yeri tamamen değişmiş. Robotlar bile gökyüzünü tanıyamıyor ama bizim için hâlâ bekliyorlar.',
    tone: [392, 349.23, 329.63, 293.66, 261.63],
  },
  {
    id: 'time_2',
    title: 'Kömürleşmiş Gözlemevi Kaydı · 3 Milyar Yıllık Kayma',
    category: 'time',
    dateLabel: 'Yıl 3.000.000.001 · Yıkık Gözlemevi',
    author: 'Astrofizikçi Dr. Selin',
    locationHint: 'Uzak Kırılmış Evler',
    content:
      '“Güneşimizin yaşlanması ve kıtaların kayması, uykuda kaldığımız sürenin üç milyar yıl olduğunu kanıtlıyor. Ailemiz bu bilgiyi kaybetmemen için tüm verileri kasetlere kazıdı.”',
    voiceText:
      'Güneşimizin yaşlanması ve kıtaların kayması, uykuda kaldığımız sürenin üç milyar yıl olduğunu kanıtlıyor. Ailemiz verileri bu kasetlere kazıdı.',
    tone: [196, 246.94, 293.66, 369.99, 246.94],
  },
];

interface FamilyCassettesModalProps {
  foundIds: string[];
  muted: boolean;
  onToggleMute: () => void;
  onClose: () => void;
  onPlayAudio?: (rec: LoreRecord) => void;
  onStopAudio?: () => void;
}

export const FamilyCassettesModal: React.FC<FamilyCassettesModalProps> = ({
  foundIds,
  muted,
  onToggleMute,
  onClose,
  onPlayAudio,
  onStopAudio,
}) => {
  const firstUnlocked = LORE_RECORDS.find((r) => foundIds.includes(r.id)) ?? LORE_RECORDS[0];
  const [selectedId, setSelectedId] = useState<string>(firstUnlocked.id);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const playTimerRef = useRef<number | null>(null);

  const activeRecord = LORE_RECORDS.find((r) => r.id === selectedId) ?? LORE_RECORDS[0];
  const isUnlocked = foundIds.includes(activeRecord.id);

  const stopPlayback = () => {
    if (playTimerRef.current !== null) {
      window.clearTimeout(playTimerRef.current);
      playTimerRef.current = null;
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
    if (onStopAudio) onStopAudio();
    setIsPlaying(false);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
      try {
        void audioCtxRef.current?.close();
      } catch {
        // ignore
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (muted && isPlaying) {
      stopPlayback();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [muted]);

  const playRecordDirect = (rec: LoreRecord) => {
    if (muted) return;
    stopPlayback();
    setIsPlaying(true);

    if (onPlayAudio) {
      onPlayAudio(rec);
    }

    // Play procedural Web Audio click + analog cassette hiss + category synth notes
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AC();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const now = ctx.currentTime;

        // Tape hiss buffer
        const len = Math.floor(ctx.sampleRate * 2.4);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.3;

        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = rec.category === 'alien' ? 2100 : 1250;
        bp.Q.value = 1.6;
        const hissGain = ctx.createGain();
        hissGain.gain.setValueAtTime(0.001, now);
        hissGain.gain.linearRampToValueAtTime(0.06, now + 0.12);
        hissGain.gain.exponentialRampToValueAtTime(0.001, now + 2.35);
        src.connect(bp);
        bp.connect(hissGain);
        hissGain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 2.4);

        const waveType: OscillatorType =
          rec.category === 'alien' ? 'sawtooth' : rec.category === 'train' ? 'triangle' : 'sine';
        rec.tone.forEach((freq, idx) => {
          const st = now + 0.16 + idx * 0.38;
          const osc = ctx.createOscillator();
          const flt = ctx.createBiquadFilter();
          const g = ctx.createGain();
          flt.type = 'lowpass';
          flt.frequency.value = rec.category === 'alien' ? 1800 : 1100;
          osc.type = waveType;
          osc.frequency.setValueAtTime(freq, st);
          if (rec.category === 'alien') {
            osc.frequency.exponentialRampToValueAtTime(freq * 0.85, st + 0.32);
          }
          g.gain.setValueAtTime(0.001, st);
          g.gain.linearRampToValueAtTime(0.14, st + 0.04);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.36);
          osc.connect(flt);
          flt.connect(g);
          g.connect(ctx.destination);
          osc.start(st);
          osc.stop(st + 0.38);
        });
      }
    } catch {
      // ignore Web Audio failure
    }

    // Turkish SpeechSynthesis playback
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(rec.voiceText);
        utter.lang = 'tr-TR';
        utter.rate = rec.category === 'alien' ? 0.84 : 0.94;
        utter.pitch = rec.category === 'alien' ? 0.72 : rec.category === 'time' ? 0.86 : 1.02;
        utter.volume = 0.9;
        utter.onend = () => setIsPlaying(false);
        utter.onerror = () => setIsPlaying(false);
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // ignore
    }

    playTimerRef.current = window.setTimeout(() => {
      setIsPlaying(false);
    }, 9500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#030507]/92 p-3 sm:p-6">
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col rounded-xl border border-[#2a3f3d] bg-[#0d1617] p-4 shadow-2xl sm:p-6 text-[#dce4e2]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#223533] pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Radio className="h-5 w-5 shrink-0 text-[#34d399] animate-pulse" />
            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-bold tracking-wide text-[#a7f3d0] sm:text-lg">
                Küllerden 5139 · Kırılmış Ev Kasetleri & Kayıtlar
              </h2>
              <p className="text-[11px] text-[#7aa29b]">
                Keşfedilen: <strong className="text-[#34d399]">{foundIds.length} / {LORE_RECORDS.length}</strong> · Parlayan kasetleri kırılmış evlerin içinden [E] ile topla
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Sesi Aç' : 'Sesi Kapat'}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                muted
                  ? 'border-[#f87171]/60 bg-[#2a1418] text-[#fca5a5]'
                  : 'border-[#34d399]/60 bg-[#0d2a22] text-[#a7f3d0]'
              }`}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span className="hidden sm:inline">{muted ? 'Ses Kapalı' : 'Ses Açık'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                onClose();
              }}
              className="rounded-lg border border-[#223533] bg-[#142221] p-1.5 text-[#9ca3af] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="mt-4 grid grid-cols-1 gap-4 overflow-y-auto sm:grid-cols-3">
          {/* Records List */}
          <div className="flex flex-col gap-2 sm:col-span-1 max-h-[42vh] sm:max-h-[54vh] overflow-y-auto pr-1">
            <span className="font-mono-num text-[11px] uppercase tracking-wider text-[#7aa29b]">
              Kırık Ev Arşivi ({foundIds.length}/{LORE_RECORDS.length})
            </span>
            {LORE_RECORDS.map((rec) => {
              const unlocked = foundIds.includes(rec.id);
              const isSelected = rec.id === selectedId;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    stopPlayback();
                    setSelectedId(rec.id);
                    if (unlocked && !muted) {
                      playRecordDirect(rec);
                    }
                  }}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    isSelected
                      ? unlocked
                        ? 'border-[#34d399] bg-[#0d3328] text-[#a7f3d0]'
                        : 'border-[#475569] bg-[#161f24] text-[#cbd5e1]'
                      : unlocked
                        ? 'border-[#223533] bg-[#111c1b] text-[#c4d1cd] hover:border-[#34d399]/50'
                        : 'border-[#1d272a] bg-[#0b1113] text-[#64748b] hover:border-[#334155]'
                  }`}
                >
                  {!unlocked ? (
                    <Lock className="h-4 w-4 shrink-0 text-[#64748b]" />
                  ) : rec.category === 'family' ? (
                    <CassetteTape className="h-4 w-4 shrink-0 text-[#34d399]" />
                  ) : rec.category === 'time' ? (
                    <FileText className="h-4 w-4 shrink-0 text-[#fbbf24]" />
                  ) : rec.category === 'train' ? (
                    <Train className="h-4 w-4 shrink-0 text-[#38bdf8]" />
                  ) : (
                    <Cpu className="h-4 w-4 shrink-0 text-[#fb7185]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{unlocked ? rec.title : 'Kilitli Kaset / Kayıt'}</div>
                    <div className="truncate text-[10px] opacity-70">
                      {unlocked ? rec.author : rec.locationHint}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Record Detail View */}
          <div className="flex flex-col justify-between rounded-lg border border-[#223533] bg-[#091011] p-4 sm:col-span-2">
            {isUnlocked ? (
              <>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1b2b29] pb-2.5">
                    <span className="font-mono-num text-xs text-[#34d399]">{activeRecord.dateLabel}</span>
                    <span className="font-mono-num text-xs text-[#8aa39e]">{activeRecord.author}</span>
                  </div>
                  <h3 className="font-display mt-3 text-base font-semibold text-[#f3f4f6] sm:text-lg">
                    {activeRecord.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#b8c9c5]">
                    {activeRecord.content}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#34d399]/30 bg-[#0d261e] p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#34d399]/20 text-[#34d399] ${
                        isPlaying ? 'animate-pulse' : ''
                      }`}
                    >
                      {activeRecord.category === 'train' ? (
                        <Train className="h-5 w-5" />
                      ) : activeRecord.category === 'alien' ? (
                        <Cpu className="h-5 w-5" />
                      ) : (
                        <CassetteTape className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#a7f3d0]">
                        {muted
                          ? 'Ses Kapalı — Dinlemek için sağ üstten sesi aç'
                          : isPlaying
                            ? activeRecord.category === 'alien'
                              ? 'Xeno-Ses Frekansı & Sesli Kayıt Çalıyor...'
                              : 'Kaset Bandı & Sesli Anlatım Oynatılıyor...'
                            : 'Kaset Çalar Hazır'}
                      </div>
                      <div className="truncate text-[11px] text-[#7aa29b]">
                        Kırılmış evden kurtarılan orijinal ses bandı
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={muted}
                    onClick={() => (isPlaying ? stopPlayback() : playRecordDirect(activeRecord))}
                    className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                      muted
                        ? 'cursor-not-allowed bg-[#1e293b] text-[#64748b]'
                        : isPlaying
                          ? 'bg-[#b91c1c] text-white hover:bg-[#991b1b]'
                          : 'bg-[#059669] text-white hover:bg-[#047857]'
                    }`}
                  >
                    {isPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isPlaying ? 'Durdur' : 'Kaydı Dinle'}</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#334155] bg-[#111c1d] text-[#64748b]">
                  <Lock className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#e2e8f0]">Bu Kayıt Henüz Bulunmadı</h3>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-[#94a3b8]">
                  Dünyadaki <strong className="text-[#34d399]">kırılmış evlerin</strong> ve yıkık harabelerin içine gir. Yeşil ışıklı dönen kaset çalarları{' '}
                  <strong className="text-[#fbbf24]">[E]</strong> tuşuyla aldığında bu kayıt açılacak ve sesli olarak dinlenebilecektir.
                </p>
                <div className="mt-4 rounded-lg border border-[#223533] bg-[#0d191a] px-3.5 py-2 text-[11px] text-[#7aa29b]">
                  İpucu: Başlangıç noktası yakınındaki kırık evden (<code className="text-[#a7f3d0]">x 18 · z 14</code>) ilk kaseti alabilirsin.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 flex justify-end border-t border-[#223533] pt-3">
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onClose();
            }}
            className="rounded-lg border border-[#34d399]/55 bg-[#0d3328] px-5 py-2 text-sm font-semibold text-[#a7f3d0] hover:bg-[#114235]"
          >
            Kapat & Oyuna Dön
          </button>
        </div>
      </div>
    </div>
  );
};
