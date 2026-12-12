import * as THREE from 'three';
import type { FloorId, FloorMeta, KeyDef, Paper5139Def } from './types';

export const FLOOR_Z: Record<FloorId, number> = {
  1: 0,
  2: 120,
  3: 240,
  4: 360,
  5: 480,
  6: 600,
  7: 720,
  8: 840,
  9: 960,
  10: 1080,
  11: 1200,
};

export const FLOOR_META: Record<FloorId, FloorMeta> = {
  1: {
    id: 1,
    name: 'Kat 1 · Acil Servis',
    subtitle: 'Triyaj & Boru Ağı',
    difficultyLabel: 'Seviye 1 · Başlangıç',
    difficultyStars: 1,
    medicalTheme: 'Triyaj Boru Ağı & İlaç Deposu',
    ambientHex: 0x3b5854,
    fogHex: 0x060b0b,
    lightHex: 0x89b8a8,
    accentCss: '#4fd1c5',
  },
  2: {
    id: 2,
    name: 'Kat 2 · Radyoloji',
    subtitle: 'Röntgen & Kurşun Arşiv',
    difficultyLabel: 'Seviye 2 · Kolay',
    difficultyStars: 2,
    medicalTheme: 'Negatoskop Teşhisi & Kurşun Kapılar',
    ambientHex: 0x24465c,
    fogHex: 0x040910,
    lightHex: 0x38bdf8,
    accentCss: '#38bdf8',
  },
  3: {
    id: 3,
    name: 'Kat 3 · Yoğun Bakım',
    subtitle: 'Çark Kilidi & İzolasyon',
    difficultyLabel: 'Seviye 3 · Orta-Alt',
    difficultyStars: 3,
    medicalTheme: 'Kenetli Çark Kilidi & Oksijen Valfi',
    ambientHex: 0x1d4b3c,
    fogHex: 0x030a07,
    lightHex: 0x34d399,
    accentCss: '#34d399',
  },
  4: {
    id: 4,
    name: 'Kat 4 · Ameliyathane',
    subtitle: 'Demir Sürgü & Devre Kilidi',
    difficultyLabel: 'Seviye 4 · Orta',
    difficultyStars: 4,
    medicalTheme: 'Cerrahi Demir Sürgü & Numune Arşivi',
    ambientHex: 0x4b2a32,
    fogHex: 0x090406,
    lightHex: 0xcbd5e1,
    accentCss: '#f87171',
  },
  5: {
    id: 5,
    name: 'Kat 5 · Psikiyatri Koğuşu',
    subtitle: 'Saat 02:00 & Zihin Kliniği',
    difficultyLabel: 'Seviye 5 · Orta-Üst',
    difficultyStars: 5,
    medicalTheme: 'Geri Akan Zaman Çarkları',
    ambientHex: 0x561b27,
    fogHex: 0x0b0205,
    lightHex: 0xfb7185,
    accentCss: '#fb7185',
  },
  6: {
    id: 6,
    name: 'Kat 6 · Biyokimya Laboratuvarı',
    subtitle: 'Kazan Basınç & 6×6 Boru',
    difficultyLabel: 'Seviye 6 · Zor',
    difficultyStars: 6,
    medicalTheme: '10/7/3L Kazan Sıvı Dengeleme',
    ambientHex: 0x244a42,
    fogHex: 0x040a08,
    lightHex: 0x2dd4bf,
    accentCss: '#2dd4bf',
  },
  7: {
    id: 7,
    name: 'Kat 7 · Enfeksiyon & Karantina',
    subtitle: 'Devre Aydınlatma & Sürgü',
    difficultyLabel: 'Seviye 7 · Zor',
    difficultyStars: 7,
    medicalTheme: 'Karantina Devre Yolu Aydınlatma',
    ambientHex: 0x45381c,
    fogHex: 0x090703,
    lightHex: 0xf59e0b,
    accentCss: '#f59e0b',
  },
  8: {
    id: 8,
    name: 'Kat 8 · Nöroloji Merkezi',
    subtitle: '9’lu Pirinç Ok Sürgüsü',
    difficultyLabel: 'Seviye 8 · Çok Zor',
    difficultyStars: 8,
    medicalTheme: 'Pirinç Ok Sürgüsü & 12/7/5L Kazan',
    ambientHex: 0x2d2a56,
    fogHex: 0x06050d,
    lightHex: 0xa78bfa,
    accentCss: '#a78bfa',
  },
  9: {
    id: 9,
    name: 'Kat 9 · Başhekimlik & Arşiv',
    subtitle: 'Gizli Dosyalar & Yönetim',
    difficultyLabel: 'Seviye 9 · Çok Zor',
    difficultyStars: 9,
    medicalTheme: 'Arşiv Kod Kilidi & 5139 Emirleri',
    ambientHex: 0x293954,
    fogHex: 0x04070d,
    lightHex: 0xfbbf24,
    accentCss: '#fbbf24',
  },
  10: {
    id: 10,
    name: 'Kat 10 · 5139 Biyo-Laboratuvarı',
    subtitle: '3 Numune Topla · Sentez Bulmacası',
    difficultyLabel: 'Seviye 10 · Orta-Zor Lab',
    difficultyStars: 10,
    medicalTheme: '5139 Reaktif & Santrifüj Laboratuvarı',
    ambientHex: 0x16444b,
    fogHex: 0x030b0d,
    lightHex: 0x22d3ee,
    accentCss: '#22d3ee',
  },
  11: {
    id: 11,
    name: 'Kat 11 · 5139 & 5132 Karantina',
    subtitle: '4 Oda · 2 Mühür + Oda 5139 & Oda 5132',
    difficultyLabel: 'Seviye 11 · Final',
    difficultyStars: 11,
    medicalTheme: 'Boru & Çark Mühürleri, Oda 5139 & Kayıp Prototip 5132',
    ambientHex: 0x4c1420,
    fogHex: 0x0b0305,
    lightHex: 0xf43f5e,
    accentCss: '#fb7185',
  },
};

export function createInitialKeys(): KeyDef[] {
  return [
    {
      id: 'key_1',
      floor: 1,
      name: 'Triyaj Anahtarı',
      subtitle: 'Kat 1 · Gizli İlaç Deposundan',
      color: 0xfbbf24,
      requiredForExit: true,
      found: false,
    },
    {
      id: 'key_2',
      floor: 2,
      name: 'Kurşun Arşiv Anahtarı',
      subtitle: 'Kat 2 · Kurşun Paravan Arkasından',
      color: 0x38bdf8,
      requiredForExit: true,
      found: false,
    },
    {
      id: 'key_3',
      floor: 3,
      name: 'İzolasyon Valf Anahtarı',
      subtitle: 'Kat 3 · Gizli Havalandırma Geçidinden',
      color: 0x34d399,
      requiredForExit: true,
      found: false,
    },
    {
      id: 'key_4',
      floor: 4,
      name: 'Cerrahi Mühür Anahtarı',
      subtitle: 'Kat 4 · Gizli Numune Arşivinden',
      color: 0xf87171,
      requiredForExit: true,
      found: false,
    },
    {
      id: 'key_5',
      floor: 5,
      name: 'Psikiyatri Arşiv Anahtarı',
      subtitle: 'Kat 5 · Gizli Dosya Kitaplığından',
      color: 0xf472b6,
      requiredForExit: true,
      found: false,
    },
    {
      id: 'key_6',
      floor: 6,
      name: 'Biyokimya Kasa Anahtarı',
      subtitle: 'Kat 6 · Gizli Soğuk Depodan',
      color: 0x2dd4bf,
      requiredForExit: true,
      found: false,
    },
    {
      id: 'key_7',
      floor: 7,
      name: 'Karantina Valf Anahtarı',
      subtitle: 'Kat 7 · Gizli Dekontaminasyon Geçidinden',
      color: 0xf59e0b,
      requiredForExit: true,
      found: false,
    },
    {
      id: 'key_8',
      floor: 8,
      name: 'Nöroloji Sinaps Anahtarı',
      subtitle: 'Kat 8 · Gizli EEG Kabininden',
      color: 0xa78bfa,
      requiredForExit: true,
      found: false,
    },
    {
      id: 'key_9',
      floor: 9,
      name: 'Başhekimlik Anahtarı',
      subtitle: 'Kat 9 · Gizli Portre Kasasından',
      color: 0xfde047,
      requiredForExit: true,
      found: false,
    },
    {
      id: 'key_10',
      floor: 10,
      name: '5139 Laboratuvar Kasa Anahtarı',
      subtitle: 'Kat 10 · Oda 1004 Biyo-Güvenlik Kasasından',
      color: 0x22d3ee,
      requiredForExit: true,
      found: false,
    },
    {
      id: 'key_11',
      floor: 11,
      name: '5139 Çatı Tahliye Anahtarı',
      subtitle: 'Kat 11 · Oda 1102 Gizli Bölmesinden',
      color: 0xfb7185,
      requiredForExit: true,
      found: false,
    },
  ];
}

export const PDA_CLUES = [
  {
    index: 0,
    floor: 1 as FloorId,
    roomName: 'Oda 102',
    digit: '7',
    hint: 'PDA #1 (Kat 1): Şifrenin 1. hanesi 7 — Asıl şifre kâğıtları hemşire/doktor odalarında.',
    text: 'Acil Servis PDA (Oda 102): "Oda 5139 11. kata taşındı. Önce Kat 10 Laboratuvar görevini çöz, sonra 6 şifre kâğıdını topla ve Kat 11 mühürlerini kır."',
  },
  {
    index: 1,
    floor: 3 as FloorId,
    roomName: 'Oda 302',
    digit: '3',
    hint: 'PDA #2 (Kat 3): Gece 02:00 vakası ve 5139 nakli doğrulandı.',
    text: 'Yoğun Bakım PDA (Oda 302): "Oda 5139’daki hastanın nabzı her gece 02:00’de 73’ten 05’e düşüyordu. Personel odalarındaki kâğıtlarda gerçek yazıyor."',
  },
  {
    index: 2,
    floor: 5 as FloorId,
    roomName: 'Oda 505',
    digit: '0',
    hint: 'PDA #3 (Kat 5): Psikiyatri kayıtları Kat 10 Laboratuvarı ve 11. kat karantinasını işaret ediyor.',
    text: 'Psikiyatri PDA (Oda 505): "5139 artık bu katta değil. Başhekim Dr. Selin odayı 11. katın sonuna mühürledi; geçiş kartı Kat 10 Laboratuvarında sentezleniyor."',
  },
  {
    index: 3,
    floor: 8 as FloorId,
    roomName: 'Oda 805',
    digit: '9',
    hint: 'PDA #4 (Kat 8): 5139 şifresinin son iki hanesi 9 ve 2.',
    text: 'Nöroloji PDA (Oda 805): "EEG taramalarında tek bir tarih sabit kaldı: 05/92. Detaylı kâğıtlar Kat 7 ve Kat 9 personel odalarında."',
  },
];

// 6-digit password assembled from the 6 cipher papers inside staff rooms!
export const CODE_5139 = '730592';
export const XRAY_CODE = '4829';
export const ARCHIVE_CODE = '6194';

export interface StaffRoomConfig {
  id: string;
  staffName: string;
  roleLabel: string;
  floor: FloorId;
  roomNum: number;
  cx: number;
  s: -1 | 1;
  outStartHour: number;
  outEndHour: number;
  itemName: string;
  description: string;
  batteryBonus: number;
  color: number;
}

export const STAFF_ROOM_CONFIGS: StaffRoomConfig[] = [
  {
    id: 'staff_ayse',
    staffName: 'Hemşire Ayşe',
    roleLabel: 'Acil Servis Hemşiresi',
    floor: 1,
    roomNum: 101,
    cx: -18,
    s: -1,
    outStartHour: 15,
    outEndHour: 18,
    itemName: 'Yedek Fener Pili & Kroki',
    description: 'Pil +45% yenilendi. Masada ayrıca Oda 5139 ile ilgili 1. Şifre Kâğıdı var!',
    batteryBonus: 45,
    color: 0xfbbf24,
  },
  {
    id: 'staff_elif',
    staffName: 'Dr. Elif',
    roleLabel: 'Acil Servis Doktoru',
    floor: 1,
    roomNum: 105,
    cx: 6,
    s: -1,
    outStartHour: 14,
    outEndHour: 17,
    itemName: 'Acil Triyaj Dosyası',
    description: 'Pil +25% yenilendi. Masada Oda 5139’un ilk yatış kâğıdını bulabilirsin.',
    batteryBonus: 25,
    color: 0x4fd1c5,
  },
  {
    id: 'staff_kerem',
    staffName: 'Dr. Kerem',
    roleLabel: 'Radyoloji Uzmanı',
    floor: 2,
    roomNum: 202,
    cx: -18,
    s: 1,
    outStartHour: 16,
    outEndHour: 19,
    itemName: 'Radyoloji Teşhis Notu & Pil',
    description: 'Pil +30% yenilendi. Masada Oda 5139’un 2. Şifre Kâğıdı bırakılmış.',
    batteryBonus: 30,
    color: 0x38bdf8,
  },
  {
    id: 'staff_deniz',
    staffName: 'Hemşire Deniz',
    roleLabel: 'Radyoloji Hemşiresi',
    floor: 2,
    roomNum: 204,
    cx: -6,
    s: 1,
    outStartHour: 17,
    outEndHour: 20,
    itemName: 'Kurşun Arşiv Kartlığı',
    description: 'Pil +30% yenilendi. Masada Oda 5139 röntgen arşiv belgesi duruyor.',
    batteryBonus: 30,
    color: 0x67e8f9,
  },
  {
    id: 'staff_mine',
    staffName: 'Dr. Mine',
    roleLabel: 'Yoğun Bakım Sorumlusu',
    floor: 3,
    roomNum: 301,
    cx: -18,
    s: -1,
    outStartHour: 18,
    outEndHour: 21,
    itemName: 'EKG Kalibrasyon Defteri',
    description: 'Pil +35% yenilendi. Masada 5139’un 3. Şifre Kâğıdı duruyor.',
    batteryBonus: 35,
    color: 0x34d399,
  },
  {
    id: 'staff_aras',
    staffName: 'Dr. Aras',
    roleLabel: 'Baş Cerrah',
    floor: 4,
    roomNum: 402,
    cx: -18,
    s: 1,
    outStartHour: 19,
    outEndHour: 22,
    itemName: 'Steril Batarya Kiti',
    description: 'Pil +40% yenilendi. Masada gece 02:00 ameliyat kâğıdını okuyabilirsin.',
    batteryBonus: 40,
    color: 0xf87171,
  },
  {
    id: 'staff_baran',
    staffName: 'Dr. Baran',
    roleLabel: 'Psikiyatri Uzmanı',
    floor: 5,
    roomNum: 502,
    cx: -18,
    s: 1,
    outStartHour: 20,
    outEndHour: 23,
    itemName: '5139 Hasta Bilekliği & Pil',
    description: 'Pil +40% yenilendi. Masada 5139’un 4. Şifre Kâğıdı saklı.',
    batteryBonus: 40,
    color: 0xfb7185,
  },
  {
    id: 'staff_zeynep',
    staffName: 'Uzm. Zeynep',
    roleLabel: 'Biyokimya Uzmanı',
    floor: 6,
    roomNum: 604,
    cx: -6,
    s: 1,
    outStartHour: 21,
    outEndHour: 0,
    itemName: 'Reaktif Ölçüm Pili',
    description: 'Pil +45% yenilendi. Masada Antidot serum kâğıdını okuyabilirsin.',
    batteryBonus: 45,
    color: 0x2dd4bf,
  },
  {
    id: 'staff_hakan',
    staffName: 'Dr. Hakan',
    roleLabel: 'Enfeksiyon Kontrol',
    floor: 7,
    roomNum: 702,
    cx: -18,
    s: 1,
    outStartHour: 22,
    outEndHour: 1,
    itemName: 'Karantina Güç Bataryası',
    description: 'Pil +45% yenilendi. Masada 5139’un 5. Şifre Kâğıdı bulunuyor.',
    batteryBonus: 45,
    color: 0xf59e0b,
  },
  {
    id: 'staff_selin',
    staffName: 'Dr. Selin',
    roleLabel: 'Başhekim',
    floor: 9,
    roomNum: 904,
    cx: -6,
    s: 1,
    outStartHour: 23,
    outEndHour: 2,
    itemName: 'Başhekimlik Lityum Pili',
    description: 'Pil +50% yenilendi. Masada 5139’un 6. ve son Şifre Kâğıdı var!',
    batteryBonus: 50,
    color: 0xfde047,
  },
];

export function createInitialPapers5139(): Paper5139Def[] {
  return [
    {
      id: 'paper_ayse',
      staffRoomId: 'staff_ayse',
      floor: 1,
      roomNum: 101,
      author: 'Hemşire Ayşe',
      title: '5139 Şifre Kâğıdı I — Nöbet Defteri',
      dateLabel: '14 Ekim · Kat 1 · Oda 101',
      body: 'Oda 5139’daki dosyalar artık en üst kata, yani 11. katın özel karantina bölümüne çıkarıldı. Başhekim şifreyi 6 ayrı kâğıda böldü ve yalnızca nöbetçi doktorlarla hemşirelerin odalarına dağıttı. Bu kâğıttaki şifre hanesi: 1. Hane = 7.',
      cipherIndex: 0,
      cipherDigit: '7',
      found: false,
    },
    {
      id: 'paper_elif',
      staffRoomId: 'staff_elif',
      floor: 1,
      roomNum: 105,
      author: 'Dr. Elif',
      title: 'Oda 5139 İlk Yatış Tutanağı',
      dateLabel: '15 Ekim · Kat 1 · Oda 105',
      body: 'Acil servise gece yarısı getirilen kimliği belirsiz vaka için "Protokol 5139" açıldı. Hastanın yanında yalnızca saati 02:00’de durmuş bir cep saati vardı. 11. kattaki odayı açabilmek için önce Kat 10’daki 5139 Laboratuvar görevini tamamlamak gerekiyor.',
      found: false,
    },
    {
      id: 'paper_kerem',
      staffRoomId: 'staff_kerem',
      floor: 2,
      roomNum: 202,
      author: 'Dr. Kerem',
      title: '5139 Şifre Kâğıdı II — Radyoloji İmzası',
      dateLabel: '17 Ekim · Kat 2 · Oda 202',
      body: 'Oda 5139 hastasının röntgeninde hiçbir metal yoktu ama cihaz ekranı sürekli aynı kodu tekrarlıyordu. Başhekimlik onaylı yeni 11. kat kilidi için bana verilen bölüm: 2. Hane = 3. Röntgen ışık panolarının soldan sağa kodu (4829) ise sadece bu katın arşivi içindir.',
      cipherIndex: 1,
      cipherDigit: '3',
      found: false,
    },
    {
      id: 'paper_deniz',
      staffRoomId: 'staff_deniz',
      floor: 2,
      roomNum: 204,
      author: 'Hemşire Deniz',
      title: '5139 Nakil ve Kat 11 Mühür Emri',
      dateLabel: '18 Ekim · Kat 2 · Oda 204',
      body: 'Dün gece 5139 numarası 5. kattan alınıp 10. kat Laboratuvarının üstündeki 11. kata taşındı. Son katta Oda 1101 (Boru Ağı) ve Oda 1102 (Pirinç Çarklar) içindeki iki mühür kırılmadan Oda 5139’un tuş takımı elektrik almıyor.',
      found: false,
    },
    {
      id: 'paper_mine',
      staffRoomId: 'staff_mine',
      floor: 3,
      roomNum: 301,
      author: 'Dr. Mine',
      title: '5139 Şifre Kâğıdı III — Yoğun Bakım Notu',
      dateLabel: '20 Ekim · Kat 3 · Oda 301',
      body: 'Yoğun bakımdayken bile Oda 5139 vakasının monitörü saat tam 02:00’de sıfırlanıyordu. Kendi odamda saklamam istenen şifre parçası sıfır noktasıdır: 3. Hane = 0.',
      cipherIndex: 2,
      cipherDigit: '0',
      found: false,
    },
    {
      id: 'paper_aras',
      staffRoomId: 'staff_aras',
      floor: 4,
      roomNum: 402,
      author: 'Dr. Aras',
      title: '02:00 Cerrahi Müdahale Kâğıdı',
      dateLabel: '22 Ekim · Kat 4 · Oda 402',
      body: 'Ameliyat sırasında saatler durduğunda bile hasta nefes almaya devam etti. 11. kattaki 5139 kapısını açacak olan ikinci mühür (Oda 1102) birbirine kenetli dört pirinç dişliden oluşur; hepsini Elmas konumuna çevirmek gerekir.',
      found: false,
    },
    {
      id: 'paper_baran',
      staffRoomId: 'staff_baran',
      floor: 5,
      roomNum: 502,
      author: 'Dr. Baran',
      title: '5139 Şifre Kâğıdı IV — Psikiyatri Dosyası',
      dateLabel: '25 Ekim · Kat 5 · Oda 502',
      body: 'Eskiden 5139 benim katımdaydı ama artık en yukarıda, 11. katta. Hasta sürekli aynı beş harfi sayıklıyordu. Güvenlik kodunun dördüncü parçası tam da eski katımın numarasıdır: 4. Hane = 5.',
      cipherIndex: 3,
      cipherDigit: '5',
      found: false,
    },
    {
      id: 'paper_zeynep',
      staffRoomId: 'staff_zeynep',
      floor: 6,
      roomNum: 604,
      author: 'Uzm. Zeynep',
      title: '5139 Antidot Kan Örneği Raporu',
      dateLabel: '28 Ekim · Kat 6 · Oda 604',
      body: 'Antidot Protokolü’nün tek örneği 11. kattaki Oda 5139’un iç bölmesinde korunuyor; temel serum formülü ise Kat 10’daki 5139 Biyo-Laboratuvarında hazırlandı. Eğer 11. katın iki mühür odasındaki bulmacaları çözüp 5139’a girebilirsen, yatağın sonundaki yeşil flakonu almadan çıkma.',
      found: false,
    },
    {
      id: 'paper_hakan',
      staffRoomId: 'staff_hakan',
      floor: 7,
      roomNum: 702,
      author: 'Dr. Hakan',
      title: '5139 Şifre Kâğıdı V — Karantina Mührü',
      dateLabel: '30 Ekim · Kat 7 · Oda 702',
      body: 'Karantina protokolü gereği 10. kat Laboratuvarı ile 11. kat arasındaki hava kilitleri kapatıldı. Oda 5139 güvenlik şifresinin beşinci hanesi benim katımla başhekimlik arasındaki tek sayıdır: 5. Hane = 9.',
      cipherIndex: 4,
      cipherDigit: '9',
      found: false,
    },
    {
      id: 'paper_selin',
      staffRoomId: 'staff_selin',
      floor: 9,
      roomNum: 904,
      author: 'Başhekim Dr. Selin',
      title: '5139 Şifre Kâğıdı VI — Başhekimlik Emri',
      dateLabel: '01 Kasım · Kat 9 · Oda 904',
      body: 'Bu son şifre kâğıdıdır. Oda 5139’un 6. ve son hanesi: 2. Altı kâğıdı birleştirdiğinde tam kod 730592 olur. Kat 10 Biyo-Laboratuvarında sentez görevini tamamlayıp Kat 11 kartını al, ardından Kat 11’deki Oda 1101 ve 1102 mühür kilitlerini açıp bu kodu gir!',
      cipherIndex: 5,
      cipherDigit: '2',
      found: false,
    },
  ];
}

export function isHourInWindow(hour: number, startHour: number, endHour: number): boolean {
  if (startHour <= endHour) {
    return hour >= startHour && hour < endHour;
  }
  return hour >= startHour || hour < endHour;
}

export function formatHourRange(startHour: number, endHour: number): string {
  return `${String(startHour).padStart(2, '0')}:00 - ${String(endHour).padStart(2, '0')}:00`;
}

export const SYMBOLS = ['Üçgen', 'Daire', 'Kare', 'Elmas', 'Yıldız', 'Artı'] as const;
// Mural shows: Daire (1), Artı (5), Üçgen (0), Elmas (3).
// Time runs backwards at 02:00 -> Answer is reversed: Elmas (3), Üçgen (0), Artı (5), Daire (1)
export const MURAL_SEQ = [1, 5, 0, 3];
export const PSYCH_DIAL_ANSWER = [3, 0, 5, 1];

export function drawSymbol(
  ctx: CanvasRenderingContext2D,
  kind: number,
  x: number,
  y: number,
  size: number,
  color: string
): void {
  const half = size / 2;
  const cx = x + half;
  const cy = y + half;
  ctx.fillStyle = color;
  ctx.beginPath();
  if (kind === 0) {
    ctx.moveTo(cx, y + size * 0.14);
    ctx.lineTo(x + size * 0.88, y + size * 0.86);
    ctx.lineTo(x + size * 0.12, y + size * 0.86);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 1) {
    ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 2) {
    ctx.fillRect(x + size * 0.2, y + size * 0.2, size * 0.6, size * 0.6);
  } else if (kind === 3) {
    ctx.moveTo(cx, y + size * 0.1);
    ctx.lineTo(x + size * 0.86, cy);
    ctx.lineTo(cx, y + size * 0.9);
    ctx.lineTo(x + size * 0.14, cy);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 4) {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? size * 0.18 : size * 0.42;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(x + size * 0.38, y + size * 0.14, size * 0.24, size * 0.72);
    ctx.fillRect(x + size * 0.14, y + size * 0.38, size * 0.72, size * 0.24);
  }
}

export function makeSignMaterial(
  text: string | string[],
  w: number,
  h: number,
  bg: string,
  fg: string,
  maxAnisotropy = 4
): THREE.MeshBasicMaterial {
  const lines = Array.isArray(text) ? text : [text];
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.max(64, Math.round((512 * h) / w));
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);

  ctx.fillStyle = fg;
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const fs = Math.min(c.height / (lines.length + 0.55), (c.width * 0.86) / (longest * 0.56));
  ctx.font = `700 ${Math.max(18, Math.floor(fs))}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    ctx.fillText(line, c.width / 2, (c.height * (i + 1)) / (lines.length + 1));
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return new THREE.MeshBasicMaterial({ map: tex });
}

export function makeTileTexture(
  c1: string,
  c2: string,
  grout: string,
  rx: number,
  ry: number,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 ? c2 : c1;
      ctx.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
    }
  }
  ctx.strokeStyle = grout;
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 128);
  ctx.moveTo(0, 64);
  ctx.lineTo(128, 64);
  ctx.stroke();

  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(10, 14, 14, ${Math.random() * 0.18})`;
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 8, 1 + Math.random() * 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function makeXrayTexture(codeDigit: string, label: string, maxAnisotropy = 4): THREE.MeshBasicMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#04141d';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(130, 225, 255, 0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 36);
  ctx.lineTo(128, 200);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const y = 60 + i * 24;
    ctx.beginPath();
    ctx.ellipse(128, y, 52 - i * 3, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#67e8f9';
  ctx.font = '700 84px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(codeDigit, 128, 125);

  ctx.fillStyle = '#bae6fd';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(label, 128, 228);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return new THREE.MeshBasicMaterial({ map: tex });
}

export function makeMuralMaterial(maxAnisotropy = 4, seq: number[] = MURAL_SEQ): THREE.MeshBasicMaterial {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#120408';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 1008, 240);

  seq.forEach((sym, i) => {
    drawSymbol(ctx, sym, 48 + i * 240, 32, 180, '#fda4af');
  });

  ctx.fillStyle = 'rgba(253, 164, 175, 0.65)';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('02:00 — ZAMAN GERİYE AKAR (TERSTEN OKU)', 512, 232);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return new THREE.MeshBasicMaterial({ map: tex });
}

export function makeHospitalWallTexture(
  upperHex: string,
  dadoHex: string,
  railHex: string,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = upperHex;
  ctx.fillRect(0, 0, 256, 152);

  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.025)';
    ctx.fillRect(Math.random() * 256, Math.random() * 152, 3, 2);
  }

  ctx.fillStyle = railHex;
  ctx.fillRect(0, 146, 256, 10);

  ctx.fillStyle = dadoHex;
  ctx.fillRect(0, 156, 256, 86);

  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(128, 156);
  ctx.lineTo(128, 242);
  ctx.stroke();

  ctx.fillStyle = '#141a1c';
  ctx.fillRect(0, 242, 256, 14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function makeCeilingTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d6dedd';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#9aa8a6';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.035)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 7);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function makeAsphaltTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2b3036';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function makeGrassTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2d5233';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(74, 138, 82, 0.25)' : 'rgba(22, 46, 26, 0.28)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function makeEkgScreenMaterial(maxAnisotropy = 4): THREE.MeshBasicMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#041214';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 160);
    ctx.stroke();
  }
  for (let y = 0; y < 160; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(10, 86);
  ctx.lineTo(54, 86);
  ctx.lineTo(66, 72);
  ctx.lineTo(76, 98);
  ctx.lineTo(88, 28);
  ctx.lineTo(100, 118);
  ctx.lineTo(112, 86);
  ctx.lineTo(174, 86);
  ctx.lineTo(186, 70);
  ctx.lineTo(198, 104);
  ctx.lineTo(210, 32);
  ctx.lineTo(222, 114);
  ctx.lineTo(234, 86);
  ctx.lineTo(248, 86);
  ctx.stroke();

  ctx.fillStyle = '#5eead4';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('HR 74  SpO2 98%', 12, 24);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return new THREE.MeshBasicMaterial({ map: tex });
}

export function getDayPhaseInfo(hour: number): { label: string; isDaytime: boolean } {
  if (hour >= 6 && hour < 9) return { label: 'Sabah', isDaytime: true };
  if (hour >= 9 && hour < 12) return { label: 'Gündüz', isDaytime: true };
  if (hour >= 12 && hour < 17) return { label: 'Öğleden Sonra', isDaytime: true };
  if (hour >= 17 && hour < 20) return { label: 'Gün Batımı', isDaytime: true };
  if (hour >= 20 && hour < 23) return { label: 'Akşam', isDaytime: false };
  return { label: 'Gece', isDaytime: false };
}

export const DAY_PA_ANNOUNCEMENTS: { title: string; text: string }[] = [
  {
    title: 'Poliklinik Anonsu',
    text: 'Sayın hastalarımız, poliklinik muayene sıranızı Acil Servis resepsiyon ekranından takip edebilirsiniz.',
  },
  {
    title: 'Ziyaretçi Bilgilendirmesi',
    text: 'Değerli ziyaretçilerimiz, gündüz ziyaret saatleri devam etmektedir. Lütfen servis koridorlarını açık tutunuz.',
  },
  {
    title: 'Radyoloji & Laboratuvar',
    text: 'Röntgen ve kan tahlili sonuçlarını bekleyen hastalarımızın 2. Kat Radyoloji danışmasına başvurmaları rica olunur.',
  },
  {
    title: 'Nöbet Değişim Uyarısı',
    text: 'Doktor ve hemşirelerimizin vizite çıkış saatleri yaklaşmaktadır. Oda kapılarındaki durum ışıklarına dikkat ediniz.',
  },
  {
    title: 'Eczane & Reçete',
    text: 'Gündüz nöbetçi eczane birimimiz zemin kat batı girişi yanındaki Oda 102’dedir; ilaç ve ilk yardım teslimleri sürmektedir.',
  },
  {
    title: 'Yoğun Bakım Ziyareti',
    text: '3. Kat Yoğun Bakım ünitesi ziyaretleri yalnızca sorumlu hekim onayıyla ve kısa süreli gerçekleştirilmektedir.',
  },
];

export const NIGHT_EMERGENCY_CODES: {
  variant: 'blue' | 'amber' | 'crimson';
  title: string;
  text: string;
}[] = [
  {
    variant: 'blue',
    title: 'MAVİ KOD · ACİL MÜDAHALE',
    text: 'DİKKAT! Mavi Kod verildi — Yoğun Bakım ve Nöroloji koridorlarında acil uyarı ışıkları aktif edildi!',
  },
  {
    variant: 'crimson',
    title: 'KIRMIZI KOD · KARANTİNA 5139',
    text: 'DİKKAT! 11. Kat Oda 5139 karantina basınç sensörü tetiklendi! Gece güvenlik protokolü devrede.',
  },
  {
    variant: 'amber',
    title: 'SARI KOD · JENERATÖR YÜKÜ',
    text: 'TEKNİK UYARI: Gece jeneratör yükü dengesizliği algılandı. Bazı katlarda koridor ışıkları devre dışı kalabilir!',
  },
];

