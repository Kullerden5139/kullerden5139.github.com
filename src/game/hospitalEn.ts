import { getAppLang, type AppLang } from './i18n';
import type {
  ActivePuzzle,
  FloorId,
  FloorMeta,
  GameSnapshot,
  HospitalAnnouncement,
  KeyDef,
  Paper5139Def,
  StaffItemDef,
  StaffScheduleItem,
} from './types';

const FLOOR_META_EN: Record<
  FloorId,
  Pick<FloorMeta, 'name' | 'subtitle' | 'difficultyLabel' | 'medicalTheme'>
> = {
  1: {
    name: 'Floor 1 · Emergency Room',
    subtitle: 'Triage & Pipe Network',
    difficultyLabel: 'Level 1 · Starter',
    medicalTheme: 'Triage Pipe Network & Medicine Vault',
  },
  2: {
    name: 'Floor 2 · Radiology',
    subtitle: 'X-Ray & Lead Archive',
    difficultyLabel: 'Level 2 · Easy',
    medicalTheme: 'Lightbox Diagnostics & Lead Doors',
  },
  3: {
    name: 'Floor 3 · Intensive Care',
    subtitle: 'Gear Lock & Isolation',
    difficultyLabel: 'Level 3 · Lower-Mid',
    medicalTheme: 'Coupled Gear Lock & Oxygen Valve',
  },
  4: {
    name: 'Floor 4 · Operating Theater',
    subtitle: 'Iron Bolt & Circuit Lock',
    difficultyLabel: 'Level 4 · Medium',
    medicalTheme: 'Surgical Iron Bolt & Specimen Archive',
  },
  5: {
    name: 'Floor 5 · Psychiatry Ward',
    subtitle: '02:00 AM & Mind Clinic',
    difficultyLabel: 'Level 5 · Upper-Mid',
    medicalTheme: 'Reverse-Flow Time Gears',
  },
  6: {
    name: 'Floor 6 · Biochemistry Lab',
    subtitle: 'Boiler Pressure & 6×6 Pipe',
    difficultyLabel: 'Level 6 · Hard',
    medicalTheme: '10/7/3L Boiler Fluid Balancing',
  },
  7: {
    name: 'Floor 7 · Infection & Quarantine',
    subtitle: 'Circuit Lighting & Bolt',
    difficultyLabel: 'Level 7 · Hard',
    medicalTheme: 'Quarantine Circuit Path Lighting',
  },
  8: {
    name: 'Floor 8 · Neurology Center',
    subtitle: '9-Piece Brass Arrow Slide',
    difficultyLabel: 'Level 8 · Very Hard',
    medicalTheme: 'Brass Arrow Slide & 12/7/5L Boiler',
  },
  9: {
    name: 'Floor 9 · Chief Physician & Archive',
    subtitle: 'Secret Files & Command',
    difficultyLabel: 'Level 9 · Very Hard',
    medicalTheme: 'Archive Code Lock & 5139 Orders',
  },
  10: {
    name: 'Floor 10 · 5139 Bio-Laboratory',
    subtitle: 'Collect 3 Samples · Synthesis Puzzle',
    difficultyLabel: 'Level 10 · Mid-Hard Lab',
    medicalTheme: '5139 Reagent & Centrifuge Laboratory',
  },
  11: {
    name: 'Floor 11 · 5139 & 5132 Quarantine',
    subtitle: '4 Rooms · 2 Seals + Room 5139 & Room 5132',
    difficultyLabel: 'Level 11 · Finale',
    medicalTheme: 'Pipe & Gear Seals, Room 5139 & Lost Prototype 5132',
  },
};

const KEY_EN: Record<string, { name: string; subtitle: string }> = {
  key_1: { name: 'Triage Key', subtitle: 'Floor 1 · From the Hidden Medicine Vault' },
  key_2: { name: 'Lead Archive Key', subtitle: 'Floor 2 · Behind the Lead Screen' },
  key_3: { name: 'Isolation Valve Key', subtitle: 'Floor 3 · From the Hidden Vent Passage' },
  key_4: { name: 'Surgical Seal Key', subtitle: 'Floor 4 · From the Hidden Specimen Archive' },
  key_5: { name: 'Psychiatry Archive Key', subtitle: 'Floor 5 · From the Hidden File Bookcase' },
  key_6: { name: 'Biochemistry Vault Key', subtitle: 'Floor 6 · From the Hidden Cold Storage' },
  key_7: { name: 'Quarantine Valve Key', subtitle: 'Floor 7 · From the Decontamination Passage' },
  key_8: { name: 'Neurology Synapse Key', subtitle: 'Floor 8 · From the Hidden EEG Cabin' },
  key_9: { name: 'Chief Physician Key', subtitle: 'Floor 9 · From the Hidden Portrait Safe' },
  key_10: { name: '5139 Lab Vault Key', subtitle: 'Floor 10 · From Room 1004 Bio-Safety Vault' },
  key_11: { name: '5139 Rooftop Escape Key', subtitle: 'Floor 11 · From Room 1102 Hidden Compartment' },
};

const STAFF_NAME_EN: Record<string, string> = {
  'Hemşire Ayşe': 'Nurse Ayse',
  'Dr. Elif': 'Dr. Elif',
  'Dr. Kerem': 'Dr. Kerem',
  'Hemşire Deniz': 'Nurse Deniz',
  'Dr. Mine': 'Dr. Mine',
  'Dr. Aras': 'Dr. Aras',
  'Dr. Baran': 'Dr. Baran',
  'Uzm. Zeynep': 'Spec. Zeynep',
  'Dr. Hakan': 'Dr. Hakan',
  'Dr. Selin': 'Dr. Selin',
  'Başhekim Dr. Selin': 'Chief Dr. Selin',
  'Lab Şefi Dr. Tarık': 'Lab Chief Dr. Tarik',
  'Paramedik Barış': 'Paramedic Baris',
  'Eczacı Selim': 'Pharmacist Selim',
  'Yaralı Hasta Ali': 'Injured Patient Ali',
  'Yaralı Hasta Kerim': 'Injured Patient Kerim',
  'Yaralı Hasta Zeynep': 'Injured Patient Zeynep',
  'Yaralı Hasta Emre': 'Injured Patient Emre',
  'Yaralı Hasta Aylin': 'Injured Patient Aylin',
  'Yaralı Hasta Murat': 'Injured Patient Murat',
  'Gece Bekçisi': 'Night Watchman',
};

const ROLE_EN: Record<string, string> = {
  'Acil Servis Hemşiresi': 'Emergency Nurse',
  'Acil Servis Doktoru': 'Emergency Physician',
  'Radyoloji Uzmanı': 'Radiology Specialist',
  'Radyoloji Hemşiresi': 'Radiology Nurse',
  'Yoğun Bakım Sorumlusu': 'ICU Supervisor',
  'Baş Cerrah': 'Chief Surgeon',
  'Psikiyatri Uzmanı': 'Psychiatry Specialist',
  'Biyokimya Uzmanı': 'Biochemistry Specialist',
  'Enfeksiyon Kontrol': 'Infection Control',
  Başhekim: 'Chief Physician',
};

const STAFF_ITEM_EN: Record<string, { itemName: string; description: string }> = {
  staff_ayse: {
    itemName: 'Spare Flashlight Battery & Map',
    description: 'Battery +45% restored. Also on the desk is Cipher Paper #1 for Room 5139!',
  },
  staff_elif: {
    itemName: 'Emergency Triage File',
    description: 'Battery +25% restored. You can read Room 5139’s first admission log on the desk.',
  },
  staff_kerem: {
    itemName: 'Radiology Note & Battery',
    description: 'Battery +30% restored. Cipher Paper #2 for Room 5139 was left on the desk.',
  },
  staff_deniz: {
    itemName: 'Lead Archive Keyholder',
    description: 'Battery +30% restored. Room 5139’s X-ray archive document is on the desk.',
  },
  staff_mine: {
    itemName: 'ECG Calibration Log',
    description: 'Battery +35% restored. Cipher Paper #3 for 5139 is waiting on the desk.',
  },
  staff_aras: {
    itemName: 'Sterile Battery Kit',
    description: 'Battery +40% restored. Read the 02:00 AM surgery record on the desk.',
  },
  staff_baran: {
    itemName: '5139 Patient Wristband & Battery',
    description: 'Battery +40% restored. Cipher Paper #4 for 5139 is hidden on the desk.',
  },
  staff_zeynep: {
    itemName: 'Reagent Meter Battery',
    description: 'Battery +45% restored. Read the Antidote serum report on the desk.',
  },
  staff_hakan: {
    itemName: 'Quarantine Power Battery',
    description: 'Battery +45% restored. Cipher Paper #5 for 5139 is on the desk.',
  },
  staff_selin: {
    itemName: 'Chief Physician Lithium Battery',
    description: 'Battery +50% restored. Cipher Paper #6 (the final one) for 5139 is on the desk!',
  },
};

const PAPER_STATIC_EN: Record<string, { title: string; dateLabel: string; author: string }> = {
  paper_ayse: {
    title: '5139 Cipher Paper I — Duty Log',
    dateLabel: 'Oct 14 · Floor 1 · Room 101',
    author: 'Nurse Ayse',
  },
  paper_elif: {
    title: 'Room 5139 First Admission Report',
    dateLabel: 'Oct 15 · Floor 1 · Room 105',
    author: 'Dr. Elif',
  },
  paper_kerem: {
    title: '5139 Cipher Paper II — Radiology Signature',
    dateLabel: 'Oct 17 · Floor 2 · Room 202',
    author: 'Dr. Kerem',
  },
  paper_deniz: {
    title: '5139 Transfer & Floor 11 Seal Order',
    dateLabel: 'Oct 18 · Floor 2 · Room 204',
    author: 'Nurse Deniz',
  },
  paper_mine: {
    title: '5139 Cipher Paper III — ICU Note',
    dateLabel: 'Oct 20 · Floor 3 · Room 301',
    author: 'Dr. Mine',
  },
  paper_aras: {
    title: '02:00 AM Surgical Intervention Paper',
    dateLabel: 'Oct 22 · Floor 4 · Room 402',
    author: 'Dr. Aras',
  },
  paper_baran: {
    title: '5139 Cipher Paper IV — Psychiatry File',
    dateLabel: 'Oct 25 · Floor 5 · Room 502',
    author: 'Dr. Baran',
  },
  paper_zeynep: {
    title: '5139 Antidote Blood Sample Report',
    dateLabel: 'Oct 28 · Floor 6 · Room 604',
    author: 'Spec. Zeynep',
  },
  paper_hakan: {
    title: '5139 Cipher Paper V — Quarantine Seal',
    dateLabel: 'Oct 30 · Floor 7 · Room 702',
    author: 'Dr. Hakan',
  },
  paper_selin: {
    title: '5139 Cipher Paper VI — Chief Order',
    dateLabel: 'Nov 01 · Floor 9 · Room 904',
    author: 'Chief Dr. Selin',
  },
};

const EXACT_TR_EN: Record<string, string> = {
  // Day phases
  Sabah: 'Morning',
  Gündüz: 'Daytime',
  'Öğleden Sonra': 'Afternoon',
  'Gün Batımı': 'Sunset',
  Akşam: 'Evening',
  Gece: 'Night',

  // Loading states
  'Hastane sahnesi hazırlanıyor...': 'Preparing hospital scene...',
  'Hastane sahnesi ve sesler hazırlanıyor...': 'Preparing hospital scene and audio...',
  'Hastane modelleri ve dokular yükleniyor...': 'Loading hospital models and textures...',
  'Ses motoru ve 3D ışıklar optimize ediliyor...': 'Optimizing audio engine and 3D lighting...',
  'Hastane girişi ve 1. kat yükleniyor...': 'Loading hospital entrance and Floor 1...',
  'Kat 10 Biyo-Lab ve Kat 11 hazırlanıyor...': 'Preparing Floor 10 Bio-Lab and Floor 11...',
  'Oda 5139 ve yeraltı bodrumu yükleniyor...': 'Loading Room 5139 and underground bunker...',
  'Kayıtlı hastane sahnesi yükleniyor...': 'Loading saved hospital scene...',
  'Kayıtlı ilerleme ve sesler hazırlanıyor...': 'Preparing saved progress and audio...',
  'Hazır!': 'Ready!',

  // Save location labels
  'Küllerden · Dış Dünya': 'From the Ashes · Outer World',
  'Bodrum · +3 Milyar Yıl': 'Basement · +3 Billion Years',
  'Oda 5139 Derinliği': 'Room 5139 Depths',
  'Hastane Bahçesi': 'Hospital Courtyard',

  // Announcements
  'Poliklinik Anonsu': 'Outpatient Clinic Announcement',
  'Sayın hastalarımız, poliklinik muayene sıranızı Acil Servis resepsiyon ekranından takip edebilirsiniz.':
    'Dear patients, you can track your outpatient queue on the Emergency Room reception monitor.',
  'Ziyaretçi Bilgilendirmesi': 'Visitor Information',
  'Değerli ziyaretçilerimiz, gündüz ziyaret saatleri devam etmektedir. Lütfen servis koridorlarını açık tutunuz.':
    'Dear visitors, daytime visiting hours are active. Please keep ward corridors clear.',
  'Radyoloji & Laboratuvar': 'Radiology & Laboratory',
  'Röntgen ve kan tahlili sonuçlarını bekleyen hastalarımızın 2. Kat Radyoloji danışmasına başvurmaları rica olunur.':
    'Patients awaiting X-ray and blood test results should report to the Floor 2 Radiology desk.',
  'Nöbet Değişim Uyarısı': 'Shift Change Notice',
  'Doktor ve hemşirelerimizin vizite çıkış saatleri yaklaşmaktadır. Oda kapılarındaki durum ışıklarına dikkat ediniz.':
    'Doctors and nurses are about to leave for rounds. Watch the status lights above room doors.',
  'Eczane & Reçete': 'Pharmacy & Prescriptions',
  'Gündüz nöbetçi eczane birimimiz zemin kat batı girişi yanındaki Oda 102’dedir; ilaç ve ilk yardım teslimleri sürmektedir.':
    'Our daytime duty pharmacy is in Room 102 near the ground floor west entrance; medicine and first-aid deliveries continue.',
  'Yoğun Bakım Ziyareti': 'Intensive Care Visitation',
  '3. Kat Yoğun Bakım ünitesi ziyaretleri yalnızca sorumlu hekim onayıyla ve kısa süreli gerçekleştirilmektedir.':
    'Floor 3 ICU visits are permitted only briefly with attending physician approval.',
  'MAVİ KOD · ACİL MÜDAHALE': 'CODE BLUE · EMERGENCY RESPONSE',
  'DİKKAT! Mavi Kod verildi — Yoğun Bakım ve Nöroloji koridorlarında acil uyarı ışıkları aktif edildi!':
    'ATTENTION! Code Blue declared — emergency lights activated in ICU and Neurology corridors!',
  'KIRMIZI KOD · KARANTİNA 5139': 'CODE RED · QUARANTINE 5139',
  'DİKKAT! 11. Kat Oda 5139 karantina basınç sensörü tetiklendi! Gece güvenlik protokolü devrede.':
    'ATTENTION! Floor 11 Room 5139 quarantine pressure sensor triggered! Night security protocol active.',
  'SARI KOD · JENERATÖR YÜKÜ': 'CODE AMBER · GENERATOR LOAD',
  'TEKNİK UYARI: Gece jeneratör yükü dengesizliği algılandı. Bazı katlarda koridor ışıkları devre dışı kalabilir!':
    'TECHNICAL ALERT: Night generator load imbalance detected. Corridor lights on some floors may shut down!',

  // PDA clues
  'PDA #1 (Kat 1): Şifrenin 1. hanesi 7 — Asıl şifre kâğıtları hemşire/doktor odalarında.':
    'PDA #1 (Floor 1): Digit #1 of the code is 7 — The main cipher papers are in nurse/doctor offices.',
  'PDA #2 (Kat 3): Gece 02:00 vakası ve 5139 nakli doğrulandı.':
    'PDA #2 (Floor 3): 02:00 AM incident and 5139 transfer confirmed.',
  'PDA #3 (Kat 5): Psikiyatri kayıtları Kat 10 Laboratuvarı ve 11. kat karantinasını işaret ediyor.':
    'PDA #3 (Floor 5): Psychiatry logs point to Floor 10 Bio-Lab and Floor 11 Quarantine.',
  'PDA #4 (Kat 8): 5139 şifresinin son iki hanesi 9 ve 2.':
    'PDA #4 (Floor 8): The last two digits of the 5139 code are 9 and 2.',
  'Acil Servis PDA (Oda 102): "Oda 5139 11. kata taşındı. Önce Kat 10 Laboratuvar görevini çöz, sonra 6 şifre kâğıdını topla ve Kat 11 mühürlerini kır."':
    'Emergency PDA (Room 102): "Room 5139 was moved to Floor 11. Solve Floor 10 Lab first, gather the 6 cipher papers, and break Floor 11 seals."',
  'Yoğun Bakım PDA (Oda 302): "Oda 5139’daki hastanın nabzı her gece 02:00’de 73’ten 05’e düşüyordu. Personel odalarındaki kâğıtlarda gerçek yazıyor."':
    'ICU PDA (Room 302): "Patient 5139’s pulse dropped from 73 to 05 every night at 02:00 AM. The truth lies on the papers inside staff offices."',
  'Psikiyatri PDA (Oda 505): "5139 artık bu katta değil. Başhekim Dr. Selin odayı 11. katın sonuna mühürledi; geçiş kartı Kat 10 Laboratuvarında sentezleniyor."':
    'Psychiatry PDA (Room 505): "5139 is no longer on this floor. Chief Dr. Selin sealed it at the end of Floor 11; the access card is synthesized in Floor 10 Bio-Lab."',
  'Nöroloji PDA (Oda 805): "EEG taramalarında tek bir tarih sabit kaldı: 05/92. Detaylı kâğıtlar Kat 7 ve Kat 9 personel odalarında."':
    'Neurology PDA (Room 805): "One date remained fixed on EEG scans: 05/92. Detailed papers are in Floor 7 and Floor 9 staff offices."',

  // Prompts
  'E: PDA Kaydını Oku': 'E: Read PDA Log',
  'E: Kilitli Kapıyı Dene': 'E: Try Locked Door',
  'E: Asansöre Gir ve Kat Seç': 'E: Enter Elevator & Choose Floor',
  'E: Asansör Kapısını Aç': 'E: Open Elevator Doors',
  'E: Kat Numarasına Bas (Asansör Paneli)': 'E: Press Floor Button (Elevator Panel)',
  'E: Dolaptan Çık': 'E: Exit Locker',
  'E: Dolaba Saklan': 'E: Hide in Locker',
  'E: Eczaneden İlk Yardım & Ağrı Kesici Seti Al': 'E: Take First Aid & Painkiller Kit',
  'E: Sedyedeki Yaralı Hasta Ali ile Konuş': 'E: Talk to Injured Patient Ali on Stretcher',
  'E: Sedyedeki Yaralı Hasta Ali’ye Pansuman Yap': 'E: Bandage Injured Patient Ali on Stretcher',
  'E: Sedyedeki Yaralı Hasta Ali’ye Bak': 'E: Check on Injured Patient Ali',
  'E: Masadaki 5139 Kâğıdını Oku': 'E: Read 5139 Paper on Desk',
  'E: Gizli İlaç Dolabı Ok Sürgüsünü Çöz (Gizli Geçit)': 'E: Solve Hidden Medicine Cabinet Arrow Slide (Secret)',
  'E: Kurşun Paravan Demir Sürgüsünü Çöz (Gizli Geçit)': 'E: Solve Lead Screen Iron Bolt (Secret)',
  'E: Oksijen Basınç Kazanlarını Dengele (Gizli Geçit)': 'E: Balance Oxygen Pressure Tanks (Secret)',
  'E: Numune Dolabı Devre Aydınlatmasını Çöz (Gizli Geçit)': 'E: Solve Specimen Cabinet Circuit Lighting (Secret)',
  'E: Dosya Kitaplığı 5’li Çark Kilidini Çöz (Gizli Geçit)': 'E: Solve Bookcase 5-Gear Lock (Secret)',
  'E: Soğuk Depo 6×6 Boru Ağını Çöz (Gizli Geçit)': 'E: Solve Cold Storage 6×6 Pipe Network (Secret)',
  'E: Dekontaminasyon Sürgü Kilidini Çöz (Gizli Geçit)': 'E: Solve Decontamination Bolt Lock (Secret)',
  'E: EEG Kabini Yüksek Basınç Kazanlarını Çöz (Gizli Geçit)': 'E: Solve EEG Booth High-Pressure Tanks (Secret)',
  'E: Başhekim Portresi Devre Kilidini Çöz (Gizli Geçit)': 'E: Solve Chief Portrait Circuit Lock (Secret)',
  'E: Biyo-Güvenlik Kasasını Aç': 'E: Open Bio-Safety Vault',
  'E: Çelik Panel Usta Sürgüsünü Çöz (Gizli Geçit)': 'E: Solve Steel Panel Master Bolt (Secret)',
  'E: Triyaj Boru & Vana Ağını Çöz': 'E: Solve Triage Pipe & Valve Network',
  'E: Röntgen Teşhis Kodunu Gir': 'E: Enter X-Ray Diagnosis Code',
  'E: Yoğun Bakım Çark Kilidini Çöz': 'E: Solve ICU Gear Lock',
  'E: Cerrahi Demir Sürgü Kilidini Çöz': 'E: Solve Surgical Iron Bolt Lock',
  'E: Zaman & Doz Kadranını Çevir': 'E: Turn Time & Dose Dial',
  'E: Kazan Basınç & Sıvı Dengelemeyi Çöz': 'E: Solve Boiler Pressure & Fluid Balance',
  'E: Karantina Devre Aydınlatmasını Çöz': 'E: Solve Quarantine Circuit Lighting',
  'E: 9’lu Pirinç Ok Sürgüsünü Çöz': 'E: Solve 9-Piece Brass Arrow Slide',
  'E: Kat 9 Arşiv Kodunu Gir': 'E: Enter Floor 9 Archive Code',
  'E: Biyo-Güvenlik Kasasını Aç ': 'E: Open Bio-Safety Vault',
  'E: 5139 Laboratuvar Sentez Konsolunu Aç': 'E: Open 5139 Lab Synthesis Console',
  'E: Kat 11 (Oda 5139 Karantina) Asansör Kartını Al': 'E: Take Floor 11 (Room 5139 Quarantine) Card',
  'E: Gizli Çelik Panel Sürgü Kilidini Çöz (Gizli Geçit)': 'E: Solve Hidden Steel Panel Bolt (Secret)',
  'E: Mühür I (6×6 Boru Ağı) Kilidini Çöz': 'E: Solve Seal I (6×6 Pipe Network)',
  'E: Mühür II (5’li Kenetli Çark) Kilidini Çöz': 'E: Solve Seal II (5 Coupled Gears)',
  'E: Oda 5139 Güvenlik Kilidini Aç': 'E: Unlock Room 5139 Security Lock',
  'E: Oda 5139 Şifresini Gir': 'E: Enter Room 5139 Password',
  'E: Oda 5139’un Derinliğine Gir': 'E: Enter the Depths of Room 5139',
  'E: Oda 5132 Lazer Prizma Kilidini Çöz': 'E: Solve Room 5132 Laser Prism Lock',
  'E: 5132 Güç & Şifre Matrisini Çöz': 'E: Solve 5132 Power & Cipher Matrix',
  'E: 5132 Kriyo Halka Kalibrasyonunu Çöz': 'E: Solve 5132 Cryo Ring Calibration',
  'E: Oda 5132 Kara Kutusunu Aç': 'E: Open Room 5132 Black Box',
  'E: Son Teras Tahliye Kapısını Aç': 'E: Open Final Rooftop Evacuation Door',
  'E: 5139’daki Gizemli Adamla Yüzleş': 'E: Confront the Mysterious Man in 5139',
  'Antidot Alındı': 'Antidote Collected',
  'E: 5139 Antidot Protokolünü Al': 'E: Take 5139 Antidote Protocol',
  'E: Kat 11 Koridoruna Dön': 'E: Return to Floor 11 Corridor',
  'E: Gizli Havalandırma Demir Sürgüsünü Çöz (6/15)': 'E: Solve Hidden Vent Iron Bolt (6/15)',
  'E: Bodrum Sığınak Anahtarını Al': 'E: Take Basement Bunker Key',
  'E: Kriyo Hücresi #5139 Notunu Oku': 'E: Read Cryo Cell #5139 Note',
  'E: Sığınak Kazan Dengelemesini Çöz (1/15)': 'E: Solve Bunker Boiler Balance (1/15)',
  'E: Eşmerkezli Pirinç Halkaları Çöz (2/15)': 'E: Solve Concentric Brass Rings (2/15)',

  // Objectives
  'Doğu geçidinden dış dünyaya geç!': 'Pass through the east gate into the Outer World!',
  'Oda 5139’daki Gizemli Adamın yanına yaklaş': 'Approach the Mysterious Man in Room 5139',
  'Otomatik cam giriş kapısına doğru yürü ve hastaneye gir': 'Walk to the automatic glass doors and enter the hospital',
  'Oda 103’te Triyaj Boru Ağını çöz': 'Solve the Triage Pipe Network in Room 103',
  'Oda 104’teki gizli kapıdan Anahtar 1’i al': 'Get Key 1 from the hidden room in Room 104',
  'Oda 106’dan Kat 2 Asansör Kartını al': 'Pick up Floor 2 Elevator Card in Room 106',
  'Asansörle Kat 2’ye (Radyoloji) çık': 'Take the elevator up to Floor 2 (Radiology)',
  'Kuzey odalarındaki röntgen kodunu okuyup Oda 205’e gir': 'Read the X-ray code in north rooms and enter Room 205',
  'Oda 206 gizli kapısından Anahtar 2’yi al': 'Get Key 2 from the hidden door in Room 206',
  'Oda 207’den Kat 3 Asansör Kartını al': 'Pick up Floor 3 Elevator Card in Room 207',
  'Asansörle Kat 3’e (Yoğun Bakım) çık': 'Take the elevator up to Floor 3 (ICU)',
  'Oda 304’te Yoğun Bakım Çark Kilidini çöz': 'Solve the ICU Gear Lock in Room 304',
  'Oda 308’deki gizli geçitten Anahtar 3’ü al': 'Get Key 3 from the secret passage in Room 308',
  'Oda 308’den Kat 4 Asansör Kartını al': 'Pick up Floor 4 Elevator Card in Room 308',
  'Asansörle Kat 4’e (Ameliyathane) çık': 'Take the elevator up to Floor 4 (Surgery)',
  'Oda 405’te Cerrahi Demir Sürgü Kilidini çöz': 'Solve the Surgical Iron Bolt Lock in Room 405',
  'Oda 406 gizli duvarından Anahtar 4’ü al': 'Get Key 4 from the hidden wall in Room 406',
  'Oda 407’den Kat 5 Asansör Kartını al': 'Pick up Floor 5 Elevator Card in Room 407',
  'Asansörle Kat 5’e (Psikiyatri) çık': 'Take the elevator up to Floor 5 (Psychiatry)',
  'Oda 501 duvar resmine bakıp Zaman Çark Kadranını çöz': 'Inspect Room 501 mural and solve the Time Gear Dial',
  'Oda 503 gizli kitaplığından Anahtar 5’i al': 'Get Key 5 from the secret bookcase in Room 503',
  'Oda 503’ten Kat 6 Asansör Kartını al': 'Pick up Floor 6 Elevator Card in Room 503',
  'Asansörle Kat 6’ya (Biyokimya) çık': 'Take the elevator up to Floor 6 (Biochemistry)',
  'Oda 603’te Kazan Basınç & Sıvı Dengelemeyi tamamla': 'Complete Boiler Pressure Balancing in Room 603',
  'Oda 606 soğuk depo gizli kapısından Anahtar 6’yı al': 'Get Key 6 from the cold storage secret door in Room 606',
  'Oda 607’den Kat 7 Asansör Kartını al': 'Pick up Floor 7 Elevator Card in Room 607',
  'Asansörle Kat 7’ye (Karantina) çık': 'Take the elevator up to Floor 7 (Quarantine)',
  'Oda 705’te Karantina Devre Aydınlatmasını çöz': 'Solve Quarantine Circuit Lighting in Room 705',
  'Oda 707 dekontaminasyon gizli kapısından Anahtar 7’yi al': 'Get Key 7 from decontamination secret door in Room 707',
  'Oda 708’den Kat 8 Asansör Kartını al': 'Pick up Floor 8 Elevator Card in Room 708',
  'Asansörle Kat 8’e (Nöroloji) çık': 'Take the elevator up to Floor 8 (Neurology)',
  'Oda 804’te 9’lu Pirinç Ok Sürgüsünü çöz': 'Solve the 9-Piece Brass Arrow Slide in Room 804',
  'Oda 802 gizli duvarından Anahtar 8’i al': 'Get Key 8 from the secret wall in Room 802',
  'Oda 807’den Kat 9 Asansör Kartını al': 'Pick up Floor 9 Elevator Card in Room 807',
  'Asansörle Kat 9’a (Başhekimlik) çık': 'Take the elevator up to Floor 9 (Chief Office)',
  'Kuzey duvarındaki 4 altın kodu okuyup Oda 907 Başhekimlik kilidini çöz': 'Read the 4 gold codes on north walls and unlock Room 907',
  'Oda 901 portresi arkasından Anahtar 9’u al': 'Get Key 9 from behind the portrait in Room 901',
  'Oda 906’dan Kat 10 · 5139 Biyo-Laboratuvar Kartını al': 'Pick up Floor 10 · 5139 Bio-Lab Card in Room 906',
  'Asansörle Kat 10 (5139 Biyo-Laboratuvarı)’na çık': 'Take the elevator up to Floor 10 (5139 Bio-Lab)',
  'Oda 1003’teki 5139 Sentez Konsolu bulmacasını çöz': 'Solve the 5139 Synthesis Console in Room 1003',
  'Oda 1004 Biyo-Güvenlik Kasasından 10. Anahtarı al': 'Take Key 10 from Room 1004 Bio-Safety Vault',
  'Oda 1003 tezgâhından Kat 11 (Oda 5139) Kartını al': 'Take Floor 11 (Room 5139) Card from Room 1003 bench',
  'Asansörle son kata (Kat 11 · Oda 5139 & 5132) çık!': 'Take the elevator to the top floor (Floor 11 · Room 5139 & 5132)!',
  '6 Şifre Kâğıdındaki kodla Oda 5139’u aç (veya Oda 5132’yi çöz)': 'Unlock Room 5139 with the 6-paper cipher (or explore Room 5132)',
  'Oda 5132’yi açıp 01:53 Zaman Yankısı Kristalini al (veya 11. Anahtara geç)': 'Open Room 5132 for the 01:53 Time Echo Crystal (or grab Key 11)',
  'Oda 1102 arka duvarındaki gizli panelden 11. Anahtarı al': 'Get Key 11 from the hidden panel behind Room 1102',
  'Batı ucundaki Son Teras Tahliye Kapısını aç!': 'Open the Final Rooftop Evacuation Door at the west end!',

  // Puzzle titles & descriptions
  'Kat 1 · Oda 104 · Pirinç Ok Sürgüsü': 'Floor 1 · Room 104 · Brass Arrow Slide',
  'Dolabın arkasındaki geçidi açmak için tüm sol okları (◀) sola, tüm sağ okları (▶) sağa geçir.':
    'Move all left arrows (◀) to the left and all right arrows (▶) to the right to open the passage behind the cabinet.',
  'Kat 2 · Oda 206 · Kurşun Paravan Sürgü Kilidi': 'Floor 2 · Room 206 · Lead Screen Bolt Lock',
  'Demir plakaları kaydırarak kızıl ana sürgüyü sağdaki çıkış kanalına ulaştır.':
    'Slide the iron plates to guide the crimson master bolt into the right exit channel.',
  '8L, 5L ve 3L kazanlar arasında sıvı aktararak 1. ve 2. kazanda tam 4L + 4L basınç sağla.':
    'Transfer fluid between the 8L, 5L, and 3L tanks to reach exactly 4L + 4L in the first two tanks.',
  'Kat 4 · Oda 406 · Numune Dolabı Devre Aydınlatma': 'Floor 4 · Room 406 · Specimen Cabinet Circuit',
  'Kıvılcımı dört yöne kaydırarak bütün boş devre hücrelerini tek seferde aydınlat.':
    'Slide the spark in four directions to illuminate every empty circuit cell in one continuous path.',
  'Kat 5 · Oda 503 · 5’li Kenetli Çark Kilidi': 'Floor 5 · Room 503 · 5-Gear Coupled Lock',
  'Beş kenetli pirinç çarkı da Elmas konumunda kilitleyerek gizli kitaplığı yana kaydır.':
    'Align all five coupled brass gears to the Diamond symbol to slide open the secret bookcase.',
  'Kat 6 · Oda 606 · Soğuk Depo 6×6 Boru Ağı': 'Floor 6 · Room 606 · Cold Storage 6×6 Pipe Network',
  'Buzlu soğutma hattını sol üst girişten sağ alt çıkış vanasına kesintisiz bağla.':
    'Connect the cryo cooling line uninterrupted from top-left inlet to bottom-right outlet.',
  'Kat 7 · Oda 707 · Dekontaminasyon Zor Sürgü Kilidi': 'Floor 7 · Room 707 · Decontamination Hard Bolt Lock',
  'Sıkışmış çelik sürgüleri açarak kızıl ana pimi sağ çıkış kanalına kaydır.':
    'Clear the jammed steel bolts and slide the crimson master pin into the right exit slot.',
  '12L, 7L ve 5L kazanları kullanarak 1. ve 2. kazanda tam 6L + 6L denge kur.':
    'Use the 12L, 7L, and 5L tanks to reach exactly 6L + 6L balance in tanks 1 and 2.',
  'Kat 9 · Oda 901 · Portre Kasası Devre Aydınlatma': 'Floor 9 · Room 901 · Portrait Safe Circuit',
  'Zorlu devre ağındaki tüm açık hücreleri kıvılcımı kaydırarak enerjiyle doldur.':
    'Slide the spark through the dense grid to energize every open circuit cell.',
  'Kat 10 · Oda 1004 · Biyo-Güvenlik Kasası': 'Floor 10 · Room 1004 · Bio-Safety Vault',
  'Kasayı açmak için laboratuvar sentezini tamamla.': 'Complete the laboratory synthesis to open the vault.',
  'Kat 11 · Oda 1102 · Usta Çelik Sürgü Kilidi': 'Floor 11 · Room 1102 · Master Steel Bolt Lock',
  '22 hamlelik usta mekanizmadaki tüm plakaları çözüp kızıl sürgüyü sağa çıkar.':
    'Solve the 22-move master mechanism to slide the crimson bolt out to the right.',

  // Floor lock hints
  'Kilitli: Önce Oda 103’teki Triyaj Boru Ağını çöz.': 'Locked: First solve the Triage Pipe Network in Room 103.',
  'Kilitli: Röntgen Teşhis Kodunu (Oda 205 panosu) gir.': 'Locked: Enter the X-Ray Diagnosis Code (Room 205 panel).',
  'Kilitli: Oda 304’teki Yoğun Bakım Çark Kilidini çöz.': 'Locked: First solve the ICU Gear Lock in Room 304.',
  'Kilitli: Oda 405’teki Cerrahi Demir Sürgü Kilidini çöz.': 'Locked: First solve the Surgical Iron Bolt Lock in Room 405.',
  'Kilitli: Oda 501’deki Zaman Çark Kadranını çöz.': 'Locked: First solve the Time Gear Dial in Room 501.',
  'Kilitli: Oda 603’teki Kazan Basınç & Sıvı Dengelemeyi tamamla.': 'Locked: Complete Boiler Pressure Balancing in Room 603.',
  'Kilitli: Oda 705’teki Karantina Devre Aydınlatmasını çöz.': 'Locked: First solve Quarantine Circuit Lighting in Room 705.',
  'Kilitli: Oda 804’teki 9’lu Pirinç Ok Sürgüsünü çöz.': 'Locked: First solve the 9-Piece Brass Arrow Slide in Room 804.',
  'Kilitli: Oda 907’deki Başhekimlik Kasası 4 haneli duvar kodunu gir.': 'Locked: Enter the 4-digit Chief Office Vault code at Room 907.',

  // Main puzzles
  'Kat 1 · Triyaj Boru Ağı': 'Floor 1 · Triage Pipe Network',
  'Acil servis hat basıncı düştü. Bakır boruları çevirerek girişten çıkışa bağlantıyı kur ve Oda 106’yı aç.':
    'Emergency line pressure dropped. Rotate the copper pipes from inlet to outlet to unlock Room 106.',
  'Kat 2 · Röntgen Teşhis Kilidi': 'Floor 2 · X-Ray Diagnosis Lock',
  'Kuzey odalarındaki ışıklı röntgen filmlerini soldan sağa sırayla oku (4 haneli teşhis kodu).':
    'Read the illuminated X-ray films in the north rooms from left to right (4-digit diagnosis code).',
  'Oda 201, 203 ve 205 duvarlarındaki parlayan röntgen rakamlarına bak.':
    'Check the glowing X-ray digits on the walls of Rooms 201, 203, and 205.',
  'Kat 3 · Yoğun Bakım Çark Kilidi': 'Floor 3 · ICU Gear Lock',
  'Kenetli pirinç çarkları döndürerek hepsini Elmas sembolünde kilitle ve izolasyonu aç.':
    'Rotate the coupled brass gears until all lock on the Diamond symbol to open Isolation.',
  'Kat 4 · Ameliyathane Demir Sürgü Kilidi': 'Floor 4 · Operating Theater Bolt Lock',
  'Çelik blokları kaydırarak kızıl ana sürgüyü sağdaki çıkış kanalına ulaştır ve Oda 407’yi aç.':
    'Slide the steel blocks to guide the crimson bolt to the right exit slot and unlock Room 407.',
  'Kat 5 · Psikiyatri Zaman Kadranı': 'Floor 5 · Psychiatry Time Dial',
  'Oda 501 duvarındaki sembolleri incele. Saat 02:00’de zaman GERİYE aktığı için sembolleri SONDAN BAŞA gir.':
    'Study the mural in Room 501. At 02:00 AM time flows BACKWARDS—enter the symbols in REVERSE order.',
  '10L, 7L ve 3L kazanlar arasında sıvı aktararak 1. ve 2. kazanda tam 5L + 5L basınç elde et.':
    'Transfer fluid between the 10L, 7L, and 3L boilers to achieve exactly 5L + 5L in the first two.',
  'Kat 7 · Karantina Devre Yolu Aydınlatma': 'Floor 7 · Quarantine Circuit Lighting',
  'Kıvılcımı duvara veya yanmış hücreye çarpana kadar kaydır; tüm açık devre karelerini aydınlat.':
    'Slide the spark until it hits a wall or lit cell; illuminate every open circuit tile.',
  'Kat 8 · Nöroloji 9’lu Pirinç Ok Sürgüsü': 'Floor 8 · Neurology 9-Piece Arrow Slide',
  '4 sol ve 4 sağ oku yer değiştir: oklar boş yuvaya kayabilir veya tek bir karşı okun üzerinden atlayabilir.':
    'Swap 4 left and 4 right arrows: arrows slide into an empty slot or hop over one opposing arrow.',
  'Kat 9 · Başhekimlik Arşiv Kilidi': 'Floor 9 · Chief Physician Archive Lock',
  'Kuzey odalarının arka duvarlarındaki altın kod plakalarını soldan sağa sırayla gir.':
    'Enter the gold code plaques from the back walls of the north rooms from left to right.',
  'Oda 901, 903, 905 ve 907 duvarlarındaki 4 haneli altın kodu oku.':
    'Read the 4 gold digits on the walls of Rooms 901, 903, 905, and 907.',
  'Kat 10 · 5139 Biyo-Reaktif & Santrifüj Kalibrasyonu': 'Floor 10 · 5139 Bio-Reagent & Centrifuge Calibration',
  '3 numune cihaza yüklendi! Valf butonlarına basarak 4 tüpü hedef seviyelere [3 · 2 · 4 · 1] getir (her valf sağındaki tüpü de kaydırır).':
    'All 3 samples loaded! Press the valves to align the 4 tubes to [3 · 2 · 4 · 1] (each valve also shifts the tube to its right).',
  'Kat 11 · Oda 1101 · 6×6 Bakır Boru Ağı (Mühür I)': 'Floor 11 · Room 1101 · 6×6 Copper Pipe Network (Seal I)',
  'Büyük 6×6 bakır boru ağını sol üst girişten sağ alt çıkış vanasına kesintisiz bağla.':
    'Connect the 6×6 copper pipe grid seamlessly from top-left inlet to bottom-right outlet valve.',
  'Kat 11 · Oda 1102 · 5’li Kenetli Pirinç Çarklar (Mühür II)': 'Floor 11 · Room 1102 · 5 Coupled Brass Gears (Seal II)',
  'Her çark iki komşusunu da döndürür! Beş pirinç dişliyi de Elmas sembolünde kilitle.':
    'Each gear turns its two neighbors! Lock all five brass gears on the Diamond symbol.',
  'Oda 5139 · 6 Haneli Ana Şifre': 'Room 5139 · 6-Digit Master Cipher',
  '2 mühür kırıldı! Doktor ve hemşire odalarından topladığın 6 şifre kâğıdındaki kodu gir.':
    'Both seals broken! Enter the 6-digit code assembled from the staff room cipher papers.',
  'Not: Çanta’daki "5139 Kâğıtları" bölümünden bulduğun rakamları sırayla kontrol edebilirsin.':
    'Note: Check your collected digits in order under "5139 Papers" in the Journal.',
  'Kat 11 · Oda 5132 · Lazer & Prizma Mührü': 'Floor 11 · Room 5132 · Laser & Prism Seal',
  'Oda 5132 kapısını açmak için lazer ışınını "/" ve "\\" prizmalarıyla tüm sensörlerden geçirip hedefe ulaştır.':
    'Place "/" and "\\" prisms to route the laser beam through every sensor to the target.',
  'Oda 5132 · 4×4 Güç & Şifre Matrisi': 'Room 5132 · 4×4 Power & Cipher Matrix',
  'Tüm şalterleri yakarak duvar ekranını aç ve Oda 5132’nin 4 haneli gizli kodunu öğren.':
    'Switch on all breakers to power up the wall monitor and reveal Room 5132’s 4-digit code.',
  'Oda 5132 · Kriyo Halka Kalibrasyonu': 'Room 5132 · Cryo Ring Calibration',
  'Kapsülün mekanik kilidini açmak için 3 eşmerkezli pirinç halkayı üstteki altın çentikte hizala.':
    'Align all 3 concentric brass rings with the top gold notch to release the cryo clamp.',
  'Oda 5132 · Kara Kutu Şifresi (01:53)': 'Room 5132 · Black Box Password (01:53)',
  'Duvar ekranında beliren 4 haneli prototip şifresini gir ve Zaman Yankısı Kristalini aç.':
    'Enter the 4-digit prototype code shown on the wall monitor to unlock the Time Echo Crystal.',
  'Duvar ekranını veya Çanta → Oda 5132 bölümünü kontrol et.':
    'Check the wall monitor or Journal → Room 5132.',
  'Kat 11 · Teras Tahliye Kazan Kilidi (12/7/5L)': 'Floor 11 · Rooftop Evacuation Boiler Lock (12/7/5L)',
  '11 anahtarın tamamı yuvalarına oturdu! Çatı tahliye kapağını açmak için 12L, 7L ve 5L kazanlarda tam 6L + 6L basınç dengele.':
    'All 11 keys inserted! Balance the 12L, 7L, and 5L boilers to exactly 6L + 6L to open the rooftop hatch.',

  // Basement puzzles
  'Bodrum (1/15) · Bölme A · Usta Kazan Dengeleme (14/9/5L)': 'Basement (1/15) · Sector A · Master Boiler Balance (14/9/5L)',
  'Bölme B kapısını açmak için 1. ve 2. kazanda tam olarak 7L + 7L denge kur.':
    'Achieve an exact 7L + 7L balance in tanks 1 and 2 to unlock Sector B.',
  'Bodrum (2/15) · Bölme A · Eşmerkezli Pirinç Halkalar I': 'Basement (2/15) · Sector A · Concentric Brass Rings I',
  'Bodrum Mührü #1’i açmak için 3 kenetli pirinç halkayı üstteki 12 yönü okuna hizala.':
    'Align all 3 coupled brass rings with the top 12-o’clock arrow to break Basement Seal #1.',
  'Bodrum (3/15) · Bölme B · 11’li Usta Ok Sürgüsü': 'Basement (3/15) · Sector B · 11-Piece Master Arrow Slide',
  'Bölme C kapısını açmak için 5 sol ve 5 sağ oku birbirinin karşı tarafına geçir.':
    'Swap 5 left and 5 right arrows to opposite sides to unlock Sector C.',
  'Bodrum (4/15) · Bölme B · Pirinç Ağırlık Terazisi I': 'Basement (4/15) · Sector B · Brass Weight Scale I',
  'Bodrum Mührü #2’yi açmak için pirinç ağırlıkları kefelere dağıtarak 27 kg yükü tam dengeye getir.':
    'Distribute brass weights across the pans to balance the 27 kg load and break Basement Seal #2.',
  'Bodrum (5/15) · Bölme C · Lazer & Prizma Ağı I': 'Basement (5/15) · Sector C · Laser & Prism Grid I',
  'Bölme D kapısını açmak için / ve \\ prizmalarını yerleştirerek ışını tüm ◈ sensörlerinden geçir.':
    'Place / and \\ prisms to guide the beam through all ◈ sensors and open Sector D.',
  'Bodrum (6/15) · Bölme C · Havalandırma Demir Sürgüsü': 'Basement (6/15) · Sector C · Vent Iron Bolt',
  'Paslı ızgaranın kilidini açmak için kızıl sürgüyü (◆) sağdaki çıkış kanalına kaydır.':
    'Slide the crimson bolt (◆) into the right exit channel to unlock the rusted vent.',
  'Bodrum (7/15) · Bölme D · Sığınak Güç Matrisi (4x4)': 'Basement (7/15) · Sector D · Bunker Power Matrix (4x4)',
  'Bölme E kapısını açmak için tüm güç şalterlerini aynı anda aktif (I) konuma getir.':
    'Flip all power switches to active (I) simultaneously to unlock Sector E.',
  'Bodrum (8/15) · Bölme D · Kriyo Devre Aydınlatma': 'Basement (8/15) · Sector D · Cryo Circuit Lighting',
  'Bodrum Mührü #3’ü açmak için kıvılcımı duvarlara sektirerek tüm açık hücreleri tek seferde aydınlat.':
    'Bounce the spark off walls to light all open cells in one run and break Basement Seal #3.',
  'Bodrum (9/15) · Bölme E · 7x7 Yüksek Basınç Boru Ağı': 'Basement (9/15) · Sector E · 7x7 High-Pressure Pipe Grid',
  'Bölme F kapısını açmak için sol üst girişten sağ alt çıkışa kesintisiz basınç hattı kur.':
    'Build an unbroken high-pressure pipe line from top-left to bottom-right to open Sector F.',
  'Bodrum (10/15) · Bölme F · 6’lı Kenetli Pirinç Çark Kilidi': 'Basement (10/15) · Sector F · 6-Gear Brass Lock',
  'Bölme G kapısını açmak için komşularını da çeviren 6 çarkın tümünü Elmas konumuna getir.':
    'Turn all 6 coupled gears to the Diamond symbol to unlock Sector G.',
  'Bodrum (11/15) · Bölme G · 4’lü Eşmerkezli Şifre Halkası': 'Basement (11/15) · Sector G · 4-Ring Cipher Lock',
  'Bölme H kapısını açmak için 4 kenetli halkayı da üstteki 12 yönü okuna hizala.':
    'Align all 4 coupled rings with the top 12-o’clock arrow to unlock Sector H.',
  'Bodrum (12/15) · Bölme G · Lazer & Prizma Ağı II': 'Basement (12/15) · Sector G · Laser & Prism Grid II',
  'Bodrum Mührü #4’ü açmak için 3 sensörün (◈) tamamını aynı lazer ışınıyla vur.':
    'Hit all 3 sensors (◈) with a single laser beam to break Basement Seal #4.',
  'Bodrum (13/15) · Bölme H · Usta İki Kefeli Terazi (43 kg)': 'Basement (13/15) · Sector H · Master Two-Pan Scale (43 kg)',
  'Bölme I kapısını açmak için sol kefedeki 43 kg sabit yükü dengele (İpucu: Ağırlıkları iki kefeye de yerleştirebilirsin).':
    'Balance the 43 kg fixed load on the left pan (Hint: you can place weights on both pans) to open Sector I.',
  'Bodrum (14/15) · Bölme I · 5x5 Usta Güç Şalteri Matrisi': 'Basement (14/15) · Sector I · 5x5 Master Power Matrix',
  'Son oda Bölme J’yi açmak için 25 şalterin tamamını aynı anda aktif (I) konuma getir.':
    'Set all 25 switches to active (I) simultaneously to unlock the final room, Sector J.',
  'Bodrum (15/15) · Bölme J · Büyük Çıkış Sürgüsü': 'Basement (15/15) · Sector J · Grand Exit Bolt',

  // Common speakers
  'Gizli Kapı': 'Secret Door',
  'Oda 5139': 'Room 5139',
  Kapı: 'Door',
  'Kilitli Kapı': 'Locked Door',
  Asansör: 'Elevator',
  'Nöbetçi Eczane': 'Duty Pharmacy',
  'Anahtar Bulundu': 'Key Found',
  'Asansör Erişimi': 'Elevator Access',
  'PDA Kaydı': 'PDA Log',
  'Triyaj Boru Ağı': 'Triage Pipe Network',
  Radyoloji: 'Radiology',
  'Kurşun Arşiv': 'Lead Archive',
  'Çark Kilidi': 'Gear Lock',
  'Yoğun Bakım': 'Intensive Care',
  'Steril Kasa': 'Sterile Vault',
  Ameliyathane: 'Operating Theater',
  Kadran: 'Dial',
  Psikiyatri: 'Psychiatry',
  Biyokimya: 'Biochemistry',
  Karantina: 'Quarantine',
  Nöroloji: 'Neurology',
  Başhekimlik: 'Chief Office',
  'Biyo-Güvenlik Kasası': 'Bio-Safety Vault',
  'Biyo-Güvenlik Kasası Kilitli': 'Bio-Safety Vault Locked',
  'Tüm Lab Numuneleri Toplandı (3/3)': 'All Lab Samples Collected (3/3)',
  'Lab Numunesi Alındı': 'Lab Sample Collected',
  '5139 Sentez Lab': '5139 Synthesis Lab',
  '5139 Sentez Tamamlandı!': '5139 Synthesis Complete!',
  'Mühür I': 'Seal I',
  'Mühür II': 'Seal II',
  'Oda 5139 Mührü': 'Room 5139 Seal',
  'Oda 5139 Mühürlü': 'Room 5139 Sealed',
  'Oda 5132 Açıldı': 'Room 5132 Unlocked',
  '5132 Ekranı': '5132 Monitor',
  '5132 Duvar Ekranı Açıldı': '5132 Wall Monitor Powered',
  'Kriyo Kilidi': 'Cryo Lock',
  'Kriyo Kelepçesi Açıldı': 'Cryo Clamp Released',
  'Kara Kutu Kilitli': 'Black Box Locked',
  'Oda 5132 · Kara Kutu': 'Room 5132 · Black Box',
  'Oda 5132 Sırrı Çözüldü!': 'Room 5132 Secret Solved!',
  'Tahliye Kapısı Kilitli': 'Evacuation Door Locked',
  'Antidot Protokolü': 'Antidote Protocol',
  'Gizli Havalandırma Açıldı': 'Hidden Vent Opened',
  'Sığınak Anahtarı': 'Bunker Key',
  'Çıkış Geçidi Kilitli': 'Exit Gate Locked',
  'Oyun Kaydedildi': 'Game Saved',
  'Kayıt Yüklendi': 'Save Loaded',
  'Hastane Saati': 'Hospital Clock',
  'Kilitli / Erişim Kartı Gerekli': 'Locked / Access Card Required',
  'Asansör · Ödüllü Reklam': 'Elevator · Rewarded Ad',
  'Bodrum Erişimi Kapalı': 'Basement Access Closed',
  'Bakış Modu': 'Camera View',
  Dürbün: 'Zoom Lens',
  'PDA Tarama': 'PDA Scan',
  'Bodrum · 3 Milyar Yıl Sonra': 'Basement · +3 Billion Years',
  'Kat 11': 'Floor 11',
  Dolap: 'Locker',
  'Sigorta Panosu': 'Breaker Panel',
  'Kayıp Arşiv Notu': 'Lost Archive Note',

  // Common dialogues
  'Kilit açıldı.': 'Lock opened.',
  'Çift kapı açılıyor. İçeri girip kat numaralarına basabilirsin.':
    'Double doors are opening. Step inside to press the floor buttons.',
  'Acil hat borusu zaten bağlı. Oda 106 kilidi açıldı.':
    'Emergency line is already connected. Room 106 is unlocked.',
  'Hat basınçlandı! Oda 106 kapısı açıldı, Kat 2 kartını oradan al.':
    'Line pressurized! Room 106 unlocked—grab the Floor 2 keycard inside.',
  'Kurşun arşiv kapısı (Oda 207) zaten açık.':
    'Lead archive door (Room 207) is already open.',
  'Yoğun bakım izolasyon kapısı (Oda 308) zaten açık.':
    'ICU isolation door (Room 308) is already open.',
  'Çarklar kilitlendi! Oda 308 (İzolasyon) açıldı.':
    'Gears locked! Room 308 (Isolation) unlocked.',
  'Steril kasa (Oda 407) zaten açık.': 'Sterile vault (Room 407) is already open.',
  'Demir sürgü açıldı! Oda 407’de Kat 5 Psikiyatri kartı seni bekliyor.':
    'Iron bolt released! Floor 5 Psychiatry card awaits inside Room 407.',
  'Oda 503 gözlem odası zaten açık.': 'Observation Room 503 is already open.',
  'Zaman kilidi kırıldı! Oda 503 açıldı (içinde gizli geçit ve Kat 6 kartı var).':
    'Time lock broken! Room 503 opened (contains secret passage and Floor 6 card).',
  'Kazan basıncı zaten dengelendi. Oda 607 açık.':
    'Boiler pressure is already balanced. Room 607 is open.',
  'Kazan basıncı dengelendi! Oda 607 kilidi açıldı.':
    'Boiler pressure balanced! Room 607 unlocked.',
  'Devre kilidi çözüldü. Oda 708 zaten açık.':
    'Circuit lock solved. Room 708 is already open.',
  'Tüm devreler aydınlandı! Oda 708 açıldı.':
    'All circuits lit! Room 708 unlocked.',
  'Ok sürgüsü zaten çözüldü. Oda 807 açık.':
    'Arrow slide already solved. Room 807 is open.',
  '9’lu ok sürgüsü kilitlendi! Oda 807’den Kat 9 Başhekimlik kartını al.':
    '9-arrow slide locked! Grab Floor 9 Chief Office card from Room 807.',
  'Oda 906 zaten açık. Kat 10 Laboratuvar kartını alabilirsin.':
    'Room 906 is already open. Grab the Floor 10 Bio-Lab card inside.',
  'Mekanik bulmaca çözüldü! Duvarın arkasından paslı kapı kaydı ve gizli oda açıldı.':
    'Mechanical lock solved! A rusted panel slid open behind the wall, revealing a secret chamber.',
  '6 haneli şifre doğrulandı! İçeri girip gerçeği öğrenebilirsin.':
    '6-digit cipher verified! Step inside to uncover the truth.',
  'Mühür kırıldı! İçeri girip gerçeği öğrenebilirsin.':
    'Seal broken! Step inside to uncover the truth.',
  'Oda 1101 boru ağı mührü zaten çözüldü.': 'Room 1101 pipe seal is already solved.',
  'Mühür I/II kırıldı! Oda 5139 üzerindeki 1. ışık yeşile döndü.':
    'Seal I/II broken! The first indicator above Room 5139 turned green.',
  'Oda 1102 çark mührü zaten çözüldü.': 'Room 1102 gear seal is already solved.',
  'Mühür II/II kırıldı! Artık şifre kâğıtlarıyla Oda 5139’u açabilirsin!':
    'Seal II/II broken! You can now unlock Room 5139 using the cipher papers!',
  'Lazer mührü kırıldı! İçeride 01:53 Zaman Yankısı laboratuvarı seni bekliyor.':
    'Laser seal broken! The 01:53 Time Echo laboratory awaits inside.',
  'Mekanik kriyo kelepçesi zaten serbest bırakıldı.':
    'Mechanical cryo clamp is already released.',
  'Mekanik kilit serbest kaldı ve fener pilin +40% şarj edildi!':
    'Mechanical lock released and flashlight battery +40% charged!',
  'Zaman Yankısı Kristali (01:53) zaten alındı. Gökyüzündeki şifreli sinyal bir sonraki güncellemeyi bekliyor…':
    'Time Echo Crystal (01:53) already collected. The skyward encrypted signal awaits the next chapter…',
  '01:53 Zaman Yankısı Kristali alındı! Kayıtta tek bir cümle yankılanıyor: "5132 ve 5139 frekansları Dünya ötesinde birleşecek… Bir sonraki güncelleme yakında!"':
    '01:53 Time Echo Crystal acquired! A single voice echoes in the recording: "Frequencies 5132 and 5139 will merge beyond Earth… Next update coming soon!"',
  'Usta sürgü çözüldü! Oda 1102’nin arkasındaki çelik panel kaydı, son anahtar içeride.':
    'Master bolt solved! The steel panel behind Room 1102 slid open—the final key is inside.',
  'Kasa kapısı kayarak açıldı! 10. Anahtar içeride.':
    'Vault door slid open! Key #10 is inside.',
  'Bu kasa Oda 1003’teki 5139 Sentez Konsoluna bağlı! Önce 3 numuneyi toplayıp sentez bulmacasını çöz.':
    'This vault is linked to the 5139 Synthesis Console in Room 1003! Collect the 3 samples and finish synthesis first.',
  '5139 Biyo-Serumu zaten sentezlendi! Oda 1004 kasasından Anahtar 10’u ve masadan Kat 11 kartını al.':
    '5139 Bio-Serum already synthesized! Grab Key 10 from Room 1004 vault and Floor 11 card from the bench.',
  'Biyo-serum hazır! Oda 1003 tezgâhında Kat 11 Asansör Kartı belirdi ve Oda 1004 Biyogüvenlik kasası açıldı!':
    'Bio-serum ready! Floor 11 Elevator Card appeared on Room 1003 bench and Room 1004 Bio-Safety vault opened!',
  'Kat 11 · 5139 Özel Karantina Kartı alındı! Artık asansörle 11. kata çıkabilirsin.':
    'Floor 11 · 5139 Quarantine Card collected! You can now take the elevator to Floor 11.',
  'Gerçek hafızan geri döndü! Şimdi arkadaki kapıdan Kat 11’e dön ve teras kapısından kaç!':
    'Your true memory has returned! Return to Floor 11 through the back door and escape via the rooftop!',
  '5139’dan çıktın! 11 anahtarla batıdaki Teras Tahliye Kapısından kaçabilirsin.':
    'You exited Room 5139! Escape through the West Rooftop Evacuation Door with all 11 keys.',
  'Dolaba saklandın. Nöbetçi geçene kadar bekle. Çıkmak için E’ye bas.':
    'You hid inside the locker. Wait until the Watchman passes. Press E to exit.',
  'Birleşmiş zaman geçidinden yeraltı bodrumuna geri döndün.':
    'You returned to the underground bunker through the merged time portal.',
  'Demir sürgü çözüldü! Izgara arkasındaki Bodrum Sığınak Anahtarını al.':
    'Iron bolt solved! Take the Basement Bunker Key behind the vent.',
  'Bodrum çıkış kasasının fiziksel anahtarını aldın!':
    'You obtained the physical key for the basement exit vault!',
  'İlerlemen tarayıcıya güvenle kaydedildi. Çıkıp tekrar girdiğinde kaldığın yerden devam edebilirsin.':
    'Your progress is safely saved in the browser. You can resume anytime you return.',
  'Kayıtlı oyununa kaldığın noktadan devam ediyorsun.':
    'Resuming your saved game right where you left off.',
  'Önce Oda 5139’un derinliğine inmelisin.':
    'You must first descend into the depths of Room 5139.',
  'Geniş Açı Kamera açıldı.': 'Wide-angle camera enabled.',
  'Normal 1. Şahıs Kamera açıldı.': 'Standard first-person camera enabled.',
  'Uzak görüş yakınlaştırıldı.': 'Zoomed view enabled.',
  'Normal görüşe dönüldü.': 'Returned to normal view.',
  'Bu katta aktif bir ipucu veya anahtar kalmadı; asansörle devam edebilirsin.':
    'No active clues or keys remain on this floor; proceed via the elevator.',
  'Ziyaret saati bitti! İstersen bir odaya geçip dolapta bekle.':
    'Visiting hours are over! Step into a room and hide in a locker if needed.',
  'Bu saatte koridorda kalamazsın. Seni asansör holüne geri geçirdim.':
    'You cannot remain in the corridor at this hour. I escorted you back to the elevator hall.',
  'Ödülü almak için reklamı kapatmadan tamamlamalısın.':
    'Watch the full ad without closing to earn the reward.',

  // Confrontation & Endings
  'Cesaretin boşuna... Bu sırrı taşıyacak çağda değilsin. 3 milyar yıl sonraki bodrum uykusuna hazır ol!':
    'Your courage is in vain... You do not belong to an age ready to bear this secret. Prepare for the 3-billion-year bunker slumber!',
  'Yalvarman hiçbir şeyi değiştirmeyecek. Gerçek ancak 3 milyar yıl sonra uyandığında yerini bulacak...':
    'Begging changes nothing. The truth will only find its place when you awaken 3 billion years from now...',
  'BİRLEŞİK EVREN · 3 MİLYAR YIL SONRA KURTULUŞ': 'MERGED UNIVERSE · SALVATION 3 BILLION YEARS LATER',
  'BİRLEŞİK BOYUT · ZAMAN KAÇIŞI': 'MERGED DIMENSION · TIME ESCAPE',
  'GERÇEK KURTULUŞ · 5139 ANTİDOT SONU': 'TRUE SALVATION · 5139 ANTIDOTE ENDING',
  '11 KATTAN KAÇIŞ': 'ESCAPE FROM 11 FLOORS',

  // Emergency battery ads
  'Acil Jeneratör (1/3)': 'Emergency Generator (1/3)',
  '1. Reklam ile el feneri pili +35% şarj edildi!': 'Ad #1 charged your flashlight battery +35%!',
  'Acil Jeneratör (2/3)': 'Emergency Generator (2/3)',
  '2. Reklam ile el feneri pili ek +35% şarj edildi!': 'Ad #2 charged your flashlight battery an extra +35%!',
  'Acil Jeneratör (3/3)': 'Emergency Generator (3/3)',
  '3. Reklam ile el feneri pili %100 tamamen dolduruldu!': 'Ad #3 fully charged your flashlight battery to 100%!',

  // NPCs & Patients
  'İleride koridorun ortasında duran biri var... Yaklaşıp onunla yüzleş!':
    'Someone is standing ahead in the middle of the corridor... Approach and confront him!',
  'Sargım yapıldı, kendimi çok daha iyi hissediyorum. Eczaneden getirdiğin ilaç işe yaradı!':
    'My bandages are wrapped—I feel much better. The medicine from the pharmacy worked!',
  'Pansumanım yapıldı, ağrım azaldı. Teşekkür ederim...':
    'I’ve been bandaged and the pain eased. Thank you...',
  'Eczane setiyle yarasını sardın ve ağrı kesici verdin! Hasta rahatladı (Fener pili +20%).':
    'You bandaged their wounds with the pharmacy kit and gave painkillers! The patient feels relieved (Battery +20%).',
  'İnleyerek: "Çok ağrım var... Zemin kattaki Eczane (Oda 102) bankosundan ilk yardım seti getirebilir misin?"':
    'Groaning: "I’m in so much pain... Could you bring a first-aid kit from the Ground Floor Pharmacy (Room 102) counter?"',
  'Çok teşekkürler! Eczaneden getirdiğin ağrı kesici ve pansuman hemen rahatlattı. (Fener pili +25%)':
    'Thank you so much! The painkillers and bandage from the pharmacy brought instant relief. (Battery +25%)',
  'Yaralı Hasta Ali · Pansuman Yapıldı': 'Injured Patient Ali · Bandaged',
  'Eczane ilk yardım setiyle yaralarını sardın! Ali: "Teşekkürler, içeride Oda 102 Eczane dışındaki tüm acil hastalar seni bekliyor." (Pil +20%)':
    'You tended Ali’s wounds! Ali: "Thanks—all the other injured patients inside outside Room 102 Pharmacy are waiting for you." (Battery +20%)',
  'Kazadan yeni getirildim, kolum ve başım yaralı... İçeri girip hemen soldaki Oda 102 Eczane’den İlk Yardım Seti getirebilir misin?':
    'Just brought in from a crash, my arm and head are hurt... Can you grab a First-Aid Kit from Room 102 Pharmacy just inside to the left?',

  // Basement dialogue
  'Bölme B Açıldı (1/15)': 'Sector B Opened (1/15)',
  'Bodrum Mührü #1 Kırıldı (2/15)': 'Basement Seal #1 Broken (2/15)',
  'İlk eşmerkezli halka mührü kilitlendi! Şimdi karşıdaki Bölme B’ye geçebilirsin.':
    'First concentric ring seal locked! You can now cross into Sector B opposite.',
  'Bölme C Açıldı (3/15)': 'Sector C Opened (3/15)',
  '11’li ok sürgüsü çözüldü! Bölme C çelik kapısı açıldı.':
    '11-arrow slide solved! Sector C steel door opened.',
  'Bodrum Mührü #2 Kırıldı (4/15)': 'Basement Seal #2 Broken (4/15)',
  'Terazi tam dengelendi! İkinci bodrum mührü devrede.':
    'Scale perfectly balanced! Second basement seal activated.',
  'Bölme D Açıldı (5/15)': 'Sector D Opened (5/15)',
  'Lazer ağı kilitlendi! Bölme D kapısı açıldı. Arka duvardaki gizli ızgarayı da açmayı unutma!':
    'Laser grid locked! Sector D opened. Don’t forget the hidden vent on the back wall!',
  'Bölme E Açıldı (7/15)': 'Sector E Opened (7/15)',
  'Güç matrisi yeşile geçti! Doğu yönündeki Bölme E açıldı.':
    'Power matrix turned green! Sector E to the east opened.',
  'Bodrum Mührü #3 Kırıldı (8/15)': 'Basement Seal #3 Broken (8/15)',
  'Tüm devre hücreleri enerjilendi! Üçüncü sığınak mührü açıldı.':
    'All circuit cells energized! Third bunker seal broken.',
  'Bölme F Açıldı (9/15)': 'Sector F Opened (9/15)',
  '7x7 yüksek basınç boru hattı kilitlendi! Karşıdaki Bölme F açıldı.':
    '7x7 high-pressure pipe grid locked! Sector F opposite opened.',
  'Bölme G Açıldı (10/15)': 'Sector G Opened (10/15)',
  'Altılı çark mekanizması Elmas konumunda kilitlendi! Bölme G açıldı.':
    '6-gear mechanism locked on Diamond! Sector G opened.',
  'Bölme H Açıldı (11/15)': 'Sector H Opened (11/15)',
  'Dörtlü şifre halkaları hizalandı! Bölme H açıldı.':
    'Quad cipher rings aligned! Sector H opened.',
  'Bodrum Mührü #4 Kırıldı (12/15)': 'Basement Seal #4 Broken (12/15)',
  'Üç sensör de enerjilendi ve fener pilin %100 doldu!':
    'All three sensors energized and your flashlight battery is 100%!',
  'Bölme I Açıldı (13/15)': 'Sector I Opened (13/15)',
  'İki kefeli terazi kusursuz dengelendi! Bölme I açıldı.':
    'Two-pan scale perfectly balanced! Sector I opened.',
  'Son Oda Bölme J Açıldı! (14/15)': 'Final Room Sector J Opened! (14/15)',
  '25 şalterin tamamı kilitlendi! Son bulmaca için Bölme J’ye geç.':
    'All 25 switches locked! Proceed to Sector J for the final puzzle.',

  // NPC ambient lines
  '112 Acil Servis önüne hoş geldin! Ambulanstan indirdiğimiz Ali dışarıdaki sedyede ilk yardım bekliyor.':
    'Welcome outside 112 ER! Ali from the ambulance is waiting for first aid on the stretcher outside.',
  'Otomatik cam kapıdan içeri girince hemen sağdaki Oda 102 Nöbetçi Eczane’den İlk Yardım Seti alabilirsin.':
    'Head through the glass doors and grab a First-Aid Kit from Room 102 Duty Pharmacy inside.',
  'İçerideki yaralı Kerim ve Zeynep’e pansuman yapıp Oda 103’teki Triyaj Boru Ağını çözersen üst katların yolu açılır!':
    'Tend to injured Kerim and Zeynep inside and solve the Triage Pipe Network in Room 103 to open upper floors!',
  'Hoş geldin! Serumunu kontrol edeyim... Ay, sen hasta değilsin. Hâlâ.':
    'Welcome! Let me check your IV... Oh, you aren’t a patient. Yet.',
  'Hastane karanlığa gömüldü. Üst katlara çıkmak için Oda 103’teki Triyaj Boru Ağını onar.':
    'The hospital fell into darkness. Repair the Triage Pipe Network in Room 103 to ascend.',
  'Benim nöbet odam Oda 101. Çıkma saatim 15:00 - 18:00 arası; o saatte masamdaki yedek pili alabilirsin.':
    'My office is Room 101. I step out between 15:00 - 18:00; grab the spare battery on my desk then.',
  'Batı girişi yanındaki Oda 102’de hem Nöbetçi Eczane hem de PDA #1 var.':
    'Room 102 near the west entrance has both the Duty Pharmacy and PDA #1.',
  'Benim odam Oda 105 (çıkma saatim 14:00 - 17:00). Vizitedeyken odamdaki triyaj dosyasına bakabilirsin.':
    'My office is Room 105 (rounds 14:00 - 17:00). Check the triage file on my desk while I’m out.',
  'Ben burada üç yıldır yatıyorum. Ya da üç gündür. Fark etmiyor.':
    'I’ve been lying here for three years. Or three days. Makes no difference.',
  'Serum standım hep benimle yürür. Yalnız değilim.':
    'My IV stand always walks beside me. I’m not alone.',
  'Doktor ve hemşirelerin kendi odaları var. Çıkma saatlerini Çanta’daki nöbet çizelgesinden takip edebilirsin.':
    'Doctors and nurses each have offices. Track their round hours in the Journal duty schedule.',
  'Nöbetçi Eczane’ye hoş geldin! Tezgâhtan İlk Yardım & Ağrı Kesici Seti alıp yaralı hastalara götürebilirsin.':
    'Welcome to Duty Pharmacy! Pick up a First-Aid & Painkiller Kit from the counter for the injured.',
  'Ambulansla yeni gelen yaralılar acil koridorda ve Oda 104’te bekliyor.':
    'Newly arrived patients wait in the ER hall and Room 104.',
  'Raflardaki stoklar azaldı ama acil çantalarını senin için yenileyebilirim.':
    'Shelf stocks are low, but I can always restock emergency kits for you.',
  'Kazadan sonra acile getirildim, sağ kolum askıda... Eczane’den ağrı kesicim gelecekmiş.':
    'Brought into ER after the crash, right arm in a sling... Painkillers from Pharmacy should arrive soon.',
  'Eczane hemen şurada Oda 102’de! İçeri girip bankodan ilk yardım seti alabilirsin.':
    'Pharmacy is right over there in Room 102! Step inside and grab a first-aid kit from the desk.',
  'Başımdaki dikiş çok sızlıyor... Doktorlar gece bekçisi yüzünden üst katlara çıktı.':
    'My stitches ache terribly... The doctors went upstairs because of the Night Watchman.',
  'Oda 104’te de yatan yaralı bir hasta var, arada kontrol etmek istersen kapısı açık.':
    'There is another injured patient resting in Room 104—its door is open if you want to check.',
  'Röntgen odalarındaki ışıklı filmlere dikkatli bak: kaburga, implant, kafatası ve omurga numaraları şifreyi verir.':
    'Inspect the lit films in X-ray rooms carefully: rib, implant, skull, and spine numbers form the code.',
  'Oda 202 benim odam. 21:00 - 23:00 arası koridora çıktığımda masamdaki notu alabilirsin.':
    'Room 202 is my office. When I step out around 16:00 - 19:00, check the note on my desk.',
  'Gece Bekçisi koridorda dolaşırken istersen odadaki dolaplara saklanabilirsin.':
    'When the Night Watchman patrols the corridor, you can hide inside room lockers.',
  'Asansör kartları kilitli odalarda, anahtarlar ise gizli kapıların arkasında.':
    'Elevator cards sit in locked rooms, and keys hide behind secret panels.',
  'Odam (Oda 204) 17:00 - 20:00 arasında boş kalır; yedek kartlığı ve pili orada bıraktım.':
    'My office (Room 204) is empty between 17:00 - 20:00; I left the spare badge and battery there.',
  'Bileğim kırıldı, başımı çarptım... Röntgen sıramı bekliyorum ama kat bomboş.':
    'Broke my wrist, hit my head... Waiting for X-ray but the floor is empty.',
  'Oda 201 ve 203’teki ışıklı röntgen filmlerinde 4 gizli teşhis rakamı parlıyordu.':
    'Four hidden diagnosis digits glowed on the lit X-ray films in Rooms 201 and 203.',
  'Yoğun bakım vanaları kilitlendi. Oda 304’teki çark kilidini Elmas hizasına getirirsen İzolasyon açılır.':
    'ICU valves locked up. Align the gear lock in Room 304 to Diamond to unlock Isolation.',
  'Oda 301 benim odam (çıkma saatim 18:00 - 21:00). O saatlerde girip kalibrasyon defterimi inceleyebilirsin.':
    'Room 301 is my office (out 18:00 - 21:00). Slip inside then to inspect my calibration log.',
  'Oda 308’in içindeki oksijen valfi panelini çevirmeyi unutma!':
    'Don’t forget to solve the oxygen valve panel inside Room 308!',
  'Yoğun bakımdan yeni çıktım, nefes almak zorlaştı. Oda 303 ve 305’teki hastalar da uyuyor.':
    'Just came out of ICU, breathing feels tight. Patients in Rooms 303 and 305 are asleep too.',
  'Ameliyathanede steril hat kesildi. Oda 405’teki boru ağını bağlamadan Kat 5’e çıkamazsın.':
    'The sterile line was cut in Surgery. Solve the bolt lock in Room 405 before reaching Floor 5.',
  'Oda 402 benim cerrahi odam; 19:00 - 22:00 arası vizitedeyken steril batarya kitini oradan alabilirsin.':
    'Room 402 is my surgical office; grab the sterile battery kit during rounds between 19:00 - 22:00.',
  'Oda 406’da yerdeki sürüklenme izlerine dikkat et; duvarın arkasında gizli bir numune arşivi var.':
    'Watch the drag marks on the floor in Room 406; a hidden specimen archive lies behind the wall.',
  'Ameliyattan yeni çıktım, bacağım alçıda... Odalarda yatan diğer hastalar hâlâ narkoz etkisinde.':
    'Just out of surgery, leg in a cast... Other patients in the rooms are still under anesthesia.',
  'Ben burada 12 yıldır çalışıyorum. Eskiden 5139 bu kattaydı ama artık 11. katın sonuna taşındı.':
    'I’ve worked here 12 years. 5139 used to be on this floor, now moved to the far end of Floor 11.',
  'Oda 501’deki duvar resmine bak: saat 02:00’de zaman geriye aktığı için sembolleri tersten çevir.':
    'Check the mural in Room 501: at 02:00 AM time flows backwards, so enter the symbols in reverse.',
  'Odam Oda 502’de (çıkış: 20:00 - 23:00). Masamda 5139 Şifre Kâğıdı IV var!':
    'My office is Room 502 (out 20:00 - 23:00). Cipher Paper IV for 5139 is on my desk!',
  'Biyokimya laboratuvarında tüm örnekler karıştırıldı. Oda 603’teki serum dengesini kurmadan ilerleyemezsin.':
    'All samples were scrambled in Biochemistry Lab. Balance the boilers in Room 603 to advance.',
  'Odam Oda 604 (çıkış: 21:00 - 00:00). Masamdaki 5139 Antidot Raporu kâğıdını mutlaka oku.':
    'My office is Room 604 (out 21:00 - 00:00). Be sure to read the 5139 Antidote Report on my desk.',
  'Enfeksiyon katında devre kilidi karardı. Oda 705’teki kıvılcımı kaydırıp tüm devre hücrelerini aydınlatman gerek.':
    'The circuit lock went dark on the Infection floor. Slide the spark in Room 705 to light all cells.',
  'Odam Oda 702’de (çıkış: 22:00 - 01:00). Masamda 5139 Şifre Kâğıdı V bulunuyor.':
    'My office is Room 702 (out 22:00 - 01:00). Cipher Paper V for 5139 is on my desk.',
  'Başhekimlik katındasın. Üstündeki Kat 10, 5139 Biyo-Araştırma Laboratuvarıdır; Oda 5139 ve 5132 ise 11. katın sonunda mühürlü.':
    'You’re on the Executive floor. Floor 10 above is the 5139 Bio-Lab; Rooms 5139 & 5132 are sealed at the end of Floor 11.',
  'Odam Oda 904 (çıkış: 23:00 - 02:00). Masamda 5139’un 6. ve son şifre kâğıdını bıraktım!':
    'My office is Room 904 (out 23:00 - 02:00). I left the 6th and final cipher paper for 5139 on my desk!',
  'Kat 10 kartı Oda 906’da kilitli. Duvarlardaki 4 altın arşiv panosunu soldan sağa okuyup Oda 905’e gir.':
    'Floor 10 card is locked in Room 906. Read the 4 gold archive plaques left to right and enter the code.',
  '5139 Biyo-Araştırma Laboratuvarına hoş geldin! Oda 5139’un bulunduğu 11. kata giden kart burada sentezleniyor.':
    'Welcome to the 5139 Bio-Research Lab! The access card to Floor 11 (Room 5139) is synthesized here.',
  'Önce Oda 1001, Oda 1002 ve Oda 1005’teki 3 parlak laboratuvar numunesini topla.':
    'First gather the 3 glowing lab samples in Rooms 1001, 1002, and 1005.',
  'Ardından Oda 1003’teki Sentez Konsolunda valfleri [3 · 2 · 4 · 1] hedeflerine getir; Oda 1004 kasasındaki 10. anahtar da açılacak!':
    'Then set the Synthesis Console valves in Room 1003 to [3 · 2 · 4 · 1]; Key 10 in Room 1004 will unlock too!',
};

function translateRelDirEn(dir: string): string {
  switch (dir) {
    case 'tam önünde':
      return 'directly ahead';
    case 'ön sağında':
      return 'front-right';
    case 'sağında':
      return 'to your right';
    case 'arka sağında':
      return 'back-right';
    case 'arkanda':
      return 'behind you';
    case 'arka solunda':
      return 'back-left';
    case 'solunda':
      return 'to your left';
    case 'ön solunda':
      return 'front-left';
    default:
      return dir;
  }
}

export function translateHospitalText(text: string, lang: AppLang = getAppLang()): string {
  if (lang !== 'en' || !text) return text;
  const trimmed = text.trim();
  if (EXACT_TR_EN[trimmed]) return EXACT_TR_EN[trimmed];
  if (STAFF_NAME_EN[trimmed]) return STAFF_NAME_EN[trimmed];

  let m: RegExpMatchArray | null;

  // Dynamic floor loading: Kat X–Y modelleri ve ışıkları yükleniyor...
  if ((m = trimmed.match(/^Kat (\d+)–(\d+) modelleri ve ışıkları yükleniyor\.\.\.$/))) {
    return `Loading Floor ${m[1]}–${m[2]} models and lights...`;
  }

  // Save location label: Kat X · Y
  if ((m = trimmed.match(/^Kat (\d+) · (.+)$/))) {
    const f = Number(m[1]) as FloorId;
    const fMeta = FLOOR_META_EN[f];
    if (fMeta && fMeta.name.includes('·')) {
      return `Floor ${m[1]} · ${fMeta.name.split('·')[1].trim()}`;
    }
    return `Floor ${m[1]} · ${m[2]}`;
  }

  // PDA distance scan
  if ((m = trimmed.match(/^(.+?) — ([^,]+), yaklaşık (\d+) metre uzaklıkta\.$/))) {
    const item = translateHospitalText(m[1], 'en');
    const dir = translateRelDirEn(m[2].trim());
    return `${item} — ${dir}, about ${m[3]} meters away.`;
  }

  // Floor intro message: Kat X · Name — Zorluk: Y. Dikkatli ol.
  if ((m = trimmed.match(/^(Kat \d+ · .+?) — Zorluk: (.+?)\. Dikkatli ol\.$/))) {
    return `${translateHospitalText(m[1], 'en')} — Care required.`;
  }

  // Breaker tripped announcement
  if ((m = trimmed.match(/^KAT (\d+) · JENERATÖR SİGORTASI ATTI$/))) {
    return `FLOOR ${m[1]} · GENERATOR BREAKER TRIPPED`;
  }
  if (
    (m = trimmed.match(
      /^Aşırı gece yükü nedeniyle Kat (\d+) koridor ışıkları kesildi! Feneri \(F\) açıp asansör holü yanındaki sigorta panosunu kaldırabilirsin\.$/
    ))
  ) {
    return `Due to night overload, Floor ${m[1]} corridor lights failed! Turn on your Flashlight (F) and reset the breaker panel near the elevator hall.`;
  }
  if ((m = trimmed.match(/^Kat (\d+) jeneratör sigortası kaldırıldı! Koridor aydınlatması geri geldi\.$/))) {
    return `Floor ${m[1]} generator breaker reset! Corridor lighting restored.`;
  }
  if ((m = trimmed.match(/^E: Kat (\d+) Jeneratör Sigortasını Kaldır$/))) {
    return `E: Reset Floor ${m[1]} Generator Breaker`;
  }

  // Hospital time update
  if ((m = trimmed.match(/^Saat (\d{2}:\d{2}) \((.+?)\) oldu\. Gün ışığı ve nöbetçilerin çıkma durumları güncellendi\.$/))) {
    return `Time is now ${m[1]} (${translateHospitalText(m[2], 'en')}). Daylight and staff rounds updated.`;
  }

  // Elevator messages
  if ((m = trimmed.match(/^Zaten Kat (\d+) seviyesindesin\.$/))) {
    return `You are already on Floor ${m[1]}.`;
  }
  if ((m = trimmed.match(/^Kat (\d+) erişimi kilitli! Önce bulmacaları çözüp Kat \d+ asansör erişim kartını al\.$/))) {
    return `Floor ${m[1]} is locked! Solve the puzzles first to obtain the Floor ${m[1]} elevator card.`;
  }
  if ((m = trimmed.match(/^Kat (\d+) için video reklam yüklenemedi; asansör devam ediyor\.$/))) {
    return `Video ad unavailable for Floor ${m[1]}; elevator is moving anyway.`;
  }
  if ((m = trimmed.match(/^Kat (\d+) ilk çıkışı için reklamı tamamlamalısın\.$/))) {
    return `Complete the ad to ascend to Floor ${m[1]} for the first time.`;
  }
  if ((m = trimmed.match(/^E: Kat (\d+) Asansör Kartını Al$/))) {
    return `E: Take Floor ${m[1]} Elevator Card`;
  }
  if ((m = trimmed.match(/^Kat (\d+).*Kartı — Artık asansörle Kat (\d+)’e çıkabilirsin!$/)) ||
      (m = trimmed.match(/^(.+?) — Artık asansörle Kat (\d+)’[ea] çıkabilirsin!$/))) {
    return `Floor ${m[2]} Access Card — You can now ride the elevator to Floor ${m[2]}!`;
  }

  // Key pickup
  if ((m = trimmed.match(/^(.+?) envanterine eklendi \((\d+)\/(\d+)\)\. Kaçış için bu anahtar şart!$/))) {
    const KEY_NAME_TR_EN: Record<string, string> = {
      'Triyaj Anahtarı': 'Triage Key',
      'Kurşun Arşiv Anahtarı': 'Lead Archive Key',
      'İzolasyon Valf Anahtarı': 'Isolation Valve Key',
      'Cerrahi Mühür Anahtarı': 'Surgical Seal Key',
      'Psikiyatri Arşiv Anahtarı': 'Psychiatry Archive Key',
      'Biyokimya Kasa Anahtarı': 'Biochemistry Vault Key',
      'Karantina Valf Anahtarı': 'Quarantine Valve Key',
      'Nöroloji Sinaps Anahtarı': 'Neurology Synapse Key',
      'Başhekimlik Anahtarı': 'Chief Physician Key',
      '5139 Laboratuvar Kasa Anahtarı': '5139 Lab Vault Key',
      '5139 Çatı Tahliye Anahtarı': '5139 Rooftop Escape Key',
    };
    const keyEn = KEY_NAME_TR_EN[m[1]] || m[1].replace('Anahtarı', 'Key');
    return `${keyEn} added to inventory (${m[2]}/${m[3]}). Required to escape!`;
  }

  // Staff door prompts & replies
  if ((m = trimmed.match(/^E: (.+?) Odası Kapısını Çal$/))) {
    const nm = STAFF_NAME_EN[m[1]] || m[1];
    return `E: Knock on ${nm}’s Office Door`;
  }
  if ((m = trimmed.match(/^(.+?) · Oda (\d+)$/))) {
    const nm = STAFF_NAME_EN[m[1]] || m[1];
    return `${nm} · Room ${m[2]}`;
  }
  if ((m = trimmed.match(/^Şu an Oda (\d+)’de evrak inceliyorum\. Çıkma saatim (.+?) arası; o zaman odaya girebilirsin\.$/))) {
    return `I’m reviewing records in Room ${m[1]} right now. My round hours are ${m[2]}; come back when the room is empty.`;
  }
  if ((m = trimmed.match(/^E: 5139 Kâğıdını Tekrar Oku \((.+?)\)$/))) {
    return `E: Re-read 5139 Paper (${translateHospitalText(m[1], 'en')})`;
  }

  // Injured patient prompts
  if ((m = trimmed.match(/^E: Oda (\d+) Yaralı Hastayı Kontrol Et \(Pansumanlı\)$/))) {
    return `E: Check on Bandaged Patient in Room ${m[1]}`;
  }
  if ((m = trimmed.match(/^E: Oda (\d+) Yaralı Hastaya Eczane Pansumanı Yap$/))) {
    return `E: Treat Injured Patient in Room ${m[1]}`;
  }
  if ((m = trimmed.match(/^E: Oda (\d+) Yatan Yaralı Hastaya Bak$/))) {
    return `E: Check on Injured Patient in Room ${m[1]}`;
  }
  if ((m = trimmed.match(/^Oda (\d+) · Yaralı Hasta$/))) {
    return `Room ${m[1]} · Injured Patient`;
  }
  if ((m = trimmed.match(/^Oda (\d+) · Pansuman Yapıldı$/))) {
    return `Room ${m[1]} · Bandaged`;
  }
  if ((m = trimmed.match(/^E: (.+?)’ye Eczane İlacı & Pansuman Ver$/))) {
    const nm = STAFF_NAME_EN[m[1]] || m[1];
    return `E: Give Pharmacy Medicine & Bandage to ${nm}`;
  }
  if ((m = trimmed.match(/^E: (.+?) ile Konuş$/))) {
    const nm = STAFF_NAME_EN[m[1]] || m[1];
    return `E: Talk to ${nm}`;
  }
  if ((m = trimmed.match(/^(.+?) · Pansuman Yapıldı$/))) {
    const nm = STAFF_NAME_EN[m[1]] || m[1];
    return `${nm} · Bandaged`;
  }

  // Pharmacy kit count
  if (
    (m = trimmed.match(
      /^İlk Yardım & Ağrı Kesici Seti alındı \(Stok: (\d+)\) ve fener pili \+35% yenilendi! Yaralı hastalara götürüp pansuman yapabilirsin\.$/
    ))
  ) {
    return `First-Aid & Painkiller Kit collected (Stock: ${m[1]}) and battery +35% restored! Bring it to injured patients.`;
  }

  // Welcome greeting
  if ((m = trimmed.match(/^Hastane Girişi · (.+)$/))) {
    return `Hospital Entrance · ${m[1]}`;
  }
  if (
    (m = trimmed.match(
      /^Hoş geldin (.+?) \((.+?)\)\. Şifa Hastanesi’nin önündesin; otomatik cam kapıya doğru yürü ve içeri gir\.$/
    ))
  ) {
    return `Welcome, ${m[1]} (${m[2]}). You are outside Healing Hospital; walk through the automatic glass doors to enter.`;
  }

  // Floor 2 / 9 / 10 / 11 dynamic puzzle dialogues
  if ((m = trimmed.match(/^Kod doğru \((\d+)\)! Oda 207 açıldı\.$/))) {
    return `Code verified (${m[1]})! Room 207 unlocked.`;
  }
  if ((m = trimmed.match(/^Kat 9 arşiv kilidi \((\d+)\) açıldı! Oda 906’dan Kat 10 · 5139 Biyo-Laboratuvar kartını al\.$/))) {
    return `Floor 9 archive lock (${m[1]}) opened! Pick up Floor 10 · 5139 Bio-Lab card in Room 906.`;
  }
  if ((m = trimmed.match(/^Kat 10 Lab: Oda 1001, 1002 ve 1005’ten 3 numune topla \((\d+)\/3\)$/))) {
    return `Floor 10 Lab: Collect 3 samples from Rooms 1001, 1002 & 1005 (${m[1]}/3)`;
  }
  if ((m = trimmed.match(/^(.+?) alındı! Şimdi Oda 1003’teki 5139 Sentez Konsoluna gidip sentez bulmacasını çöz\.$/))) {
    const sampleEn = m[1]
      .replace('Kriyo Enzim Tüpü', 'Cryo Enzyme Vial')
      .replace('Mutasyon Katalizörü', 'Mutation Catalyst')
      .replace('5139 Kan Plazması', '5139 Blood Plasma');
    return `${sampleEn} collected! Head to the 5139 Synthesis Console in Room 1003.`;
  }
  if ((m = trimmed.match(/^(.+?) çantaya eklendi \((\d+)\/3\)\. Kalan numuneleri laboratuvar odalarından topla\.$/))) {
    const sampleEn = m[1]
      .replace('Kriyo Enzim Tüpü', 'Cryo Enzyme Vial')
      .replace('Mutasyon Katalizörü', 'Mutation Catalyst')
      .replace('5139 Kan Plazması', '5139 Blood Plasma');
    return `${sampleEn} bagged (${m[2]}/3). Gather the remaining samples from the lab rooms.`;
  }
  if ((m = trimmed.match(/^Önce şu laboratuvar odalarından 3 numuneyi topla: (.+)\.$/))) {
    const list = m[1]
      .replace('Oda 1001 (Plazma)', 'Room 1001 (Plasma)')
      .replace('Oda 1002 (Kriyo Enzim)', 'Room 1002 (Cryo Enzyme)')
      .replace('Oda 1005 (Katalizör)', 'Room 1005 (Catalyst)');
    return `First collect the 3 samples from these lab rooms: ${list}.`;
  }
  if ((m = trimmed.match(/^Sentez İçin Eksik Numune \((\d+)\/3\)$/))) {
    return `Missing Samples for Synthesis (${m[1]}/3)`;
  }
  if ((m = trimmed.match(/^Oda 1101 \(Boru\) ve Oda 1102 \(Çark\) mühürlerini çöz \((\d+)\/2\) · Karşıda Oda 5132’yi de keşfet!$/))) {
    return `Break Room 1101 (Pipe) & Room 1102 (Gear) seals (${m[1]}/2) · Also explore Room 5132 opposite!`;
  }
  if ((m = trimmed.match(/^Tuş takımı elektrik almıyor! Önce Kat 11’deki şu odaların zorlu bulmacalarını çöz: (.+)\.$/))) {
    const list = m[1].replace(/Oda (\d+)/g, 'Room $1');
    return `The keypad has no power! First solve the seals in: ${list}.`;
  }
  if ((m = trimmed.match(/^Eksik anahtarları topla \((\d+)\/11\) — Asansörle alt katlara in$/))) {
    return `Collect missing keys (${m[1]}/11) — Take the elevator to lower floors`;
  }
  if ((m = trimmed.match(/^Kaçış için 11 anahtarın tamamı şart! Eksikler: (.+)$/))) {
    return `All 11 keys are required to escape! Missing: ${m[1].replace(/Anahtar/g, 'Key')}`;
  }
  if ((m = trimmed.match(/^Duvar ekranı aktif! 5132 Kara Kutu kodu: (\d+)\.$/))) {
    return `Wall monitor active! 5132 Black Box code: ${m[1]}.`;
  }
  if ((m = trimmed.match(/^Ekran canlandı! Kara Kutu şifresi: (\d+) \(Çantaya da kaydedildi\)\.$/))) {
    return `Monitor powered on! Black Box code: ${m[1]} (saved to Journal too).`;
  }
  if ((m = trimmed.match(/^Önce Oda 5132 içindeki şu sistemleri çözmelisin: (.+)\.$/))) {
    const list = m[1]
      .replace('Batı Güç Matrisi', 'West Power Matrix')
      .replace('Doğu Kriyo Halka Kalibrasyonu', 'East Cryo Ring Calibration');
    return `First solve these systems inside Room 5132: ${list}.`;
  }

  // Basement objectives & doors & clues
  if ((m = trimmed.match(/^Bodrum (\([^)]+\)): (.+)$/))) {
    const sub = m[2]
      .replace('Bölme A Kazan Dengelemesini (1/15) çöz', 'Solve Sector A Boiler Balance (1/15)')
      .replace('Bölme A Halka Mührünü (2/15) kır', 'Break Sector A Ring Seal (2/15)')
      .replace('Bölme B’den Zaman Çekirdeğini al', 'Take the Time Core from Sector B')
      .replace('Bölme B 11’li Ok Sürgüsünü (3/15) çöz', 'Solve Sector B 11-Arrow Slide (3/15)')
      .replace('Bölme B Terazi Mührünü (4/15) kır', 'Break Sector B Scale Seal (4/15)')
      .replace('Bölme C arka duvar gizli ızgarasını (6/15) çöz ve Sığınak Anahtarını al', 'Solve Sector C hidden vent (6/15) and take the Bunker Key')
      .replace('Bölme C Lazer & Prizma Ağı I’i (5/15) çöz', 'Solve Sector C Laser & Prism Grid I (5/15)')
      .replace('Bölme D 4x4 Güç Matrisini (7/15) çöz', 'Solve Sector D 4x4 Power Matrix (7/15)')
      .replace('Bölme D Kriyo Devre Mührünü (8/15) kır', 'Break Sector D Cryo Circuit Seal (8/15)')
      .replace('Bölme E 7x7 Boru Ağını (9/15) çöz', 'Solve Sector E 7x7 Pipe Grid (9/15)')
      .replace('Bölme F 6’lı Çark Kilidini (10/15) çöz', 'Solve Sector F 6-Gear Lock (10/15)')
      .replace('Bölme G 4’lü Şifre Halkasını (11/15) çöz', 'Solve Sector G 4-Ring Cipher (11/15)')
      .replace('Bölme G Lazer Ağı II Mührünü (12/15) kır', 'Break Sector G Laser Grid II Seal (12/15)')
      .replace('Bölme H 43 kg İki Kefeli Teraziyi (13/15) dengele', 'Balance Sector H 43 kg Two-Pan Scale (13/15)')
      .replace('Bölme I 5x5 Usta Güç Matrisini (14/15) çöz', 'Solve Sector I 5x5 Master Power Matrix (14/15)')
      .replace('Bölme J Büyük Sürgü Kilidini (15/15) çöz', 'Solve Sector J Grand Exit Bolt (15/15)');
    return `Basement ${m[1]}: ${sub}`;
  }
  if ((m = trimmed.match(/^15\/15 Tamam! Doğu ucundaki Çıkış Geçidine (\d+) gir ve dış dünyaya çık!$/))) {
    return `15/15 Complete! Enter ${m[1]} at the East Exit Gate to step into the Outer World!`;
  }
  if ((m = trimmed.match(/^Bölme ([A-J]) Kilitli$/))) {
    return `Sector ${m[1]} Locked`;
  }
  if ((m = trimmed.match(/^E: Bölme ([A-J]) Kapısını Dene$/))) {
    return `E: Try Sector ${m[1]} Door`;
  }
  if (trimmed.startsWith('Önce Bölme ')) {
    return trimmed
      .replace(/^Önce Bölme ([A-J]) içindeki /, 'First solve the ')
      .replace(/ ç?özmelisin\.$/, ' inside Sector ' + (trimmed.match(/^Önce Bölme ([A-J])/)?.[1] || '') + '.')
      .replace('14/9/5L Sığınak Kazan Dengelemesini (1/15)', '14/9/5L Boiler Balance (1/15)')
      .replace('11’li Pirinç Ok Sürgüsünü (3/15)', '11-Piece Brass Arrow Slide (3/15)')
      .replace('Lazer & Prizma Ağı I’i (5/15)', 'Laser & Prism Grid I (5/15)')
      .replace('4x4 Güç Şalteri Matrisini (7/15)', '4x4 Power Matrix (7/15)')
      .replace('7x7 Dev Basınç Boru Ağını (9/15)', '7x7 Pressure Pipe Grid (9/15)')
      .replace('6’lı Kenetli Çark Kilidini (10/15)', '6-Gear Coupled Lock (10/15)')
      .replace('4’lü Eşmerkezli Şifre Halkasını (11/15)', '4-Ring Concentric Cipher (11/15)')
      .replace('43 kg İki Kefeli Terazi Bulmacasını (13/15)', '43 kg Two-Pan Scale (13/15)')
      .replace('5x5 Usta Şalter Matrisini (14/15)', '5x5 Master Power Matrix (14/15)');
  }
  if ((m = trimmed.match(/^Kazan basıncı dengelendi! İlk parça \((\d+)\) doğrulandı ve Bölme B açıldı\. Bu odadaki Halka Mührünü de unutma!$/))) {
    return `Boiler pressure balanced! Part one (${m[1]}) verified and Sector B opened. Don’t forget the Ring Seal in this room!`;
  }
  if ((m = trimmed.match(/^“3\.000\.000\.000 yıl sonra bile şifrenin ilk iki hanesi değişmedi: (\d+)\. Doğu çıkışına ulaşmak için 10 bölmedeki 15 mekanik kilidi kır\.”$/))) {
    return `“Even after 3,000,000,000 years the first two digits remain unchanged: ${m[1]}. Break all 15 mechanical locks across 10 sectors to reach the east exit.”`;
  }
  if ((m = trimmed.match(/^Son şifre parçasını \((\d+)\) ve doğu çıkış geçidini açmak için kızıl sürgüyü \(◆\) çıkışa ulaştır\.$/))) {
    return `Slide the crimson bolt (◆) to the exit to reveal the final code segment (${m[1]}) and unlock the east gate.`;
  }
  if ((m = trimmed.match(/^15 bodrum kilidinin ardından Bölme A \((\d+)\), Bölme B \((\d+)\) ve Bölme J \((\d+)\) kodlarını sırayla gir\.$/))) {
    return `After all 15 locks, enter Sector A (${m[1]}), Sector B (${m[2]}), and Sector J (${m[3]}) digits in sequence.`;
  }
  if ((m = trimmed.match(/^İpucu: (\d+) · (\d+) · (\d+) parçalarını birleştir \(Çanta’dan da kontrol edebilirsin\)\.$/))) {
    return `Hint: Combine ${m[1]} · ${m[2]} · ${m[3]} (also shown in your Journal).`;
  }
  if ((m = trimmed.match(/^Eksik mühür\/parça var: (.+)\.$/))) {
    return `Missing seals/items: ${m[1]
      .replace(/Bölme ([A-J])/g, 'Sector $1')
      .replace('Zaman Çekirdeği', 'Time Core')
      .replace('Bodrum Sığınak Anahtarı (Bölme C Gizli Izgara 6/15)', 'Basement Bunker Key (Sector C Hidden Vent 6/15)')
      .replace('Halka Mührü', 'Ring Seal')
      .replace('Terazi Mührü', 'Scale Seal')
      .replace('Devre Mührü', 'Circuit Seal')
      .replace('Lazer Mührü', 'Laser Seal')
      .replace('Büyük Sürgü Kilidi', 'Grand Exit Bolt')}.`;
  }

  // Endings
  if (trimmed.includes('hem 11 katlı Şifa Hastanesi’nin 11 anahtarı')) {
    return trimmed
      .replace('hem 11 katlı Şifa Hastanesi’nin 11 anahtarı ve 5139 Antidotunu hem de 3 milyar yıl sonraki Bodrum’un Zaman Çekirdeğini birleştirerek zaman döngüsünü kırdın! Şimdi Küllerden dış dünyasında kendi hayatta kalma hikâyeni yazıyorsun.',
        'combined all 11 keys and the 5139 Antidote of Healing Hospital with the Time Core from the 3-billion-year-later Bunker, shattering the time loop! Now your story continues in the From the Ashes Outer World.')
      .replace(/Oda 5132’nin 01:53 Zaman Yankısı Kristalini de ele geçirdin — yörünge sinyali bir sonraki güncellemede seni bekliyor!/,
        'You also recovered Room 5132’s 01:53 Time Echo Crystal — the orbital signal awaits you in the next chapter!');
  }
  if (trimmed.includes('3 milyar yıl sonraki Bodrum’dan sağ çıkıp')) {
    return trimmed
      .replace('3 milyar yıl sonraki Bodrum’dan sağ çıkıp iki oyunu birleştirdin ve 11 anahtarla hastanenin teras kapısından kaçtın!',
        'survived the 3-billion-year-later Bunker, merged both worlds, and escaped through the hospital rooftop with all 11 keys!')
      .replace(/Oda 5132’nin 01:53 Zaman Yankısı Kristalini de ele geçirdin — yörünge sinyali bir sonraki güncellemede seni bekliyor!/,
        'You also recovered Room 5132’s 01:53 Time Echo Crystal — the orbital signal awaits you in the next chapter!');
  }
  if (trimmed.includes('Kat 10 Laboratuvarını ve Kat 11’deki mühürleri')) {
    return trimmed
      .replace('11 katlı Şifa Hastanesi’nin tüm gizli kapılarını açtın, 11 anahtarı topladın, Kat 10 Laboratuvarını ve Kat 11’deki mühürleri kırıp Oda 5139’daki Antidot Protokolünü ele geçirdin.',
        'opened every hidden door in the 11-floor Healing Hospital, gathered all 11 keys, cleared Floor 10 Lab and Floor 11 seals, and recovered the 5139 Antidote Protocol.')
      .replace(/Oda 5132’nin 01:53 Zaman Yankısı Kristalini de ele geçirdin — yörünge sinyali bir sonraki güncellemede seni bekliyor!/,
        'You also recovered Room 5132’s 01:53 Time Echo Crystal — the orbital signal awaits you in the next chapter!');
  }
  if (trimmed.includes('Oda 5139 ve Oda 5132’nin sırrı ise')) {
    return trimmed
      .replace('11 kat boyunca tüm gizli kapıları bulup 11 anahtarı toplayarak teras kapısından sağ çıktın! Oda 5139 ve Oda 5132’nin sırrı ise içeride keşfedilmeyi bekliyor...',
        'found every hidden passage across all 11 floors, collected all 11 keys, and escaped safely through the rooftop door! The secrets of Rooms 5139 and 5132 still await inside...')
      .replace(/Oda 5132’nin 01:53 Zaman Yankısı Kristalini de ele geçirdin — yörünge sinyali bir sonraki güncellemede seni bekliyor!/,
        'You also recovered Room 5132’s 01:53 Time Echo Crystal — the orbital signal awaits you in the next chapter!');
  }

  // Remaining generic Hospital word cleanup for anything dynamic
  return text
    .replace(/\bZaman Çekirdeği Alındı\b/g, 'Time Core Acquired')
    .replace(/\bBölme ([A-J])/g, 'Sector $1')
    .replace(/\bOda (\d+)/g, 'Room $1')
    .replace(/\bKat (\d+)/g, 'Floor $1')
    .replace(/\bAnahtar (\d+)/g, 'Key $1');
}

function translatePaperBodyEn(paper: Paper5139Def): string {
  const d = paper.cipherDigit ?? '?';
  switch (paper.id) {
    case 'paper_ayse':
      return `The Room 5139 files were moved to the top floor—Floor 11’s special quarantine wing. The Chief split the master cipher across 6 papers distributed solely to duty doctors and nurses. The cipher digit on this sheet: Digit #1 = ${d}.`;
    case 'paper_elif':
      return `Protocol 5139 was opened for an unidentified patient brought to ER at midnight. They carried only a pocket watch frozen at 02:00 AM. To unlock the Floor 11 room, you must first complete the Floor 10 5139 Laboratory task.`;
    case 'paper_kerem':
      return `No metal appeared in Patient 5139’s X-ray, yet the scanner screen kept repeating the same number. My assigned portion for the new Floor 11 lock is: Digit #2 = ${d}. Meanwhile, the left-to-right glowing X-ray code (4829) unlocks only this floor’s archive.`;
    case 'paper_deniz':
      return `Last night designation 5139 was transferred from Floor 5 up to Floor 11 above the Floor 10 Bio-Lab. Room 5139’s keypad receives no power until both seals in Room 1101 (Pipes) and Room 1102 (Brass Gears) are broken.`;
    case 'paper_mine':
      return `Even inside ICU, Patient 5139’s monitor reset every night at exactly 02:00 AM. The cipher fragment entrusted to my office is the zero point: Digit #3 = ${d}.`;
    case 'paper_aras':
      return `Even when clocks froze during surgery, the patient kept breathing. The second seal unlocking Floor 11’s Room 5139 (Room 1102) consists of coupled brass gears—turn all of them to the Diamond position.`;
    case 'paper_baran':
      return `5139 used to be on my ward, now it sits at the very top on Floor 11. The patient kept murmuring the same five letters. The fourth digit of the security code matches my former floor number: Digit #4 = ${d}.`;
    case 'paper_zeynep':
      return `The sole vial of the Antidote Protocol is stored inside Room 5139 on Floor 11, while the base serum formula is prepared in the Floor 10 5139 Bio-Lab. Once you break both Floor 11 seals and enter 5139, take the green vial at the end of the bed.`;
    case 'paper_hakan':
      return `Under quarantine protocol, airlocks between Floor 10 Lab and Floor 11 were shut. The fifth digit of Room 5139’s code is the odd digit between my ward and the Chief’s floor: Digit #5 = ${d}.`;
    case 'paper_selin':
      return `This is the final cipher sheet. The 6th and last digit of Room 5139 is: ${d}. Combining all six papers yields the full code ${paper.body.match(/\b\d{6}\b/)?.[0] || '730592'}. Synthesize the Floor 11 card in Floor 10 Bio-Lab, break the seals in Rooms 1101 & 1102, and enter this code!`;
    default:
      return translateHospitalText(paper.body, 'en');
  }
}

export function translateHospitalFloorMeta(meta: FloorMeta, lang: AppLang = getAppLang()): FloorMeta {
  if (lang !== 'en') return meta;
  const ov = FLOOR_META_EN[meta.id];
  if (!ov) return meta;
  return { ...meta, ...ov };
}

export function translateHospitalSnapshot(snap: GameSnapshot, lang: AppLang = getAppLang()): GameSnapshot {
  if (lang !== 'en') return snap;

  const keys: KeyDef[] = snap.keys.map((k) => {
    const tr = KEY_EN[k.id];
    return tr ? { ...k, name: tr.name, subtitle: tr.subtitle } : k;
  });

  const translatePaper = (p: Paper5139Def): Paper5139Def => {
    const meta = PAPER_STATIC_EN[p.id];
    return {
      ...p,
      title: meta?.title ?? translateHospitalText(p.title, 'en'),
      dateLabel: meta?.dateLabel ?? translateHospitalText(p.dateLabel, 'en'),
      author: meta?.author ?? (STAFF_NAME_EN[p.author] || p.author),
      body: translatePaperBodyEn(p),
    };
  };

  const papers5139 = snap.papers5139.map(translatePaper);
  const activePaper = snap.activePaper ? translatePaper(snap.activePaper) : null;

  const staffItems: StaffItemDef[] = snap.staffItems.map((it) => {
    const tr = STAFF_ITEM_EN[it.id];
    return {
      ...it,
      ownerName: STAFF_NAME_EN[it.ownerName] || it.ownerName,
      itemName: tr?.itemName ?? it.itemName,
      description: tr?.description ?? it.description,
    };
  });

  const staffSchedules: StaffScheduleItem[] = snap.staffSchedules.map((s) => ({
    ...s,
    staffName: STAFF_NAME_EN[s.staffName] || s.staffName,
    roleLabel: ROLE_EN[s.roleLabel] || s.roleLabel,
  }));

  const pdaHints = snap.pdaHints.map((h) => translateHospitalText(h, 'en'));

  const activePuzzle: ActivePuzzle | null = snap.activePuzzle
    ? {
        ...snap.activePuzzle,
        title: translateHospitalText(snap.activePuzzle.title, 'en'),
        description: translateHospitalText(snap.activePuzzle.description, 'en'),
        hint: snap.activePuzzle.hint ? translateHospitalText(snap.activePuzzle.hint, 'en') : undefined,
      }
    : null;

  const activeAnnouncement: HospitalAnnouncement | null = snap.activeAnnouncement
    ? {
        ...snap.activeAnnouncement,
        title: translateHospitalText(snap.activeAnnouncement.title, 'en'),
        text: translateHospitalText(snap.activeAnnouncement.text, 'en'),
      }
    : null;

  const basementClues = snap.basementClues.map((c) => ({
    ...c,
    label: c.label
      .replace('Bölme A (Kriyo Kazanı)', 'Sector A (Cryo Boiler)')
      .replace('Bölme B (Zaman Çekirdeği)', 'Sector B (Time Core)')
      .replace('Bölme J (Çıkış Sürgüsü)', 'Sector J (Exit Bolt)'),
  }));

  return {
    ...snap,
    floorMeta: translateHospitalFloorMeta(snap.floorMeta, 'en'),
    dayPhaseLabel: translateHospitalText(snap.dayPhaseLabel, 'en'),
    keys,
    pdaHints,
    papers5139,
    activePaper,
    staffItems,
    staffSchedules,
    currentObjective: translateHospitalText(snap.currentObjective, 'en'),
    promptText: translateHospitalText(snap.promptText, 'en'),
    dialogue: snap.dialogue
      ? {
          ...snap.dialogue,
          speaker: translateHospitalText(snap.dialogue.speaker, 'en'),
          text: translateHospitalText(snap.dialogue.text, 'en'),
        }
      : null,
    activeAnnouncement,
    activePuzzle,
    confrontationReply: translateHospitalText(snap.confrontationReply, 'en'),
    endingTitle: translateHospitalText(snap.endingTitle, 'en'),
    endingText: translateHospitalText(snap.endingText, 'en'),
    loadingMessage: translateHospitalText(snap.loadingMessage, 'en'),
    basementClues,
    saveSummary: snap.saveSummary
      ? {
          ...snap.saveSummary,
          locationLabel: translateHospitalText(snap.saveSummary.locationLabel, 'en'),
        }
      : null,
  };
}
