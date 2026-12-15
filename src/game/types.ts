export type FloorId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export type PuzzleKind =
  | 'pipe_network'       // Bakır Boru & Vana Ağı (5x5, 6x6 veya 7x7)
  | 'coupled_gears'      // Kenetli Pirinç Çark Kilidi (4, 5 veya 6 çark)
  | 'arrow_swap'         // Machinarium Pirinç Ok Sürgüsü (3v3, 4v4 veya 5v5)
  | 'sliding_bolt'       // Machinarium Sürgü & Demir Pim Kilidi (Rush Hour)
  | 'circuit_slide'      // Machinarium Sera / Devre Yolu Aydınlatma
  | 'boiler_tanks'       // Machinarium Kazan Basınç & Sıvı Dengeleme
  | 'lab_synthesis'      // Kat 10 Laboratuvar: 5139 Biyo-Reaktif Sentez Kalibrasyonu
  | 'ring_align'         // Bodrum: Eşmerkezli Pirinç Şifre Halkaları
  | 'laser_mirrors'      // Bodrum: Lazer & Prizma Yansıtma Ağı
  | 'toggle_matrix'      // Bodrum: Sığınak Güç Şalteri Matrisi
  | 'balance_scale'      // Bodrum: Pirinç Karşı Ağırlık Terazisi
  | 'psych_dial'         // Kat 5: 4'lü Sembol Çark Kadranı
  | 'xray_code'          // Kat 2: Röntgen negatoskop kod kilidi (4 hane)
  | 'archive_cipher'     // Kat 9: Arşiv 4 haneli şifre kodu
  | 'door_5139'          // Kat 11 Oda 5139: 6 haneli ana şifre
  | 'code_5132'          // Kat 11 Oda 5132: 4 haneli kara kutu şifresi
  | 'basement_exit_code';// Bodrum Çıkış: 6 haneli çıkış şifresi

export type CutscenePhase = 'none' | 'knockout' | 'time_warp' | 'waking';

export interface BasementClue {
  id: string;
  label: string;
  codePart: string;
  found: boolean;
}

export type PlayerGender = 'male' | 'female';
export type HairStyleId = 'kisa' | 'daginik' | 'kel' | 'uzun' | 'at_kuyrugu' | 'kisa_kadin';
export type PlayerAvatarId = 'arastirmaci' | 'cerrah' | 'nobetci' | 'anka';
export type PlayerOutfitId = 'cerrahi_turkuaz' | 'karantina_amber' | 'anka_kizil' | 'gece_antrasit';
export type PlayerTraitId = 'enerjik' | 'hizli' | 'dikkatli';

export interface PlayerProfile {
  name: string;
  gender: PlayerGender;
  avatar: PlayerAvatarId;
  outfit: PlayerOutfitId;
  skinTone: string;
  hairColor: string;
  hairStyle?: HairStyleId;
  trait: PlayerTraitId;
  badgeNo: string;
}

export interface SaveSummary {
  savedAt: number;
  locationLabel: string;
  keysFound: number;
  elapsedSeconds: number;
  worldsMerged: boolean;
  playerName?: string;
}

export interface KeyDef {
  id: string;
  floor: FloorId;
  name: string;
  subtitle: string;
  color: number;
  requiredForExit: boolean;
  found: boolean;
}

export interface FloorMeta {
  id: FloorId;
  name: string;
  subtitle: string;
  difficultyLabel: string;
  difficultyStars: number;
  medicalTheme: string;
  ambientHex: number;
  fogHex: number;
  lightHex: number;
  accentCss: string;
}

export interface ActivePuzzle {
  kind: PuzzleKind;
  title: string;
  description: string;
  hint?: string;
  expectedCode?: string;
  expectedDial?: number[];
  variant?: number;
  onSolve: () => void;
}

export interface StaffItemDef {
  id: string;
  floor: FloorId;
  roomNum: number;
  ownerName: string;
  itemName: string;
  description: string;
  batteryBonus: number;
  color: number;
  found: boolean;
}

export interface StaffScheduleItem {
  staffName: string;
  roleLabel: string;
  floor: FloorId;
  roomNum: number;
  outStartHour: number;
  outEndHour: number;
  isCurrentlyOut: boolean;
  itemFound: boolean;
}

export interface Paper5139Def {
  id: string;
  staffRoomId: string;
  floor: FloorId;
  roomNum: number;
  author: string;
  title: string;
  dateLabel: string;
  body: string;
  cipherIndex?: number;
  cipherDigit?: string;
  found: boolean;
}

export interface DialogueMsg {
  speaker: string;
  text: string;
  isWhisper?: boolean;
}

export interface HospitalAnnouncement {
  id: number;
  mode: 'day_pa' | 'night_code' | 'breaker';
  title: string;
  text: string;
  floorTag?: string;
}

export type ElevatorPhase = 'idle' | 'closing' | 'moving' | 'arrived_opening';

export interface GameSnapshot {
  started: boolean;
  paused: boolean;
  over: boolean;
  endingTitle: string;
  endingText: string;
  endingGood: boolean;
  outsideHospital: boolean;
  floor: FloorId;
  floorMeta: FloorMeta;
  hospitalTimeStr: string;
  hospitalHour: number;
  dayPhaseLabel: string;
  isDaytime: boolean;
  flashlightOn: boolean;
  flashlightBattery: number;
  isHiding: boolean;
  stalkerDanger: number;
  elapsedSeconds: number;
  keys: KeyDef[];
  unlockedFloors: FloorId[];
  pdaFound: number[];
  pdaHints: string[];
  papers5139: Paper5139Def[];
  activePaper: Paper5139Def | null;
  staffItems: StaffItemDef[];
  staffSchedules: StaffScheduleItem[];
  hiddenDoorsFound: number;
  hiddenDoorsTotal: number;
  floor10SealsSolved: number;
  puzzlesSolved: string[];
  currentObjective: string;
  promptText: string;
  dialogue: DialogueMsg | null;
  activeAnnouncement: HospitalAnnouncement | null;
  trippedBreakerFloors: FloorId[];
  emergencyCodeActive: 'blue' | 'amber' | 'crimson' | null;
  confrontationOpen: boolean;
  confrontationStage: 'prompt' | 'reply';
  confrontationReply: string;
  cutscenePhase: CutscenePhase;
  cutsceneYears: number;
  inBasement: boolean;
  inKullerden: boolean;
  worldsMerged: boolean;
  basementClues: BasementClue[];
  basementCoreFound: boolean;
  basementHiddenKeyFound: boolean;
  basementVisited: boolean;
  hasEcho5132: boolean;
  code5132Revealed: boolean;
  code5132Value: string;
  muted: boolean;
  elevatorOpen: boolean;
  elevatorPhase: ElevatorPhase;
  elevatorDisplayFloor: FloorId | 'B';
  elevatorTargetFloor: FloorId | 'B' | null;
  elevatorDirection: 'up' | 'down' | 'idle';
  elevatorDoorsOpen: boolean;
  inElevatorCabin: boolean;
  journalOpen: boolean;
  menuOpen: boolean;
  activePuzzle: ActivePuzzle | null;
  touchDevice: boolean;
  wideCamera: boolean;
  zoomCamera: boolean;
  blackoutOpacity: number;
  hasSave: boolean;
  saveSummary: SaveSummary | null;
  lastSavedAt: number | null;
  playerProfile: PlayerProfile;
  sceneLoading: boolean;
  loadingProgress: number;
  loadingMessage: string;
  elevatorAdPending: boolean;
  elevatorAdWatchedFloors: FloorId[];
  outerTrailerPending: boolean;
}
