import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { showRewarded } from '../ads/adService';
import { HorrorAudioEngine, type SoundEffectKind } from './audio';
import { translateHospitalSnapshot } from './hospitalEn';
import {
  DAY_PA_ANNOUNCEMENTS,
  FLOOR_META,
  FLOOR_Z,
  NIGHT_EMERGENCY_CODES,
  PDA_CLUES,
  STAFF_ROOM_CONFIGS,
  createInitialKeys,
  createInitialPapers5139,
  formatHourRange,
  getDayPhaseInfo,
  isHourInWindow,
  makeAsphaltTexture,
  makeCeilingTexture,
  makeEkgScreenMaterial,
  makeGrassTexture,
  makeHospitalWallTexture,
  makeMuralMaterial,
  makeSignMaterial,
  makeTileTexture,
  makeXrayTexture,
} from './floors';
import type {
  ActivePuzzle,
  BasementClue,
  CutscenePhase,
  DialogueMsg,
  ElevatorPhase,
  FloorId,
  GameSnapshot,
  HospitalAnnouncement,
  KeyDef,
  Paper5139Def,
  PlayerOutfitId,
  PlayerProfile,
  SaveSummary,
  StaffItemDef,
} from './types';

const SAVE_STORAGE_KEY = 'sifa_5139_save_v1';
const PROFILE_STORAGE_KEY = 'sifa_5139_profile_v1';
const ELEVATOR_AD_WATCHED_STORAGE_KEY = 'kullerden_elevator_ad_watched_v1';
const OUTER_TRAILER_SEEN_KEY = 'k3d_outer_trailer_seen';

const DEFAULT_PLAYER_PROFILE: PlayerProfile = {
  name: 'Denek 5139',
  gender: 'male',
  avatar: 'arastirmaci',
  outfit: 'cerrahi_turkuaz',
  skinTone: '#d9b094',
  hairColor: '#2a2018',
  hairStyle: 'kisa',
  trait: 'enerjik',
  badgeNo: '5139-01',
};

const OUTFIT_SLEEVE_HEX: Record<PlayerOutfitId, number> = {
  cerrahi_turkuaz: 0x0f766e,
  karantina_amber: 0x9a4a12,
  anka_kizil: 0x881320,
  gece_antrasit: 0x1d282a,
};

interface SavedGameData {
  version: 1;
  savedAt: number;
  currentFloor: FloorId;
  inInner5139: boolean;
  inBasement: boolean;
  inKullerden?: boolean;
  worldsMerged: boolean;
  basementVisited: boolean;
  outsideHospital: boolean;
  hasEnteredHospital: boolean;
  player: { x: number; z: number; yaw: number; pitch: number };
  hospitalMinutes: number;
  elapsedSeconds: number;
  flashlightOn: boolean;
  flashlightBattery: number;
  unlockedFloors: FloorId[];
  keysFoundIds: string[];
  papersFoundIds: string[];
  staffItemsFoundIds: string[];
  pdaFound: number[];
  puzzlesSolved: string[];
  hiddenDoorsOpenedIds: string[];
  lockedDoorsOpenedIds: string[];
  trippedBreakerFloors: FloorId[];
  hasAntidote: boolean;
  confrontationTriggered: boolean;
  basementCoreFound: boolean;
  basementHiddenKeyFound: boolean;
  basementCluesFoundIds: string[];
  pharmacyKits?: number;
  treatedPatientIds?: string[];
  labSamplesFoundIds?: string[];
  code5139?: string;
  code5132?: string;
  xrayCode?: string;
  archiveCode?: string;
  psychDialAnswer?: number[];
  hasEcho5132?: boolean;
  basementCluesData?: Array<{ id: string; codePart: string; found: boolean }>;
  playerProfile?: PlayerProfile;
  elevatorAdWatchedFloors?: FloorId[];
}

interface Collider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floor: FloorId | 99 | 100; // 99 = 5139 inner chamber, 100 = 3-billion-year basement
  active: boolean;
}

interface Interactable {
  id: string;
  floor: FloorId | 99 | 100;
  x: number;
  z: number;
  getPos?: () => { x: number; z: number };
  radius?: number;
  getLabel: () => string;
  isAvailable: () => boolean;
  onInteract: () => void;
}

interface HiddenDoorObj {
  id: string;
  floor: FloorId | 99 | 100;
  mesh: THREE.Group;
  collider: Collider;
  closedPos: THREE.Vector3;
  openPos: THREE.Vector3;
  opened: boolean;
}

interface LockedDoorObj {
  id: string;
  floor: FloorId | 99 | 100;
  mesh: THREE.Mesh;
  collider: Collider;
  closedX: number;
  openX: number;
  opened: boolean;
}

interface FlickerLight {
  floor: FloorId | 99 | 100;
  light: THREE.PointLight;
  bulb: THREE.Mesh;
  baseIntensity: number;
  seed: number;
  colorHex: number;
}

interface EmergencyBeacon {
  floor: FloorId;
  light?: THREE.PointLight;
  domeMat: THREE.MeshBasicMaterial;
  phase: number;
}

interface BreakerBox {
  floor: FloorId;
  ledMat: THREE.MeshBasicMaterial;
  lever: THREE.Mesh;
}

interface NpcActor {
  floor: FloorId | 99 | 100;
  name: string;
  group: THREE.Group;
  legs: THREE.Mesh[];
  arms: THREE.Group[];
  tag: THREE.Mesh;
  speed: number;
  baseX: number;
  corridorZ: number;
  range: number;
  lines: string[];
  lineIdx: number;
  onTalkExtra?: () => void;
  staffRoomId?: string;
  roomHomeX?: number;
  roomHomeZ?: number;
  outStartHour?: number;
  outEndHour?: number;
  injuredLimp?: boolean;
}

interface StaffRoomState {
  id: string;
  staffName: string;
  floor: FloorId;
  roomNum: number;
  cx: number;
  s: -1 | 1;
  outStartHour: number;
  outEndHour: number;
  doorMesh: THREE.Mesh;
  doorCollider: Collider;
  closedX: number;
  openX: number;
  statusLightMat: THREE.MeshBasicMaterial;
}

interface StalkerState {
  group: THREE.Group;
  floor: FloorId;
  x: number;
  z: number;
  dir: number;
  patrolSpeed: number;
  chaseSpeed: number;
  chasing: boolean;
  alertCooldown: number;
  legs: THREE.Mesh[];
  arms: THREE.Group[];
  head: THREE.Mesh;
  eyeLight: THREE.PointLight;
}

interface FloorElevatorRig {
  floor: FloorId;
  oz: number;
  doorL: THREE.Group;
  doorR: THREE.Group;
  doorCollider: Collider;
  callLedMat: THREE.MeshBasicMaterial;
  cabinLight: THREE.PointLight;
  shaftBackdrop: THREE.Group;
  shaftBarsGroup: THREE.Group;
  displayCanvas: HTMLCanvasElement;
  displayCtx: CanvasRenderingContext2D;
  displayTex: THREE.CanvasTexture;
  lastDisplayKey: string;
}

const _nightSkyColor = new THREE.Color(0x060d1a);
const _daySkyColor = new THREE.Color(0x6ebae8);
const _sunsetSkyColor = new THREE.Color(0xe58652);
const _skyColor = new THREE.Color();
const _cloudNightColor = new THREE.Color(0x334155);
const _sunDayColor = new THREE.Color(0xfff7e6);
const _sunSunsetColor = new THREE.Color(0xff9e5e);
const _sunColor = new THREE.Color();
const _indoorAmbTarget = new THREE.Color(0xcbd5e1);
const _indoorFogTarget = new THREE.Color(0x9fb3b5);
const _tmpColor = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class HospitalEngine {
  private container: HTMLElement;
  private onUpdate: (snap: GameSnapshot) => void;
  private audio = new HorrorAudioEngine();

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private isSoftwareGl = false;
  private clock = new THREE.Clock();
  private rafId = 0;
  private disposed = false;

  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private flashlight!: THREE.SpotLight;
  private flashlightTarget = new THREE.Object3D();
  private fillLight!: THREE.PointLight;
  private handsGroup = new THREE.Group();
  private rightHand!: THREE.Group;
  private leftHand!: THREE.Group;
  private handSkinMat?: THREE.MeshStandardMaterial;
  private handSleeveMat?: THREE.MeshStandardMaterial;
  private handBaseLeftY = -0.25;
  private handBaseRightY = -0.26;
  private playerProfile: PlayerProfile = { ...DEFAULT_PLAYER_PROFILE };

  // Dynamic Day-Night Sky & Atmospheric Objects
  private skyGroup = new THREE.Group();
  private skyDomeMat!: THREE.MeshBasicMaterial;
  private sunMesh!: THREE.Mesh;
  private moonMesh!: THREE.Mesh;
  private starsMat!: THREE.PointsMaterial;
  private cloudGroups: THREE.Group[] = [];
  private cloudMat!: THREE.MeshStandardMaterial;
  private outdoorNightLights: THREE.PointLight[] = [];
  private outdoorLampBulbMats: THREE.MeshBasicMaterial[] = [];
  private facadeWindowMat!: THREE.MeshStandardMaterial;
  private roomWindowMats: THREE.MeshStandardMaterial[] = [];
  private sharedEkgMat!: THREE.MeshBasicMaterial;
  private sharedCeilingTex!: THREE.CanvasTexture;

  private floorGroups: Record<number, THREE.Group> = {};
  private colliders: Collider[] = [];
  private interactables: Interactable[] = [];
  private hiddenDoors: HiddenDoorObj[] = [];
  private lockedDoors: LockedDoorObj[] = [];
  private staffRooms: StaffRoomState[] = [];
  private flickerLights: FlickerLight[] = [];
  private emergencyBeacons: EmergencyBeacon[] = [];
  private breakerBoxes: BreakerBox[] = [];
  private rotatingMeshes: { mesh: THREE.Object3D; floor: FloorId | 99 | 100; speed: number; bob?: boolean; baseY: number }[] = [];
  private npcs: NpcActor[] = [];
  private stalker!: StalkerState;
  private dustPoints: Record<number, THREE.Points> = {};

  // Exterior Automatic Sliding Hospital Doors (Kat 1 West Entrance)
  private entranceDoorL!: THREE.Group;
  private entranceDoorR!: THREE.Group;
  private entranceDoorCollider!: Collider;
  private entranceSensorMat!: THREE.MeshBasicMaterial;
  private entranceOpenAmount = 0;
  private entranceDoorsOpen = false;
  private hasEnteredHospital = false;
  private outsideHospital = true;

  // Walkable Two-Door Hospital Elevators (Floors 1..10)
  private elevators: Record<number, FloorElevatorRig> = {};
  private elevatorDoorsTargetOpen = false;
  private elevatorOpenAmount = 0;
  private elevatorPhase: ElevatorPhase = 'idle';
  private elevatorRideTimer = 0;
  private elevatorRideDuration = 1.8;
  private elevatorStartFloor: FloorId = 1;
  private elevatorDestFloor: FloorId | 'B' = 1;
  private elevatorDisplayFloor: FloorId | 'B' = 1;
  private elevatorSwitchedMidRide = false;
  private elevatorVerticalOffset = 0;
  private elevatorShaftScroll = 0;

  // 112 Ambulance animated siren lights (Kat 1 Outdoor Acil Yard)
  private ambSirenRedMat: THREE.MeshBasicMaterial | null = null;
  private ambSirenBlueMat: THREE.MeshBasicMaterial | null = null;
  private ambSirenLight: THREE.PointLight | null = null;

  // 5139 inner chamber animated elements
  private innerClockMin = new THREE.Group();
  private innerClockHour = new THREE.Group();
  private innerShadow = new THREE.Group();

  // Player & World State
  private started = false;
  private over = false;
  private endingTitle = '';
  private endingText = '';
  private endingGood = false;

  private currentFloor: FloorId = 1;
  private inInner5139 = false;
  private inBasement = false;
  private inKullerden = false;
  private worldsMerged = false;
  private outerTrailerPending = false;
  private basementVisited = false;
  private confrontationTriggered = false;
  private confrontationOpen = false;
  private confrontationStage: 'prompt' | 'reply' = 'prompt';
  private confrontationReply = '';
  private cutscenePhase: CutscenePhase = 'none';
  private cutsceneTimer = 0;
  private cutsceneYears = 0;
  private cameraRoll = 0;
  private basementCoreFound = false;
  private basementHiddenKeyFound = false;
  private basementClues: BasementClue[] = [
    {
      id: 'base_c1',
      label: 'Bölme A · Kriyo Hücresi #5139',
      codePart: '49',
      found: false,
    },
    {
      id: 'base_c2',
      label: 'Bölme B · Zaman Çekirdeği Kaydı',
      codePart: '17',
      found: false,
    },
    {
      id: 'base_c3',
      label: 'Bölme J · Büyük Sürgü Çıkış Logu',
      codePart: '83',
      found: false,
    },
  ];
  private player = { x: -39.5, z: 0, yaw: -Math.PI / 2, pitch: 0 };
  private playerY = 0;
  private playerVelY = 0;
  private wideCamera = false;
  private zoomCamera = false;
  private scanAnimTimer = 0;
  private bobPhase = 0;
  private nextStepBob = Math.PI;
  private shakeIntensity = 0;

  private hospitalMinutes = 14.5 * 60; // Starts at 14:30 (realistic bright daytime)
  private flashlightOn = false;
  private flashlightBattery = 100;
  private isHiding = false;
  private hideReturnPos = { x: 0, z: 0 };
  private stalkerDanger = 0;
  private elapsedSeconds = 0;
  private blackoutOpacity = 0;

  private keys: KeyDef[] = createInitialKeys();
  private papers5139: Paper5139Def[] = createInitialPapers5139();
  private activePaper: Paper5139Def | null = null;
  private floor10SealMats: THREE.MeshBasicMaterial[] = [];

  private code5139 = '730592';
  private code5132 = '3184';
  private hasEcho5132 = false;
  private xrayCode = '4829';
  private archiveCode = '6194';
  private psychDialAnswer = [3, 0, 5, 1];

  private xrayFilmMeshes: Array<{ mesh: THREE.Mesh; labelPrefix: string }> = [];
  private mural501Mesh: THREE.Mesh | null = null;
  private archiveBoardMeshes: Array<{ mesh: THREE.Mesh; labelPrefix: string }> = [];
  private code5132MonitorMesh: THREE.Mesh | null = null;
  private echo5132Orb: THREE.Group | null = null;

  private generateRandomCodes(): void {
    this.code5139 = Array.from({ length: 6 }, () => Math.floor(Math.random() * 10)).join('');
    this.code5132 = Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)).join('');
    this.xrayCode = Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)).join('');
    this.archiveCode = Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)).join('');
    this.psychDialAnswer = Array.from({ length: 4 }, () => Math.floor(Math.random() * 6));
    this.basementClues.forEach((c) => {
      c.codePart = String(Math.floor(10 + Math.random() * 90));
      c.found = false;
    });
    this.syncDynamicCodeClues();
  }

  private syncDynamicCodeClues(): void {
    // 1. Sync 5139 papers with randomized 6-digit code
    const paperMap = new Map(this.papers5139.map((p) => [p.id, p]));
    this.papers5139.forEach((p) => {
      if (p.cipherIndex !== undefined) {
        p.cipherDigit = this.code5139[p.cipherIndex];
      }
    });
    const d0 = this.code5139[0];
    const d1 = this.code5139[1];
    const d2 = this.code5139[2];
    const d3 = this.code5139[3];
    const d4 = this.code5139[4];
    const d5 = this.code5139[5];
    const pAyse = paperMap.get('paper_ayse');
    if (pAyse) pAyse.body = `Oda 5139’daki dosyalar artık en üst kata, yani 11. katın özel karantina bölümüne çıkarıldı. Başhekim şifreyi 6 ayrı kâğıda böldü ve yalnızca nöbetçi doktorlarla hemşirelerin odalarına dağıttı. Bu kâğıttaki şifre hanesi: 1. Hane = ${d0}.`;
    const pKerem = paperMap.get('paper_kerem');
    if (pKerem) pKerem.body = `Oda 5139 hastasının röntgeninde hiçbir metal yoktu ama cihaz ekranı sürekli aynı kodu tekrarlıyordu. Başhekimlik onaylı yeni 11. kat kilidi için bana verilen bölüm: 2. Hane = ${d1}. Röntgen ışık panolarının soldan sağa kodu (${this.xrayCode}) ise sadece bu katın arşivi içindir.`;
    const pMine = paperMap.get('paper_mine');
    if (pMine) pMine.body = `Yoğun bakımdayken bile Oda 5139 vakasının monitörü saat tam 02:00’de sıfırlanıyordu. Kendi odamda saklamam istenen şifre parçası: 3. Hane = ${d2}.`;
    const pBaran = paperMap.get('paper_baran');
    if (pBaran) pBaran.body = `Eskiden 5139 benim katımdaydı ama artık en yukarıda, 11. katta. Hasta sürekli aynı beş harfi sayıklıyordu. Güvenlik kodunun dördüncü parçası bana mühürlendi: 4. Hane = ${d3}.`;
    const pHakan = paperMap.get('paper_hakan');
    if (pHakan) pHakan.body = `Karantina protokolü gereği 10. kat Laboratuvarı ile 11. kat arasındaki hava kilitleri kapatıldı. Oda 5139 güvenlik şifresinin beşinci hanesi bu rapora işlendi: 5. Hane = ${d4}.`;
    const pSelin = paperMap.get('paper_selin');
    if (pSelin) pSelin.body = `Bu son şifre kâğıdıdır. Oda 5139’un 6. ve son hanesi: ${d5}. Altı kâğıdı birleştirdiğinde tam kod ${this.code5139} olur. Kat 10 Biyo-Laboratuvarında sentez görevini tamamlayıp Kat 11 kartını al, ardından Kat 11’deki Oda 1101 ve 1102 mühür kilitlerini açıp bu kodu gir!`;

    // 2. Sync Kat 2 X-ray films
    this.xrayFilmMeshes.forEach((item, idx) => {
      const digit = this.xrayCode[idx] ?? '0';
      const nextMat = makeXrayTexture(digit, `${item.labelPrefix} #${digit}`, this.maxAniso);
      (item.mesh.material as THREE.Material).dispose?.();
      item.mesh.material = nextMat;
    });

    // 3. Sync Kat 5 Mural (reversed psychDialAnswer because 02:00 runs backwards)
    if (this.mural501Mesh) {
      const nextMat = makeMuralMaterial(this.maxAniso, [...this.psychDialAnswer].reverse());
      (this.mural501Mesh.material as THREE.Material).dispose?.();
      this.mural501Mesh.material = nextMat;
    }

    // 4. Sync Kat 9 Archive plaques
    this.archiveBoardMeshes.forEach((item, idx) => {
      const digit = this.archiveCode[idx] ?? '0';
      const nextMat = makeSignMaterial(
        [`${item.labelPrefix} #${digit}`, `KOD: ${digit}`],
        1.15,
        0.9,
        '#111827',
        '#fbbf24',
        this.maxAniso
      );
      (item.mesh.material as THREE.Material).dispose?.();
      item.mesh.material = nextMat;
    });

    // 5. Sync Kat 11 Oda 5132 Monitor & Echo Crystal
    if (this.code5132MonitorMesh) {
      const revealed = this.puzzlesSolved.has('puzzle_5132_matrix');
      const nextMat = makeSignMaterial(
        revealed
          ? ['ODA 5132 · KARA KUTU', `ŞİFRE: ${this.code5132}`, 'KRİYO HALKASINI ÇÖZ']
          : ['ODA 5132 · KARA KUTU', 'ŞİFRE: * * * *', 'ÖNCE MATRİSİ ÇÖZ'],
        2.6,
        1.25,
        '#06171f',
        revealed ? '#67e8f9' : '#94a3b8',
        this.maxAniso
      );
      (this.code5132MonitorMesh.material as THREE.Material).dispose?.();
      this.code5132MonitorMesh.material = nextMat;
    }
    if (this.echo5132Orb) {
      this.echo5132Orb.visible = !this.hasEcho5132;
    }
  }
  private staffItems: StaffItemDef[] = STAFF_ROOM_CONFIGS.map((c) => ({
    id: c.id,
    floor: c.floor,
    roomNum: c.roomNum,
    ownerName: c.staffName,
    itemName: c.itemName,
    description: c.description,
    batteryBonus: c.batteryBonus,
    color: c.color,
    found: false,
  }));
  private unlockedFloors = new Set<FloorId>([1]);
  private elevatorAdWatchedFloors = new Set<FloorId>(this.loadStoredElevatorAdFloors());
  private elevatorAdPending = false;
  private pdaFound = new Set<number>();
  private puzzlesSolved = new Set<string>();
  private hasAntidote = false;
  private doctorSignatures = 0;
  private pharmacyKits = 0;
  private treatedPatients = new Set<string>();
  private labSamples = new Set<string>();

  private elevatorOpen = false;
  private journalOpen = false;
  private menuOpen = false;
  private activePuzzle: ActivePuzzle | null = null;
  private dialogue: DialogueMsg | null = null;
  private dialogueTimer: number | null = null;
  private activeAnnouncement: HospitalAnnouncement | null = null;
  private announcementTimer: number | null = null;
  private announcementSeq = 0;
  private trippedBreakerFloors = new Set<FloorId>();
  private emergencyCodeActive: 'blue' | 'amber' | 'crimson' | null = null;
  private emergencyCodeTimer = 0;
  private nextDayPaTime = 9;
  private nextNightEventTime = 7;
  private dayPaCursor = 0;
  private nightCodeCursor = 0;
  private wasDaytimeState = true;
  private promptText = '';
  private nearInteractable: Interactable | null = null;

  // Input state
  private keyMap: Record<string, boolean> = {};
  private pointerLocked = false;
  private touchDevice = false;
  private joyX = 0;
  private joyZ = 0;
  private lookDragId: number | null = null;
  private lookLastX = 0;
  private lookLastY = 0;
  private lastSnapshotTime = 0;
  private maxAniso = 4;
  private worldSyncCallbacks: Array<() => void> = [];
  private lastSavedAt: number | null = null;
  private saveSummary: SaveSummary | null = null;
  private lastAutoSaveElapsed = 0;

  // Async Chunked Loading & Active Floor Optimization State
  private sceneLoading = false;
  private loadingProgress = 0;
  private loadingMessage = 'Hastane sahnesi hazırlanıyor...';
  private worldReady = false;
  private worldBuildPromise: Promise<void> = Promise.resolve();
  private floorLights: Record<number, Array<{ light: THREE.PointLight; x: number }>> = {};
  private floorShadowCasters: Record<number, THREE.Mesh[]> = {};
  private lastOptimizeX = -9999;
  private lastOptimizeKey = -1;
  private lastOptimizeOutside: boolean | null = null;

  // Bound event listeners for cleanup
  private onResizeBound = () => this.handleResize();
  private onKeyDownBound = (e: KeyboardEvent) => this.handleKeyDown(e);
  private onKeyUpBound = (e: KeyboardEvent) => {
    this.keyMap[e.code] = false;
  };
  private onMouseMoveBound = (e: MouseEvent) => this.handleMouseMove(e);
  private onPointerLockChangeBound = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer?.domElement;
  };
  private onBeforeUnloadBound = () => {
    if (this.started && !this.over) {
      this.saveGame(true);
    }
  };

  private detectTouchDevice(): boolean {
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth < 900
    );
  }

  private loadStoredElevatorAdFloors(): FloorId[] {
    try {
      const raw = window.localStorage.getItem(ELEVATOR_AD_WATCHED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((n): n is FloorId => typeof n === 'number' && n >= 1 && n <= 11);
          return Array.from(new Set<FloorId>([1, ...valid]));
        }
      }
    } catch {
      // ignore
    }
    return [1];
  }

  private persistElevatorAdFloors(): void {
    try {
      window.localStorage.setItem(
        ELEVATOR_AD_WATCHED_STORAGE_KEY,
        JSON.stringify(Array.from(this.elevatorAdWatchedFloors))
      );
    } catch {
      // ignore
    }
  }

  private markElevatorFloorAdWatched(floor: FloorId): void {
    this.elevatorAdWatchedFloors.add(floor);
    this.persistElevatorAdFloors();
    this.saveGame(true);
  }

  private yieldFrame(): Promise<void> {
    return new Promise((resolve) => {
      if (typeof document !== 'undefined' && document.hidden) {
        window.setTimeout(resolve, 16);
      } else {
        requestAnimationFrame(() => resolve());
      }
    });
  }

  constructor(container: HTMLElement, onUpdate: (snap: GameSnapshot) => void) {
    this.container = container;
    this.onUpdate = onUpdate;
    this.touchDevice = this.detectTouchDevice();
    this.playerProfile = this.loadStoredProfile();
    const hasExistingSave = Boolean(window.localStorage.getItem(SAVE_STORAGE_KEY));
    if (!hasExistingSave) {
      this.generateRandomCodes();
    }
    this.initThree();
    this.bindEvents();
    this.refreshSaveSummary();
    this.emitSnapshot();
    this.startLoop();
    this.worldBuildPromise = this.buildWorldAsync();
  }

  private initThree(): void {
    this.isSoftwareGl = detectSoftwareGl();
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040708);
    this.scene.fog = new THREE.FogExp2(0x040708, 0.045);

    const initW = Math.max(1, this.container.clientWidth || window.innerWidth);
    const initH = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(68, initW / initH, 0.1, 210);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(initW, initH);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    this.container.innerHTML = '';
    this.container.appendChild(canvas);

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    // Studio environment reflection for realistic hospital metals, tiles & glass
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.5;
    pmrem.dispose();

    // Shared procedural assets for interior rooms
    this.sharedEkgMat = makeEkgScreenMaterial(this.maxAniso);
    this.sharedCeilingTex = makeCeilingTexture(this.maxAniso);

    // Hemisphere + Directional Sun/Moon light for real Day-Night cycle
    this.hemiLight = new THREE.HemisphereLight(0xa8d8f8, 0x3b4844, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4dc, 1.8);
    this.sunLight.position.set(-20, 35, 18);
    this.sunLight.target.position.set(-32, 0, 0);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      const sunShadowRes = this.touchDevice ? 512 : 1024;
      this.sunLight.shadow.mapSize.set(sunShadowRes, sunShadowRes);
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 95;
      this.sunLight.shadow.camera.left = -28;
      this.sunLight.shadow.camera.right = 28;
      this.sunLight.shadow.camera.top = 28;
      this.sunLight.shadow.camera.bottom = -28;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.sunLight, this.sunLight.target);

    // Player flashlight & subtle close fill
    this.flashlight = new THREE.SpotLight(0xfff1d6, 4.6, 26, Math.PI / 5.2, 0.58, 1.35);
    this.flashlight.position.set(0, -0.05, 0);
    this.flashlightTarget.position.set(0, -0.08, -8);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;
    if (!this.isSoftwareGl && !this.touchDevice) {
      this.flashlight.castShadow = true;
      this.flashlight.shadow.mapSize.set(512, 512);
      this.flashlight.shadow.bias = -0.0005;
    }

    this.fillLight = new THREE.PointLight(0xaad0ca, 0.35, 5.0, 1.5);
    this.camera.add(this.fillLight);

    this.buildSkyDome();
    this.buildPlayerHands();
    this.updateResponsiveCamera(initW, initH);
    this.camera.add(this.handsGroup);
    this.scene.add(this.camera);
  }

  private buildSkyDome(): void {
    this.skyDomeMat = new THREE.MeshBasicMaterial({
      color: 0x7ac3f4,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(125, 20, 12), this.skyDomeMat);
    this.skyGroup.add(dome);

    // Sun & Moon orbs
    this.sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false })
    );
    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(3.0, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false })
    );
    this.skyGroup.add(this.sunMesh, this.moonMesh);

    // Night stars
    const starCount = 220;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 115;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsMat = new THREE.PointsMaterial({
      color: 0xf8fafc,
      size: 0.75,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, this.starsMat);
    this.skyGroup.add(stars);

    // Drifting multi-puff clouds
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0,
      fog: false,
    });
    for (let c = 0; c < 6; c++) {
      const cg = new THREE.Group();
      const angle = (c / 6) * Math.PI * 2;
      const dist = 46 + (c % 2) * 18;
      cg.position.set(Math.cos(angle) * dist, 36 + (c % 3) * 4, Math.sin(angle) * dist);
      [-2.8, 0, 2.9, 1.1].forEach((ox, idx) => {
        const puff = new THREE.Mesh(
          new THREE.DodecahedronGeometry(idx === 1 ? 3.2 : 2.3, 1),
          this.cloudMat
        );
        puff.scale.set(1.5, 0.72, 1.1);
        puff.position.set(ox, idx === 3 ? 1.1 : 0, (idx % 2) * 0.9);
        cg.add(puff);
      });
      this.skyGroup.add(cg);
      this.cloudGroups.push(cg);
    }

    this.scene.add(this.skyGroup);
  }

  private loadStoredProfile(): PlayerProfile {
    try {
      const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
        return this.sanitizeProfile(parsed);
      }
    } catch {
      // ignore
    }
    return { ...DEFAULT_PLAYER_PROFILE };
  }

  private sanitizeProfile(patch?: Partial<PlayerProfile>): PlayerProfile {
    const base = this.playerProfile ?? DEFAULT_PLAYER_PROFILE;
    const rawName = typeof patch?.name === 'string' ? patch.name.trim().slice(0, 24) : base.name;
    const rawBadge =
      typeof patch?.badgeNo === 'string' && patch.badgeNo.trim()
        ? patch.badgeNo.trim().slice(0, 12).toUpperCase()
        : base.badgeNo;
    const gender =
      patch?.gender === 'female' || patch?.gender === 'male'
        ? patch.gender
        : base.gender || DEFAULT_PLAYER_PROFILE.gender;
    const hairStyle =
      patch?.hairStyle ?? base.hairStyle ?? (gender === 'female' ? 'uzun' : 'kisa');
    return {
      name: rawName || DEFAULT_PLAYER_PROFILE.name,
      gender,
      avatar: patch?.avatar ?? base.avatar,
      outfit: patch?.outfit ?? base.outfit,
      skinTone: patch?.skinTone || base.skinTone,
      hairColor: patch?.hairColor || base.hairColor || DEFAULT_PLAYER_PROFILE.hairColor,
      hairStyle,
      trait: patch?.trait ?? base.trait,
      badgeNo: rawBadge || DEFAULT_PLAYER_PROFILE.badgeNo,
    };
  }

  private applyPlayerProfileAppearance(): void {
    if (this.handSkinMat) {
      this.handSkinMat.color.set(this.playerProfile.skinTone || DEFAULT_PLAYER_PROFILE.skinTone);
    }
    if (this.handSleeveMat) {
      this.handSleeveMat.color.setHex(
        OUTFIT_SLEEVE_HEX[this.playerProfile.outfit] ?? OUTFIT_SLEEVE_HEX.cerrahi_turkuaz
      );
    }
  }

  setPlayerProfile(patch: Partial<PlayerProfile>): void {
    this.playerProfile = this.sanitizeProfile(patch);
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(this.playerProfile));
    } catch {
      // ignore
    }
    this.applyPlayerProfileAppearance();
    this.emitSnapshot();
  }

  private buildPlayerHands(): void {
    const skinMat = new THREE.MeshStandardMaterial({
      color: this.playerProfile.skinTone || DEFAULT_PLAYER_PROFILE.skinTone,
      roughness: 0.75,
    });
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: OUTFIT_SLEEVE_HEX[this.playerProfile.outfit] ?? OUTFIT_SLEEVE_HEX.cerrahi_turkuaz,
      roughness: 0.85,
    });
    this.handSkinMat = skinMat;
    this.handSleeveMat = sleeveMat;
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x262c30, metalness: 0.85, roughness: 0.3 });

    const makeArm = (mirror: number, prop: 'flashlight' | 'phone') => {
      const g = new THREE.Group();
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.088, 0.4), sleeveMat);
      sleeve.position.set(0, 0, 0.23);
      g.add(sleeve);

      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.03, 0.095), skinMat);
      palm.position.set(0, 0, 0);
      g.add(palm);

      if (prop === 'flashlight') {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.17, 12), metalMat);
        body.rotation.x = Math.PI / 2;
        body.position.set(0, -0.02, -0.06);
        g.add(body);

        const lens = new THREE.Mesh(
          new THREE.CircleGeometry(0.022, 12),
          new THREE.MeshBasicMaterial({ color: 0xfff3d0 })
        );
        lens.position.set(0, -0.02, -0.148);
        lens.rotation.y = Math.PI;
        g.add(lens);
      } else {
        // Handheld hospital smartphone / PDA (telefon) clearly visible in right hand
        const phoneBody = new THREE.Mesh(
          new THREE.BoxGeometry(0.078, 0.135, 0.012),
          new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.7, roughness: 0.3 })
        );
        phoneBody.position.set(0, 0.055, -0.035);
        phoneBody.rotation.x = -0.35;
        phoneBody.rotation.y = -0.18;

        const screen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.068, 0.118),
          makeSignMaterial(['5139', 'NÖBET', 'TAKİP'], 0.068, 0.118, '#061a19', '#5eead4', this.maxAniso)
        );
        screen.position.set(0, 0.055, -0.027);
        screen.rotation.x = -0.35;
        screen.rotation.y = -0.18;

        g.add(phoneBody, screen);
      }
      g.scale.x = mirror;
      return g;
    };

    this.leftHand = makeArm(-1, 'flashlight');
    this.leftHand.position.set(-0.23, -0.25, -0.39);
    this.leftHand.rotation.set(0.18, -0.15, 0);

    this.rightHand = makeArm(1, 'phone');
    this.rightHand.position.set(0.22, -0.26, -0.4);
    this.rightHand.rotation.set(0.16, 0.18, 0);

    this.handsGroup.add(this.leftHand, this.rightHand);
  }

  private updateResponsiveCamera(w: number, h: number): void {
    const aspect = Math.max(0.35, w / Math.max(1, h));
    this.camera.aspect = aspect;
    // Widen vertical FOV smoothly in portrait mode so side views & hands don't clip off-screen
    const baseFov = aspect < 1 ? Math.min(86, 68 / Math.pow(aspect, 0.28)) : 68;
    this.camera.fov = this.zoomCamera
      ? 36
      : Math.min(94, baseFov + (this.wideCamera ? 12 : 0));
    this.camera.updateProjectionMatrix();

    if (this.leftHand && this.rightHand) {
      const zHand = aspect < 1 ? -0.44 : -0.39;
      const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * Math.abs(zHand);
      const halfW = halfH * aspect;
      const xOff = Math.min(0.23, halfW * 0.56);
      this.handBaseLeftY = -Math.min(0.25, halfH * 0.64);
      this.handBaseRightY = -Math.min(0.26, halfH * 0.64);

      this.leftHand.position.set(-xOff, this.handBaseLeftY, zHand);
      this.rightHand.position.set(xOff, this.handBaseRightY, zHand + 0.01);
      this.handsGroup.scale.setScalar(aspect < 0.8 ? 0.82 : 1);
    }
  }

  private async buildWorldAsync(): Promise<void> {
    if (this.disposed) return;
    this.loadingProgress = 10;
    this.loadingMessage = 'Hastane girişi ve 1. kat yükleniyor...';
    if (this.sceneLoading) this.emitSnapshot();

    this.buildStalker();
    this.buildFloor(1);
    this.indexFloorAssets(1);
    this.setFloor(1, true);
    this.loadingProgress = 22;
    if (this.sceneLoading) this.emitSnapshot();
    await this.yieldFrame();
    if (this.disposed) return;

    const batches: FloorId[][] = [
      [2, 3],
      [4, 5],
      [6, 7],
      [8, 9],
    ];
    for (let i = 0; i < batches.length; i++) {
      for (const floorId of batches[i]) {
        this.buildFloor(floorId);
        this.indexFloorAssets(floorId);
      }
      this.loadingProgress = 34 + i * 11;
      this.loadingMessage = `Kat ${batches[i][0]}–${batches[i][1]} modelleri ve ışıkları yükleniyor...`;
      if (this.sceneLoading) this.emitSnapshot();
      await this.yieldFrame();
      if (this.disposed) return;
    }

    this.loadingProgress = 76;
    this.loadingMessage = 'Kat 10 Biyo-Lab ve Kat 11 hazırlanıyor...';
    if (this.sceneLoading) this.emitSnapshot();
    this.buildFloor10();
    this.indexFloorAssets(10);
    this.buildFloor11();
    this.indexFloorAssets(11);
    await this.yieldFrame();
    if (this.disposed) return;

    this.loadingProgress = 88;
    this.loadingMessage = 'Oda 5139 ve yeraltı bodrumu yükleniyor...';
    if (this.sceneLoading) this.emitSnapshot();
    this.buildInner5139();
    this.indexFloorAssets(99);
    this.buildBasement();
    this.indexFloorAssets(100);
    await this.yieldFrame();
    if (this.disposed) return;

    this.syncDynamicCodeClues();
    this.optimizeActiveFloorScene(true);
    this.worldReady = true;
    this.loadingProgress = 96;
    if (this.sceneLoading) this.emitSnapshot();
  }

  private indexFloorAssets(floorKey: number): void {
    const grp = this.floorGroups[floorKey];
    if (!grp) return;
    const lights: Array<{ light: THREE.PointLight; x: number }> = [];
    const casters: THREE.Mesh[] = [];

    grp.updateMatrixWorld(true);
    grp.traverse((obj) => {
      if ((obj as THREE.PointLight).isPointLight) {
        const pl = obj as THREE.PointLight;
        const wp = new THREE.Vector3();
        pl.getWorldPosition(wp);
        lights.push({ light: pl, x: wp.x });
      } else if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        // Disable shadow casting on ceilings, floors, decals, and far perimeter walls
        if (mesh.position.y > 3.05 || mesh.position.y < 0.15) {
          mesh.castShadow = false;
        } else if (mesh.castShadow) {
          casters.push(mesh);
        }
      }
    });

    this.floorLights[floorKey] = lights;
    this.floorShadowCasters[floorKey] = casters;
    grp.visible = floorKey === (this.inBasement ? 100 : this.inInner5139 ? 99 : this.currentFloor);
  }

  private optimizeActiveFloorScene(force = false): void {
    const activeKey = this.inBasement ? 100 : this.inInner5139 ? 99 : this.currentFloor;
    const movedEnough = Math.abs(this.player.x - this.lastOptimizeX) > 2.2;
    if (
      !force &&
      !movedEnough &&
      activeKey === this.lastOptimizeKey &&
      this.outsideHospital === this.lastOptimizeOutside
    ) {
      return;
    }
    this.lastOptimizeX = this.player.x;
    this.lastOptimizeKey = activeKey;
    this.lastOptimizeOutside = this.outsideHospital;

    // Only keep the player's current floor group active
    Object.entries(this.floorGroups).forEach(([k, grp]) => {
      grp.visible = Number(k) === activeKey;
    });

    // Optimize directional sunlight shadows: only render shadow map outdoors on Floor 1
    const allowSunShadows =
      !this.isSoftwareGl &&
      this.outsideHospital &&
      !this.inBasement &&
      !this.inInner5139 &&
      activeKey === 1;
    this.sunLight.castShadow = allowSunShadows;

    // Cull unused outdoor lights when deep indoors
    const showOutdoorLights = activeKey === 1 && (this.outsideHospital || this.player.x < -16);
    for (const nl of this.outdoorNightLights) {
      nl.visible = showOutdoorLights && nl.intensity > 0.01;
    }
    if (this.ambSirenLight) {
      this.ambSirenLight.visible = showOutdoorLights;
    }

    // Cull distant PointLights & distant shadow casters on the active floor
    const lights = this.floorLights[activeKey];
    if (lights) {
      for (const item of lights) {
        const withinRange = Math.abs(item.x - this.player.x) < 22;
        item.light.visible = withinRange && item.light.intensity > 0.01;
      }
    }

    const casters = this.floorShadowCasters[activeKey];
    if (casters) {
      const enableShadows = !this.isSoftwareGl;
      for (const mesh of casters) {
        mesh.castShadow = enableShadows && Math.abs(mesh.position.x - this.player.x) < 15;
      }
    }
  }

  private addBox(
    parent: THREE.Group,
    floor: FloorId | 99 | 100,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    solid = false
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    // Avoid expensive shadow passes on ceilings, floors, thin trims, and distant end walls
    mesh.castShadow = !this.isSoftwareGl && solid && h >= 0.45 && y <= 3.05 && Math.abs(x) <= 23;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (solid) {
      this.colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        floor,
        active: true,
      });
    }
    return mesh;
  }

  private buildFloor(floor: FloorId): void {
    const oz = FLOOR_Z[floor];
    const meta = FLOOR_META[floor];
    const g = new THREE.Group();
    g.visible = false;
    this.scene.add(g);
    this.floorGroups[floor] = g;

    const tilePalette: Record<FloorId, [string, string, string]> = {
      1: ['#cbd5d3', '#b8c6c4', '#7a8a88'],
      2: ['#aebec9', '#99abb8', '#5e707d'],
      3: ['#b0c9c0', '#9cb8ae', '#5f7a70'],
      4: ['#c9bcc0', '#b8a8ad', '#746368'],
      5: ['#b89ea6', '#a48992', '#644a52'],
      6: ['#a7c7be', '#92b5ac', '#55786f'],
      7: ['#c7bda2', '#b5aa8e', '#73684c'],
      8: ['#b3b0cc', '#9f9cb8', '#605d78'],
      9: ['#b8c0cc', '#a4adb8', '#5f6875'],
      10: ['#8cb9bf', '#77a4ab', '#3a5d63'],
      11: ['#a98e96', '#947881', '#543942'],
    };
    const [tc1, tc2, tg] = tilePalette[floor];
    const floorTex = makeTileTexture(tc1, tc2, tg, 25, 11, this.maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.34,
      metalness: 0.08,
    });
    const ceilMat = new THREE.MeshStandardMaterial({
      map: this.sharedCeilingTex,
      roughness: 0.88,
      metalness: 0.04,
    });
    const wallPalette: Record<FloorId, [string, string, string]> = {
      1: ['#dce5e3', '#8ca49f', '#4e6661'],
      2: ['#d2dde6', '#7b94a6', '#465d6e'],
      3: ['#d4e3dd', '#7a9e91', '#45665a'],
      4: ['#e0d6d9', '#947c83', '#5c464d'],
      5: ['#d9c9ce', '#876871', '#543841'],
      6: ['#cce3dc', '#6c9c8e', '#3c665a'],
      7: ['#e3dccb', '#9e8e68', '#615438'],
      8: ['#d6d4e6', '#7e7ba3', '#494769'],
      9: ['#d6dce3', '#7f8c9c', '#4b5563'],
      10: ['#cbe4e8', '#4f828c', '#284d56'],
      11: ['#d4bfc6', '#7d525f', '#4a2531'],
    };
    const [wUpper, wDado, wRail] = wallPalette[floor];
    const wallTex = makeHospitalWallTexture(wUpper, wDado, wRail, this.maxAniso);
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.78,
      metalness: 0.04,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x3b484a,
      roughness: 0.45,
      metalness: 0.45,
    });

    // Main floor & acoustic ceiling
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(52, 24), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, oz);
    floorMesh.receiveShadow = true;
    g.add(floorMesh);

    this.addBox(g, floor, 0, 3.45, oz, 52, 0.15, 24, ceilMat, false);

    // Outer West & East end walls (Floor 1 West wall has automatic sliding hospital entrance!)
    if (floor === 1) {
      this.buildHospitalEntrance(g, oz, wallMat, ceilMat, trimMat);
      this.buildFloor1Reception(g, oz);
    } else {
      this.addBox(g, floor, -24.2, 1.7, oz, 0.4, 3.4, 22, wallMat, true);
    }

    // Continuous brushed-steel corridor handrails & wall medical fixtures
    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
    [-1.92, 1.92].forEach((rz) => {
      [-21, -12, 0, 12, 21].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.05), railMat);
        rail.position.set(rx, 0.94, oz + rz);
        g.add(rail);
      });
    });

    // Wall fire extinguisher cabinets & hand sanitizer stations
    const redCabMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.4, roughness: 0.35 });
    const glassFrontMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45 });
    [-12, 12].forEach((fx) => {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 0.16), redCabMat);
      cab.position.set(fx, 1.25, oz - 1.9);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.56), glassFrontMat);
      gl.position.set(fx, 1.25, oz - 1.81);
      g.add(cab, gl);
    });

    // Floor Banner at West Lobby
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.75),
      makeSignMaterial(
        [meta.name.toUpperCase(), meta.difficultyLabel],
        3.2,
        0.75,
        '#0c1618',
        meta.accentCss,
        this.maxAniso
      )
    );
    banner.position.set(-23.95, 2.35, floor === 1 ? oz - 4.4 : oz);
    banner.rotation.y = Math.PI / 2;
    g.add(banner);

    // Walkable Two-Door East Elevator & Cabin (x = 24.0..27.1, z = oz)
    this.buildElevatorAssembly(g, floor, oz, wallMat, trimMat);

    // Recessed 3-part Corridor Ceiling Fluorescent Fixtures
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 });
    [-18, -6, 6, 18].forEach((lx, idx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.52), housingMat);
      frame.position.set(lx, 3.36, oz);
      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(1.58, 0.04, 0.4),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc })
      );
      bulb.position.set(lx, 3.33, oz);
      g.add(frame, bulb);

      const pl = new THREE.PointLight(0xf1f5f9, 1.05, 18, 1.55);
      pl.position.set(lx, 3.05, oz);
      g.add(pl);
      this.flickerLights.push({
        floor,
        light: pl,
        bulb,
        baseIntensity: floor >= 4 ? 0.85 : 1.05,
        seed: floor * 17 + idx * 9,
        colorHex: meta.lightHex,
      });
    });

    this.buildFloorInfrastructure(g, floor, oz);

    // Decide which room holds the Hidden Door and which holds a Locked Puzzle Door
    const hiddenSlot: Record<
      FloorId,
      {
        cx: number;
        s: -1 | 1;
        label: string;
        puzzleKind: 'pipe_network' | 'coupled_gears' | 'arrow_swap' | 'sliding_bolt' | 'circuit_slide' | 'boiler_tanks';
        variant: number;
        puzzleTitle: string;
        puzzleDesc: string;
      }
    > = {
      1: {
        cx: -6,
        s: 1,
        label: 'E: Gizli İlaç Dolabı Ok Sürgüsünü Çöz (Gizli Geçit)',
        puzzleKind: 'arrow_swap',
        variant: 0,
        puzzleTitle: 'Kat 1 · Oda 104 · Pirinç Ok Sürgüsü',
        puzzleDesc: 'Dolabın arkasındaki geçidi açmak için tüm sol okları (◀) sola, tüm sağ okları (▶) sağa geçir.',
      },
      2: {
        cx: 6,
        s: 1,
        label: 'E: Kurşun Paravan Demir Sürgüsünü Çöz (Gizli Geçit)',
        puzzleKind: 'sliding_bolt',
        variant: 0,
        puzzleTitle: 'Kat 2 · Oda 206 · Kurşun Paravan Sürgü Kilidi',
        puzzleDesc: 'Demir plakaları kaydırarak kızıl ana sürgüyü sağdaki çıkış kanalına ulaştır.',
      },
      3: {
        cx: 18,
        s: 1,
        label: 'E: Oksijen Basınç Kazanlarını Dengele (Gizli Geçit)',
        puzzleKind: 'boiler_tanks',
        variant: 0,
        puzzleTitle: 'Kat 3 · Oda 308 · Oksijen Kazan Dengeleme',
        puzzleDesc: '8L, 5L ve 3L kazanlar arasında sıvı aktararak 1. ve 2. kazanda tam 4L + 4L basınç sağla.',
      },
      4: {
        cx: 6,
        s: 1,
        label: 'E: Numune Dolabı Devre Aydınlatmasını Çöz (Gizli Geçit)',
        puzzleKind: 'circuit_slide',
        variant: 0,
        puzzleTitle: 'Kat 4 · Oda 406 · Numune Dolabı Devre Aydınlatma',
        puzzleDesc: 'Kıvılcımı dört yöne kaydırarak bütün boş devre hücrelerini tek seferde aydınlat.',
      },
      5: {
        cx: -6,
        s: -1,
        label: 'E: Dosya Kitaplığı 5’li Çark Kilidini Çöz (Gizli Geçit)',
        puzzleKind: 'coupled_gears',
        variant: 1,
        puzzleTitle: 'Kat 5 · Oda 503 · 5’li Kenetli Çark Kilidi',
        puzzleDesc: 'Beş kenetli pirinç çarkı da Elmas konumunda kilitleyerek gizli kitaplığı yana kaydır.',
      },
      6: {
        cx: 6,
        s: 1,
        label: 'E: Soğuk Depo 6×6 Boru Ağını Çöz (Gizli Geçit)',
        puzzleKind: 'pipe_network',
        variant: 1,
        puzzleTitle: 'Kat 6 · Oda 606 · Soğuk Depo 6×6 Boru Ağı',
        puzzleDesc: 'Buzlu soğutma hattını sol üst girişten sağ alt çıkış vanasına kesintisiz bağla.',
      },
      7: {
        cx: 18,
        s: -1,
        label: 'E: Dekontaminasyon Sürgü Kilidini Çöz (Gizli Geçit)',
        puzzleKind: 'sliding_bolt',
        variant: 1,
        puzzleTitle: 'Kat 7 · Oda 707 · Dekontaminasyon Zor Sürgü Kilidi',
        puzzleDesc: 'Sıkışmış çelik sürgüleri açarak kızıl ana pimi sağ çıkış kanalına kaydır.',
      },
      8: {
        cx: -18,
        s: 1,
        label: 'E: EEG Kabini Yüksek Basınç Kazanlarını Çöz (Gizli Geçit)',
        puzzleKind: 'boiler_tanks',
        variant: 2,
        puzzleTitle: 'Kat 8 · Oda 802 · 12/7/5L Kazan Dengeleme',
        puzzleDesc: '12L, 7L ve 5L kazanları kullanarak 1. ve 2. kazanda tam 6L + 6L denge kur.',
      },
      9: {
        cx: -18,
        s: -1,
        label: 'E: Başhekim Portresi Devre Kilidini Çöz (Gizli Geçit)',
        puzzleKind: 'circuit_slide',
        variant: 2,
        puzzleTitle: 'Kat 9 · Oda 901 · Portre Kasası Devre Aydınlatma',
        puzzleDesc: 'Zorlu devre ağındaki tüm açık hücreleri kıvılcımı kaydırarak enerjiyle doldur.',
      },
      10: {
        cx: -7,
        s: 1,
        label: 'E: Biyo-Güvenlik Kasasını Aç',
        puzzleKind: 'sliding_bolt',
        variant: 1,
        puzzleTitle: 'Kat 10 · Oda 1004 · Biyo-Güvenlik Kasası',
        puzzleDesc: 'Kasayı açmak için laboratuvar sentezini tamamla.',
      },
      11: {
        cx: -7,
        s: 1,
        label: 'E: Çelik Panel Usta Sürgüsünü Çöz (Gizli Geçit)',
        puzzleKind: 'sliding_bolt',
        variant: 2,
        puzzleTitle: 'Kat 11 · Oda 1102 · Usta Çelik Sürgü Kilidi',
        puzzleDesc: '22 hamlelik usta mekanizmadaki tüm plakaları çözüp kızıl sürgüyü sağa çıkar.',
      },
    };

    const lockedSlot: Record<FloorId, { cx: number; s: -1 | 1; reqPuzzle: string; hint: string }> = {
      1: { cx: 6, s: 1, reqPuzzle: 'triage_lights', hint: 'Kilitli: Önce Oda 103’teki Triyaj Boru Ağını çöz.' },
      2: { cx: 18, s: -1, reqPuzzle: 'xray_code', hint: 'Kilitli: Röntgen Teşhis Kodunu (Oda 205 panosu) gir.' },
      3: { cx: 18, s: 1, reqPuzzle: 'icu_sequence', hint: 'Kilitli: Oda 304’teki Yoğun Bakım Çark Kilidini çöz.' },
      4: { cx: 18, s: -1, reqPuzzle: 'surgery_slide', hint: 'Kilitli: Oda 405’teki Cerrahi Demir Sürgü Kilidini çöz.' },
      5: { cx: -6, s: -1, reqPuzzle: 'psych_dial', hint: 'Kilitli: Oda 501’deki Zaman Çark Kadranını çöz.' },
      6: { cx: 18, s: -1, reqPuzzle: 'lab_alchemy', hint: 'Kilitli: Oda 603’teki Kazan Basınç & Sıvı Dengelemeyi tamamla.' },
      7: { cx: 18, s: 1, reqPuzzle: 'quarantine_grid', hint: 'Kilitli: Oda 705’teki Karantina Devre Aydınlatmasını çöz.' },
      8: { cx: 18, s: -1, reqPuzzle: 'neuro_sequence', hint: 'Kilitli: Oda 804’teki 9’lu Pirinç Ok Sürgüsünü çöz.' },
      9: { cx: 6, s: 1, reqPuzzle: 'archive_cipher', hint: 'Kilitli: Oda 907’deki Başhekimlik Kasası 4 haneli duvar kodunu gir.' },
      10: { cx: -14, s: -1, reqPuzzle: 'none', hint: '' },
      11: { cx: -14, s: -1, reqPuzzle: 'none', hint: '' },
    };

    const roomCenters = [-18, -6, 6, 18];
    const hidCfg = hiddenSlot[floor];
    const lockCfg = lockedSlot[floor];

    // Build 8 rooms (4 North s=-1, 4 South s=+1)
    roomCenters.forEach((cx, i) => {
      ([-1, 1] as const).forEach((s) => {
        const doorZ = oz + s * 2;
        const backZ = oz + s * 10;
        const roomNum = floor * 100 + (s < 0 ? i * 2 + 1 : i * 2 + 2);
        const is5139Door = false;
        const isPharmacyDoor = floor === 1 && roomNum === 102;
        const plaqueText = isPharmacyDoor ? '102 · ECZANE' : `${roomNum}`;

        // Front doorway walls (2.4m wide door gap)
        this.addBox(g, floor, cx - 3.6, 1.7, doorZ, 4.8, 3.4, 0.24, wallMat, true);
        this.addBox(g, floor, cx + 3.6, 1.7, doorZ, 4.8, 3.4, 0.24, wallMat, true);
        this.addBox(g, floor, cx, 2.95, doorZ, 2.4, 0.9, 0.24, wallMat, false);
        // Doorframe trim
        this.addBox(g, floor, cx - 1.24, 1.25, doorZ, 0.1, 2.5, 0.3, trimMat, false);
        this.addBox(g, floor, cx + 1.24, 1.25, doorZ, 0.1, 2.5, 0.3, trimMat, false);

        // Room plaque
        const plaque = new THREE.Mesh(
          new THREE.PlaneGeometry(isPharmacyDoor ? 1.75 : 1.15, 0.45),
          makeSignMaterial(
            plaqueText,
            isPharmacyDoor ? 1.75 : 1.15,
            0.45,
            is5139Door ? '#450a0a' : isPharmacyDoor ? '#063326' : '#0f2624',
            is5139Door ? '#fda4af' : isPharmacyDoor ? '#34d399' : '#e2e8f0',
            this.maxAniso
          )
        );
        plaque.position.set(cx, 2.6, doorZ + (s < 0 ? 0.14 : -0.14));
        plaque.rotation.y = s < 0 ? 0 : Math.PI;
        g.add(plaque);

        // Side walls
        this.addBox(g, floor, cx - 6, 1.7, oz + s * 6, 0.24, 3.4, 8, wallMat, true);
        if (i === 3) {
          this.addBox(g, floor, cx + 6, 1.7, oz + s * 6, 0.24, 3.4, 8, wallMat, true);
        }

        // Check if this room has a Hidden Door in its back wall
        const hasHidden = cx === hidCfg.cx && s === hidCfg.s;
        if (hasHidden) {
          // Back wall with a 2.4m secret opening
          this.addBox(g, floor, cx - 3.6, 1.7, backZ, 4.8, 3.4, 0.24, wallMat, true);
          this.addBox(g, floor, cx + 3.6, 1.7, backZ, 4.8, 3.4, 0.24, wallMat, true);
          this.addBox(g, floor, cx, 2.95, backZ, 2.4, 0.9, 0.24, wallMat, false);

          // Build Secret Room Alcove behind backZ (depth 4.6m)
          const secCenterZ = backZ + s * 2.4;
          const secFloor = new THREE.Mesh(
            new THREE.PlaneGeometry(4.6, 4.8),
            new THREE.MeshStandardMaterial({ color: 0x1b2122, roughness: 0.7 })
          );
          secFloor.rotation.x = -Math.PI / 2;
          secFloor.position.set(cx, 0.01, secCenterZ);
          g.add(secFloor);
          this.addBox(g, floor, cx, 3.4, secCenterZ, 4.8, 0.15, 5.0, ceilMat, false);
          this.addBox(g, floor, cx - 2.3, 1.7, secCenterZ, 0.24, 3.4, 4.8, wallMat, true);
          this.addBox(g, floor, cx + 2.3, 1.7, secCenterZ, 0.24, 3.4, 4.8, wallMat, true);
          this.addBox(g, floor, cx, 1.7, backZ + s * 4.8, 4.8, 3.4, 0.24, wallMat, true);

          // Eerie secret room light
          const secLight = new THREE.PointLight(0xfbbf24, 0.9, 7, 1.8);
          secLight.position.set(cx, 2.5, secCenterZ);
          g.add(secLight);

          // Disguised Hidden Door Panel (Group)
          const hdGroup = new THREE.Group();
          hdGroup.position.set(cx, 0, backZ);
          const cabMat = new THREE.MeshStandardMaterial({ color: 0x3b302a, roughness: 0.75, metalness: 0.15 });
          const panelMesh = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.52, 0.28), cabMat);
          panelMesh.position.set(0, 1.26, 0);
          hdGroup.add(panelMesh);

          // Visual tell: faint golden/red crack at bottom + scratch marks on floor
          const crack = new THREE.Mesh(
            new THREE.BoxGeometry(2.1, 0.05, 0.32),
            new THREE.MeshBasicMaterial({ color: 0xf59e0b })
          );
          crack.position.set(0, 0.04, 0);
          hdGroup.add(crack);

          const scratch = new THREE.Mesh(
            new THREE.PlaneGeometry(1.6, 0.9),
            makeSignMaterial('GİZLİ İZLER', 1.6, 0.9, '#191410', '#d97706', this.maxAniso)
          );
          scratch.rotation.x = -Math.PI / 2;
          scratch.position.set(cx, 0.015, backZ - s * 0.75);
          g.add(scratch);

          g.add(hdGroup);
          const hdCollider: Collider = {
            minX: cx - 1.25,
            maxX: cx + 1.25,
            minZ: backZ - 0.22,
            maxZ: backZ + 0.22,
            floor,
            active: true,
          };
          this.colliders.push(hdCollider);

          const hdObj: HiddenDoorObj = {
            id: `hd_${floor}`,
            floor,
            mesh: hdGroup,
            collider: hdCollider,
            closedPos: new THREE.Vector3(cx, 0, backZ),
            openPos: new THREE.Vector3(cx + 2.35, 0, backZ),
            opened: false,
          };
          this.hiddenDoors.push(hdObj);

          this.interactables.push({
            id: `hd_trig_${floor}`,
            floor,
            x: cx,
            z: backZ - s * 0.9,
            radius: 2.4,
            getLabel: () => hidCfg.label,
            isAvailable: () => !hdObj.opened,
            onInteract: () => {
              this.openPuzzle({
                kind: hidCfg.puzzleKind,
                variant: hidCfg.variant,
                title: hidCfg.puzzleTitle,
                description: hidCfg.puzzleDesc,
                onSolve: () => {
                  hdObj.opened = true;
                  hdObj.collider.active = false;
                  this.puzzlesSolved.add(`hd_puzzle_${floor}`);
                  this.audio.playHiddenDoorSlide();
                  this.say('Gizli Kapı', 'Mekanik bulmaca çözüldü! Duvarın arkasından paslı kapı kaydı ve gizli oda açıldı.', true);
                  this.emitSnapshot();
                },
              });
            },
          });

          // Essential Key inside Secret Room!
          const keyDef = this.keys.find((k) => k.floor === floor)!;
          this.spawnKeyPickup(g, floor, cx, secCenterZ, keyDef);
        } else {
          // Exterior back wall with realistic glazed window looking outside into day/night sky
          this.addBox(g, floor, cx, 1.7, backZ, 12, 3.4, 0.24, wallMat, true);

          // Recessed Window Assembly (frame, sill, blinds, sky-reactive glass)
          const winZ = backZ - s * 0.14;
          const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.3 });
          const winGlassMat = new THREE.MeshStandardMaterial({
            color: 0x93c5fd,
            emissive: 0x60a5fa,
            emissiveIntensity: 0.55,
            roughness: 0.12,
            metalness: 0.15,
          });
          this.roomWindowMats.push(winGlassMat);

          const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.45), winGlassMat);
          winGlass.position.set(cx + 0.5, 1.75, winZ);
          winGlass.rotation.y = s > 0 ? Math.PI : 0;
          g.add(winGlass);

          // Window sill & aluminum mullions
          this.addBox(g, floor, cx + 0.5, 0.98, winZ, 3.4, 0.08, 0.18, winFrameMat, false);
          this.addBox(g, floor, cx + 0.5, 2.52, winZ, 3.4, 0.08, 0.14, winFrameMat, false);
          this.addBox(g, floor, cx + 0.5, 1.75, winZ, 0.06, 1.5, 0.08, winFrameMat, false);
          this.addBox(g, floor, cx - 1.15, 1.75, winZ, 0.08, 1.5, 0.08, winFrameMat, false);
          this.addBox(g, floor, cx + 2.15, 1.75, winZ, 0.08, 1.5, 0.08, winFrameMat, false);
        }

        // Locked Door for progression rooms OR Oda 5139
        if (is5139Door) {
          const dMat = new THREE.MeshStandardMaterial({ color: 0x3f1219, metalness: 0.65, roughness: 0.35 });
          const door5139 = this.addBox(g, floor, cx, 1.25, doorZ, 2.35, 2.5, 0.22, dMat, true);
          const pad = new THREE.Mesh(
            new THREE.PlaneGeometry(0.55, 0.35),
            makeSignMaterial('****', 0.55, 0.35, '#000', '#fb7185', this.maxAniso)
          );
          pad.position.set(cx + 0.8, 1.35, doorZ + 0.14);
          g.add(pad);

          const col5139 = this.colliders[this.colliders.length - 1];
          const lock5139: LockedDoorObj = {
            id: 'door_5139',
            floor,
            mesh: door5139,
            collider: col5139,
            closedX: cx,
            openX: cx + 2.3,
            opened: false,
          };
          this.lockedDoors.push(lock5139);

          this.interactables.push({
            id: 'door_5139_pad',
            floor,
            x: cx,
            z: doorZ + 0.85,
            radius: 2.3,
            getLabel: () => 'E: Oda 5139 Şifresini Gir',
            isAvailable: () => !lock5139.opened,
            onInteract: () => {
              this.openPuzzle({
                kind: 'door_5139',
                title: 'Oda 5139 Güvenlik Kilidi',
                description: 'Hastanenin PDA kayıtları ve personel odalarındaki 6 şifre kâğıdından elde ettiğin 6 haneli kodu gir.',
                expectedCode: this.code5139,
                onSolve: () => {
                  lock5139.opened = true;
                  lock5139.collider.active = false;
                  this.puzzlesSolved.add('door_5139');
                  this.audio.playDoorUnlock();
                  this.say('Oda 5139', 'Mühür kırıldı! İçeri girip gerçeği öğrenebilirsin.', true);
                  this.emitSnapshot();
                },
              });
            },
          });

          // Portal trigger inside Oda 5139 doorway
          this.interactables.push({
            id: 'enter_5139_inner',
            floor,
            x: cx,
            z: oz - 5.0,
            radius: 2.4,
            getLabel: () => 'E: Oda 5139’un Derinliğine Gir',
            isAvailable: () => lock5139.opened,
            onInteract: () => this.enterInnerChamber(),
          });
        } else if (cx === lockCfg.cx && s === lockCfg.s && lockCfg.reqPuzzle !== 'none') {
          const ldMat = new THREE.MeshStandardMaterial({ color: 0x2f3b3d, metalness: 0.6, roughness: 0.4 });
          const ldMesh = this.addBox(g, floor, cx, 1.25, doorZ, 2.35, 2.5, 0.2, ldMat, true);
          const colRef = this.colliders[this.colliders.length - 1];
          const ldObj: LockedDoorObj = {
            id: `ld_${floor}`,
            floor,
            mesh: ldMesh,
            collider: colRef,
            closedX: cx,
            openX: cx + 2.3,
            opened: false,
          };
          this.lockedDoors.push(ldObj);

          this.interactables.push({
            id: `ld_trig_${floor}`,
            floor,
            x: cx,
            z: doorZ + (s < 0 ? 0.85 : -0.85),
            radius: 2.3,
            getLabel: () => 'E: Kilitli Kapıyı Dene',
            isAvailable: () => !ldObj.opened,
            onInteract: () => {
              if (this.puzzlesSolved.has(lockCfg.reqPuzzle)) {
                ldObj.opened = true;
                ldObj.collider.active = false;
                this.audio.playDoorUnlock();
                this.say('Kapı', 'Kilit açıldı.');
                this.emitSnapshot();
              } else {
                this.audio.playLockedDoor();
                this.say('Kilitli Kapı', lockCfg.hint);
              }
            },
          });
        }

        // Furnish the room with medical props + Hiding Cabinet (Dolap)
        this.furnishRoom(g, floor, cx, oz, s, roomNum);

        // Staff Duty Room Door + Desk + Collectible Item (if assigned to a doctor or nurse)
        const staffCfg = STAFF_ROOM_CONFIGS.find((cfg) => cfg.floor === floor && cfg.roomNum === roomNum);
        if (staffCfg) {
          this.buildStaffDutyRoom(g, floor, oz, doorZ, staffCfg);
        }
      });
    });

    // Floor-specific medical puzzles, PDAs, NPCs, & Floor Keycards
    this.setupFloorContent(g, floor, oz);

    // Atmospheric dust motes
    const count = 160;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 46;
      pos[i * 3 + 1] = 0.25 + Math.random() * 2.9;
      pos[i * 3 + 2] = oz + (Math.random() - 0.5) * 20;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: meta.lightHex, size: 0.045, transparent: true, opacity: 0.4, depthWrite: false })
    );
    g.add(dust);
    this.dustPoints[floor] = dust;
  }

  private updateElevatorDisplayCanvas(
    rig: FloorElevatorRig,
    label: string,
    dir: 'up' | 'down' | 'idle'
  ): void {
    const key = `${label}_${dir}`;
    if (rig.lastDisplayKey === key) return;
    rig.lastDisplayKey = key;

    const ctx = rig.displayCtx;
    const w = rig.displayCanvas.width;
    const h = rig.displayCanvas.height;
    ctx.fillStyle = '#071112';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = dir === 'idle' ? '#2dd4bf' : '#f59e0b';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    const arrow = dir === 'up' ? '▲' : dir === 'down' ? '▼' : '●';
    ctx.fillStyle = dir === 'idle' ? '#5eead4' : '#fbbf24';
    ctx.font = 'bold 46px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(arrow, 22, h / 2);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 52px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(label === 'B' ? 'BODRUM' : `KAT ${label}`, w - 22, h / 2 + 2);

    rig.displayTex.needsUpdate = true;
  }

  private buildElevatorAssembly(
    g: THREE.Group,
    floor: FloorId,
    oz: number,
    wallMat: THREE.Material,
    trimMat: THREE.Material
  ): void {
    // Split East outer wall around 2.5m-wide elevator doorway (x = 24.2, z = oz)
    this.addBox(g, floor, 24.2, 1.7, oz - 6.15, 0.4, 3.4, 9.7, wallMat, true);
    this.addBox(g, floor, 24.2, 1.7, oz + 6.15, 0.4, 3.4, 9.7, wallMat, true);
    this.addBox(g, floor, 24.2, 2.975, oz, 0.4, 0.85, 2.6, wallMat, false);

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x8f9fa3,
      metalness: 0.82,
      roughness: 0.24,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: 0x263133,
      metalness: 0.65,
      roughness: 0.35,
    });
    const cabinWallMat = new THREE.MeshStandardMaterial({
      color: 0x627075,
      metalness: 0.68,
      roughness: 0.32,
    });
    const cabinFloorMat = new THREE.MeshStandardMaterial({
      color: 0x1e2528,
      metalness: 0.22,
      roughness: 0.65,
    });
    const doorGlassMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      metalness: 0.2,
      roughness: 0.12,
    });

    // Brushed-steel elevator portal frame, glowing guide strips & sill
    this.addBox(g, floor, 23.98, 1.28, oz - 1.28, 0.34, 2.56, 0.14, steelMat, false);
    this.addBox(g, floor, 23.98, 1.28, oz + 1.28, 0.34, 2.56, 0.14, steelMat, false);
    this.addBox(g, floor, 23.98, 2.58, oz, 0.34, 0.14, 2.7, steelMat, false);
    this.addBox(g, floor, 24.06, 0.015, oz, 0.36, 0.03, 2.48, steelMat, false);

    // Glowing cyan portal edge strips + backlit ASANSÖR sign so elevator is visible down the entire corridor (even in Kat 10 fog)
    const portalStripMat = new THREE.MeshBasicMaterial({ color: 0x5eead4 });
    const stripL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.48, 0.05), portalStripMat);
    stripL.position.set(23.81, 1.26, oz - 1.28);
    const stripR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.48, 0.05), portalStripMat);
    stripR.position.set(23.81, 1.26, oz + 1.28);
    const headerSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.4),
      makeSignMaterial('ASANSÖR', 1.9, 0.4, '#07221f', '#5eead4', this.maxAniso)
    );
    headerSign.position.set(23.78, 3.14, oz);
    headerSign.rotation.y = -Math.PI / 2;

    // Dedicated emergency-powered elevator lobby lamp & light (independent of floor flickering/breaker)
    const hallBulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.04, 1.35),
      new THREE.MeshBasicMaterial({ color: 0xccfbf1 })
    );
    hallBulb.position.set(22.65, 3.34, oz);
    const hallLight = new THREE.PointLight(0x99f6e4, 1.55, 16, 1.35);
    hallLight.position.set(22.55, 2.95, oz);
    g.add(stripL, stripR, headerSign, hallBulb, hallLight);

    // Dynamic LED Digital Floor Indicator (shared canvas texture for outer & inner header)
    const displayCanvas = document.createElement('canvas');
    displayCanvas.width = 320;
    displayCanvas.height = 96;
    const displayCtx = displayCanvas.getContext('2d')!;
    const displayTex = new THREE.CanvasTexture(displayCanvas);
    displayTex.anisotropy = this.maxAniso;
    const displayMat = new THREE.MeshBasicMaterial({ map: displayTex });

    const outerDisplay = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.4), displayMat);
    outerDisplay.position.set(23.79, 2.75, oz);
    outerDisplay.rotation.y = -Math.PI / 2;
    g.add(outerDisplay);

    const innerDisplay = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.34), displayMat);
    innerDisplay.position.set(24.24, 2.34, oz);
    innerDisplay.rotation.y = Math.PI / 2;
    g.add(innerDisplay);

    // Exterior Call Button Box (x = 23.83, z = oz + 1.52)
    const callPlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.2), darkTrimMat);
    callPlate.position.set(23.83, 1.28, oz + 1.52);
    const callLedMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const callBtn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.08), callLedMat);
    callBtn.position.set(23.81, 1.32, oz + 1.52);
    const callArrow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.12),
      makeSignMaterial('▲ ▼', 0.16, 0.12, '#11191b', '#e2e8f0', this.maxAniso)
    );
    callArrow.position.set(23.79, 1.18, oz + 1.52);
    callArrow.rotation.y = -Math.PI / 2;
    g.add(callPlate, callBtn, callArrow);

    // Two Sliding Double-Door Leaves (x = 24.08)
    const makeElevDoorLeaf = (isRight: boolean) => {
      const leaf = new THREE.Group();
      // Left-side steel slab
      const slabLeft = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.48, 0.44), steelMat);
      slabLeft.position.set(0, 1.24, -0.37);
      // Right-side steel slab
      const slabRight = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.48, 0.44), steelMat);
      slabRight.position.set(0, 1.24, 0.37);
      // Top & bottom door rails around glass vision slit
      const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48, 0.3), steelMat);
      topCap.position.set(0, 2.24, 0);
      const botCap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.96, 0.3), steelMat);
      botCap.position.set(0, 0.48, 0);
      // Frosted vertical vision slit (lets player see cabin & shaft motion bars!)
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.04, 0.28), doorGlassMat);
      slit.position.set(0, 1.48, 0);
      // Rubber meeting edge gasket
      const gasket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.48, 0.04), darkTrimMat);
      gasket.position.set(0, 1.24, isRight ? -0.59 : 0.59);
      leaf.add(slabLeft, slabRight, topCap, botCap, slit, gasket);
      return leaf;
    };

    const doorL = makeElevDoorLeaf(false);
    doorL.position.set(24.08, 0, oz - 0.61);
    const doorR = makeElevDoorLeaf(true);
    doorR.position.set(24.08, 0, oz + 0.61);
    g.add(doorL, doorR);

    const doorCollider: Collider = {
      minX: 23.92,
      maxX: 24.22,
      minZ: oz - 1.28,
      maxZ: oz + 1.28,
      floor,
      active: true,
    };
    this.colliders.push(doorCollider);

    // Shaft Motion Curtain (hidden when idle; visible outside closed doors ONLY while elevator is moving!)
    const shaftBackdrop = new THREE.Group();
    shaftBackdrop.visible = false;
    const shaftWall = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.7),
      new THREE.MeshBasicMaterial({ color: 0x05090b })
    );
    shaftWall.position.set(23.96, 1.35, oz);
    shaftWall.rotation.y = Math.PI / 2;
    shaftBackdrop.add(shaftWall);

    const shaftBarsGroup = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
    const shaftGlowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    for (let by = -2; by <= 6; by += 0.9) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 2.4), beamMat);
      beam.position.set(23.98, by, oz);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.45), shaftGlowMat);
      glow.position.set(23.99, by + 0.42, oz);
      shaftBarsGroup.add(beam, glow);
    }
    shaftBackdrop.add(shaftBarsGroup);
    g.add(shaftBackdrop);

    // Walkable 3D Elevator Cabin (x = 24.20..27.15, z = oz ± 1.56, height = 2.86m)
    const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.06, 3.16), cabinFloorMat);
    cabFloor.position.set(25.68, 0.02, oz);
    const cabCeil = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.14, 3.16), trimMat);
    cabCeil.position.set(25.68, 2.86, oz);
    const cabLightPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.04, 1.65),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
    );
    cabLightPanel.position.set(25.68, 2.77, oz);
    g.add(cabFloor, cabCeil, cabLightPanel);

    const cabinLight = new THREE.PointLight(0xfffbeb, 1.35, 7, 1.4);
    cabinLight.position.set(25.65, 2.52, oz);
    g.add(cabinLight);

    // Cabin Solid Enclosure Walls + Colliders
    this.addBox(g, floor, 27.14, 1.44, oz, 0.2, 2.88, 3.24, cabinWallMat, true);
    this.addBox(g, floor, 25.68, 1.44, oz - 1.56, 3.05, 2.88, 0.18, cabinWallMat, true);
    this.addBox(g, floor, 25.68, 1.44, oz + 1.56, 3.05, 2.88, 0.18, cabinWallMat, true);

    // Cabin Handrails & Back Mirror
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.4), steelMat);
    backRail.position.set(26.95, 0.92, oz);
    const northRail = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 0.06), steelMat);
    northRail.position.set(25.7, 0.92, oz - 1.4);
    const southRail = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 0.06), steelMat);
    southRail.position.set(25.7, 0.92, oz + 1.4);
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 1.15, 1.45),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.94, roughness: 0.08 })
    );
    mirror.position.set(27.01, 1.62, oz);
    g.add(backRail, northRail, southRail, mirror);

    // Interior Numbered Floor Button Console (South Cabin Wall near Door: x = 24.88, z = oz + 1.44)
    const consoleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.07), darkTrimMat);
    consoleFrame.position.set(24.88, 1.32, oz + 1.44);
    const consoleSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.14),
      makeSignMaterial('KAT TUŞLARI', 0.36, 0.14, '#0b1818', '#7fe0d0', this.maxAniso)
    );
    consoleSign.position.set(24.88, 1.7, oz + 1.4);
    consoleSign.rotation.y = Math.PI;
    g.add(consoleFrame, consoleSign);

    const activeDotMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const idleDotMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const lockDotMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
    for (let i = 0; i < 11; i++) {
      const btnFloor = (11 - i) as FloorId;
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 24.8 + col * 0.16;
      const by = 1.58 - row * 0.095;
      const dotMat = btnFloor === floor ? activeDotMat : btnFloor === 1 ? idleDotMat : lockDotMat;
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12), dotMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(bx, by, oz + 1.4);
      g.add(btn);
    }

    const rig: FloorElevatorRig = {
      floor,
      oz,
      doorL,
      doorR,
      doorCollider,
      callLedMat,
      cabinLight,
      shaftBackdrop,
      shaftBarsGroup,
      displayCanvas,
      displayCtx,
      displayTex,
      lastDisplayKey: '',
    };
    this.updateElevatorDisplayCanvas(rig, String(floor), 'idle');
    this.elevators[floor] = rig;

    // Exterior Call Button / Open-Doorway Entry Interactable (outside cabin)
    this.interactables.push({
      id: `elev_call_${floor}`,
      floor,
      x: 23.2,
      z: oz,
      radius: 2.55,
      getLabel: () =>
        this.elevatorDoorsTargetOpen
          ? 'E: Asansöre Gir ve Kat Seç'
          : 'E: Asansör Kapısını Aç',
      isAvailable: () => this.elevatorPhase === 'idle' && this.player.x < 24.06,
      onInteract: () => {
        if (!this.elevatorDoorsTargetOpen) {
          this.elevatorDoorsTargetOpen = true;
          this.audio.playElevatorDing();
          this.audio.playAutoSlidingDoor();
          this.say('Asansör', 'Çift kapı açılıyor. İçeri girip kat numaralarına basabilirsin.');
          this.emitSnapshot();
          return;
        }
        // Doors are already open: step cleanly inside cabin and open floor keypad
        this.player.x = 25.4;
        this.player.z = oz;
        this.player.yaw = Math.PI / 2;
        this.audio.playPuzzleClick(620);
        this.elevatorOpen = true;
        this.exitLock();
        this.emitSnapshot();
      },
    });

    // Interior Floor Panel Interactable (inside cabin)
    this.interactables.push({
      id: `elev_panel_${floor}`,
      floor,
      x: 25.4,
      z: oz,
      radius: 2.8,
      getLabel: () => 'E: Kat Numarasına Bas (Asansör Paneli)',
      isAvailable: () => this.elevatorPhase === 'idle' && this.player.x >= 23.95,
      onInteract: () => {
        this.audio.playPuzzleClick(620);
        this.elevatorOpen = true;
        this.exitLock();
        this.emitSnapshot();
      },
    });
  }

  private buildFloorInfrastructure(g: THREE.Group, floor: FloorId, oz: number): void {
    // 1. Ceiling-mounted Hospital PA Intercom Speakers
    const spkBodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.45 });
    const spkGrilleMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    [-12, 12].forEach((sx) => {
      const spk = new THREE.Group();
      spk.position.set(sx, 3.24, oz - 1.55);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.2), spkBodyMat);
      const grille = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.16), spkGrilleMat);
      grille.position.z = 0.105;
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.03, 0.02),
        new THREE.MeshBasicMaterial({ color: 0x2dd4bf })
      );
      led.position.set(0.15, -0.07, 0.105);
      spk.add(box, grille, led);
      g.add(spk);
    });

    // 2. Ceiling Emergency Code Strobe Beacons (3 glowing domes + 1 central PointLight per floor)
    const beaconBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
    [-12, 0, 12].forEach((bx, idx) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.08, 12), beaconBaseMat);
      base.position.set(bx, 3.36, oz + 1.15);
      const domeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), domeMat);
      dome.position.set(bx, 3.28, oz + 1.15);
      g.add(base, dome);

      let bLight: THREE.PointLight | undefined;
      if (idx === 1) {
        bLight = new THREE.PointLight(0xef4444, 0, 28, 1.4);
        bLight.position.set(0, 3.05, oz + 1.15);
        g.add(bLight);
      }
      this.emergencyBeacons.push({
        floor,
        light: bLight,
        domeMat,
        phase: idx * 1.4 + floor * 0.5,
      });
    });

    // 3. Wall-mounted Generator Breaker Box near East Elevator Hall (x = 22.4, z = oz - 1.88)
    const bx = 22.4;
    const bz = oz - 1.88;
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 });
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.82, 0.16), boxMat);
    cabinet.position.set(bx, 1.45, bz);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54, 0.18),
      makeSignMaterial('SİGORTA PANOSU', 0.54, 0.18, '#0f172a', '#fbbf24', this.maxAniso)
    );
    sign.position.set(bx, 1.74, bz + 0.085);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const ledMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.03), ledMat);
    ledMesh.position.set(bx + 0.16, 1.52, bz + 0.085);

    const lever = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.05, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
    );
    lever.position.set(bx - 0.12, 1.38, bz + 0.1);
    lever.rotation.x = -0.35;
    g.add(cabinet, sign, ledMesh, lever);

    this.breakerBoxes.push({ floor, ledMat, lever });

    this.interactables.push({
      id: `breaker_${floor}`,
      floor,
      x: bx,
      z: bz + 0.9,
      radius: 2.3,
      getLabel: () => `E: Kat ${floor} Jeneratör Sigortasını Kaldır`,
      isAvailable: () => this.trippedBreakerFloors.has(floor),
      onInteract: () => this.resetFloorBreaker(floor),
    });
  }

  private furnishRoom(
    g: THREE.Group,
    floor: FloorId,
    cx: number,
    oz: number,
    s: -1 | 1,
    roomNum: number
  ): void {
    const mattressMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });
    const blanketMat = new THREE.MeshStandardMaterial({ color: 0x3b6e8c, roughness: 0.8 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.3 });
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x4b5c61, metalness: 0.35, roughness: 0.55 });
    const cabTrimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 });

    if (floor === 1 && roomNum === 102) {
      this.buildPharmacyRoom(g, cx, oz, s);
    } else {
      // Multi-part Realistic Hospital Bed (frame, mattress, blanket, pillow, headboard/footboard, side rails)
      const bedZ = oz + s * 6.8;
      const bedX = cx + 3.2;
      this.addBox(g, floor, bedX, 0.4, bedZ, 1.48, 0.18, 2.65, frameMat, true);
      this.addBox(g, floor, bedX, 0.56, bedZ, 1.36, 0.16, 2.48, mattressMat, false);
      this.addBox(g, floor, bedX, 0.65, bedZ - s * 0.25, 1.38, 0.06, 1.65, blanketMat, false);
      // Pillow
      this.addBox(g, floor, bedX, 0.69, bedZ + s * 0.88, 0.78, 0.12, 0.42, mattressMat, false);
      // Headboard & Footboard
      this.addBox(g, floor, bedX, 0.82, bedZ + s * 1.28, 1.44, 0.65, 0.08, frameMat, false);
      this.addBox(g, floor, bedX, 0.7, bedZ - s * 1.28, 1.44, 0.45, 0.08, frameMat, false);
      // Safety side rail
      this.addBox(g, floor, bedX - 0.7, 0.76, bedZ, 0.05, 0.28, 1.4, frameMat, false);

      // Bedside EKG Monitor Cart (wheeled base, stand, housing, glowing EKG waveform screen)
      const ekgGroup = new THREE.Group();
      ekgGroup.position.set(cx + 1.9, 0, oz + s * 7.6);
      const ekgBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 10), frameMat);
      ekgBase.position.y = 0.03;
      const ekgPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.15, 8), frameMat);
      ekgPole.position.y = 0.6;
      const ekgBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.34, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.3 })
      );
      ekgBox.position.y = 1.28;
      const ekgScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), this.sharedEkgMat);
      ekgScreen.position.set(0, 1.28, s > 0 ? -0.115 : 0.115);
      if (s > 0) ekgScreen.rotation.y = Math.PI;
      ekgGroup.add(ekgBase, ekgPole, ekgBox, ekgScreen);
      g.add(ekgGroup);

      // IV Stand next to bed (composite 4-part)
      const ivGroup = new THREE.Group();
      ivGroup.position.set(cx + 1.9, 0, oz + s * 5.8);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 8), frameMat);
      pole.position.y = 0.95;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 8), frameMat);
      base.position.y = 0.03;
      const hookBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.03), frameMat);
      hookBar.position.y = 1.88;
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.24, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x99e6ff, transparent: true, opacity: 0.65 })
      );
      bag.position.set(0.12, 1.72, 0);
      ivGroup.add(pole, base, hookBar, bag);
      g.add(ivGroup);

      // Populate designated patient ward beds with sleeping & injured patients!
      const injuredBedRooms = new Set([104, 108, 206, 303, 401, 404, 601]);
      const wardBedRooms = new Set([104, 108, 206, 208, 303, 305, 306, 401, 404, 504, 506, 601, 703, 801]);
      if (wardBedRooms.has(roomNum)) {
        this.spawnBedPatient(g, floor, bedX, bedZ, s, roomNum, injuredBedRooms.has(roomNum));
      }
    }

    // Detailed Hiding Wardrobe / Medical Locker (Dolap) on left wall
    const cabX = cx - 4.1;
    const cabZ = oz + s * 6.2;
    this.addBox(g, floor, cabX, 1.0, cabZ, 1.1, 2.0, 0.82, cabMat, true);
    this.addBox(g, floor, cabX, 2.04, cabZ, 1.16, 0.08, 0.88, cabTrimMat, false);
    const slit = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 1.82, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    slit.position.set(cabX + 0.555, 1.0, cabZ);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.04), cabTrimMat);
    handle.position.set(cabX + 0.57, 1.05, cabZ + 0.14);
    g.add(slit, handle);

    this.interactables.push({
      id: `hide_${floor}_${cx}_${s}`,
      floor,
      x: cabX + 0.95,
      z: cabZ,
      radius: 2.1,
      getLabel: () => (this.isHiding ? 'E: Dolaptan Çık' : 'E: Dolaba Saklan'),
      isAvailable: () => true,
      onInteract: () => {
        if (this.isHiding) {
          this.exitHide();
        } else {
          this.enterHide(cabX, cabZ);
        }
      },
    });
  }

  private buildPharmacyRoom(g: THREE.Group, cx: number, oz: number, s: -1 | 1): void {
    const floor: FloorId = 1;
    const counterBaseMat = new THREE.MeshStandardMaterial({ color: 0x0f3b36, roughness: 0.45 });
    const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.1 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xa7f3d0,
      transparent: true,
      opacity: 0.34,
      roughness: 0.12,
      metalness: 0.2,
    });
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.5 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.3 });

    // Glowing Green Pharmacy Cross (+) on Door Header & Inside Back Wall
    const crossMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    [-s * 0.22, s * 0.22].forEach((offset, idx) => {
      if (idx === 0) {
        const doorCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.06), crossMat);
        doorCrossV.position.set(cx + 1.5, 2.2, oz + s * 1.85);
        const doorCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.06), crossMat);
        doorCrossH.position.set(cx + 1.5, 2.2, oz + s * 1.85);
        g.add(doorCrossV, doorCrossH);
      } else {
        const wallCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.06), crossMat);
        wallCrossV.position.set(cx + 0.8, 2.35, oz + s * 9.8);
        const wallCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.06), crossMat);
        wallCrossH.position.set(cx + 0.8, 2.35, oz + s * 9.8);
        g.add(wallCrossV, wallCrossH);
      }
    });

    const pharmSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.62),
      makeSignMaterial(['NÖBETÇİ ECZANE', 'İLAÇ & İLK YARDIM'], 2.6, 0.62, '#042f2e', '#34d399', this.maxAniso)
    );
    pharmSign.position.set(cx + 0.8, 1.72, oz + s * 9.8);
    pharmSign.rotation.y = Math.PI;
    g.add(pharmSign);

    const pharmLight = new THREE.PointLight(0x34d399, 0.85, 8.5, 1.5);
    pharmLight.position.set(cx + 0.6, 2.75, oz + s * 5.8);
    g.add(pharmLight);

    // Main Pharmacy Counter + Protective Glass Partition
    const cntX = cx + 1.1;
    const cntZ = oz + s * 5.9;
    this.addBox(g, floor, cntX, 0.5, cntZ, 3.3, 1.0, 0.82, counterBaseMat, true);
    this.addBox(g, floor, cntX, 1.04, cntZ, 3.4, 0.08, 0.92, counterTopMat, false);
    // Glass partition with pickup gap in center
    this.addBox(g, floor, cntX - 1.15, 1.48, cntZ - s * 0.34, 0.95, 0.8, 0.04, glassMat, false);
    this.addBox(g, floor, cntX + 1.15, 1.48, cntZ - s * 0.34, 0.95, 0.8, 0.04, glassMat, false);
    this.addBox(g, floor, cntX, 1.84, cntZ - s * 0.34, 3.25, 0.08, 0.06, steelMat, false);

    // Counter Terminal Screen
    const posBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.05), steelMat);
    posBody.position.set(cntX - 0.85, 1.24, cntZ + 0.15);
    const posScr = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.22), this.sharedEkgMat);
    posScr.position.set(cntX - 0.85, 1.24, cntZ + 0.12);
    posScr.rotation.y = Math.PI;
    g.add(posBody, posScr);

    // Tall Medicine Shelving Unit along Back Wall (z = oz + 9.4)
    const rackX = cx + 1.1;
    const rackZ = oz + s * 9.35;
    this.addBox(g, floor, rackX, 1.15, rackZ, 4.6, 2.3, 0.55, shelfMat, true);
    const boxPalette = [0x10b981, 0x38bdf8, 0xf59e0b, 0xef4444, 0xf8fafc, 0xa78bfa];
    const medMats = boxPalette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }));
    for (let row = 0; row < 4; row++) {
      const sy = 0.48 + row * 0.48;
      this.addBox(g, floor, rackX, sy - 0.12, rackZ - 0.05, 4.5, 0.04, 0.58, steelMat, false);
      for (let col = 0; col < 10; col++) {
        const bx = rackX - 1.95 + col * 0.43;
        const m = medMats[(row * 5 + col) % medMats.length];
        if (col % 3 === 0) {
          const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8), m);
          bottle.position.set(bx, sy, rackZ - 0.24);
          g.add(bottle);
        } else {
          const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.18), m);
          pack.position.set(bx, sy, rackZ - 0.24);
          g.add(pack);
        }
      }
    }

    // East-side Medicine Rack (x = cx + 5.4, z = oz + 6.9)
    const sideRackX = cx + 5.4;
    const sideRackZ = oz + s * 6.9;
    this.addBox(g, floor, sideRackX, 1.1, sideRackZ, 0.55, 2.2, 3.2, shelfMat, true);
    for (let row = 0; row < 3; row++) {
      const sy = 0.6 + row * 0.55;
      for (let k = 0; k < 5; k++) {
        const pack = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.18, 0.34),
          medMats[(row + k * 2) % medMats.length]
        );
        pack.position.set(sideRackX - 0.22, sy, sideRackZ - 1.15 + k * 0.58);
        g.add(pack);
      }
    }

    // Small corner side table inside Oda 102 holding PDA #0
    const pdaTableX = cx + 4.4;
    const pdaTableZ = oz + s * 3.8;
    this.addBox(g, floor, pdaTableX, 0.4, pdaTableZ, 0.9, 0.8, 0.9, counterBaseMat, true);
    this.addBox(g, floor, pdaTableX, 0.81, pdaTableZ, 0.94, 0.04, 0.94, counterTopMat, false);

    // Interactive First-Aid & Painkiller Pickup on the Pharmacy Counter!
    const kitGroup = new THREE.Group();
    kitGroup.position.set(cntX + 0.35, 1.18, cntZ - s * 0.1);
    const kitBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.18, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x10b981, emissiveIntensity: 0.35, roughness: 0.35 })
    );
    const kitCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.16), crossMat);
    kitCrossV.position.y = 0.095;
    const kitCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.05), crossMat);
    kitCrossH.position.y = 0.095;
    kitGroup.add(kitBox, kitCrossV, kitCrossH);
    g.add(kitGroup);

    this.interactables.push({
      id: 'pharmacy_medkit',
      floor,
      x: cntX + 0.35,
      z: cntZ - s * 1.05,
      radius: 2.5,
      getLabel: () => 'E: Eczaneden İlk Yardım & Ağrı Kesici Seti Al',
      isAvailable: () => true,
      onInteract: () => {
        this.pharmacyKits = Math.min(5, Math.max(this.pharmacyKits + 2, 3));
        this.flashlightBattery = Math.min(100, this.flashlightBattery + 35);
        this.audio.playKeyPickup();
        this.say(
          'Nöbetçi Eczane',
          `İlk Yardım & Ağrı Kesici Seti alındı (Stok: ${this.pharmacyKits}) ve fener pili +35% yenilendi! Yaralı hastalara götürüp pansuman yapabilirsin.`
        );
        this.saveGame(true);
        this.emitSnapshot();
      },
    });
  }

  private spawnBedPatient(
    g: THREE.Group,
    floor: FloorId,
    bedX: number,
    bedZ: number,
    s: -1 | 1,
    roomNum: number,
    injured: boolean
  ): void {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xefc6a6, roughness: 0.72 });
    const gownMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.8 });
    const gauzeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
    const bloodSpotMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
    const hairColors = [0x2a1d15, 0x4b3621, 0x1e293b, 0x6b4423, 0x94a3b8];
    const hairMat = new THREE.MeshStandardMaterial({
      color: hairColors[roomNum % hairColors.length],
      roughness: 0.85,
    });

    const patGroup = new THREE.Group();
    patGroup.position.set(bedX, 0.72, bedZ);

    // Chest / shoulders peeking above blanket near pillow end
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.42), gownMat);
    chest.position.set(0, 0.02, s * 0.48);
    patGroup.add(chest);

    // Resting arms alongside body
    [-0.34, 0.34].forEach((ax, idx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.62), gownMat);
      arm.position.set(ax, 0.0, s * 0.15);
      patGroup.add(arm);
      if (injured && idx === 1) {
        const cast = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.42), gauzeMat);
        cast.position.set(ax, 0.01, s * 0.06);
        patGroup.add(cast);
      }
    });

    // Head on pillow
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.34), skinMat);
    head.position.set(0, 0.12, s * 0.86);
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.22), hairMat);
    hair.position.set(0, 0.22, s * 0.95);
    patGroup.add(head, hair);

    if (injured) {
      // Visible white gauze bandage wrapped around forehead + subtle red spot
      const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.345, 0.11, 0.365), gauzeMat);
      wrap.position.set(0, 0.18, s * 0.86);
      const spot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), bloodSpotMat);
      spot.position.set(0.08, 0.18, s > 0 ? s * 0.67 : s * 1.05);
      patGroup.add(wrap, spot);
    }

    g.add(patGroup);

    // Interactive bedside check on key injured patient rooms
    if (injured && (roomNum === 104 || roomNum === 206 || roomNum === 404)) {
      const pid = `bed_${roomNum}`;
      this.interactables.push({
        id: `bed_pat_${roomNum}`,
        floor,
        x: bedX - 1.25,
        z: bedZ,
        radius: 2.3,
        getLabel: () =>
          this.treatedPatients.has(pid)
            ? `E: Oda ${roomNum} Yaralı Hastayı Kontrol Et (Pansumanlı)`
            : this.pharmacyKits > 0
            ? `E: Oda ${roomNum} Yaralı Hastaya Eczane Pansumanı Yap`
            : `E: Oda ${roomNum} Yatan Yaralı Hastaya Bak`,
        isAvailable: () => true,
        onInteract: () => {
          if (this.treatedPatients.has(pid)) {
            this.audio.playNpcVoice('male');
            this.say(`Oda ${roomNum} · Yaralı Hasta`, 'Pansumanım yapıldı, ağrım azaldı. Teşekkür ederim...');
            return;
          }
          if (this.pharmacyKits > 0) {
            this.pharmacyKits--;
            this.treatedPatients.add(pid);
            this.flashlightBattery = Math.min(100, this.flashlightBattery + 20);
            this.audio.playKeyPickup();
            this.say(
              `Oda ${roomNum} · Pansuman Yapıldı`,
              'Eczane setiyle yarasını sardın ve ağrı kesici verdin! Hasta rahatladı (Fener pili +20%).'
            );
            this.saveGame(true);
            this.emitSnapshot();
          } else {
            this.audio.playNpcVoice('male');
            this.say(
              `Oda ${roomNum} · Yaralı Hasta`,
              'İnleyerek: "Çok ağrım var... Zemin kattaki Eczane (Oda 102) bankosundan ilk yardım seti getirebilir misin?"'
            );
          }
        },
      });
    }
  }

  private spawnKeyPickup(g: THREE.Group, floor: FloorId, x: number, z: number, keyDef: KeyDef): void {
    const keyGroup = new THREE.Group();
    keyGroup.position.set(x, 0.95, z);

    const goldMat = new THREE.MeshStandardMaterial({
      color: keyDef.color,
      metalness: 0.92,
      roughness: 0.18,
      emissive: keyDef.color,
      emissiveIntensity: 0.35,
    });

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 18), goldMat);
    ring.position.y = 0.18;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.04), goldMat);
    shaft.position.y = 0;
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.04), goldMat);
    tooth1.position.set(0.06, -0.1, 0);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.04), goldMat);
    tooth2.position.set(0.05, -0.04, 0);
    keyGroup.add(ring, shaft, tooth1, tooth2);

    const pt = new THREE.PointLight(keyDef.color, 0.9, 4.5);
    pt.position.y = 0.25;
    keyGroup.add(pt);
    g.add(keyGroup);

    this.rotatingMeshes.push({ mesh: keyGroup, floor, speed: 1.8, bob: true, baseY: 0.95 });
    this.worldSyncCallbacks.push(() => {
      keyGroup.visible = !keyDef.found;
    });

    this.interactables.push({
      id: `pickup_${keyDef.id}`,
      floor,
      x,
      z,
      radius: 2.2,
      getLabel: () => `E: ${keyDef.name} Al`,
      isAvailable: () => !keyDef.found,
      onInteract: () => {
        keyDef.found = true;
        keyGroup.visible = false;
        this.audio.playKeyPickup();
        const count = this.keys.filter((k) => k.found).length;
        this.say('Anahtar Bulundu', `${keyDef.name} envanterine eklendi (${count}/${this.keys.length}). Kaçış için bu anahtar şart!`);
        this.saveGame(true);
        this.emitSnapshot();
      },
    });
  }

  private spawnFloorCard(g: THREE.Group, floor: FloorId, targetFloor: FloorId, x: number, z: number, label: string): void {
    const cardGroup = new THREE.Group();
    cardGroup.position.set(x, 0.95, z);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 0.7,
      metalness: 0.5,
      roughness: 0.25,
    });
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.03), mat);
    const l = new THREE.PointLight(0x2dd4bf, 0.75, 4);
    cardGroup.add(card, l);
    g.add(cardGroup);

    this.rotatingMeshes.push({ mesh: cardGroup, floor, speed: 2.1, bob: true, baseY: 0.95 });
    this.worldSyncCallbacks.push(() => {
      cardGroup.visible = !this.unlockedFloors.has(targetFloor);
    });

    this.interactables.push({
      id: `card_to_${targetFloor}`,
      floor,
      x,
      z,
      radius: 2.2,
      getLabel: () => `E: Kat ${targetFloor} Asansör Kartını Al`,
      isAvailable: () => !this.unlockedFloors.has(targetFloor),
      onInteract: () => {
        this.unlockedFloors.add(targetFloor);
        cardGroup.visible = false;
        this.audio.playKeyPickup();
        this.say('Asansör Erişimi', `${label} — Artık asansörle Kat ${targetFloor}’e çıkabilirsin!`);
        this.saveGame(true);
        this.emitSnapshot();
      },
    });
  }

  private spawnPDA(g: THREE.Group, floor: FloorId, pdaIdx: number, x: number, z: number): void {
    const clue = PDA_CLUES[pdaIdx];
    const pdaMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.06, 0.52),
      new THREE.MeshStandardMaterial({
        color: 0x00ffd0,
        emissive: 0x00cca5,
        emissiveIntensity: 0.85,
      })
    );
    pdaMesh.position.set(x, 0.85, z);
    const l = new THREE.PointLight(0x00ffd0, 0.6, 3.5);
    pdaMesh.add(l);
    g.add(pdaMesh);

    this.interactables.push({
      id: `pda_${pdaIdx}`,
      floor,
      x,
      z,
      radius: 2.2,
      getLabel: () => 'E: PDA Kaydını Oku',
      isAvailable: () => true,
      onInteract: () => {
        this.pdaFound.add(pdaIdx);
        pdaMesh.material.emissiveIntensity = 0.2;
        this.audio.playPuzzleClick(880);
        this.say('PDA Kaydı', clue.text);
        this.emitSnapshot();
      },
    });
  }

  private spawnTerminal(
    g: THREE.Group,
    floor: FloorId | 99 | 100,
    x: number,
    z: number,
    colorHex: number,
    labelText: string,
    promptLabel: string,
    onActivate: () => void,
    facing: 'south' | 'north' = 'south'
  ): void {
    const term = new THREE.Group();
    term.position.set(x, 0, z);
    if (facing === 'north') {
      term.rotation.y = Math.PI;
    }
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e292c, metalness: 0.65, roughness: 0.4 });
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.55), bodyMat);
    pedestal.position.y = 0.575;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.42),
      makeSignMaterial(labelText, 0.7, 0.42, '#041210', `#${colorHex.toString(16).padStart(6, '0')}`, this.maxAniso)
    );
    screen.position.set(0, 1.45, 0.22);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.5, 0.08), bodyMat);
    frame.position.set(0, 1.45, 0.17);
    const beacon = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.045, 0.05),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
    beacon.position.set(0, 1.72, 0.2);
    term.add(pedestal, frame, screen, beacon);

    // Keep floor 100 strictly within WebGL PointLight limits (corridor/vault lights cover the room)
    if (floor !== 100) {
      const glow = new THREE.PointLight(colorHex, 0.8, 4.5);
      glow.position.set(0, 1.5, 0.45);
      term.add(glow);
    }
    g.add(term);

    this.colliders.push({
      minX: x - 0.45,
      maxX: x + 0.45,
      minZ: z - 0.3,
      maxZ: z + 0.3,
      floor,
      active: true,
    });

    this.interactables.push({
      id: `term_${floor}_${x}_${z}`,
      floor,
      x,
      z: facing === 'north' ? z - 0.85 : z + 0.85,
      radius: 2.3,
      getLabel: () => promptLabel,
      isAvailable: () => true,
      onInteract: onActivate,
    });
  }

  private setupFloorContent(g: THREE.Group, floor: FloorId, oz: number): void {
    if (floor === 1) {
      // Paramedik Barış right outside beside the 112 Ambulance bay
      this.spawnNpc(g, 1, 'Paramedik Barış', 'doctor', 0xdbeafe, 0x1e293b, false, -32.2, oz + 3.4, 1.3, [
        '112 Acil Servis önüne hoş geldin! Ambulanstan indirdiğimiz Ali dışarıdaki sedyede ilk yardım bekliyor.',
        'Otomatik cam kapıdan içeri girince hemen sağdaki Oda 102 Nöbetçi Eczane’den İlk Yardım Seti alabilirsin.',
        'İçerideki yaralı Kerim ve Zeynep’e pansuman yapıp Oda 103’teki Triyaj Boru Ağını çözersen üst katların yolu açılır!',
      ], { clipboard: true });

      // NPCs: Hemşire Ayşe, Dr. Elif, Hasta Mehmet, Eczacı Selim & Yaralı Hastalar
      this.spawnNpc(g, 1, 'Hemşire Ayşe', 'nurse', 0xffc9d9, 0x2a1a10, true, -13, oz + 0.8, 5, [
        'Hoş geldin! Serumunu kontrol edeyim... Ay, sen hasta değilsin. Hâlâ.',
        'Hastane karanlığa gömüldü. Üst katlara çıkmak için Oda 103’teki Triyaj Boru Ağını onar.',
        'Benim nöbet odam Oda 101. Çıkma saatim 15:00 - 18:00 arası; o saatte masamdaki yedek pili alabilirsin.',
      ], { staffRoomId: 'staff_ayse' });
      this.spawnNpc(g, 1, 'Dr. Elif', 'doctor', 0xf5ffe8, 0x6b3a1a, true, -2, oz - 0.8, 6, [
        'Merhaba. Tansiyonun normal mi? Bence biraz yorgunsun.',
        'Batı girişi yanındaki Oda 102’de hem Nöbetçi Eczane hem de PDA #1 var.',
        'Benim odam Oda 105 (çıkma saatim 14:00 - 17:00). Vizitedeyken odamdaki triyaj dosyasına bakabilirsin.',
      ], { glasses: true, steth: true, staffRoomId: 'staff_elif' });
      this.spawnNpc(g, 1, 'Hasta Mehmet', 'patient', 0xaed6f1, 0xcccccc, false, 10, oz + 0.7, 5, [
        'Ben burada üç yıldır yatıyorum. Ya da üç gündür. Fark etmiyor.',
        'Serum standım hep benimle yürür. Yalnız değilim.',
        'Doktor ve hemşirelerin kendi odaları var. Çıkma saatlerini Çanta’daki nöbet çizelgesinden takip edebilirsin.',
      ]);
      this.spawnNpc(g, 1, 'Eczacı Selim', 'pharmacist', 0xd1fae5, 0x1e293b, false, -17.1, oz + 7.2, 1.0, [
        'Nöbetçi Eczane’ye hoş geldin! Tezgâhtan İlk Yardım & Ağrı Kesici Seti alıp yaralı hastalara götürebilirsin.',
        'Ambulansla yeni gelen yaralılar acil koridorda ve Oda 104’te bekliyor.',
        'Raflardaki stoklar azaldı ama acil çantalarını senin için yenileyebilirim.',
      ], { glasses: true, clipboard: true });
      this.spawnNpc(g, 1, 'Yaralı Hasta Kerim', 'patient', 0xbfe3ff, 0x3f2e21, false, -14.8, oz + 0.9, 2.0, [
        'Kazadan sonra acile getirildim, sağ kolum askıda... Eczane’den ağrı kesicim gelecekmiş.',
        'Eczane hemen şurada Oda 102’de! İçeri girip bankodan ilk yardım seti alabilirsin.',
      ], { injured: { armSling: true, legCast: true }, patientId: 'kerim_1' });
      this.spawnNpc(g, 1, 'Yaralı Hasta Zeynep', 'patient', 0xc7d2fe, 0x3a1f16, true, -4.5, oz - 0.85, 2.4, [
        'Başımdaki dikiş çok sızlıyor... Doktorlar gece bekçisi yüzünden üst katlara çıktı.',
        'Oda 104’te de yatan yaralı bir hasta var, arada kontrol etmek istersen kapısı açık.',
      ], { injured: { headBandage: true }, patientId: 'zeynep_1' });

      // PDA #0 inside Oda 102 Eczane corner table (-13.6, oz + 3.8)
      this.spawnPDA(g, 1, 0, -13.6, oz + 3.8);

      // Puzzle 1: Triyaj Boru Ağı in Oda 103 (-6, oz - 6)
      this.spawnTerminal(g, 1, -6, oz - 7.5, 0x4fd1c5, 'TRİYAJ BORU AĞI', 'E: Triyaj Boru & Vana Ağını Çöz', () => {
        if (this.puzzlesSolved.has('triage_lights')) {
          this.say('Triyaj Boru Ağı', 'Acil hat borusu zaten bağlı. Oda 106 kilidi açıldı.');
          return;
        }
        this.openPuzzle({
          kind: 'pipe_network',
          title: 'Kat 1 · Triyaj Boru Ağı',
          description: 'Acil servis hat basıncı düştü. Bakır boruları çevirerek girişten çıkışa bağlantıyı kur ve Oda 106’yı aç.',
          onSolve: () => {
            this.puzzlesSolved.add('triage_lights');
            const door = this.lockedDoors.find((d) => d.id === 'ld_1');
            if (door) {
              door.opened = true;
              door.collider.active = false;
            }
            this.audio.playDoorUnlock();
            this.say('Triyaj Boru Ağı', 'Hat basınçlandı! Oda 106 kapısı açıldı, Kat 2 kartını oradan al.');
            this.emitSnapshot();
          },
        });
      });

      // Floor 2 Keycard inside locked Oda 106 (6, oz + 6)
      this.spawnFloorCard(g, 1, 2, 6, oz + 6.5, 'Kat 2 Radyoloji Kartı');
    }

    if (floor === 2) {
      // NPCs: Dr. Kerem & Hemşire Deniz
      this.spawnNpc(g, 2, 'Dr. Kerem', 'doctor', 0xfff2e0, 0x222222, false, -10, oz - 0.7, 6, [
        'Röntgen odalarındaki ışıklı filmlere dikkatli bak: kaburga, implant, kafatası ve omurga numaraları şifreyi verir.',
        'Oda 202 benim odam. 21:00 - 23:00 arası koridora çıktığımda masamdaki notu alabilirsin.',
        'Gece Bekçisi koridorda dolaşırken istersen odadaki dolaplara saklanabilirsin.',
      ], { mask: true, clipboard: true, staffRoomId: 'staff_kerem' });
      this.spawnNpc(g, 2, 'Hemşire Deniz', 'nurse', 0xbfeee6, 0x111111, true, 9, oz + 0.8, 5, [
        'Asansör kartları kilitli odalarda, anahtarlar ise gizli kapıların arkasında.',
        'Odam (Oda 204) 17:00 - 20:00 arasında boş kalır; yedek kartlığı ve pili orada bıraktım.',
      ], { staffRoomId: 'staff_deniz' });
      this.spawnNpc(g, 2, 'Yaralı Hasta Emre', 'patient', 0xbae6fd, 0x2b1d12, false, -1.5, oz + 0.85, 4.2, [
        'Bileğim kırıldı, başımı çarptım... Röntgen sıramı bekliyorum ama kat bomboş.',
        'Oda 201 ve 203’teki ışıklı röntgen filmlerinde 4 gizli teşhis rakamı parlıyordu.',
      ], { injured: { headBandage: true, armSling: true }, patientId: 'emre_2' });

      // 4 Glowing X-Ray Lightboxes across Oda 201, 203, 205 showing dynamic xrayCode
      const xrays = [
        { x: -18, z: oz - 8.5, labelPrefix: 'KABURGA' },
        { x: -16.2, z: oz - 8.5, labelPrefix: 'İMPLANT' },
        { x: -6, z: oz - 8.5, labelPrefix: 'KAFATASI' },
        { x: 6, z: oz - 8.5, labelPrefix: 'OMURGA' },
      ];
      xrays.forEach((xr, idx) => {
        const boxFrame = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 1.1, 0.12),
          new THREE.MeshStandardMaterial({ color: 0x1e293b })
        );
        boxFrame.position.set(xr.x, 1.7, xr.z);
        const digit = this.xrayCode[idx] ?? '0';
        const film = new THREE.Mesh(
          new THREE.PlaneGeometry(0.95, 0.95),
          makeXrayTexture(digit, `${xr.labelPrefix} #${digit}`, this.maxAniso)
        );
        film.position.set(xr.x, 1.7, xr.z + 0.07);
        g.add(boxFrame, film);
        this.xrayFilmMeshes.push({ mesh: film, labelPrefix: xr.labelPrefix });
      });
      const xrayFill = new THREE.PointLight(0x38bdf8, 0.7, 14);
      xrayFill.position.set(-6, 2.0, oz - 7.5);
      g.add(xrayFill);

      // Radiology diagnostic lock console in Oda 205 (6, oz - 7)
      this.spawnTerminal(g, 2, 6, oz - 6.5, 0x38bdf8, 'RÖNTGEN ARŞİV KİLİDİ', 'E: Röntgen Teşhis Kodunu Gir', () => {
        if (this.puzzlesSolved.has('xray_code')) {
          this.say('Radyoloji', 'Kurşun arşiv kapısı (Oda 207) zaten açık.');
          return;
        }
        this.openPuzzle({
          kind: 'xray_code',
          title: 'Kat 2 · Röntgen Teşhis Kilidi',
          description: 'Kuzey odalarındaki ışıklı röntgen filmlerini soldan sağa sırayla oku (4 haneli teşhis kodu).',
          hint: 'Oda 201, 203 ve 205 duvarlarındaki parlayan röntgen rakamlarına bak.',
          expectedCode: this.xrayCode,
          onSolve: () => {
            this.puzzlesSolved.add('xray_code');
            const door = this.lockedDoors.find((d) => d.id === 'ld_2');
            if (door) {
              door.opened = true;
              door.collider.active = false;
            }
            this.audio.playDoorUnlock();
            this.say('Kurşun Arşiv', `Kod doğru (${this.xrayCode})! Oda 207 açıldı.`);
            this.emitSnapshot();
          },
        });
      });

      // Floor 3 Keycard inside Oda 207 (18, oz - 6)
      this.spawnFloorCard(g, 2, 3, 18, oz - 6.5, 'Kat 3 Yoğun Bakım Kartı');
    }

    if (floor === 3) {
      // NPC: Dr. Mine
      this.spawnNpc(g, 3, 'Dr. Mine', 'doctor', 0xffe8f0, 0x8a5a2b, true, 4, oz - 0.7, 7, [
        'Yoğun bakım vanaları kilitlendi. Oda 304’teki çark kilidini Elmas hizasına getirirsen İzolasyon açılır.',
        'Oda 301 benim odam (çıkma saatim 18:00 - 21:00). O saatlerde girip kalibrasyon defterimi inceleyebilirsin.',
        'Oda 308’in içindeki oksijen valfi panelini çevirmeyi unutma!',
      ], { glasses: true, steth: true, staffRoomId: 'staff_mine' });
      this.spawnNpc(g, 3, 'Yaralı Hasta Aylin', 'patient', 0xa7f3d0, 0x451a03, true, -11, oz + 0.85, 3.8, [
        'Yoğun bakımdan yeni çıktım, nefes almak zorlaştı. Oda 303 ve 305’teki hastalar da uyuyor.',
      ], { injured: { headBandage: true }, patientId: 'aylin_3' });

      // PDA #1 in Oda 302 (-18, oz + 7)
      this.spawnPDA(g, 3, 1, -16.5, oz + 7.2);

      // ICU Gear Lock Puzzle in Oda 304 (-6, oz + 7)
      this.spawnTerminal(g, 3, -6, oz + 6.5, 0x34d399, 'YOĞUN BAKIM ÇARKI', 'E: Yoğun Bakım Çark Kilidini Çöz', () => {
        if (this.puzzlesSolved.has('icu_sequence')) {
          this.say('Çark Kilidi', 'Yoğun bakım izolasyon kapısı (Oda 308) zaten açık.');
          return;
        }
        this.openPuzzle({
          kind: 'coupled_gears',
          title: 'Kat 3 · Yoğun Bakım Çark Kilidi',
          description: 'Kenetli pirinç çarkları döndürerek hepsini Elmas sembolünde kilitle ve izolasyonu aç.',
          onSolve: () => {
            this.puzzlesSolved.add('icu_sequence');
            const door = this.lockedDoors.find((d) => d.id === 'ld_3');
            if (door) {
              door.opened = true;
              door.collider.active = false;
            }
            this.audio.playDoorUnlock();
            this.say('Yoğun Bakım', 'Çarklar kilitlendi! Oda 308 (İzolasyon) açıldı.');
            this.emitSnapshot();
          },
        });
      });

      // Floor 4 Keycard inside Oda 308 (18, oz + 6)
      this.spawnFloorCard(g, 3, 4, 18, oz + 6.5, 'Kat 4 Ameliyathane Kartı');
    }

    if (floor === 4) {
      // NPC: Dr. Aras
      this.spawnNpc(g, 4, 'Dr. Aras', 'doctor', 0xe8f4ff, 0x111111, false, -10, oz, 7, [
        'Ameliyathanede steril hat kesildi. Oda 405’teki boru ağını bağlamadan Kat 5’e çıkamazsın.',
        'Oda 402 benim cerrahi odam; 19:00 - 22:00 arası vizitedeyken steril batarya kitini oradan alabilirsin.',
        'Oda 406’da yerdeki sürüklenme izlerine dikkat et; duvarın arkasında gizli bir numune arşivi var.',
      ], { clipboard: true, steth: true, staffRoomId: 'staff_aras' });
      this.spawnNpc(g, 4, 'Yaralı Hasta Murat', 'patient', 0xfecdd3, 0x1f2937, false, 9, oz + 0.85, 4.2, [
        'Ameliyattan yeni çıktım, bacağım alçıda... Odalarda yatan diğer hastalar hâlâ narkoz etkisinde.',
      ], { injured: { armSling: true, legCast: true }, patientId: 'murat_4' });

      // PDA #2 in Oda 403 (-6, oz - 7.2)
      this.spawnPDA(g, 4, 2, -6, oz - 7.2);

      // Surgery Sliding Bolt Lock in Oda 405 (6, oz - 7.5)
      this.spawnTerminal(g, 4, 6, oz - 7.5, 0xf87171, 'CERRAHİ SÜRGÜ KİLİDİ', 'E: Cerrahi Demir Sürgü Kilidini Çöz', () => {
        if (this.puzzlesSolved.has('surgery_slide')) {
          this.say('Steril Kasa', 'Steril kasa (Oda 407) zaten açık.');
          return;
        }
        this.openPuzzle({
          kind: 'sliding_bolt',
          variant: 0,
          title: 'Kat 4 · Ameliyathane Demir Sürgü Kilidi',
          description: 'Çelik blokları kaydırarak kızıl ana sürgüyü sağdaki çıkış kanalına ulaştır ve Oda 407’yi aç.',
          onSolve: () => {
            this.puzzlesSolved.add('surgery_slide');
            const door = this.lockedDoors.find((d) => d.id === 'ld_4');
            if (door) {
              door.opened = true;
              door.collider.active = false;
            }
            this.audio.playDoorUnlock();
            this.say('Ameliyathane', 'Demir sürgü açıldı! Oda 407’de Kat 5 Psikiyatri kartı seni bekliyor.');
            this.emitSnapshot();
          },
        });
      });

      // Floor 5 Keycard inside Oda 407 (18, oz - 6)
      this.spawnFloorCard(g, 4, 5, 18, oz - 6.5, 'Kat 5 Psikiyatri Kartı');
    }

    if (floor === 5) {
      // NPC: Dr. Baran
      this.spawnNpc(g, 5, 'Dr. Baran', 'doctor', 0xe8e8ff, 0x555555, false, 0, oz + 0.7, 7, [
        'Ben burada 12 yıldır çalışıyorum. Eskiden 5139 bu kattaydı ama artık 11. katın sonuna taşındı.',
        'Oda 501’deki duvar resmine bak: saat 02:00’de zaman geriye aktığı için sembolleri tersten çevir.',
        'Odam Oda 502’de (çıkış: 20:00 - 23:00). Masamda 5139 Şifre Kâğıdı IV var!',
      ], { steth: true, staffRoomId: 'staff_baran' });

      // PDA #2 in Oda 505 (6, oz - 7)
      this.spawnPDA(g, 5, 2, 6, oz - 7.2);

      // Mural on Oda 501 wall (-18, oz - 9.75) showing symbol order to read backwards!
      const mural = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 1.4),
        makeMuralMaterial(this.maxAniso, [...this.psychDialAnswer].reverse())
      );
      mural.position.set(-18, 1.9, oz - 9.8);
      g.add(mural);
      this.mural501Mesh = mural;

      // Psych Symbol Dial in Oda 501 (-18, oz - 6) -> unlocks Oda 503 (-6, oz - 2) & Kat 6 Card
      this.spawnTerminal(g, 5, -18, oz - 6.5, 0xfb7185, '02:00 KADRANI', 'E: Zaman & Doz Kadranını Çevir', () => {
        if (this.puzzlesSolved.has('psych_dial')) {
          this.say('Kadran', 'Oda 503 gözlem odası zaten açık.');
          return;
        }
        this.openPuzzle({
          kind: 'psych_dial',
          title: 'Kat 5 · Psikiyatri Zaman Kadranı',
          description: 'Oda 501 duvarındaki sembolleri incele. Saat 02:00’de zaman GERİYE aktığı için sembolleri SONDAN BAŞA gir.',
          expectedDial: this.psychDialAnswer,
          onSolve: () => {
            this.puzzlesSolved.add('psych_dial');
            const door = this.lockedDoors.find((d) => d.id === 'ld_5');
            if (door) {
              door.opened = true;
              door.collider.active = false;
            }
            this.audio.playDoorUnlock();
            this.say('Psikiyatri', 'Zaman kilidi kırıldı! Oda 503 açıldı (içinde gizli geçit ve Kat 6 kartı var).');
            this.emitSnapshot();
          },
        });
      });

      // Floor 6 Keycard inside Oda 503 (-6, oz - 6)
      this.spawnFloorCard(g, 5, 6, -4.5, oz - 6.5, 'Kat 6 Biyokimya Kartı');
    }

    if (floor === 6) {
      this.spawnNpc(g, 6, 'Uzm. Zeynep', 'doctor', 0xe6fff8, 0x2c1b12, true, 2, oz + 0.6, 6, [
        'Biyokimya laboratuvarında tüm örnekler karıştırıldı. Oda 603’teki serum dengesini kurmadan ilerleyemezsin.',
        'Odam Oda 604 (çıkış: 21:00 - 00:00). Masamdaki 5139 Antidot Raporu kâğıdını mutlaka oku.',
      ], { glasses: true, clipboard: true, staffRoomId: 'staff_zeynep' });

      this.spawnTerminal(g, 6, -6, oz - 7.2, 0x2dd4bf, 'KAZAN BASINÇ DENGESİ', 'E: Kazan Basınç & Sıvı Dengelemeyi Çöz', () => {
        if (this.puzzlesSolved.has('lab_alchemy')) {
          this.say('Biyokimya', 'Kazan basıncı zaten dengelendi. Oda 607 açık.');
          return;
        }
        this.openPuzzle({
          kind: 'boiler_tanks',
          variant: 1,
          title: 'Kat 6 · Biyokimya Kazan Dengeleme (10/7/3L)',
          description: '10L, 7L ve 3L kazanlar arasında sıvı aktararak 1. ve 2. kazanda tam 5L + 5L basınç elde et.',
          onSolve: () => {
            this.puzzlesSolved.add('lab_alchemy');
            const door = this.lockedDoors.find((d) => d.id === 'ld_6');
            if (door) {
              door.opened = true;
              door.collider.active = false;
            }
            this.audio.playDoorUnlock();
            this.say('Biyokimya', 'Kazan basıncı dengelendi! Oda 607 kilidi açıldı.');
            this.emitSnapshot();
          },
        });
      });

      this.spawnFloorCard(g, 6, 7, 18, oz - 6.5, 'Kat 7 Karantina Kartı');
    }

    if (floor === 7) {
      this.spawnNpc(g, 7, 'Dr. Hakan', 'doctor', 0xfff8e6, 0x1f2937, false, -4, oz - 0.7, 7, [
        'Enfeksiyon katında devre kilidi karardı. Oda 705’teki kıvılcımı kaydırıp tüm devre hücrelerini aydınlatman gerek.',
        'Odam Oda 702’de (çıkış: 22:00 - 01:00). Masamda 5139 Şifre Kâğıdı V bulunuyor.',
      ], { mask: true, steth: true, staffRoomId: 'staff_hakan' });

      this.spawnTerminal(g, 7, 6, oz - 7.2, 0xf59e0b, 'KARANTİNA DEVRE AĞI', 'E: Karantina Devre Aydınlatmasını Çöz', () => {
        if (this.puzzlesSolved.has('quarantine_grid')) {
          this.say('Karantina', 'Devre kilidi çözüldü. Oda 708 zaten açık.');
          return;
        }
        this.openPuzzle({
          kind: 'circuit_slide',
          variant: 1,
          title: 'Kat 7 · Karantina Devre Yolu Aydınlatma',
          description: 'Kıvılcımı duvara veya yanmış hücreye çarpana kadar kaydır; tüm açık devre karelerini aydınlat.',
          onSolve: () => {
            this.puzzlesSolved.add('quarantine_grid');
            const door = this.lockedDoors.find((d) => d.id === 'ld_7');
            if (door) {
              door.opened = true;
              door.collider.active = false;
            }
            this.audio.playDoorUnlock();
            this.say('Karantina', 'Tüm devreler aydınlandı! Oda 708 açıldı.');
            this.emitSnapshot();
          },
        });
      });

      this.spawnFloorCard(g, 7, 8, 18, oz + 6.5, 'Kat 8 Nöroloji Kartı');
    }

    if (floor === 8) {
      this.spawnPDA(g, 8, 3, 6, oz + 7.2);

      this.spawnTerminal(g, 8, -6, oz + 7.2, 0xa78bfa, 'NÖROLOJİ OK SÜRGÜSÜ', 'E: 9’lu Pirinç Ok Sürgüsünü Çöz', () => {
        if (this.puzzlesSolved.has('neuro_sequence')) {
          this.say('Nöroloji', 'Ok sürgüsü zaten çözüldü. Oda 807 açık.');
          return;
        }
        this.openPuzzle({
          kind: 'arrow_swap',
          variant: 1,
          title: 'Kat 8 · Nöroloji 9’lu Pirinç Ok Sürgüsü',
          description: '4 sol ve 4 sağ oku yer değiştir: oklar boş yuvaya kayabilir veya tek bir karşı okun üzerinden atlayabilir.',
          onSolve: () => {
            this.puzzlesSolved.add('neuro_sequence');
            const door = this.lockedDoors.find((d) => d.id === 'ld_8');
            if (door) {
              door.opened = true;
              door.collider.active = false;
            }
            this.audio.playDoorUnlock();
            this.say('Nöroloji', '9’lu ok sürgüsü kilitlendi! Oda 807’den Kat 9 Başhekimlik kartını al.');
            this.emitSnapshot();
          },
        });
      });

      this.spawnFloorCard(g, 8, 9, 18, oz - 6.5, 'Kat 9 Başhekimlik Kartı');
    }

    if (floor === 9) {
      this.spawnNpc(g, 9, 'Dr. Selin', 'doctor', 0xffffff, 0x3a2415, true, 8, oz, 5, [
        'Başhekimlik katındasın. Üstündeki Kat 10, 5139 Biyo-Araştırma Laboratuvarıdır; Oda 5139 ve 5132 ise 11. katın sonunda mühürlü.',
        'Odam Oda 904 (çıkış: 23:00 - 02:00). Masamda 5139’un 6. ve son şifre kâğıdını bıraktım!',
        'Kat 10 kartı Oda 906’da kilitli. Duvarlardaki 4 altın arşiv panosunu soldan sağa okuyup Oda 905’e gir.',
      ], { steth: true, clipboard: true, staffRoomId: 'staff_selin' }, () => {
        if (this.doctorSignatures < 1) {
          this.doctorSignatures = 1;
        }
      });

      // 4 Glowing Archive Code Plaques on North walls (synced with this.archiveCode)
      const archClues = [
        { x: -18, labelPrefix: 'DOSYA' },
        { x: -6, labelPrefix: 'ARŞİV' },
        { x: 6, labelPrefix: 'MÜHÜR' },
        { x: 18, labelPrefix: 'KASA' },
      ];
      archClues.forEach((ac, idx) => {
        const digit = this.archiveCode[idx] ?? '0';
        const board = new THREE.Mesh(
          new THREE.PlaneGeometry(1.15, 0.9),
          makeSignMaterial([`${ac.labelPrefix} #${digit}`, `KOD: ${digit}`], 1.15, 0.9, '#111827', '#fbbf24', this.maxAniso)
        );
        board.position.set(ac.x, 1.8, oz - 9.8);
        g.add(board);
        this.archiveBoardMeshes.push({ mesh: board, labelPrefix: ac.labelPrefix });
      });

      this.spawnTerminal(g, 9, 18, oz - 6.5, 0xfbbf24, 'BAŞHEKİMLİK KASASI', 'E: Kat 9 Arşiv Kodunu Gir', () => {
        if (this.puzzlesSolved.has('archive_cipher')) {
          this.say('Başhekimlik', 'Oda 906 zaten açık. Kat 10 Laboratuvar kartını alabilirsin.');
          return;
        }
        this.openPuzzle({
          kind: 'archive_cipher',
          title: 'Kat 9 · Başhekimlik Arşiv Kilidi',
          description: 'Kuzey odalarının arka duvarlarındaki altın kod plakalarını soldan sağa sırayla gir.',
          hint: 'Oda 901, 903, 905 ve 907 duvarlarındaki 4 haneli altın kodu oku.',
          expectedCode: this.archiveCode,
          onSolve: () => {
            this.puzzlesSolved.add('archive_cipher');
            const door = this.lockedDoors.find((d) => d.id === 'ld_9');
            if (door) {
              door.opened = true;
              door.collider.active = false;
            }
            this.audio.playDoorUnlock();
            this.say('Başhekimlik', `Kat 9 arşiv kilidi (${this.archiveCode}) açıldı! Oda 906’dan Kat 10 · 5139 Biyo-Laboratuvar kartını al.`);
            this.emitSnapshot();
          },
        });
      });

      this.spawnFloorCard(g, 9, 10, 6, oz + 6.5, 'Kat 10 · 5139 Laboratuvar Kartı');
    }
  }

  private buildFloor10(): void {
    const floor: FloorId = 10;
    const oz = FLOOR_Z[10];
    const meta = FLOOR_META[10];
    const g = new THREE.Group();
    g.visible = false;
    this.scene.add(g);
    this.floorGroups[10] = g;

    const floorTex = makeTileTexture('#8cb9bf', '#77a4ab', '#3a5d63', 25, 11, this.maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.28, metalness: 0.14 });
    const ceilMat = new THREE.MeshStandardMaterial({ map: this.sharedCeilingTex, roughness: 0.85, metalness: 0.05 });
    const wallTex = makeHospitalWallTexture('#cbe4e8', '#4f828c', '#284d56', this.maxAniso);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72, metalness: 0.06 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x163840, roughness: 0.4, metalness: 0.55 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.26 });
    const benchTopMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.36,
      roughness: 0.1,
      metalness: 0.2,
    });

    // Main floor & acoustic ceiling
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(52, 24), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, oz);
    floorMesh.receiveShadow = true;
    g.add(floorMesh);
    this.addBox(g, 10, 0, 3.45, oz, 52, 0.15, 24, ceilMat, false);

    // Outer West Wall (East end wall is built inside buildElevatorAssembly)
    this.addBox(g, 10, -24.2, 1.7, oz, 0.4, 3.4, 22, wallMat, true);

    // West Lobby & East Elevator Hall Corridor Side Seals (matching room bays -21..-9, -9..+3, +3..+19)
    this.addBox(g, 10, -22.6, 1.7, oz - 2, 3.2, 3.4, 0.24, wallMat, true);
    this.addBox(g, 10, -22.6, 1.7, oz + 2, 3.2, 3.4, 0.24, wallMat, true);
    this.addBox(g, 10, 20.0, 1.7, oz - 2, 2.0, 3.4, 0.24, wallMat, true);
    this.addBox(g, 10, 20.0, 1.7, oz + 2, 2.0, 3.4, 0.24, wallMat, true);
    this.addBox(g, 10, 22.35, 1.7, oz - 2, 2.7, 3.4, 0.24, wallMat, true);
    this.addBox(g, 10, 22.35, 1.7, oz + 2, 2.7, 3.4, 0.24, wallMat, true);
    this.addBox(g, 10, 23.7, 1.7, oz - 2.24, 0.24, 3.4, 0.6, wallMat, true);
    this.addBox(g, 10, 23.7, 1.7, oz + 2.24, 0.24, 3.4, 0.6, wallMat, true);
    this.addBox(g, 10, 23.95, 1.7, oz - 2.48, 0.7, 3.4, 0.24, wallMat, true);
    this.addBox(g, 10, 23.95, 1.7, oz + 2.48, 0.7, 3.4, 0.24, wallMat, true);
    // Solid South wall opposite Oda 1003 (x = +3..+19)
    this.addBox(g, 10, 11, 1.7, oz + 2, 16, 3.4, 0.24, wallMat, true);

    // Lab Mission Briefing Board on the South-East wall
    const briefSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 1.4),
      makeSignMaterial(
        [
          'KAT 10 · 5139 BİYO-ARAŞTIRMA LABORATUVARI',
          '1) Oda 1001, 1002 ve 1005’ten 3 Lab Numunesi topla.',
          '2) Oda 1003’teki 5139 Sentez Konsolu bulmacasını çöz.',
          '3) Oda 1004 Biyogüvenlik Kasasından 10. Anahtarı ve Kat 11 kartını al.',
        ],
        4.6,
        1.4,
        '#051b21',
        '#67e8f9',
        this.maxAniso
      )
    );
    briefSign.position.set(11, 1.85, oz + 1.84);
    briefSign.rotation.y = Math.PI;
    g.add(briefSign);

    // Lab West Banner
    const westBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.85),
      makeSignMaterial(
        ['5139 BİYO-LABORATUVARI', 'Kriyo · Mikrobiyoloji · Sentez'],
        3.2,
        0.85,
        '#041b20',
        '#22d3ee',
        this.maxAniso
      )
    );
    westBanner.position.set(-23.95, 2.2, oz);
    westBanner.rotation.y = Math.PI / 2;
    g.add(westBanner);

    // Brushed-steel corridor handrails
    [-1.92, 1.92].forEach((rz) => {
      [-21, -9, 3, 18].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.06, 0.05), steelMat);
        rail.position.set(rx, 0.94, oz + rz);
        g.add(rail);
      });
    });

    // Walkable Two-Door East Elevator & Cabin (Kat 10)
    this.buildElevatorAssembly(g, 10, oz, wallMat, trimMat);

    // Bright Cyan-White Sterile Lab Ceiling Lights
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.3 });
    [-16, -4, 8, 18].forEach((lx, idx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.06, 0.56), housingMat);
      frame.position.set(lx, 3.36, oz);
      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.04, 0.44),
        new THREE.MeshBasicMaterial({ color: 0xcffafe })
      );
      bulb.position.set(lx, 3.33, oz);
      g.add(frame, bulb);
      const pl = new THREE.PointLight(0x67e8f9, 1.05, 19, 1.45);
      pl.position.set(lx, 3.05, oz);
      g.add(pl);
      this.flickerLights.push({
        floor: 10,
        light: pl,
        bulb,
        baseIntensity: 1.0,
        seed: 160 + idx * 11,
        colorHex: meta.lightHex,
      });
    });

    this.buildFloorInfrastructure(g, 10, oz);

    // Helper for 3D Compound Microscope & Reagent Beakers on Lab Benches
    const addLabBenchCluster = (bx: number, bz: number, addMicroscope: boolean) => {
      this.addBox(g, 10, bx, 0.44, bz, 2.8, 0.88, 0.9, steelMat, true);
      this.addBox(g, 10, bx, 0.9, bz, 2.9, 0.06, 0.98, benchTopMat, false);

      // Colorful glass flasks / beakers
      const flaskColors = [0x22d3ee, 0x34d399, 0xfbbf24, 0xf43f5e];
      flaskColors.forEach((fc, idx) => {
        const fx = bx - 0.95 + idx * 0.28;
        const flaskMat = new THREE.MeshStandardMaterial({
          color: fc,
          emissive: fc,
          emissiveIntensity: 0.45,
          roughness: 0.15,
          metalness: 0.1,
        });
        const baseCone = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.075, 0.18, 10), flaskMat);
        baseCone.position.set(fx, 1.02, bz + (idx % 2 === 0 ? -0.15 : 0.12));
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.1, 8), glassMat);
        neck.position.set(fx, 1.15, bz + (idx % 2 === 0 ? -0.15 : 0.12));
        g.add(baseCone, neck);
      });

      if (addMicroscope) {
        const mx = bx + 0.65;
        const mBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.34), trimMat);
        mBase.position.set(mx, 0.96, bz);
        const mArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.1), steelMat);
        mArm.position.set(mx, 1.16, bz - 0.08);
        const mTube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.28, 10), steelMat);
        mTube.rotation.x = 0.4;
        mTube.position.set(mx, 1.32, bz + 0.02);
        const mStage = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.2), benchTopMat);
        mStage.position.set(mx, 1.12, bz + 0.04);
        g.add(mBase, mArm, mTube, mStage);
      }
    };

    // Build 5 Laboratory Rooms around the corridor:
    // North: Oda 1001 (Cryo Tanks), Oda 1002 (Microbiology), Oda 1003 (5139 Synthesis Lab)
    // South: Oda 1004 (Bio-Security Vault -> key_10), Oda 1005 (Centrifuge Lab)
    const roomsLab: {
      cx: number;
      span: number;
      s: -1 | 1;
      roomNum: number;
      label: string;
      hasVault?: boolean;
    }[] = [
      { cx: -15, span: 12, s: -1, roomNum: 1001, label: '1001 · KRİYO BANKASI' },
      { cx: -3, span: 12, s: -1, roomNum: 1002, label: '1002 · MİKROBİYOLOJİ' },
      { cx: 11, span: 16, s: -1, roomNum: 1003, label: '1003 · 5139 SENTEZ LAB' },
      { cx: -15, span: 12, s: 1, roomNum: 1004, label: '1004 · BİYOGÜVENLİK', hasVault: true },
      { cx: -3, span: 12, s: 1, roomNum: 1005, label: '1005 · SANTRİFÜJ LAB' },
    ];

    let hdObj10: HiddenDoorObj | null = null;

    roomsLab.forEach((rm) => {
      const { cx, span, s } = rm;
      const halfSpan = span / 2;
      const sideSeg = (span - 2.4) / 2;
      const doorZ = oz + s * 2;
      const backZ = oz + s * 10;

      this.addBox(g, 10, cx - (1.2 + sideSeg / 2), 1.7, doorZ, sideSeg, 3.4, 0.24, wallMat, true);
      this.addBox(g, 10, cx + (1.2 + sideSeg / 2), 1.7, doorZ, sideSeg, 3.4, 0.24, wallMat, true);
      this.addBox(g, 10, cx, 2.95, doorZ, 2.4, 0.9, 0.24, wallMat, false);
      this.addBox(g, 10, cx - 1.24, 1.25, doorZ, 0.1, 2.5, 0.3, trimMat, false);
      this.addBox(g, 10, cx + 1.24, 1.25, doorZ, 0.1, 2.5, 0.3, trimMat, false);

      this.addBox(g, 10, cx - halfSpan, 1.7, oz + s * 6, 0.24, 3.4, 8, wallMat, true);
      if (cx + halfSpan >= 18) {
        this.addBox(g, 10, cx + halfSpan, 1.7, oz + s * 6, 0.24, 3.4, 8, wallMat, true);
      }

      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(2.15, 0.48),
        makeSignMaterial(rm.label, 2.15, 0.48, '#051b21', '#67e8f9', this.maxAniso)
      );
      plaque.position.set(cx, 2.6, doorZ + (s < 0 ? 0.14 : -0.14));
      plaque.rotation.y = s < 0 ? 0 : Math.PI;
      g.add(plaque);

      if (rm.hasVault) {
        this.addBox(g, 10, cx - 3.6, 1.7, backZ, 4.8, 3.4, 0.24, wallMat, true);
        this.addBox(g, 10, cx + 3.6, 1.7, backZ, 4.8, 3.4, 0.24, wallMat, true);
        this.addBox(g, 10, cx, 2.95, backZ, 2.4, 0.9, 0.24, wallMat, false);

        const secCenterZ = backZ + s * 2.4;
        const secFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(4.6, 4.8),
          new THREE.MeshStandardMaterial({ color: 0x0c2229, roughness: 0.6 })
        );
        secFloor.rotation.x = -Math.PI / 2;
        secFloor.position.set(cx, 0.01, secCenterZ);
        g.add(secFloor);
        this.addBox(g, 10, cx, 3.4, secCenterZ, 4.8, 0.15, 5.0, ceilMat, false);
        this.addBox(g, 10, cx - 2.3, 1.7, secCenterZ, 0.24, 3.4, 4.8, wallMat, true);
        this.addBox(g, 10, cx + 2.3, 1.7, secCenterZ, 0.24, 3.4, 4.8, wallMat, true);
        this.addBox(g, 10, cx, 1.7, backZ + s * 4.8, 4.8, 3.4, 0.24, wallMat, true);

        const secLight = new THREE.PointLight(0x22d3ee, 0.95, 7, 1.6);
        secLight.position.set(cx, 2.5, secCenterZ);
        g.add(secLight);

        const hdGroup = new THREE.Group();
        hdGroup.position.set(cx, 0, backZ);
        const vaultMat = new THREE.MeshStandardMaterial({ color: 0x164e63, roughness: 0.4, metalness: 0.72 });
        const panelMesh = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.52, 0.28), vaultMat);
        panelMesh.position.set(0, 1.26, 0);
        const sealStripe = new THREE.Mesh(
          new THREE.BoxGeometry(2.1, 0.06, 0.32),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee })
        );
        sealStripe.position.set(0, 1.35, 0);
        hdGroup.add(panelMesh, sealStripe);
        g.add(hdGroup);

        const hdCol: Collider = {
          minX: cx - 1.25,
          maxX: cx + 1.25,
          minZ: backZ - 0.22,
          maxZ: backZ + 0.22,
          floor: 10,
          active: true,
        };
        this.colliders.push(hdCol);
        hdObj10 = {
          id: 'hd_10',
          floor: 10,
          mesh: hdGroup,
          collider: hdCol,
          closedPos: new THREE.Vector3(cx, 0, backZ),
          openPos: new THREE.Vector3(cx + 2.35, 0, backZ),
          opened: false,
        };
        this.hiddenDoors.push(hdObj10);

        this.interactables.push({
          id: 'hd_trig_10',
          floor: 10,
          x: cx,
          z: backZ - s * 0.9,
          radius: 2.4,
          getLabel: () => 'E: Biyo-Güvenlik Kasasını Aç',
          isAvailable: () => !hdObj10?.opened,
          onInteract: () => {
            if (!this.puzzlesSolved.has('lab_5139_synthesis')) {
              this.audio.playLockedDoor();
              this.say(
                'Biyo-Güvenlik Kasası Kilitli',
                'Bu kasa Oda 1003’teki 5139 Sentez Konsoluna bağlı! Önce 3 numuneyi toplayıp sentez bulmacasını çöz.'
              );
              return;
            }
            if (hdObj10) {
              hdObj10.opened = true;
              hdObj10.collider.active = false;
              this.audio.playHiddenDoorSlide();
              this.say('Biyo-Güvenlik Kasası', 'Kasa kapısı kayarak açıldı! 10. Anahtar içeride.', true);
              this.emitSnapshot();
            }
          },
        });

        const key10 = this.keys.find((k) => k.floor === 10)!;
        this.spawnKeyPickup(g, 10, cx, secCenterZ, key10);
      } else {
        this.addBox(g, 10, cx, 1.7, backZ, span, 3.4, 0.24, wallMat, true);
        const winZ = backZ - s * 0.14;
        const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.3 });
        const winGlassMat = new THREE.MeshStandardMaterial({
          color: 0x67e8f9,
          emissive: 0x22d3ee,
          emissiveIntensity: 0.45,
          roughness: 0.12,
          metalness: 0.15,
        });
        this.roomWindowMats.push(winGlassMat);
        const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.45), winGlassMat);
        winGlass.position.set(cx + 0.5, 1.75, winZ);
        winGlass.rotation.y = s > 0 ? Math.PI : 0;
        g.add(winGlass);
        this.addBox(g, 10, cx + 0.5, 0.98, winZ, 3.4, 0.08, 0.18, winFrameMat, false);
        this.addBox(g, 10, cx + 0.5, 2.52, winZ, 3.4, 0.08, 0.14, winFrameMat, false);
      }
    });

    // --- Room 1001 Furnishings: 3 Glowing Cryo-Specimen Tanks ---
    const tankBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.25 });
    const tankCoreMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    [-18.2, -15.0, -11.8].forEach((tx, idx) => {
      const tz = oz - 8.2;
      const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.32, 16), tankBaseMat);
      botCap.position.set(tx, 0.16, tz);
      const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.28, 16), tankBaseMat);
      topCap.position.set(tx, 2.65, tz);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.2, 16), glassMat);
      cyl.position.set(tx, 1.42, tz);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.5, 10), tankCoreMat);
      core.position.set(tx, 1.42, tz);
      g.add(botCap, topCap, cyl, core);
      this.colliders.push({ minX: tx - 0.56, maxX: tx + 0.56, minZ: tz - 0.56, maxZ: tz + 0.56, floor: 10, active: true });
      if (idx === 1) {
        const cryoGlow = new THREE.PointLight(0x22d3ee, 1.0, 9);
        cryoGlow.position.set(tx, 1.7, tz + 1.1);
        g.add(cryoGlow);
      }
    });
    addLabBenchCluster(-15, oz - 5.6, false);

    // --- Room 1002 Furnishings: Microbiology Benches & Monitors ---
    addLabBenchCluster(-3, oz - 6.6, true);
    const microBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.9),
      makeSignMaterial(['5139 DNA DİZİLİMİ', 'HEDEF: 3 · 2 · 4 · 1'], 2.4, 0.9, '#041418', '#5eead4', this.maxAniso)
    );
    microBoard.position.set(-3, 2.0, oz - 9.8);
    g.add(microBoard);

    // --- Room 1004 Furnishings: Bio-Security Fume Hood + Bench ---
    addLabBenchCluster(-18.2, oz + 6.4, true);

    // --- Room 1005 Furnishings: Centrifuge Units & Reagent Racks ---
    addLabBenchCluster(-3, oz + 6.6, true);
    const centMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.3 });
    const centBox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.65), centMat);
    centBox.position.set(-5.8, 1.1, oz + 6.6);
    const centLid = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.08, 14), glassMat);
    centLid.position.set(-5.8, 1.34, oz + 6.6);
    g.add(centBox, centLid);

    // --- Room 1003 Furnishings: Central 5139 Synthesis Island + Holographic Core ---
    this.addBox(g, 10, 11, 0.48, oz - 5.8, 4.6, 0.96, 1.4, steelMat, true);
    this.addBox(g, 10, 11, 0.98, oz - 5.8, 4.75, 0.06, 1.5, benchTopMat, false);

    const holoGroup = new THREE.Group();
    holoGroup.position.set(11, 1.75, oz - 5.8);
    const holoOuter = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.36, 0),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.85,
        wireframe: true,
      })
    );
    const holoInner = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0x6ee7b7 })
    );
    holoGroup.add(holoOuter, holoInner);
    g.add(holoGroup);
    this.rotatingMeshes.push({ mesh: holoGroup, floor: 10, speed: 1.4, bob: true, baseY: 1.75 });
    const holoLight = new THREE.PointLight(0x22d3ee, 1.2, 10);
    holoLight.position.set(11, 2.3, oz - 5.8);
    g.add(holoLight);

    const labChart = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 1.15),
      makeSignMaterial(
        ['5139 SENTEZ PROTOKOLÜ', 'Kan pH: 3 · Kriyo: 2 · Doz: 4 · RPM: 1'],
        3.4,
        1.15,
        '#04161a',
        '#34d399',
        this.maxAniso
      )
    );
    labChart.position.set(11, 2.15, oz - 9.8);
    g.add(labChart);

    // --- 3 Collectible Glowing Lab Reagent Samples ---
    const spawnLabSample = (id: string, name: string, colorHex: number, x: number, z: number, y = 1.16) => {
      const sampleGroup = new THREE.Group();
      sampleGroup.position.set(x, y, z);
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.34, 12),
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.85,
          roughness: 0.15,
        })
      );
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.06, 12),
        steelMat
      );
      cap.position.y = 0.19;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.018, 8, 20),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
      ring.rotation.x = Math.PI / 2;
      sampleGroup.add(tube, cap, ring);
      g.add(sampleGroup);

      this.rotatingMeshes.push({ mesh: sampleGroup, floor: 10, speed: 2.0, bob: true, baseY: y });
      this.worldSyncCallbacks.push(() => {
        sampleGroup.visible = !this.labSamples.has(id);
      });

      this.interactables.push({
        id: `pickup_${id}`,
        floor: 10,
        x,
        z: z + (z < oz ? 0.9 : -0.9),
        radius: 2.3,
        getLabel: () => `E: Lab Numunesini Al (${name})`,
        isAvailable: () => !this.labSamples.has(id),
        onInteract: () => {
          this.labSamples.add(id);
          sampleGroup.visible = false;
          this.audio.playKeyPickup();
          const cnt = this.labSamples.size;
          if (cnt >= 3) {
            this.say(
              'Tüm Lab Numuneleri Toplandı (3/3)',
              `${name} alındı! Şimdi Oda 1003’teki 5139 Sentez Konsoluna gidip sentez bulmacasını çöz.`,
              true
            );
          } else {
            this.say('Lab Numunesi Alındı', `${name} çantaya eklendi (${cnt}/3). Kalan numuneleri laboratuvar odalarından topla.`);
          }
          this.saveGame(true);
          this.emitSnapshot();
        },
      });
    };

    spawnLabSample('lab_vial_1', '5139 Kan Reaktifi', 0x22d3ee, -15.0, oz - 5.6);
    spawnLabSample('lab_vial_2', 'Kriyo Enzim Tüpü', 0x34d399, -3.0, oz - 6.6);
    spawnLabSample('lab_vial_3', 'Mutasyon Katalizörü', 0xa78bfa, -3.0, oz + 6.6);

    // --- Central Lab Synthesis Terminal in Oda 1003 ---
    this.spawnTerminal(
      g,
      10,
      9.2,
      oz - 6.8,
      0x22d3ee,
      '5139 SENTEZ KONSOLU',
      'E: 5139 Laboratuvar Sentez Konsolunu Aç',
      () => {
        if (this.puzzlesSolved.has('lab_5139_synthesis')) {
          this.say('5139 Sentez Lab', '5139 Biyo-Serumu zaten sentezlendi! Oda 1004 kasasından Anahtar 10’u ve masadan Kat 11 kartını al.');
          return;
        }
        if (this.labSamples.size < 3) {
          this.audio.playLockedDoor();
          const missingNames: string[] = [];
          if (!this.labSamples.has('lab_vial_1')) missingNames.push('Oda 1001 (Kan Reaktifi)');
          if (!this.labSamples.has('lab_vial_2')) missingNames.push('Oda 1002 (Kriyo Enzim)');
          if (!this.labSamples.has('lab_vial_3')) missingNames.push('Oda 1005 (Katalizör)');
          this.say(
            `Sentez İçin Eksik Numune (${this.labSamples.size}/3)`,
            `Önce şu laboratuvar odalarından 3 numuneyi topla: ${missingNames.join(', ')}.`
          );
          return;
        }
        this.openPuzzle({
          kind: 'lab_synthesis',
          title: 'Kat 10 · 5139 Biyo-Reaktif & Santrifüj Kalibrasyonu',
          description:
            '3 numune cihaza yüklendi! Valf butonlarına basarak 4 tüpü hedef seviyelere [3 · 2 · 4 · 1] getir (her valf sağındaki tüpü de kaydırır).',
          onSolve: () => {
            this.puzzlesSolved.add('lab_5139_synthesis');
            if (hdObj10 && !hdObj10.opened) {
              hdObj10.opened = true;
              hdObj10.collider.active = false;
            }
            for (const syncFn of this.worldSyncCallbacks) syncFn();
            this.audio.playHiddenDoorSlide();
            this.say(
              '5139 Sentez Tamamlandı!',
              'Biyo-serum hazır! Oda 1003 tezgâhında Kat 11 Asansör Kartı belirdi ve Oda 1004 Biyogüvenlik kasası açıldı!',
              true
            );
            this.emitSnapshot();
          },
        });
      }
    );

    // --- Kat 11 Keycard (appears on Oda 1003 Synthesis Bench after solving lab_synthesis) ---
    const card11Group = new THREE.Group();
    card11Group.position.set(12.8, 1.18, oz - 5.8);
    const card11Mat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 0.75,
      metalness: 0.5,
      roughness: 0.25,
    });
    const card11Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.03), card11Mat);
    card11Group.add(card11Mesh);
    card11Group.visible = false;
    g.add(card11Group);
    this.rotatingMeshes.push({ mesh: card11Group, floor: 10, speed: 2.1, bob: true, baseY: 1.18 });
    this.worldSyncCallbacks.push(() => {
      card11Group.visible = this.puzzlesSolved.has('lab_5139_synthesis') && !this.unlockedFloors.has(11);
    });

    this.interactables.push({
      id: 'card_to_11',
      floor: 10,
      x: 12.8,
      z: oz - 4.8,
      radius: 2.5,
      getLabel: () => 'E: Kat 11 (Oda 5139 Karantina) Asansör Kartını Al',
      isAvailable: () => this.puzzlesSolved.has('lab_5139_synthesis') && !this.unlockedFloors.has(11),
      onInteract: () => {
        this.unlockedFloors.add(11);
        card11Group.visible = false;
        this.audio.playKeyPickup();
        this.say('Asansör Erişimi', 'Kat 11 · 5139 Özel Karantina Kartı alındı! Artık asansörle 11. kata çıkabilirsin.');
        this.saveGame(true);
        this.emitSnapshot();
      },
    });

    // --- Lab Chief NPC Dr. Tarık guiding the player ---
    this.spawnNpc(
      g,
      10,
      'Lab Şefi Dr. Tarık',
      'doctor',
      0xdbeafe,
      0x1e293b,
      false,
      -4,
      oz + 0.5,
      9,
      [
        '5139 Biyo-Araştırma Laboratuvarına hoş geldin! Oda 5139’un bulunduğu 11. kata giden kart burada sentezleniyor.',
        'Önce Oda 1001, Oda 1002 ve Oda 1005’teki 3 parlak laboratuvar numunesini topla.',
        'Ardından Oda 1003’teki Sentez Konsolunda valfleri [3 · 2 · 4 · 1] hedeflerine getir; Oda 1004 kasasındaki 10. anahtar da açılacak!',
      ],
      { glasses: true, clipboard: true }
    );

    // Lab Dust motes
    const count = 150;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 46;
      pos[i * 3 + 1] = 0.25 + Math.random() * 2.9;
      pos[i * 3 + 2] = oz + (Math.random() - 0.5) * 20;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: meta.lightHex, size: 0.045, transparent: true, opacity: 0.4, depthWrite: false })
    );
    g.add(dust);
    this.dustPoints[10] = dust;
  }

  private buildFloor11(): void {
    const floor: FloorId = 11;
    const oz = FLOOR_Z[11];
    const meta = FLOOR_META[11];
    const g = new THREE.Group();
    g.visible = false;
    this.scene.add(g);
    this.floorGroups[11] = g;

    const floorTex = makeTileTexture('#a98e96', '#947881', '#543942', 25, 11, this.maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.34, metalness: 0.08 });
    const ceilMat = new THREE.MeshStandardMaterial({ map: this.sharedCeilingTex, roughness: 0.88, metalness: 0.04 });
    const wallTex = makeHospitalWallTexture('#d4bfc6', '#7d525f', '#4a2531', this.maxAniso);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.78, metalness: 0.04 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x3b222a, roughness: 0.45, metalness: 0.5 });

    // Main floor & acoustic ceiling
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(52, 24), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, oz);
    floorMesh.receiveShadow = true;
    g.add(floorMesh);
    this.addBox(g, 11, 0, 3.45, oz, 52, 0.15, 24, ceilMat, false);

    // Outer West Wall (East end wall is built inside buildElevatorAssembly)
    this.addBox(g, 11, -24.2, 1.7, oz, 0.4, 3.4, 22, wallMat, true);

    // West Lobby & East Elevator Hall Corridor Side Seals (leave clean sliding door pockets at x = 23.8..24.2)
    this.addBox(g, 11, -22.6, 1.7, oz - 2, 3.2, 3.4, 0.24, wallMat, true);
    this.addBox(g, 11, -22.6, 1.7, oz + 2, 3.2, 3.4, 0.24, wallMat, true);
    this.addBox(g, 11, 22.35, 1.7, oz - 2, 2.7, 3.4, 0.24, wallMat, true);
    this.addBox(g, 11, 22.35, 1.7, oz + 2, 2.7, 3.4, 0.24, wallMat, true);
    this.addBox(g, 11, 23.7, 1.7, oz - 2.24, 0.24, 3.4, 0.6, wallMat, true);
    this.addBox(g, 11, 23.7, 1.7, oz + 2.24, 0.24, 3.4, 0.6, wallMat, true);
    this.addBox(g, 11, 23.95, 1.7, oz - 2.48, 0.7, 3.4, 0.24, wallMat, true);
    this.addBox(g, 11, 23.95, 1.7, oz + 2.48, 0.7, 3.4, 0.24, wallMat, true);

    // Kat 11 Briefing Board on Oda 1102 South front wall facing the main corridor
    const briefSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.3),
      makeSignMaterial(
        [
          'KAT 11 · 5139 & 5132 ÖZEL KARANTİNA',
          '1) Oda 1101 (Boru Ağı) ve 1102 (Çarklar) mühürlerini çöz.',
          '2) 6 Şifre Kâğıdıyla 5139’u, Lazer Prizmayla 5132’yi aç.',
          '3) 11 Anahtarla Batıdaki Teras Tahliye Kapısından çık.',
        ],
        4.2,
        1.3,
        '#14060b',
        '#fda4af',
        this.maxAniso
      )
    );
    briefSign.position.set(-2.9, 1.85, oz + 1.84);
    briefSign.rotation.y = Math.PI;
    g.add(briefSign);

    // Brushed-steel corridor handrails
    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
    [-1.92, 1.92].forEach((rz) => {
      [-21, -7, 7, 21].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.05), railMat);
        rail.position.set(rx, 0.94, oz + rz);
        g.add(rail);
      });
    });

    // Walkable Two-Door East Elevator & Cabin (Kat 11)
    this.buildElevatorAssembly(g, 11, oz, wallMat, trimMat);

    // Corridor Lights
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 });
    [-16, -4, 8, 19].forEach((lx, idx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.52), housingMat);
      frame.position.set(lx, 3.36, oz);
      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(1.58, 0.04, 0.4),
        new THREE.MeshBasicMaterial({ color: 0xfecdd3 })
      );
      bulb.position.set(lx, 3.33, oz);
      g.add(frame, bulb);
      const pl = new THREE.PointLight(0xfda4af, 1.0, 18, 1.5);
      pl.position.set(lx, 3.05, oz);
      g.add(pl);
      this.flickerLights.push({
        floor: 11,
        light: pl,
        bulb,
        baseIntensity: 0.95,
        seed: 170 + idx * 11,
        colorHex: meta.lightHex,
      });
    });

    this.buildFloorInfrastructure(g, 11, oz);

    // Build 4 Rooms on Kat 11 (Oda 1101, Oda 1102, Oda 5139, Oda 5132)
    const rooms11: {
      cx: number;
      s: -1 | 1;
      roomNum: number;
      label: string;
      is5139?: boolean;
      is5132?: boolean;
      hasHidden?: boolean;
    }[] = [
      { cx: -7, s: -1, roomNum: 1101, label: '1101 · BORU AĞI' },
      { cx: -7, s: 1, roomNum: 1102, label: '1102 · ÇARK&DİŞLİ', hasHidden: true },
      { cx: 14, s: -1, roomNum: 5139, label: '5139 · KARANTİNA', is5139: true },
      { cx: 14, s: 1, roomNum: 5132, label: '5132 · ZAMAN YANKISI', is5132: true },
    ];

    rooms11.forEach((rm) => {
      const { cx, s } = rm;
      const doorZ = oz + s * 2;
      const backZ = oz + s * 10;

      // Front doorway walls (14m span: 5.8m left + 2.4m door + 5.8m right)
      this.addBox(g, 11, cx - 4.1, 1.7, doorZ, 5.8, 3.4, 0.24, wallMat, true);
      this.addBox(g, 11, cx + 4.1, 1.7, doorZ, 5.8, 3.4, 0.24, wallMat, true);
      this.addBox(g, 11, cx, 2.95, doorZ, 2.4, 0.9, 0.24, wallMat, false);
      this.addBox(g, 11, cx - 1.24, 1.25, doorZ, 0.1, 2.5, 0.3, trimMat, false);
      this.addBox(g, 11, cx + 1.24, 1.25, doorZ, 0.1, 2.5, 0.3, trimMat, false);

      // Side walls of the 14m bay
      this.addBox(g, 11, cx - 7, 1.7, oz + s * 6, 0.24, 3.4, 8, wallMat, true);
      if (cx === 14 || cx === 0) {
        this.addBox(g, 11, cx + 7, 1.7, oz + s * 6, 0.24, 3.4, 8, wallMat, true);
      }

      // Room Plaque
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(1.95, 0.48),
        makeSignMaterial(
          rm.label,
          1.95,
          0.48,
          rm.is5139 ? '#450a0a' : rm.is5132 ? '#08202c' : '#180d12',
          rm.is5139 ? '#fda4af' : rm.is5132 ? '#67e8f9' : '#fde68a',
          this.maxAniso
        )
      );
      plaque.position.set(cx, 2.6, doorZ + (s < 0 ? 0.14 : -0.14));
      plaque.rotation.y = s < 0 ? 0 : Math.PI;
      g.add(plaque);

      // Back wall: Oda 1102 gets Hidden Door #11; others get sky-reactive windows
      if (rm.hasHidden) {
        this.addBox(g, 11, cx - 4.1, 1.7, backZ, 5.8, 3.4, 0.24, wallMat, true);
        this.addBox(g, 11, cx + 4.1, 1.7, backZ, 5.8, 3.4, 0.24, wallMat, true);
        this.addBox(g, 11, cx, 2.95, backZ, 2.4, 0.9, 0.24, wallMat, false);

        const secCenterZ = backZ + s * 2.4;
        const secFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(4.6, 4.8),
          new THREE.MeshStandardMaterial({ color: 0x1b2122, roughness: 0.7 })
        );
        secFloor.rotation.x = -Math.PI / 2;
        secFloor.position.set(cx, 0.01, secCenterZ);
        g.add(secFloor);
        this.addBox(g, 11, cx, 3.4, secCenterZ, 4.8, 0.15, 5.0, ceilMat, false);
        this.addBox(g, 11, cx - 2.3, 1.7, secCenterZ, 0.24, 3.4, 4.8, wallMat, true);
        this.addBox(g, 11, cx + 2.3, 1.7, secCenterZ, 0.24, 3.4, 4.8, wallMat, true);
        this.addBox(g, 11, cx, 1.7, backZ + s * 4.8, 4.8, 3.4, 0.24, wallMat, true);

        const secLight = new THREE.PointLight(0xfbbf24, 0.9, 7, 1.8);
        secLight.position.set(cx, 2.5, secCenterZ);
        g.add(secLight);

        const hdGroup = new THREE.Group();
        hdGroup.position.set(cx, 0, backZ);
        const cabMat = new THREE.MeshStandardMaterial({ color: 0x3b302a, roughness: 0.75, metalness: 0.15 });
        const panelMesh = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.52, 0.28), cabMat);
        panelMesh.position.set(0, 1.26, 0);
        const crack = new THREE.Mesh(
          new THREE.BoxGeometry(2.1, 0.05, 0.32),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b })
        );
        crack.position.set(0, 0.04, 0);
        hdGroup.add(panelMesh, crack);
        g.add(hdGroup);

        const hdCol: Collider = {
          minX: cx - 1.25,
          maxX: cx + 1.25,
          minZ: backZ - 0.22,
          maxZ: backZ + 0.22,
          floor: 11,
          active: true,
        };
        this.colliders.push(hdCol);
        const hdObj: HiddenDoorObj = {
          id: 'hd_11',
          floor: 11,
          mesh: hdGroup,
          collider: hdCol,
          closedPos: new THREE.Vector3(cx, 0, backZ),
          openPos: new THREE.Vector3(cx + 2.35, 0, backZ),
          opened: false,
        };
        this.hiddenDoors.push(hdObj);

        this.interactables.push({
          id: 'hd_trig_11',
          floor: 11,
          x: cx,
          z: backZ - s * 0.9,
          radius: 2.4,
          getLabel: () => 'E: Gizli Çelik Panel Sürgü Kilidini Çöz (Gizli Geçit)',
          isAvailable: () => !hdObj.opened,
          onInteract: () => {
            this.openPuzzle({
              kind: 'sliding_bolt',
              variant: 2,
              title: 'Kat 11 · Oda 1102 · Usta Çelik Sürgü Kilidi',
              description: 'Oda 1102 arka duvarındaki çelik paneli kaydırmak için 22 hamlelik usta sürgü mekanizmasını çöz.',
              onSolve: () => {
                hdObj.opened = true;
                hdObj.collider.active = false;
                this.puzzlesSolved.add('hd_puzzle_11');
                this.audio.playHiddenDoorSlide();
                this.say('Gizli Kapı', 'Usta sürgü çözüldü! Oda 1102’nin arkasındaki çelik panel kaydı, son anahtar içeride.', true);
                this.emitSnapshot();
              },
            });
          },
        });

        const key11 = this.keys.find((k) => k.floor === 11)!;
        this.spawnKeyPickup(g, 11, cx, secCenterZ, key11);
      } else {
        this.addBox(g, 11, cx, 1.7, backZ, 14, 3.4, 0.24, wallMat, true);
        const winZ = backZ - s * 0.14;
        const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.3 });
        const winGlassMat = new THREE.MeshStandardMaterial({
          color: 0x93c5fd,
          emissive: 0x60a5fa,
          emissiveIntensity: 0.55,
          roughness: 0.12,
          metalness: 0.15,
        });
        this.roomWindowMats.push(winGlassMat);
        const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.45), winGlassMat);
        winGlass.position.set(cx + 0.5, 1.75, winZ);
        winGlass.rotation.y = s > 0 ? Math.PI : 0;
        g.add(winGlass);
        this.addBox(g, 11, cx + 0.5, 0.98, winZ, 3.4, 0.08, 0.18, winFrameMat, false);
        this.addBox(g, 11, cx + 0.5, 2.52, winZ, 3.4, 0.08, 0.14, winFrameMat, false);
      }

      if (!rm.is5139 && !rm.is5132) {
        this.furnishRoom(g, 11, cx, oz, s, rm.roomNum);
      }
    });

    // Hard Puzzles in Rooms 1101 & 1102 (Total 2 Seal Lamps for 2 rooms)
    const updateSealLamp = (idx: number) => {
      if (this.floor10SealMats[idx]) {
        this.floor10SealMats[idx].color.setHex(0x4ade80);
      }
    };

    // Oda 1101: 6x6 Rotating Copper Pipe & Valve Flow Network (Seal 1/2)
    this.spawnTerminal(g, 11, -7, oz - 6.8, 0x34d399, 'MÜHÜR I · 6×6 BORU', 'E: Mühür I (6×6 Boru Ağı) Kilidini Çöz', () => {
      if (this.puzzlesSolved.has('seal_1101')) {
        this.say('Mühür I', 'Oda 1101 boru ağı mührü zaten çözüldü.');
        return;
      }
      this.openPuzzle({
        kind: 'pipe_network',
        variant: 1,
        title: 'Kat 11 · Oda 1101 · 6×6 Bakır Boru Ağı (Mühür I)',
        description: 'Büyük 6×6 bakır boru ağını sol üst girişten sağ alt çıkış vanasına kesintisiz bağla.',
        onSolve: () => {
          this.puzzlesSolved.add('seal_1101');
          updateSealLamp(0);
          this.audio.playDoorUnlock();
          this.say('Oda 5139 Mührü', 'Mühür I/II kırıldı! Oda 5139 üzerindeki 1. ışık yeşile döndü.');
          this.emitSnapshot();
        },
      });
    });

    // Oda 1102: 5 Interlocking Toothed Brass Gears (Seal 2/2)
    this.spawnTerminal(g, 11, -7, oz + 6.8, 0xfbbf24, 'MÜHÜR II · 5’Lİ ÇARK', 'E: Mühür II (5’li Kenetli Çark) Kilidini Çöz', () => {
      if (this.puzzlesSolved.has('seal_1102')) {
        this.say('Mühür II', 'Oda 1102 çark mührü zaten çözüldü.');
        return;
      }
      this.openPuzzle({
        kind: 'coupled_gears',
        variant: 1,
        title: 'Kat 11 · Oda 1102 · 5’li Kenetli Pirinç Çarklar (Mühür II)',
        description: 'Her çark iki komşusunu da döndürür! Beş pirinç dişliyi de Elmas sembolünde kilitle.',
        onSolve: () => {
          this.puzzlesSolved.add('seal_1102');
          updateSealLamp(1);
          this.audio.playDoorUnlock();
          this.say('Oda 5139 Mührü', 'Mühür II/II kırıldı! Artık şifre kâğıtlarıyla Oda 5139’u açabilirsin!');
          this.emitSnapshot();
        },
      });
    });

    // Oda 5139 Armored Door (cx = 14, doorZ = oz - 2) + 2 Seal Lamps
    const d5139Mat = new THREE.MeshStandardMaterial({ color: 0x450a0a, metalness: 0.7, roughness: 0.3 });
    const door5139 = this.addBox(g, 11, 14, 1.25, oz - 2, 2.35, 2.5, 0.24, d5139Mat, true);
    const col5139 = this.colliders[this.colliders.length - 1];

    const pad5139 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.36),
      makeSignMaterial('******', 0.62, 0.36, '#000', '#fb7185', this.maxAniso)
    );
    pad5139.position.set(14 + 0.82, 1.35, oz - 1.85);
    g.add(pad5139);

    this.floor10SealMats = [0, 1].map((i) => {
      const m = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), m);
      bulb.position.set(14 - 0.2 + i * 0.4, 2.28, oz - 1.84);
      g.add(bulb);
      return m;
    });

    const lock5139: LockedDoorObj = {
      id: 'door_5139',
      floor: 11,
      mesh: door5139,
      collider: col5139,
      closedX: 14,
      openX: 16.35,
      opened: false,
    };
    this.lockedDoors.push(lock5139);

    this.interactables.push({
      id: 'door_5139_pad',
      floor: 11,
      x: 14,
      z: oz - 1.1,
      radius: 2.5,
      getLabel: () => 'E: Oda 5139 Güvenlik Kilidini Aç',
      isAvailable: () => !lock5139.opened,
      onInteract: () => {
        const sealIds = ['seal_1101', 'seal_1102'];
        const missingRooms = sealIds
          .map((id, i) => (this.puzzlesSolved.has(id) ? null : `Oda ${1101 + i}`))
          .filter(Boolean);

        if (missingRooms.length > 0) {
          this.audio.playLockedDoor();
          this.say(
            'Oda 5139 Mühürlü',
            `Tuş takımı elektrik almıyor! Önce Kat 11’deki şu odaların zorlu bulmacalarını çöz: ${missingRooms.join(', ')}.`
          );
          return;
        }

        this.openPuzzle({
          kind: 'door_5139',
          title: 'Oda 5139 · 6 Haneli Ana Şifre',
          description: '2 mühür kırıldı! Doktor ve hemşire odalarından topladığın 6 şifre kâğıdındaki kodu gir.',
          hint: 'Not: Çanta’daki "5139 Kâğıtları" bölümünden bulduğun rakamları sırayla kontrol edebilirsin.',
          expectedCode: this.code5139,
          onSolve: () => {
            lock5139.opened = true;
            lock5139.collider.active = false;
            this.puzzlesSolved.add('door_5139');
            this.audio.playDoorUnlock();
            this.say('Oda 5139', '6 haneli şifre doğrulandı! İçeri girip gerçeği öğrenebilirsin.', true);
            this.emitSnapshot();
          },
        });
      },
    });

    // Portal inside Oda 5139 to the inner chamber
    const portalMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    const portalPad = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 1.8), portalMat);
    portalPad.position.set(14, 0.05, oz - 6.0);
    const portalLight = new THREE.PointLight(0xfb7185, 1.2, 8);
    portalLight.position.set(14, 2.0, oz - 6.0);
    g.add(portalPad, portalLight);

    this.interactables.push({
      id: 'enter_5139_inner',
      floor: 11,
      x: 14,
      z: oz - 5.2,
      radius: 2.5,
      getLabel: () => 'E: Oda 5139’un Derinliğine Gir',
      isAvailable: () => lock5139.opened,
      onInteract: () => this.enterInnerChamber(),
    });

    // --- ODA 5132 · ZAMAN YANKISI (01:53 Kayıp Prototip) at Bay 3 South (cx = 14, z = oz + 2 .. oz + 10) ---
    const d5132Mat = new THREE.MeshStandardMaterial({ color: 0x0c2d38, metalness: 0.72, roughness: 0.28 });
    const door5132 = this.addBox(g, 11, 14, 1.25, oz + 2, 2.35, 2.5, 0.24, d5132Mat, true);
    const col5132 = this.colliders[this.colliders.length - 1];

    const pad5132 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.38),
      makeSignMaterial('5132 · LAZER', 0.68, 0.38, '#021218', '#67e8f9', this.maxAniso)
    );
    pad5132.position.set(14 - 0.85, 1.35, oz + 1.85);
    pad5132.rotation.y = Math.PI;
    g.add(pad5132);

    const lock5132: LockedDoorObj = {
      id: 'door_5132',
      floor: 11,
      mesh: door5132,
      collider: col5132,
      closedX: 14,
      openX: 16.35,
      opened: false,
    };
    this.lockedDoors.push(lock5132);

    this.interactables.push({
      id: 'door_5132_pad',
      floor: 11,
      x: 14,
      z: oz + 1.1,
      radius: 2.5,
      getLabel: () => 'E: Oda 5132 Lazer Prizma Kilidini Çöz',
      isAvailable: () => !lock5132.opened,
      onInteract: () => {
        this.openPuzzle({
          kind: 'laser_mirrors',
          variant: 0,
          title: 'Kat 11 · Oda 5132 · Lazer & Prizma Mührü',
          description: 'Oda 5132 kapısını açmak için lazer ışınını "/" ve "\\" prizmalarıyla tüm sensörlerden geçirip hedefe ulaştır.',
          onSolve: () => {
            lock5132.opened = true;
            lock5132.collider.active = false;
            this.puzzlesSolved.add('door_5132');
            this.audio.playDoorUnlock();
            this.say('Oda 5132 Açıldı', 'Lazer mührü kırıldı! İçeride 01:53 Zaman Yankısı laboratuvarı seni bekliyor.', true);
            this.emitSnapshot();
          },
        });
      },
    });

    // Oda 5132 Interior Light, Cryo Pedestal, Time Echo Crystal & Dynamic Code Monitor
    const light5132 = new THREE.PointLight(0x38bdf8, 1.05, 11);
    light5132.position.set(14, 2.75, oz + 6.0);
    g.add(light5132);

    const cryoBaseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.78, roughness: 0.25 });
    this.addBox(g, 11, 14, 0.52, oz + 6.8, 1.6, 1.04, 1.6, cryoBaseMat, true);
    const cryoGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.45, 16),
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.26,
        roughness: 0.1,
        metalness: 0.2,
      })
    );
    cryoGlass.position.set(14, 1.75, oz + 6.8);
    g.add(cryoGlass);

    const echoOrbGroup = new THREE.Group();
    echoOrbGroup.position.set(14, 1.75, oz + 6.8);
    const echoCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0xa78bfa,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.95,
        metalness: 0.6,
        roughness: 0.15,
      })
    );
    echoOrbGroup.add(echoCrystal);
    g.add(echoOrbGroup);
    this.echo5132Orb = echoOrbGroup;
    this.rotatingMeshes.push({ mesh: echoOrbGroup, floor: 11, speed: 1.8, bob: true, baseY: 1.75 });

    // Dynamic Wall Monitor on South Back Wall showing randomized code5132 once Matrix is solved
    const screenFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
    this.addBox(g, 11, 14, 1.9, oz + 9.84, 2.75, 1.4, 0.1, screenFrameMat, false);
    const monitor5132 = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.25),
      makeSignMaterial(['ODA 5132 · KARA KUTU', 'ŞİFRE: * * * *', 'ÖNCE MATRİSİ ÇÖZ'], 2.6, 1.25, '#06171f', '#94a3b8', this.maxAniso)
    );
    monitor5132.position.set(14, 1.9, oz + 9.77);
    monitor5132.rotation.y = Math.PI;
    g.add(monitor5132);
    this.code5132MonitorMesh = monitor5132;

    // Oda 5132 Puzzle 1 (West Console): 4x4 Power Switch Matrix -> reveals 4-digit code
    this.spawnTerminal(
      g,
      11,
      9.8,
      oz + 6.0,
      0x22d3ee,
      '5132 · GÜÇ MATRİSİ',
      'E: 5132 Güç & Şifre Matrisini Çöz',
      () => {
        if (this.puzzlesSolved.has('puzzle_5132_matrix')) {
          this.say('5132 Ekranı', `Duvar ekranı aktif! 5132 Kara Kutu kodu: ${this.code5132}.`);
          return;
        }
        this.openPuzzle({
          kind: 'toggle_matrix',
          variant: 0,
          title: 'Oda 5132 · 4×4 Güç & Şifre Matrisi',
          description: 'Tüm şalterleri yakarak duvar ekranını aç ve Oda 5132’nin 4 haneli gizli kodunu öğren.',
          onSolve: () => {
            this.puzzlesSolved.add('puzzle_5132_matrix');
            this.syncDynamicCodeClues();
            this.audio.playDoorUnlock();
            this.say('5132 Duvar Ekranı Açıldı', `Ekran canlandı! Kara Kutu şifresi: ${this.code5132} (Çantaya da kaydedildi).`, true);
            this.emitSnapshot();
          },
        });
      },
      'north'
    );

    // Oda 5132 Puzzle 2 (East Console): Concentric Brass Rings -> unlocks mechanical cryo clamp
    this.spawnTerminal(
      g,
      11,
      18.2,
      oz + 6.0,
      0xfbbf24,
      '5132 · KRİYO HALKASI',
      'E: 5132 Kriyo Halka Kalibrasyonunu Çöz',
      () => {
        if (this.puzzlesSolved.has('puzzle_5132_rings')) {
          this.say('Kriyo Kilidi', 'Mekanik kriyo kelepçesi zaten serbest bırakıldı.');
          return;
        }
        this.openPuzzle({
          kind: 'ring_align',
          variant: 0,
          title: 'Oda 5132 · Kriyo Halka Kalibrasyonu',
          description: 'Kapsülün mekanik kilidini açmak için 3 eşmerkezli pirinç halkayı üstteki altın çentikte hizala.',
          onSolve: () => {
            this.puzzlesSolved.add('puzzle_5132_rings');
            this.flashlightBattery = Math.min(100, this.flashlightBattery + 40);
            this.audio.playDoorUnlock();
            this.say('Kriyo Kelepçesi Açıldı', 'Mekanik kilit serbest kaldı ve fener pilin +40% şarj edildi!');
            this.emitSnapshot();
          },
        });
      },
      'north'
    );

    // Oda 5132 Puzzle 3 (Center Back Terminal): 4-digit Black Box Keypad -> awards Time Echo Crystal & Lore
    this.spawnTerminal(
      g,
      11,
      14,
      oz + 8.35,
      0xa78bfa,
      '5132 · KARA KUTU (01:53)',
      'E: Oda 5132 Kara Kutusunu Aç',
      () => {
        if (this.hasEcho5132) {
          this.say('Oda 5132 · Kara Kutu', 'Zaman Yankısı Kristali (01:53) zaten alındı. Gökyüzündeki şifreli sinyal bir sonraki güncellemeyi bekliyor…', true);
          return;
        }
        const missing5132: string[] = [];
        if (!this.puzzlesSolved.has('puzzle_5132_matrix')) missing5132.push('Batı Güç Matrisi');
        if (!this.puzzlesSolved.has('puzzle_5132_rings')) missing5132.push('Doğu Kriyo Halka Kalibrasyonu');
        if (missing5132.length > 0) {
          this.audio.playLockedDoor();
          this.say('Kara Kutu Kilitli', `Önce Oda 5132 içindeki şu sistemleri çözmelisin: ${missing5132.join(' ve ')}.`);
          return;
        }
        this.openPuzzle({
          kind: 'code_5132',
          title: 'Oda 5132 · Kara Kutu Şifresi (01:53)',
          description: 'Duvar ekranında beliren 4 haneli prototip şifresini gir ve Zaman Yankısı Kristalini aç.',
          hint: `Duvar ekranını veya Çanta → Oda 5132 bölümünü kontrol et.`,
          expectedCode: this.code5132,
          onSolve: () => {
            this.puzzlesSolved.add('puzzle_5132_vault');
            this.hasEcho5132 = true;
            this.flashlightBattery = 100;
            this.syncDynamicCodeClues();
            this.audio.playKeyPickup();
            this.say(
              'Oda 5132 Sırrı Çözüldü!',
              '01:53 Zaman Yankısı Kristali alındı! Kayıtta tek bir cümle yankılanıyor: "5132 ve 5139 frekansları Dünya ötesinde birleşecek… Bir sonraki güncelleme yakında!"',
              true
            );
            this.saveGame(true);
            this.emitSnapshot();
          },
        });
      },
      'north'
    );

    // Final Exit Door at West End of Kat 11 (x = -23.6, z = oz)
    const blastMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
    this.addBox(g, 11, -23.6, 1.4, oz, 0.3, 2.8, 3.4, blastMat, false);
    const exitSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.55),
      makeSignMaterial('TAHLİYE ÇIKIŞI (11 ANAHTAR)', 2.6, 0.55, '#072214', '#4ade80', this.maxAniso)
    );
    exitSign.position.set(-23.4, 2.95, oz);
    exitSign.rotation.y = Math.PI / 2;
    g.add(exitSign);

    this.interactables.push({
      id: 'final_exit_door',
      floor: 11,
      x: -22.5,
      z: oz,
      radius: 2.8,
      getLabel: () => 'E: Son Teras Tahliye Kapısını Aç',
      isAvailable: () => !this.over,
      onInteract: () => {
        const missing = this.keys.filter((k) => !k.found);
        if (missing.length > 0) {
          this.audio.playLockedDoor();
          const list = missing.slice(0, 4).map((k) => `Kat ${k.floor}`).join(', ');
          const more = missing.length > 4 ? ` (+${missing.length - 4} kat daha)` : '';
          this.say('Tahliye Kapısı Kilitli', `Kaçış için 11 anahtarın tamamı şart! Eksikler: ${list}${more}`);
          return;
        }
        this.openPuzzle({
          kind: 'boiler_tanks',
          variant: 2,
          title: 'Kat 11 · Teras Tahliye Kazan Kilidi (12/7/5L)',
          description: '11 anahtarın tamamı yuvalarına oturdu! Çatı tahliye kapağını açmak için 12L, 7L ve 5L kazanlarda tam 6L + 6L basınç dengele.',
          onSolve: () => {
            this.triggerVictory();
          },
        });
      },
    });

    // Dust motes
    const count = 160;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 46;
      pos[i * 3 + 1] = 0.25 + Math.random() * 2.9;
      pos[i * 3 + 2] = oz + (Math.random() - 0.5) * 20;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: meta.lightHex, size: 0.045, transparent: true, opacity: 0.4, depthWrite: false })
    );
    g.add(dust);
    this.dustPoints[11] = dust;
  }

  private buildInner5139(): void {
    const g = new THREE.Group();
    g.visible = false;
    this.scene.add(g);
    this.floorGroups[99] = g;

    const zCenter = -200;
    const floorTex = makeTileTexture('#3d1c26', '#2a1119', '#14060a', 6, 20, this.maxAniso);
    const fMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 42),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 })
    );
    fMesh.rotation.x = -Math.PI / 2;
    fMesh.position.set(0, 0, zCenter);
    g.add(fMesh);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x4b1d2b, roughness: 0.8 });
    this.addBox(g, 99, 0, 4.1, zCenter, 12, 0.2, 42, wallMat, false);
    this.addBox(g, 99, -6, 2, zCenter, 0.4, 4, 42, wallMat, true);
    this.addBox(g, 99, 6, 2, zCenter, 0.4, 4, 42, wallMat, true);
    this.addBox(g, 99, 0, 2, zCenter + 21, 12, 4, 0.4, wallMat, true);
    this.addBox(g, 99, 0, 2, zCenter - 21, 12, 4, 0.4, wallMat, true);

    // Upside-down beds on the ceiling
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 });
    for (let i = 0; i < 5; i++) {
      const bz = zCenter + 14 - i * 6.5;
      const bx = i % 2 ? -2.2 : 2.2;
      this.addBox(g, 99, bx, 3.8, bz, 1.5, 0.3, 2.8, bedMat, false);
    }

    // Backwards Clock at far wall
    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(2.0, 32),
      new THREE.MeshBasicMaterial({ color: 0x16050a })
    );
    clockFace.position.set(0, 2.4, zCenter - 20.7);
    g.add(clockFace);

    const handMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    const minH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.04), handMat);
    minH.position.y = 0.75;
    this.innerClockMin.add(minH);
    this.innerClockMin.position.set(0, 2.4, zCenter - 20.6);

    const hrH = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.04), handMat);
    hrH.position.y = 0.48;
    this.innerClockHour.add(hrH);
    this.innerClockHour.position.set(0, 2.4, zCenter - 20.6);
    g.add(this.innerClockMin, this.innerClockHour);

    // Eerie crimson lights
    [zCenter + 12, zCenter, zCenter - 14].forEach((lz) => {
      const pl = new THREE.PointLight(0xfb7185, 1.1, 16, 1.4);
      pl.position.set(0, 3.2, lz);
      g.add(pl);
    });

    // Mysterious Figure standing squarely in the corridor (The Secret Keeper of 5139)
    const manMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.78 });
    const coatMat = new THREE.MeshStandardMaterial({ color: 0x161b26, roughness: 0.65, metalness: 0.15 });
    const man = new THREE.Group();
    man.position.set(0, 0, zCenter + 10);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.38, 0.36), coatMat);
    torso.position.y = 1.05;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), manMat);
    head.position.y = 1.94;
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 16), manMat);
    hatBrim.position.y = 2.08;
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.24, 16), manMat);
    hatTop.position.y = 2.2;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
    eyeL.position.set(-0.07, 1.96, 0.19);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
    eyeR.position.set(0.07, 1.96, 0.19);
    man.add(torso, head, hatBrim, hatTop, eyeL, eyeR);
    g.add(man);

    this.interactables.push({
      id: 'inner_man_talk',
      floor: 99,
      x: 0,
      z: zCenter + 10,
      radius: 3.0,
      getLabel: () => 'E: 5139’daki Gizemli Adamla Yüzleş',
      isAvailable: () => !this.confrontationTriggered,
      onInteract: () => this.openConfrontation(),
    });

    // Calm hat-wearing reflection silhouette (non-scary)
    const shMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const shBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.28, 0.3), shMat);
    shBody.position.y = 0.92;
    const shHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), shMat);
    shHead.position.y = 1.78;
    const shBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 14), shMat);
    shBrim.position.y = 1.92;
    const shTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.2, 14), shMat);
    shTop.position.y = 2.02;
    this.innerShadow.add(shBody, shHead, shBrim, shTop);
    this.innerShadow.position.set(0, 0, zCenter - 6);
    g.add(this.innerShadow);

    // Side 5139 Mini Bio-Lab Station next to the Antidote Bed
    const labBenchMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
    this.addBox(g, 99, -3.2, 0.45, zCenter - 16.5, 1.6, 0.9, 0.8, labBenchMat, true);
    const tubeMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    [-3.6, -3.3, -3.0].forEach((tx) => {
      const vt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 10), tubeMat);
      vt.position.set(tx, 1.05, zCenter - 16.5);
      g.add(vt);
    });

    // Final Bed + Antidote Protocol
    this.addBox(g, 99, 0, 0.4, zCenter - 17, 1.6, 0.8, 3.0, bedMat, true);
    const antiGroup = new THREE.Group();
    antiGroup.position.set(0, 1.05, zCenter - 17);
    const vial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.32, 12),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.9 })
    );
    const vl = new THREE.PointLight(0x34d399, 1.1, 6);
    antiGroup.add(vial, vl);
    g.add(antiGroup);
    this.rotatingMeshes.push({ mesh: antiGroup, floor: 99, speed: 1.5, bob: true, baseY: 1.05 });
    this.worldSyncCallbacks.push(() => {
      antiGroup.visible = !this.hasAntidote;
    });

    this.interactables.push({
      id: 'inner_antidote',
      floor: 99,
      x: 0,
      z: zCenter - 15.5,
      radius: 2.6,
      getLabel: () => (this.hasAntidote ? 'Antidot Alındı' : 'E: 5139 Antidot Protokolünü Al'),
      isAvailable: () => !this.hasAntidote,
      onInteract: () => {
        this.hasAntidote = true;
        antiGroup.visible = false;
        this.audio.playKeyPickup();
        this.say('Antidot Protokolü', 'Gerçek hafızan geri döndü! Şimdi arkadaki kapıdan Kat 11’e dön ve teras kapısından kaç!', true);
        this.emitSnapshot();
      },
    });

    // Return door back to Kat 11
    const retSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.55),
      makeSignMaterial('KAT 11’E DÖN', 2.2, 0.55, '#190a10', '#fda4af', this.maxAniso)
    );
    retSign.position.set(0, 2.2, zCenter + 20.7);
    retSign.rotation.y = Math.PI;
    g.add(retSign);

    this.interactables.push({
      id: 'exit_5139_inner',
      floor: 99,
      x: 0,
      z: zCenter + 19.2,
      radius: 2.6,
      getLabel: () => 'E: Kat 11 Koridoruna Dön',
      isAvailable: () => true,
      onInteract: () => this.exitInnerChamber(),
    });
  }

  private buildBasement(): void {
    const g = new THREE.Group();
    g.visible = false;
    this.scene.add(g);
    this.floorGroups[100] = g;

    const bz = -400;
    const concreteFloorTex = makeTileTexture('#272b29', '#1f2321', '#121514', 36, 11, this.maxAniso);
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(74, 24),
      new THREE.MeshStandardMaterial({ map: concreteFloorTex, roughness: 0.72, metalness: 0.08 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(15, 0, bz);
    floorMesh.receiveShadow = true;
    g.add(floorMesh);

    const concreteWallMat = new THREE.MeshStandardMaterial({
      map: makeHospitalWallTexture('#333936', '#212624', '#161918', this.maxAniso),
      roughness: 0.88,
    });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x161918, roughness: 0.9 });
    const rustMetalMat = new THREE.MeshStandardMaterial({ color: 0x3b2f2a, metalness: 0.65, roughness: 0.55 });
    const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.72, roughness: 0.35 });

    // Ceiling & Outer West / East Bunker Walls (x = -20.2 .. +50.2)
    this.addBox(g, 100, 15, 3.55, bz, 74, 0.2, 24, ceilMat, false);
    this.addBox(g, 100, -20.2, 1.75, bz, 0.4, 3.5, 22, concreteWallMat, true);
    this.addBox(g, 100, 50.2, 1.75, bz, 0.4, 3.5, 22, concreteWallMat, true);

    // Corridor End Caps connecting outer walls to bunker chambers
    this.addBox(g, 100, -17.6, 1.75, bz - 2, 5.2, 3.5, 0.25, concreteWallMat, true);
    this.addBox(g, 100, -17.6, 1.75, bz + 2, 5.2, 3.5, 0.25, concreteWallMat, true);
    this.addBox(g, 100, 47.6, 1.75, bz - 2, 5.2, 3.5, 0.25, concreteWallMat, true);
    this.addBox(g, 100, 47.6, 1.75, bz + 2, 5.2, 3.5, 0.25, concreteWallMat, true);

    // West Cryo Coma Bed where player wakes up 3 billion years later
    this.addBox(g, 100, -18.2, 0.42, bz - 1.0, 2.2, 0.5, 1.15, rustMetalMat, true);
    const wakeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.65),
      makeSignMaterial(['BODRUM · +3 MİLYAR YIL', '15 MEKANİK MÜHÜR'], 2.6, 0.65, '#121512', '#a7f3d0', this.maxAniso)
    );
    wakeSign.position.set(-19.95, 2.25, bz);
    wakeSign.rotation.y = Math.PI / 2;
    g.add(wakeSign);

    // 4 Flickering Basement Corridor Lights (keep total PointLights <= 6 inside floor 100)
    [-10, 6, 22, 38].forEach((lx, idx) => {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.06, 0.34),
        new THREE.MeshBasicMaterial({ color: 0xa7f3d0 })
      );
      strip.position.set(lx, 3.4, bz);
      const pl = new THREE.PointLight(0x86efac, 1.05, 24, 1.4);
      pl.position.set(lx, 3.05, bz);
      g.add(strip, pl);
      this.flickerLights.push({
        floor: 100,
        light: pl,
        bulb: strip,
        baseIntensity: 1.05,
        seed: 900 + idx * 13,
        colorHex: 0xa7f3d0,
      });
    });

    // Build 10 Bunker Chambers (Bölme A .. Bölme J) across 5 Eastward pairs
    const chambers: Array<{ cx: number; s: -1 | 1; label: string }> = [
      { cx: -9, s: -1, label: 'BÖLME A · KRİYO KAZANLARI' },
      { cx: -9, s: 1, label: 'BÖLME B · ZAMAN ÇEKİRDEĞİ' },
      { cx: 3, s: -1, label: 'BÖLME C · LAZER & GİZLİ GEÇİT' },
      { cx: 3, s: 1, label: 'BÖLME D · GÜÇ MATRİSİ' },
      { cx: 15, s: -1, label: 'BÖLME E · DEVRE BORU AĞI' },
      { cx: 15, s: 1, label: 'BÖLME F · ALTILI ÇARK ODASI' },
      { cx: 27, s: -1, label: 'BÖLME G · HİPER HALKA KASASI' },
      { cx: 27, s: 1, label: 'BÖLME H · AĞIRLIK TERAZİSİ' },
      { cx: 39, s: -1, label: 'BÖLME I · ÇELİK ŞALTER ODASI' },
      { cx: 39, s: 1, label: 'BÖLME J · ÇIKIŞ SÜRGÜ KASASI' },
    ];

    chambers.forEach((ch) => {
      const doorZ = bz + ch.s * 2;
      const backZ = bz + ch.s * 10;
      this.addBox(g, 100, ch.cx - 3.6, 1.75, doorZ, 4.8, 3.5, 0.25, concreteWallMat, true);
      this.addBox(g, 100, ch.cx + 3.6, 1.75, doorZ, 4.8, 3.5, 0.25, concreteWallMat, true);
      this.addBox(g, 100, ch.cx, 3.0, doorZ, 2.4, 1.0, 0.25, concreteWallMat, false);

      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 0.46),
        makeSignMaterial(ch.label, 2.2, 0.46, '#0b1412', '#fde68a', this.maxAniso)
      );
      plaque.position.set(ch.cx, 2.65, doorZ + (ch.s < 0 ? 0.15 : -0.15));
      plaque.rotation.y = ch.s < 0 ? 0 : Math.PI;
      g.add(plaque);

      // Side walls (avoid overlapping duplicate colliders on shared boundaries)
      if (ch.cx === -9) {
        this.addBox(g, 100, ch.cx - 6, 1.75, bz + ch.s * 6, 0.25, 3.5, 8, concreteWallMat, true);
      }
      this.addBox(g, 100, ch.cx + 6, 1.75, bz + ch.s * 6, 0.25, 3.5, 8, concreteWallMat, true);

      // Back wall (Bölme C at cx=3, s=-1 has a hidden ventilation alcove behind backZ!)
      if (ch.cx === 3 && ch.s === -1) {
        this.addBox(g, 100, ch.cx - 3.6, 1.75, backZ, 4.8, 3.5, 0.25, concreteWallMat, true);
        this.addBox(g, 100, ch.cx + 3.6, 1.75, backZ, 4.8, 3.5, 0.25, concreteWallMat, true);
        this.addBox(g, 100, ch.cx, 3.0, backZ, 2.4, 1.0, 0.25, concreteWallMat, false);

        const alcZ = backZ - 2.4;
        const alcFloor = new THREE.Mesh(
          new THREE.PlaneGeometry(4.6, 4.8),
          new THREE.MeshStandardMaterial({ color: 0x161a19, roughness: 0.85 })
        );
        alcFloor.rotation.x = -Math.PI / 2;
        alcFloor.position.set(ch.cx, 0.01, alcZ);
        g.add(alcFloor);
        this.addBox(g, 100, ch.cx, 3.45, alcZ, 4.8, 0.15, 5.0, ceilMat, false);
        this.addBox(g, 100, ch.cx - 2.3, 1.75, alcZ, 0.25, 3.5, 4.8, concreteWallMat, true);
        this.addBox(g, 100, ch.cx + 2.3, 1.75, alcZ, 0.25, 3.5, 4.8, concreteWallMat, true);
        this.addBox(g, 100, ch.cx, 1.75, backZ - 4.8, 4.8, 3.5, 0.25, concreteWallMat, true);

        const alcLight = new THREE.PointLight(0xfbbf24, 0.9, 6.5, 1.6);
        alcLight.position.set(ch.cx, 2.4, alcZ);
        g.add(alcLight);

        // Hidden Grate Panel (hd_basement -> Puzzle #6: 27-move Sliding Bolt)
        const hdGroup = new THREE.Group();
        hdGroup.position.set(ch.cx, 0, backZ);
        const grate = new THREE.Mesh(new THREE.BoxGeometry(2.36, 2.5, 0.26), rustMetalMat);
        grate.position.y = 1.25;
        const seam = new THREE.Mesh(
          new THREE.BoxGeometry(2.0, 0.06, 0.3),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b })
        );
        seam.position.y = 0.04;
        hdGroup.add(grate, seam);
        g.add(hdGroup);

        const hdCol: Collider = {
          minX: ch.cx - 1.25,
          maxX: ch.cx + 1.25,
          minZ: backZ - 0.22,
          maxZ: backZ + 0.22,
          floor: 100,
          active: true,
        };
        this.colliders.push(hdCol);
        const hdObj: HiddenDoorObj = {
          id: 'hd_basement',
          floor: 100,
          mesh: hdGroup,
          collider: hdCol,
          closedPos: new THREE.Vector3(ch.cx, 0, backZ),
          openPos: new THREE.Vector3(ch.cx + 2.35, 0, backZ),
          opened: false,
        };
        this.hiddenDoors.push(hdObj);

        this.interactables.push({
          id: 'hd_trig_basement',
          floor: 100,
          x: ch.cx,
          z: backZ + 0.95,
          radius: 2.5,
          getLabel: () => 'E: Gizli Havalandırma Demir Sürgüsünü Çöz (6/15)',
          isAvailable: () => !hdObj.opened,
          onInteract: () => {
            this.openPuzzle({
              kind: 'sliding_bolt',
              variant: 3,
              title: 'Bodrum (6/15) · Bölme C · Havalandırma Demir Sürgüsü',
              description: 'Paslı ızgaranın kilidini açmak için kızıl sürgüyü (◆) sağdaki çıkış kanalına kaydır.',
              onSolve: () => {
                hdObj.opened = true;
                hdObj.collider.active = false;
                this.puzzlesSolved.add('hd_puzzle_basement');
                this.audio.playHiddenDoorSlide();
                this.say('Gizli Havalandırma Açıldı', 'Demir sürgü çözüldü! Izgara arkasındaki Bodrum Sığınak Anahtarını al.', true);
                this.emitSnapshot();
              },
            });
          },
        });

        // Hidden Bunker Key inside alcove
        const keyMesh = new THREE.Group();
        keyMesh.position.set(ch.cx, 1.0, alcZ);
        const km = new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.6,
          metalness: 0.85,
          roughness: 0.2,
        });
        const kRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 8, 18), km);
        kRing.position.y = 0.16;
        const kShaft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.05), km);
        keyMesh.add(kRing, kShaft);
        g.add(keyMesh);
        this.rotatingMeshes.push({ mesh: keyMesh, floor: 100, speed: 1.9, bob: true, baseY: 1.0 });
        this.worldSyncCallbacks.push(() => {
          keyMesh.visible = !this.basementHiddenKeyFound;
        });

        this.interactables.push({
          id: 'base_hidden_key',
          floor: 100,
          x: ch.cx,
          z: alcZ,
          radius: 2.3,
          getLabel: () => 'E: Bodrum Sığınak Anahtarını Al',
          isAvailable: () => !this.basementHiddenKeyFound,
          onInteract: () => {
            this.basementHiddenKeyFound = true;
            keyMesh.visible = false;
            this.audio.playKeyPickup();
            this.say('Sığınak Anahtarı', 'Bodrum çıkış kasasının fiziksel anahtarını aldın!', true);
            this.emitSnapshot();
          },
        });
      } else {
        this.addBox(g, 100, ch.cx, 1.75, backZ, 12, 3.5, 0.25, concreteWallMat, true);
      }
    });

    // Helper to create sequential locked chamber steel doors (ld_base_1 .. ld_base_9)
    const createLockedChamberDoor = (
      id: string,
      cx: number,
      s: -1 | 1,
      doorTitle: string,
      hintMsg: string
    ): LockedDoorObj => {
      const doorZ = bz + s * 2;
      const mesh = this.addBox(g, 100, cx, 1.25, doorZ, 2.35, 2.5, 0.22, darkSteelMat, true);
      const collider = this.colliders[this.colliders.length - 1];
      const obj: LockedDoorObj = {
        id,
        floor: 100,
        mesh,
        collider,
        closedX: cx,
        openX: cx + 2.35,
        opened: false,
      };
      this.lockedDoors.push(obj);
      this.interactables.push({
        id: `${id}_trig`,
        floor: 100,
        x: cx,
        z: doorZ - s * 0.9,
        radius: 2.2,
        getLabel: () => `E: ${doorTitle} Kapısını Dene`,
        isAvailable: () => !obj.opened,
        onInteract: () => {
          this.audio.playLockedDoor();
          this.say(`${doorTitle} Kilitli`, hintMsg);
        },
      });
      return obj;
    };

    const ldB = createLockedChamberDoor('ld_base_1', -9, 1, 'Bölme B', 'Önce Bölme A içindeki 14/9/5L Sığınak Kazan Dengelemesini (1/15) çözmelisin.');
    const ldC = createLockedChamberDoor('ld_base_2', 3, -1, 'Bölme C', 'Önce Bölme B içindeki 11’li Pirinç Ok Sürgüsünü (3/15) çözmelisin.');
    const ldD = createLockedChamberDoor('ld_base_3', 3, 1, 'Bölme D', 'Önce Bölme C içindeki Lazer & Prizma Ağı I’i (5/15) çözmelisin.');
    const ldE = createLockedChamberDoor('ld_base_4', 15, -1, 'Bölme E', 'Önce Bölme D içindeki 4x4 Güç Şalteri Matrisini (7/15) çözmelisin.');
    const ldF = createLockedChamberDoor('ld_base_5', 15, 1, 'Bölme F', 'Önce Bölme E içindeki 7x7 Dev Basınç Boru Ağını (9/15) çözmelisin.');
    const ldG = createLockedChamberDoor('ld_base_6', 27, -1, 'Bölme G', 'Önce Bölme F içindeki 6’lı Kenetli Çark Kilidini (10/15) çözmelisin.');
    const ldH = createLockedChamberDoor('ld_base_7', 27, 1, 'Bölme H', 'Önce Bölme G içindeki 4’lü Eşmerkezli Şifre Halkasını (11/15) çözmelisin.');
    const ldI = createLockedChamberDoor('ld_base_8', 39, -1, 'Bölme I', 'Önce Bölme H içindeki 43 kg İki Kefeli Terazi Bulmacasını (13/15) çözmelisin.');
    const ldJ = createLockedChamberDoor('ld_base_9', 39, 1, 'Bölme J', 'Önce Bölme I içindeki 5x5 Usta Şalter Matrisini (14/15) çözmelisin.');

    // --- BÖLME A (cx = -9, s = -1) : Clue Note + Puzzle 1 & Puzzle 2 ---
    this.addBox(g, 100, -12.6, 0.42, bz - 5.2, 1.8, 0.84, 0.9, rustMetalMat, true);
    const sheetA = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.02, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde047, emissiveIntensity: 0.35 })
    );
    sheetA.position.set(-12.6, 0.86, bz - 5.2);
    g.add(sheetA);

    this.interactables.push({
      id: 'base_clue_1',
      floor: 100,
      x: -12.6,
      z: bz - 4.3,
      radius: 2.3,
      getLabel: () => 'E: Kriyo Hücresi #5139 Notunu Oku',
      isAvailable: () => true,
      onInteract: () => {
        this.basementClues[0].found = true;
        this.audio.playPaperRustle();
        this.say(
          'Bodrum Notu I',
          `“3.000.000.000 yıl sonra bile şifrenin ilk iki hanesi değişmedi: ${this.basementClues[0].codePart}. Doğu çıkışına ulaşmak için 10 bölmedeki 15 mekanik kilidi kır.”`,
          true
        );
        this.emitSnapshot();
      },
    });

    // Puzzle 1/15: Boiler Tanks v3 (14/9/5 -> 7+7) -> opens Bölme B
    this.spawnTerminal(
      g,
      100,
      -6.6,
      bz - 7.5,
      0x34d399,
      '1/15 · KAZAN DENGESİ',
      'E: Sığınak Kazan Dengelemesini Çöz (1/15)',
      () => {
        this.openPuzzle({
          kind: 'boiler_tanks',
          variant: 3,
          title: 'Bodrum (1/15) · Bölme A · Usta Kazan Dengeleme (14/9/5L)',
          description: 'Bölme B kapısını açmak için 1. ve 2. kazanda tam olarak 7L + 7L denge kur.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p1');
            this.puzzlesSolved.add('base_4x4');
            this.basementClues[0].found = true;
            ldB.opened = true;
            ldB.collider.active = false;
            this.audio.playDoorUnlock();
            this.audio.playHiddenDoorSlide();
            this.say('Bölme B Açıldı (1/15)', `Kazan basıncı dengelendi! İlk parça (${this.basementClues[0].codePart}) doğrulandı ve Bölme B açıldı. Bu odadaki Halka Mührünü de unutma!`);
            this.emitSnapshot();
          },
        });
      }
    );

    // Puzzle 2/15: Ring Align v0 (3 rings) -> Sığınak Mührü #1
    this.spawnTerminal(
      g,
      100,
      -11.4,
      bz - 8.2,
      0xfbbf24,
      '2/15 · HALKA MÜHRÜ I',
      'E: Eşmerkezli Pirinç Halkaları Çöz (2/15)',
      () => {
        this.openPuzzle({
          kind: 'ring_align',
          variant: 0,
          title: 'Bodrum (2/15) · Bölme A · Eşmerkezli Pirinç Halkalar I',
          description: 'Bodrum Mührü #1’i açmak için 3 kenetli pirinç halkayı üstteki 12 yönü okuna hizala.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p2');
            this.audio.playPuzzleSolve();
            this.say('Bodrum Mührü #1 Kırıldı (2/15)', 'İlk eşmerkezli halka mührü kilitlendi! Şimdi karşıdaki Bölme B’ye geçebilirsin.', true);
            this.emitSnapshot();
          },
        });
      }
    );

    // --- BÖLME B (cx = -9, s = +1) : Zaman Çekirdeği + Puzzle 3 & Puzzle 4 ---
    const coreGroup = new THREE.Group();
    coreGroup.position.set(-11.8, 1.05, bz + 8.0);
    const coreMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.95,
        metalness: 0.5,
        roughness: 0.15,
      })
    );
    coreGroup.add(coreMesh);
    g.add(coreGroup);
    this.rotatingMeshes.push({ mesh: coreGroup, floor: 100, speed: 2.2, bob: true, baseY: 1.05 });
    this.worldSyncCallbacks.push(() => {
      coreGroup.visible = !this.basementCoreFound;
    });

    this.interactables.push({
      id: 'base_core_pickup',
      floor: 100,
      x: -11.8,
      z: bz + 7.2,
      radius: 2.3,
      getLabel: () => 'E: Zaman Çekirdeğini Al',
      isAvailable: () => !this.basementCoreFound,
      onInteract: () => {
        this.basementCoreFound = true;
        this.basementClues[1].found = true;
        coreGroup.visible = false;
        this.audio.playKeyPickup();
        this.say(
          'Zaman Çekirdeği Alındı',
          `Çekirdek üzerinde kazılı ikinci şifre parçasını gördün: ${this.basementClues[1].codePart}! Bölme B’deki terazi ve 11’li ok sürgüsünü çöz.`,
          true
        );
        this.emitSnapshot();
      },
    });

    // Puzzle 3/15: Arrow Swap v2 (5v5 = 11 slots) -> opens Bölme C
    this.spawnTerminal(
      g,
      100,
      -6.4,
      bz + 7.6,
      0x38bdf8,
      '3/15 · 11’Lİ OK SÜRGÜSÜ',
      'E: 11’li Pirinç Ok Sürgüsünü Çöz (3/15)',
      () => {
        this.openPuzzle({
          kind: 'arrow_swap',
          variant: 2,
          title: 'Bodrum (3/15) · Bölme B · 11’li Usta Ok Sürgüsü',
          description: 'Bölme C kapısını açmak için 5 sol ve 5 sağ oku birbirinin karşı tarafına geçir.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p3');
            this.puzzlesSolved.add('base_15_slide');
            this.basementClues[1].found = true;
            ldC.opened = true;
            ldC.collider.active = false;
            this.audio.playDoorUnlock();
            this.say('Bölme C Açıldı (3/15)', '11’li ok sürgüsü çözüldü! Bölme C çelik kapısı açıldı.');
            this.emitSnapshot();
          },
        });
      },
      'north'
    );

    // Puzzle 4/15: Balance Scale v0 (27 kg) -> Sığınak Mührü #2
    this.spawnTerminal(
      g,
      100,
      -11.5,
      bz + 4.8,
      0xfbbf24,
      '4/15 · TERAZİ MÜHRÜ I',
      'E: Karşı Ağırlık Terazisini Dengele (4/15)',
      () => {
        this.openPuzzle({
          kind: 'balance_scale',
          variant: 0,
          title: 'Bodrum (4/15) · Bölme B · Pirinç Ağırlık Terazisi I',
          description: 'Bodrum Mührü #2’yi açmak için pirinç ağırlıkları kefelere dağıtarak 27 kg yükü tam dengeye getir.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p4');
            this.audio.playPuzzleSolve();
            this.say('Bodrum Mührü #2 Kırıldı (4/15)', 'Terazi tam dengelendi! İkinci bodrum mührü devrede.', true);
            this.emitSnapshot();
          },
        });
      },
      'north'
    );

    // --- BÖLME C (cx = 3, s = -1) : Puzzle 5 (Laser I) + Puzzle 6 (Hidden Grate Sliding Bolt v3) ---
    this.spawnTerminal(
      g,
      100,
      0.5,
      bz - 7.5,
      0xfb7185,
      '5/15 · LAZER AĞI I',
      'E: Lazer & Prizma Yansıtma Ağını Çöz (5/15)',
      () => {
        this.openPuzzle({
          kind: 'laser_mirrors',
          variant: 0,
          title: 'Bodrum (5/15) · Bölme C · Lazer & Prizma Ağı I',
          description: 'Bölme D kapısını açmak için / ve \\ prizmalarını yerleştirerek ışını tüm ◈ sensörlerinden geçir.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p5');
            ldD.opened = true;
            ldD.collider.active = false;
            this.audio.playDoorUnlock();
            this.say('Bölme D Açıldı (5/15)', 'Lazer ağı kilitlendi! Bölme D kapısı açıldı. Arka duvardaki gizli ızgarayı da açmayı unutma!');
            this.emitSnapshot();
          },
        });
      }
    );

    // --- BÖLME D (cx = 3, s = +1) : Puzzle 7 (Toggle Matrix 4x4) + Puzzle 8 (Circuit Slide v3) ---
    this.spawnTerminal(
      g,
      100,
      5.5,
      bz + 7.6,
      0x34d399,
      '7/15 · GÜÇ MATRİSİ I',
      'E: 4x4 Güç Şalteri Matrisini Çöz (7/15)',
      () => {
        this.openPuzzle({
          kind: 'toggle_matrix',
          variant: 0,
          title: 'Bodrum (7/15) · Bölme D · Sığınak Güç Matrisi (4x4)',
          description: 'Bölme E kapısını açmak için tüm güç şalterlerini aynı anda aktif (I) konuma getir.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p7');
            ldE.opened = true;
            ldE.collider.active = false;
            this.audio.playDoorUnlock();
            this.say('Bölme E Açıldı (7/15)', 'Güç matrisi yeşile geçti! Doğu yönündeki Bölme E açıldı.');
            this.emitSnapshot();
          },
        });
      },
      'north'
    );

    this.spawnTerminal(
      g,
      100,
      0.5,
      bz + 7.6,
      0xfbbf24,
      '8/15 · DEVRE MÜHRÜ',
      'E: Kriyo Devre Aydınlatmasını Çöz (8/15)',
      () => {
        this.openPuzzle({
          kind: 'circuit_slide',
          variant: 3,
          title: 'Bodrum (8/15) · Bölme D · Kriyo Devre Aydınlatma',
          description: 'Bodrum Mührü #3’ü açmak için kıvılcımı duvarlara sektirerek tüm açık hücreleri tek seferde aydınlat.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p8');
            this.audio.playPuzzleSolve();
            this.say('Bodrum Mührü #3 Kırıldı (8/15)', 'Tüm devre hücreleri enerjilendi! Üçüncü sığınak mührü açıldı.', true);
            this.emitSnapshot();
          },
        });
      },
      'north'
    );

    // --- BÖLME E (cx = 15, s = -1) : Puzzle 9 (7x7 Pipe Network) ---
    this.spawnTerminal(
      g,
      100,
      15.0,
      bz - 7.5,
      0x34d399,
      '9/15 · 7x7 BORU AĞI',
      'E: 7x7 Dev Basınç Boru Ağını Çöz (9/15)',
      () => {
        this.openPuzzle({
          kind: 'pipe_network',
          variant: 2,
          title: 'Bodrum (9/15) · Bölme E · 7x7 Yüksek Basınç Boru Ağı',
          description: 'Bölme F kapısını açmak için sol üst girişten sağ alt çıkışa kesintisiz basınç hattı kur.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p9');
            ldF.opened = true;
            ldF.collider.active = false;
            this.audio.playDoorUnlock();
            this.say('Bölme F Açıldı (9/15)', '7x7 yüksek basınç boru hattı kilitlendi! Karşıdaki Bölme F açıldı.');
            this.emitSnapshot();
          },
        });
      }
    );

    // --- BÖLME F (cx = 15, s = +1) : Puzzle 10 (6-Gear Interlocking Lock) ---
    this.spawnTerminal(
      g,
      100,
      15.0,
      bz + 7.6,
      0x38bdf8,
      '10/15 · ALTILI ÇARK',
      'E: 6’lı Kenetli Pirinç Çarkı Çöz (10/15)',
      () => {
        this.openPuzzle({
          kind: 'coupled_gears',
          variant: 2,
          title: 'Bodrum (10/15) · Bölme F · 6’lı Kenetli Pirinç Çark Kilidi',
          description: 'Bölme G kapısını açmak için komşularını da çeviren 6 çarkın tümünü Elmas konumuna getir.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p10');
            ldG.opened = true;
            ldG.collider.active = false;
            this.audio.playDoorUnlock();
            this.say('Bölme G Açıldı (10/15)', 'Altılı çark mekanizması Elmas konumunda kilitlendi! Bölme G açıldı.');
            this.emitSnapshot();
          },
        });
      },
      'north'
    );

    // --- BÖLME G (cx = 27, s = -1) : Puzzle 11 (4-Ring Align) + Puzzle 12 (Laser II) ---
    this.spawnTerminal(
      g,
      100,
      29.4,
      bz - 7.5,
      0x34d399,
      '11/15 · 4’LÜ HALKA',
      'E: 4’lü Eşmerkezli Şifre Halkasını Çöz (11/15)',
      () => {
        this.openPuzzle({
          kind: 'ring_align',
          variant: 1,
          title: 'Bodrum (11/15) · Bölme G · 4’lü Eşmerkezli Şifre Halkası',
          description: 'Bölme H kapısını açmak için 4 kenetli halkayı da üstteki 12 yönü okuna hizala.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p11');
            ldH.opened = true;
            ldH.collider.active = false;
            this.audio.playDoorUnlock();
            this.say('Bölme H Açıldı (11/15)', 'Dörtlü şifre halkaları hizalandı! Bölme H açıldı.');
            this.emitSnapshot();
          },
        });
      }
    );

    this.spawnTerminal(
      g,
      100,
      24.6,
      bz - 7.5,
      0xfb7185,
      '12/15 · LAZER AĞI II',
      'E: İleri Lazer & Prizma Ağını Çöz (12/15)',
      () => {
        this.openPuzzle({
          kind: 'laser_mirrors',
          variant: 1,
          title: 'Bodrum (12/15) · Bölme G · Lazer & Prizma Ağı II',
          description: 'Bodrum Mührü #4’ü açmak için 3 sensörün (◈) tamamını aynı lazer ışınıyla vur.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p12');
            this.flashlightBattery = 100;
            this.audio.playPuzzleSolve();
            this.say('Bodrum Mührü #4 Kırıldı (12/15)', 'Üç sensör de enerjilendi ve fener pilin %100 doldu!', true);
            this.emitSnapshot();
          },
        });
      }
    );

    // --- BÖLME H (cx = 27, s = +1) : Puzzle 13 (43 kg Twin-Pan Balance) ---
    this.spawnTerminal(
      g,
      100,
      27.0,
      bz + 7.6,
      0xfbbf24,
      '13/15 · İKİ KEFELİ TERAZİ',
      'E: 43 kg İki Kefeli Teraziyi Dengele (13/15)',
      () => {
        this.openPuzzle({
          kind: 'balance_scale',
          variant: 1,
          title: 'Bodrum (13/15) · Bölme H · Usta İki Kefeli Terazi (43 kg)',
          description: 'Bölme I kapısını açmak için sol kefedeki 43 kg sabit yükü dengele (İpucu: Ağırlıkları iki kefeye de yerleştirebilirsin).',
          onSolve: () => {
            this.puzzlesSolved.add('base_p13');
            ldI.opened = true;
            ldI.collider.active = false;
            this.audio.playDoorUnlock();
            this.say('Bölme I Açıldı (13/15)', 'İki kefeli terazi kusursuz dengelendi! Bölme I açıldı.');
            this.emitSnapshot();
          },
        });
      },
      'north'
    );

    // --- BÖLME I (cx = 39, s = -1) : Puzzle 14 (5x5 Toggle Matrix) ---
    this.spawnTerminal(
      g,
      100,
      39.0,
      bz - 7.5,
      0x34d399,
      '14/15 · 5x5 GÜÇ MATRİSİ',
      'E: 5x5 Usta Güç Şalteri Matrisini Çöz (14/15)',
      () => {
        this.openPuzzle({
          kind: 'toggle_matrix',
          variant: 1,
          title: 'Bodrum (14/15) · Bölme I · 5x5 Usta Güç Şalteri Matrisi',
          description: 'Son oda Bölme J’yi açmak için 25 şalterin tamamını aynı anda aktif (I) konuma getir.',
          onSolve: () => {
            this.puzzlesSolved.add('base_p14');
            ldJ.opened = true;
            ldJ.collider.active = false;
            this.audio.playDoorUnlock();
            this.say('Son Oda Bölme J Açıldı! (14/15)', '25 şalterin tamamı kilitlendi! Son bulmaca için Bölme J’ye geç.');
            this.emitSnapshot();
          },
        });
      }
    );

    // --- BÖLME J (cx = 39, s = +1) : Puzzle 15 (32-move Master Sliding Bolt) + Monolith ---
    this.spawnTerminal(
      g,
      100,
      41.6,
      bz + 7.6,
      0xfb7185,
      '15/15 · BÜYÜK SÜRGÜ KİLİDİ',
      'E: Son Büyük Demir Sürgü Kilidini Çöz (15/15)',
      () => {
        this.openPuzzle({
          kind: 'sliding_bolt',
          variant: 4,
          title: 'Bodrum (15/15) · Bölme J · Büyük Çıkış Sürgüsü',
          description: `Son şifre parçasını (${this.basementClues[2].codePart}) ve doğu çıkış geçidini açmak için kızıl sürgüyü (◆) çıkışa ulaştır.`,
          onSolve: () => {
            const fullCode = this.basementClues.map((c) => c.codePart).join('');
            this.puzzlesSolved.add('base_p15');
            this.puzzlesSolved.add('base_mastermind');
            this.basementClues[2].found = true;
            this.audio.playPuzzleSolve();
            this.say(
              `15/15 Tamamlandı! Son Parça: ${this.basementClues[2].codePart}`,
              `Çıkış kodu tamamlandı (${fullCode})! Tüm mühürler hazırsa doğu ucundaki Çıkış Geçidine gidip kodu girebilirsin.`,
              true
            );
            this.emitSnapshot();
          },
        });
      },
      'north'
    );

    // Time-Anomaly Monolith & Recharge inside Bölme J (no extra PointLight to keep count <= 6)
    const monoGroup = new THREE.Group();
    monoGroup.position.set(36.6, 1.3, bz + 7.2);
    const mono = new THREE.Mesh(
      new THREE.TetrahedronGeometry(0.65, 0),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.9,
        metalness: 0.65,
        roughness: 0.2,
      })
    );
    monoGroup.add(mono);
    g.add(monoGroup);
    this.rotatingMeshes.push({ mesh: monoGroup, floor: 100, speed: 0.9, bob: true, baseY: 1.3 });

    this.interactables.push({
      id: 'base_monolith_battery',
      floor: 100,
      x: 36.6,
      z: bz + 5.8,
      radius: 2.5,
      getLabel: () => 'E: Zaman Monolitinden Pil Doldur & Durumu Gör',
      isAvailable: () => true,
      onInteract: () => {
        this.flashlightBattery = 100;
        this.audio.playKeyPickup();
        const doneCount = this.getBasementSolvedCount();
        const parts = this.basementClues.map((c) => c.codePart).join(' · ');
        this.say(
          'Zaman Monoliti',
          `Fener pilin %100 doldu! Bodrum Bulmacaları: ${doneCount}/15 · Çıkış kodu parçaları: ${parts}.`
        );
        this.emitSnapshot();
      },
    });

    // --- East Armored Exit Vault (x = 49.9, z = bz) ---
    this.addBox(g, 100, 49.9, 1.45, bz, 0.28, 2.9, 3.2, darkSteelMat, false);
    const vaultSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.62),
      makeSignMaterial(['ÇIKIŞ GEÇİDİ', 'İKİ DÜNYAYI BİRLEŞTİR'], 2.8, 0.62, '#0b1815', '#5eead4', this.maxAniso)
    );
    vaultSign.position.set(49.72, 2.65, bz);
    vaultSign.rotation.y = -Math.PI / 2;
    g.add(vaultSign);
    const vaultLight = new THREE.PointLight(0x2dd4bf, 0.95, 8);
    vaultLight.position.set(48.6, 2.4, bz);
    g.add(vaultLight);

    this.interactables.push({
      id: 'basement_exit_vault',
      floor: 100,
      x: 49.0,
      z: bz,
      radius: 2.6,
      getLabel: () =>
        this.worldsMerged
          ? 'E: Dış Dünyaya Geç (Sonraki Bölüm)'
          : 'E: Bodrum Çıkış Geçidini Aç (6 Haneli Şifre)',
      isAvailable: () => true,
      onInteract: () => {
        if (this.worldsMerged) {
          this.enterKullerden();
          return;
        }
        const missingSeals: string[] = [];
        if (!this.basementCoreFound) missingSeals.push('Bölme B Zaman Çekirdeği');
        if (!this.basementHiddenKeyFound) missingSeals.push('Bölme C Gizli Sığınak Anahtarı');
        if (!this.puzzlesSolved.has('base_p2')) missingSeals.push('Bölme A Halka Mührü (2/15)');
        if (!this.puzzlesSolved.has('base_p4')) missingSeals.push('Bölme B Terazi Mührü (4/15)');
        if (!this.puzzlesSolved.has('base_p8')) missingSeals.push('Bölme D Devre Mührü (8/15)');
        if (!this.puzzlesSolved.has('base_p12')) missingSeals.push('Bölme G Lazer Mührü (12/15)');
        if (!this.puzzlesSolved.has('base_p15') && !this.puzzlesSolved.has('base_mastermind')) {
          missingSeals.push('Bölme J Büyük Sürgü Kilidi (15/15)');
        }

        if (missingSeals.length > 0) {
          this.audio.playLockedDoor();
          this.say('Çıkış Geçidi Kilitli', `Eksik mühür/parça var: ${missingSeals.join(', ')}.`);
          return;
        }
        const [p1, p2, p3] = this.basementClues.map((c) => c.codePart);
        const fullCode = `${p1}${p2}${p3}`;
        this.openPuzzle({
          kind: 'basement_exit_code',
          title: 'Bodrum · Zaman Birleştirme Kilidi (6 Hane)',
          description: `15 bodrum kilidinin ardından Bölme A (${p1}), Bölme B (${p2}) ve Bölme J (${p3}) kodlarını sırayla gir.`,
          hint: `İpucu: ${p1} · ${p2} · ${p3} parçalarını birleştir (Çanta’dan da kontrol edebilirsin).`,
          expectedCode: fullCode,
          onSolve: () => {
            this.triggerWorldMerge();
          },
        });
      },
    });

    // Dust particles across entire 70m basement
    const count = 200;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = -18 + Math.random() * 66;
      pos[i * 3 + 1] = 0.25 + Math.random() * 2.9;
      pos[i * 3 + 2] = bz + (Math.random() - 0.5) * 20;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0x86efac, size: 0.045, transparent: true, opacity: 0.35, depthWrite: false })
    );
    g.add(dust);
    this.dustPoints[100] = dust;
  }

  private buildFloor1Reception(g: THREE.Group, oz: number): void {
    const deskMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
    const topMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.25 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd49a4c, roughness: 0.35, metalness: 0.65 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.4, metalness: 0.55 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.78 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });

    // North-West Visible Acil Triyaj Desk right inside the entrance corridor (x = -21.5, z = oz - 1.48)
    this.addBox(g, 1, -21.5, 0.48, oz - 1.48, 3.1, 0.96, 0.72, deskMat, true);
    this.addBox(g, 1, -21.5, 1.0, oz - 1.48, 3.2, 0.08, 0.82, topMat, false);

    // Dual Triage EKG Monitor & Terminal on the corridor triage desk
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.38, 0.05), topMat);
    mon.position.set(-22.1, 1.28, oz - 1.45);
    const monScr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), this.sharedEkgMat);
    monScr.position.set(-22.1, 1.28, oz - 1.42);
    const mon2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.05), topMat);
    mon2.position.set(-21.1, 1.25, oz - 1.45);
    mon2.rotation.y = -0.18;
    const triageScrMat = makeSignMaterial(['ACİL TRİYAJ', 'KOD SARI · ODA 103'], 0.46, 0.26, '#071b18', '#5eead4', this.maxAniso);
    const mon2Scr = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.26), triageScrMat);
    mon2Scr.position.set(-21.09, 1.25, oz - 1.42);
    mon2Scr.rotation.y = -0.18;
    const deskSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 0.44),
      makeSignMaterial('ACİL TRİYAJ & DANIŞMA', 2.3, 0.44, '#08201e', '#5eead4', this.maxAniso)
    );
    deskSign.position.set(-21.5, 0.52, oz - 1.11);
    g.add(mon, monScr, mon2, mon2Scr, deskSign);

    // Machinarium-touched Brass Oxygen & Triage Pipe Manifold on North Lobby Wall (x = -21.5, z = oz - 1.88)
    const pipePanel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.05, 0.1), topMat);
    pipePanel.position.set(-21.5, 2.05, oz - 1.88);
    g.add(pipePanel);
    [-22.3, -20.7].forEach((px, idx) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.4, 8), copperMat);
      pipe.position.set(px, 2.55, oz - 1.82);
      const gearHub = new THREE.Group();
      gearHub.position.set(px, 2.05, oz - 1.8);
      const gearRing = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), brassMat);
      gearRing.rotation.x = Math.PI / 2;
      const spokeA = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.06), brassMat);
      const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.06), brassMat);
      gearHub.add(gearRing, spokeA, spokeB);
      g.add(pipe, gearHub);
      this.rotatingMeshes.push({ mesh: gearHub, floor: 1, speed: idx === 0 ? 1.1 : -1.4, baseY: 2.05 });
    });
    const acilWallBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.46),
      makeSignMaterial(['ŞİFA ACİL', 'OKSİJEN HATTI'], 1.4, 0.46, '#2a0e0e', '#fde68a', this.maxAniso)
    );
    acilWallBanner.position.set(-21.5, 2.05, oz - 1.82);
    g.add(acilWallBanner);

    // Interactive Triage Terminal at Entrance Desk
    this.interactables.push({
      id: 'floor1_triage_console',
      floor: 1,
      x: -21.5,
      z: oz - 0.55,
      radius: 2.3,
      getLabel: () => 'E: Acil Servis Triyaj Panosunu Oku',
      isAvailable: () => true,
      onInteract: () => {
        this.audio.playPuzzleClick(760);
        this.say(
          'Acil Triyaj Rehberi',
          '1) Sağdaki Oda 102 Nöbetçi Eczane’den İlk Yardım Seti alıp yaralılara pansuman yap.\n2) Oda 103’teki Triyaj Boru Ağını çözerek Oda 106 (Kat 2 Kartı) kapısını aç.\n3) Oda 104’teki gizli geçit ok sürgüsü ilk anahtarı saklar!'
        );
      },
    });

    // Crash Cart & Defibrillator parked cleanly on South Lobby Wall (x = -21.5, z = oz + 1.48)
    this.addBox(g, 1, -21.5, 0.52, oz + 1.48, 1.15, 0.92, 0.62, redMat, true);
    this.addBox(g, 1, -21.5, 1.0, oz + 1.48, 1.2, 0.06, 0.66, deskMat, false);
    const defib = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.22), topMat);
    defib.position.set(-21.5, 1.17, oz + 1.48);
    const defibScr = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), this.sharedEkgMat);
    defibScr.position.set(-21.5, 1.18, oz + 1.36);
    defibScr.rotation.y = Math.PI;
    const o2Tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.9, 10), steelMat);
    o2Tank.position.set(-22.25, 0.45, oz + 1.48);
    const o2Valve = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), brassMat);
    o2Valve.position.set(-22.25, 0.96, oz + 1.48);
    g.add(defib, defibScr, o2Tank, o2Valve);

    // Secondary interior Reception Desk inside Oda 101 alcove (x = -21.2, z = oz - 4.2)
    this.addBox(g, 1, -21.2, 0.5, oz - 4.2, 2.4, 1.0, 0.8, deskMat, true);
    this.addBox(g, 1, -21.2, 1.04, oz - 4.2, 2.5, 0.08, 0.88, topMat, false);

    // Clear Pharmacy Direction Sign & Green Cross on South Lobby Wall near West Entrance
    const pharmDir = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 0.54),
      makeSignMaterial(['ECZANE · ODA 102', 'İLAÇ & PANSUMAN →'], 2.5, 0.54, '#042f2e', '#34d399', this.maxAniso)
    );
    pharmDir.position.set(-21.4, 2.28, oz + 1.86);
    pharmDir.rotation.y = Math.PI;
    const crossMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const cV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.36, 0.04), crossMat);
    cV.position.set(-19.9, 2.28, oz + 1.85);
    const cH = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.04), crossMat);
    cH.position.set(-19.9, 2.28, oz + 1.85);
    g.add(pharmDir, cV, cH);
  }

  private buildHospitalEntrance(
    g: THREE.Group,
    oz: number,
    wallMat: THREE.Material,
    ceilMat: THREE.Material,
    trimMat: THREE.Material
  ): void {
    // Split West Wall around a 4.0m wide Main Entrance Doorway (z = oz - 2 .. oz + 2)
    this.addBox(g, 1, -24.2, 1.7, oz - 6.6, 0.4, 3.4, 9.2, wallMat, true);
    this.addBox(g, 1, -24.2, 1.7, oz + 6.6, 0.4, 3.4, 9.2, wallMat, true);
    this.addBox(g, 1, -24.2, 2.95, oz, 0.4, 0.9, 4.0, wallMat, false);

    // Realistic 10-Story Hospital Exterior Facade rising above Floor 1
    const facadeMat = new THREE.MeshStandardMaterial({ color: 0xdbe3e5, roughness: 0.75, metalness: 0.06 });
    const facadeTrimMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.45 });
    this.facadeWindowMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0xfef08a,
      emissiveIntensity: 0.12,
      roughness: 0.15,
      metalness: 0.4,
    });
    // Upper facade wall (y = 3.4 .. 36.2)
    this.addBox(g, 1, -24.3, 19.8, oz, 0.5, 32.8, 24.4, facadeMat, false);
    this.addBox(g, 1, -24.3, 36.4, oz, 0.8, 0.6, 25.0, facadeTrimMat, false);
    // Exterior facade windows for stories 2..10
    for (let st = 1; st <= 9; st++) {
      const wy = 1.8 + st * 3.45;
      [-8.5, -4.5, 0, 4.5, 8.5].forEach((wz) => {
        const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 2.6), facadeTrimMat);
        winFrame.position.set(-24.58, wy, oz + wz);
        const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.65), this.facadeWindowMat);
        winGlass.position.set(-24.67, wy, oz + wz);
        winGlass.rotation.y = -Math.PI / 2;
        g.add(winFrame, winGlass);
      });
    }
    // Rooftop Red Cross & Hospital Sign on Facade
    const roofSign = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 1.7),
      makeSignMaterial('ŞİFA HASTANESİ · 10 KATLI TIP MERKEZİ', 10.5, 1.7, '#0b2220', '#5eead4', this.maxAniso)
    );
    roofSign.position.set(-24.68, 34.8, oz);
    roofSign.rotation.y = -Math.PI / 2;
    g.add(roofSign);

    // Doorframe pillars
    this.addBox(g, 1, -24.2, 1.25, oz - 2.05, 0.48, 2.5, 0.14, trimMat, false);
    this.addBox(g, 1, -24.2, 1.25, oz + 2.05, 0.48, 2.5, 0.14, trimMat, false);

    // Motion sensor bar above automatic sliding door
    this.entranceSensorMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const sensorBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.6), this.entranceSensorMat);
    sensorBar.position.set(-24.42, 2.62, oz);
    g.add(sensorBar);

    // Automatic Sliding Glass Doors (Left & Right leaves)
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x99f6e4,
      transparent: true,
      opacity: 0.42,
      roughness: 0.12,
      metalness: 0.28,
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.22 });

    const makeLeaf = () => {
      const leaf = new THREE.Group();
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.42, 1.92), glassMat);
      glass.position.y = 1.24;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.98), frameMat);
      topBar.position.y = 2.45;
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 1.98), frameMat);
      botBar.position.y = 0.06;
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 1.98), frameMat);
      midBar.position.y = 1.15;
      leaf.add(glass, topBar, botBar, midBar);
      return leaf;
    };

    this.entranceDoorL = makeLeaf();
    this.entranceDoorL.position.set(-24.2, 0, oz - 0.99);
    this.entranceDoorR = makeLeaf();
    this.entranceDoorR.position.set(-24.2, 0, oz + 0.99);
    g.add(this.entranceDoorL, this.entranceDoorR);

    this.entranceDoorCollider = {
      minX: -24.4,
      maxX: -24.0,
      minZ: oz - 2.0,
      maxZ: oz + 2.0,
      floor: 1,
      active: true,
    };
    this.colliders.push(this.entranceDoorCollider);

    // Realistic Exterior Grounds: Asphalt Driveway, Grass Lawn & Paved Sidewalk (x = -52 .. -24.2)
    const asphaltTex = makeAsphaltTexture(this.maxAniso);
    const grassTex = makeGrassTexture(this.maxAniso);
    const roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 11),
      new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88 })
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(-41, 0, oz + 7.2);
    roadMesh.receiveShadow = true;
    g.add(roadMesh);

    const lawnMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 13),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95 })
    );
    lawnMesh.rotation.x = -Math.PI / 2;
    lawnMesh.position.set(-41, 0, oz - 6.5);
    lawnMesh.receiveShadow = true;
    g.add(lawnMesh);

    // Central Stone Walkway Path to Automatic Doors
    const walkTex = makeTileTexture('#9aa5a8', '#8d989b', '#646e70', 10, 2, this.maxAniso);
    const pathMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 4.0),
      new THREE.MeshStandardMaterial({ map: walkTex, roughness: 0.65 })
    );
    pathMesh.rotation.x = -Math.PI / 2;
    pathMesh.position.set(-36, 0.015, oz);
    pathMesh.receiveShadow = true;
    g.add(pathMesh);

    // Concrete Sidewalk Curbs & Painted Parking Stripes
    const curbStoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
    this.addBox(g, 1, -36, 0.06, oz - 2.1, 24, 0.12, 0.22, curbStoneMat, false);
    this.addBox(g, 1, -36, 0.06, oz + 2.1, 24, 0.12, 0.22, curbStoneMat, false);

    // Parked Realistic 10-Part Ambulance (112 ACİL) on the Asphalt Driveway!
    this.buildAmbulance(g, -35.5, oz + 6.4);

    // Courtyard Wooden + Steel Benches along Walkway
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x784b2a, roughness: 0.75 });
    [-37, -31.5].forEach((bx) => {
      this.addBox(g, 1, bx, 0.44, oz - 2.8, 1.8, 0.08, 0.55, woodMat, true);
      this.addBox(g, 1, bx, 0.75, oz - 3.04, 1.8, 0.42, 0.07, woodMat, false);
      this.addBox(g, 1, bx - 0.75, 0.22, oz - 2.8, 0.08, 0.44, 0.5, frameMat, false);
      this.addBox(g, 1, bx + 0.75, 0.22, oz - 2.8, 0.08, 0.44, 0.5, frameMat, false);
    });

    // Entrance Canopy / Portico + Columns
    this.addBox(g, 1, -26.8, 3.45, oz, 5.2, 0.28, 5.6, ceilMat, false);
    [-2.4, 2.4].forEach((cz) => {
      this.addBox(g, 1, -29.1, 1.7, oz + cz, 0.34, 3.4, 0.34, frameMat, true);
    });

    // Illuminated Hospital Entrance Sign & Crimson ACİL 112 Canopy Header facing the player
    const extSign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 1.05),
      makeSignMaterial(
        ['ŞİFA HASTANESİ', '112 ACİL SERVİS & ANA GİRİŞ'],
        4.8,
        1.05,
        '#071b1a',
        '#5eead4',
        this.maxAniso
      )
    );
    extSign.position.set(-29.45, 3.25, oz);
    extSign.rotation.y = -Math.PI / 2;
    g.add(extSign);

    const acilBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.62),
      makeSignMaterial('✚ ACİL SERVİS · TRİYAJ ✚', 3.2, 0.62, '#7f1d1d', '#fef2f2', this.maxAniso)
    );
    acilBanner.position.set(-29.45, 2.42, oz);
    acilBanner.rotation.y = -Math.PI / 2;
    g.add(acilBanner);

    // Yellow asphalt 112 bay striping beside ambulance driveway
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    [oz + 4.9, oz + 8.0].forEach((sz) => {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.14), stripeMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(-35.2, 0.02, sz);
      g.add(line);
    });

    const doorHeaderSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.5),
      makeSignMaterial('OTOMATİK KAPI · GİRİŞ', 2.8, 0.5, '#071413', '#4ade80', this.maxAniso)
    );
    doorHeaderSign.position.set(-24.44, 2.95, oz);
    doorHeaderSign.rotation.y = -Math.PI / 2;
    g.add(doorHeaderSign);

    const porticoLight = new THREE.PointLight(0xe2f8f5, 1.1, 14, 1.5);
    porticoLight.position.set(-26.8, 3.1, oz);
    g.add(porticoLight);
    this.outdoorNightLights.push(porticoLight);

    // Street Lamps (auto-brighten at dusk/night!)
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.28 });
    [-39.5, -32.5].forEach((lx) => {
      [-2.8, 2.8].forEach((lz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 8), lampMat);
        post.position.set(lx, 1.9, oz + lz);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.12, 10), lampMat);
        cap.position.set(lx, 3.92, oz + lz);
        const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bulbMat);
        globe.position.set(lx, 3.76, oz + lz);
        g.add(post, cap, globe);
        this.outdoorLampBulbMats.push(bulbMat);
      });

      const sl = new THREE.PointLight(0xfef08a, 1.35, 18, 1.45);
      sl.position.set(lx, 3.6, oz);
      g.add(sl);
      this.outdoorNightLights.push(sl);
    });

    // Multi-part Realistic Trees & Hedges framing the lawn
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.9 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x265432, roughness: 0.85 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x32693e, roughness: 0.82 });
    [-43, -36, -29].forEach((tx, idx) => {
      const tz = oz - 7.6;
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 2.2, 8), trunkMat);
      trunk.position.y = 1.1;
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), leafMat1);
      c1.position.set(0, 2.8, 0);
      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), leafMat2);
      c2.position.set(0.6, 3.4, 0.3);
      const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), leafMat1);
      c3.position.set(-0.55, 3.25, -0.3);
      tree.add(trunk, c1, c2, c3);
      tree.scale.setScalar(0.92 + (idx % 2) * 0.18);
      g.add(tree);
    });

    // Low perimeter fence/wall around courtyard
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.4 });
    this.addBox(g, 1, -37, 0.45, oz - 11.4, 28, 0.9, 0.3, fenceMat, true);
    this.addBox(g, 1, -37, 0.45, oz + 11.4, 28, 0.9, 0.3, fenceMat, true);
    this.addBox(g, 1, -48.5, 0.45, oz, 0.3, 0.9, 23, fenceMat, true);
  }

  private buildAmbulance(g: THREE.Group, x: number, z: number): void {
    const amb = new THREE.Group();
    amb.position.set(x, 0, z);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.15 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.1, metalness: 0.6 });
    const darkBayMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.6 });

    // Main patient box & front cab
    const box = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.95, 2.05), whiteMat);
    box.position.set(-0.55, 1.32, 0);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.4, 1.95), whiteMat);
    cab.position.set(1.75, 1.04, 0);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.92, 1.92), whiteMat);
    hood.position.set(2.65, 0.8, 0);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 2.0), rimMat);
    bumper.position.set(2.98, 0.42, 0);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 1.75), glassMat);
    windshield.position.set(2.42, 1.35, 0);
    windshield.rotation.z = 0.25;

    // Headlights & rear emergency lights
    [-0.72, 0.72].forEach((lz) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.26), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      hl.position.set(3.01, 0.72, lz);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.2), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(-2.22, 0.9, lz);
      amb.add(hl, tl);
    });

    // Open rear ambulance medical bay doors & illuminated med-locker
    const rearInterior = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 1.7), darkBayMat);
    rearInterior.position.set(-2.21, 1.24, 0);
    const rearDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.65, 0.88), whiteMat);
    rearDoorL.position.set(-2.55, 1.24, -1.05);
    rearDoorL.rotation.y = 0.55;
    const rearDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.65, 0.88), whiteMat);
    rearDoorR.position.set(-2.55, 1.24, 1.05);
    rearDoorR.rotation.y = -0.55;
    const rearCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.12), redMat);
    rearCrossV.position.set(-2.24, 1.32, 0);
    const rearCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.44), redMat);
    rearCrossH.position.set(-2.24, 1.32, 0);
    amb.add(rearInterior, rearDoorL, rearDoorR, rearCrossV, rearCrossH);

    // Red emergency stripe & animated roof siren bar
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 2.08), redMat);
    stripe.position.set(0.3, 0.98, 0);
    this.ambSirenRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    this.ambSirenBlueMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
    const roofBarRed = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.68), this.ambSirenRedMat);
    roofBarRed.position.set(1.7, 1.84, -0.38);
    const roofBarBlue = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.68), this.ambSirenBlueMat);
    roofBarBlue.position.set(1.7, 1.84, 0.38);
    this.ambSirenLight = new THREE.PointLight(0xef4444, 1.4, 9);
    this.ambSirenLight.position.set(1.7, 2.15, 0);

    // Side signs (both visible sides)
    const sideSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.48),
      makeSignMaterial('112 ACİL AMBULANS', 2.1, 0.48, '#ffffff', '#dc2626', this.maxAniso)
    );
    sideSign.position.set(-0.55, 1.65, -1.04);
    sideSign.rotation.y = Math.PI;

    amb.add(box, cab, hood, bumper, windshield, stripe, roofBarRed, roofBarBlue, this.ambSirenLight, sideSign);

    // 4 Tires + Rims
    [
      [-1.4, -0.98],
      [-1.4, 0.98],
      [2.05, -0.96],
      [2.05, 0.96],
    ].forEach(([wx, wz]) => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 14), tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(wx, 0.38, wz);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 12), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(wx, 0.38, wz);
      amb.add(tire, rim);
    });

    g.add(amb);
    this.colliders.push({
      minX: x - 2.5,
      maxX: x + 3.1,
      minZ: z - 1.2,
      maxZ: z + 1.2,
      floor: 1,
      active: true,
    });

    // Wheeled Ambulance Stretcher + Injured Patient Ali right beside the 112 Ambulance
    const sx = x + 2.3;
    const sz = z - 2.5;
    const stretcher = new THREE.Group();
    stretcher.position.set(sx, 0, sz);
    const frameMetal = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.25 });
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.16, 0.76), whiteMat);
    mattress.position.y = 0.74;
    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.18, 0.78),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.85 })
    );
    sheet.position.set(-0.24, 0.76, 0);
    const frameBar = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.08, 0.8), frameMetal);
    frameBar.position.y = 0.62;
    [-0.78, 0.78].forEach((lx) => {
      [-0.32, 0.32].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), frameMetal);
        leg.position.set(lx, 0.32, lz);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 8), tireMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(lx, 0.07, lz);
        stretcher.add(leg, wheel);
      });
    });

    // Injured Patient lying on Ambulance Stretcher (head wrap + arm bandage)
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xefc6a6, roughness: 0.72 });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.28), skinMat);
    head.position.set(0.62, 0.94, 0);
    const headBand = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.3), whiteMat);
    headBand.position.set(0.62, 0.99, 0);
    const bloodSpot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), redMat);
    bloodSpot.position.set(0.62, 0.99, -0.155);
    const armWrap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.16), whiteMat);
    armWrap.position.set(0.15, 0.86, -0.34);
    stretcher.add(frameBar, mattress, sheet, head, headBand, bloodSpot, armWrap);
    g.add(stretcher);

    this.colliders.push({
      minX: sx - 1.0,
      maxX: sx + 1.0,
      minZ: sz - 0.48,
      maxZ: sz + 0.48,
      floor: 1,
      active: true,
    });

    const ambPatId = 'amb_ali';
    this.interactables.push({
      id: 'amb_injured_patient',
      floor: 1,
      x: sx,
      z: sz - 1.15,
      radius: 2.5,
      getLabel: () =>
        this.treatedPatients.has(ambPatId)
          ? 'E: Sedyedeki Yaralı Hasta Ali ile Konuş'
          : this.pharmacyKits > 0
          ? 'E: Sedyedeki Yaralı Hasta Ali’ye Pansuman Yap'
          : 'E: Sedyedeki Yaralı Hasta Ali’ye Bak',
      isAvailable: () => true,
      onInteract: () => {
        if (this.treatedPatients.has(ambPatId)) {
          this.audio.playNpcVoice('male');
          this.say('Yaralı Hasta Ali', 'Sargım yapıldı, kendimi çok daha iyi hissediyorum. Eczaneden getirdiğin ilaç işe yaradı!');
          return;
        }
        if (this.pharmacyKits > 0) {
          this.pharmacyKits--;
          this.treatedPatients.add(ambPatId);
          this.flashlightBattery = Math.min(100, this.flashlightBattery + 20);
          this.audio.playKeyPickup();
          this.say(
            'Yaralı Hasta Ali · Pansuman Yapıldı',
            'Eczane ilk yardım setiyle yaralarını sardın! Ali: "Teşekkürler, içeride Oda 102 Eczane dışındaki tüm acil hastalar seni bekliyor." (Pil +20%)'
          );
          this.saveGame(true);
          this.emitSnapshot();
        } else {
          this.audio.playNpcVoice('male');
          this.say(
            'Yaralı Hasta Ali',
            'Kazadan yeni getirildim, kolum ve başım yaralı... İçeri girip hemen soldaki Oda 102 Eczane’den İlk Yardım Seti getirebilir misin?'
          );
        }
      },
    });
  }

  private buildStaffDutyRoom(
    g: THREE.Group,
    floor: FloorId,
    oz: number,
    doorZ: number,
    cfg: (typeof STAFF_ROOM_CONFIGS)[number]
  ): void {
    const cx = cfg.cx;
    const s = cfg.s;

    // Staff Room Nameplate & Leave Hours Sign next to door
    const roleSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.55),
      makeSignMaterial(
        [cfg.staffName.toUpperCase(), `Çıkış: ${formatHourRange(cfg.outStartHour, cfg.outEndHour)}`],
        1.75,
        0.55,
        '#0c1a1c',
        '#fbbf24',
        this.maxAniso
      )
    );
    roleSign.position.set(cx + 2.05, 1.75, doorZ + (s < 0 ? 0.14 : -0.14));
    roleSign.rotation.y = s < 0 ? 0 : Math.PI;
    g.add(roleSign);

    // Status LED above duty room door (Green = empty/out on rounds, Amber = inside working)
    const statusMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.34), statusMat);
    statusLed.position.set(cx - 1.35, 2.35, doorZ);
    g.add(statusLed);

    // Realistic Duty Room Door with brass handle
    const dMat = new THREE.MeshStandardMaterial({ color: 0x475e62, metalness: 0.25, roughness: 0.45 });
    const dMesh = this.addBox(g, floor, cx, 1.25, doorZ, 2.32, 2.48, 0.18, dMat, true);
    const dCollider = this.colliders[this.colliders.length - 1];
    const knob = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.05, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 })
    );
    knob.position.set(0.85, -0.15, 0);
    dMesh.add(knob);

    const sr: StaffRoomState = {
      id: cfg.id,
      staffName: cfg.staffName,
      floor,
      roomNum: cfg.roomNum,
      cx,
      s,
      outStartHour: cfg.outStartHour,
      outEndHour: cfg.outEndHour,
      doorMesh: dMesh,
      doorCollider: dCollider,
      closedX: cx,
      openX: cx + 2.3,
      statusLightMat: statusMat,
    };
    this.staffRooms.push(sr);

    // Knock interaction when staff member is inside
    this.interactables.push({
      id: `staff_door_${cfg.id}`,
      floor,
      x: cx,
      z: doorZ + (s < 0 ? 0.9 : -0.9),
      radius: 2.3,
      getLabel: () => `E: ${cfg.staffName} Odası Kapısını Çal`,
      isAvailable: () => {
        const h = Math.floor(this.hospitalMinutes / 60) % 24;
        return !isHourInWindow(h, cfg.outStartHour, cfg.outEndHour) && sr.doorCollider.active;
      },
      onInteract: () => {
        this.audio.playLockedDoor();
        this.say(
          cfg.staffName,
          `Şu an Oda ${cfg.roomNum}’de evrak inceliyorum. Çıkma saatim ${formatHourRange(cfg.outStartHour, cfg.outEndHour)} arası; o zaman odaya girebilirsin.`
        );
      },
    });

    // Multi-part Office Desk, Monitor, Swivel Chair & Desk Lamp inside duty room
    const deskX = cx - 1.3;
    const deskZ = oz + s * 6.9;
    const deskMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.62 });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
    // Desk top + drawer pedestal + legs
    this.addBox(g, floor, deskX, 0.78, deskZ, 1.7, 0.08, 0.86, deskMat, true);
    this.addBox(g, floor, deskX - 0.55, 0.39, deskZ, 0.48, 0.74, 0.78, deskMat, false);
    this.addBox(g, floor, deskX + 0.72, 0.39, deskZ, 0.08, 0.74, 0.76, darkMetalMat, false);

    // Office monitor on desk
    const pcScr = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.04), darkMetalMat);
    pcScr.position.set(deskX - 0.15, 1.05, deskZ + s * 0.2);
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.18, 0.25, 10),
      new THREE.MeshBasicMaterial({ color: 0xfde68a })
    );
    lamp.position.set(deskX - 0.62, 0.96, deskZ);
    // Swivel Office Chair
    const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.48), darkMetalMat);
    chairSeat.position.set(deskX + 0.1, 0.48, deskZ - s * 0.65);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.08), darkMetalMat);
    chairBack.position.set(deskX + 0.1, 0.78, deskZ - s * 0.86);
    const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.44, 8), darkMetalMat);
    chairStem.position.set(deskX + 0.1, 0.24, deskZ - s * 0.65);
    g.add(pcScr, lamp, chairSeat, chairBack, chairStem);

    // Collectible Staff Room Item on the Desk!
    const itemDef = this.staffItems.find((it) => it.id === cfg.id)!;
    const itemGroup = new THREE.Group();
    itemGroup.position.set(deskX + 0.2, 1.02, deskZ);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.16, 0.22),
      new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 0.65,
        metalness: 0.4,
        roughness: 0.3,
      })
    );
    const glow = new THREE.PointLight(cfg.color, 0.85, 4);
    itemGroup.add(box, glow);
    g.add(itemGroup);
    this.rotatingMeshes.push({ mesh: itemGroup, floor, speed: 1.7, bob: true, baseY: 1.02 });
    this.worldSyncCallbacks.push(() => {
      itemGroup.visible = !itemDef.found;
    });

    this.interactables.push({
      id: `staff_item_${cfg.id}`,
      floor,
      x: deskX + 0.25,
      z: deskZ - s * 0.85,
      radius: 2.3,
      getLabel: () => `E: ${cfg.itemName} Al`,
      isAvailable: () => !itemDef.found,
      onInteract: () => {
        itemDef.found = true;
        itemGroup.visible = false;
        this.flashlightBattery = Math.min(100, this.flashlightBattery + cfg.batteryBonus);
        this.audio.playKeyPickup();
        this.say(`${cfg.staffName} · Oda ${cfg.roomNum}`, `${cfg.itemName} alındı! ${cfg.description}`);
        this.saveGame(true);
        this.emitSnapshot();
      },
    });

    // Readable 5139 Paper / Memo lying visibly on the desk!
    const paperDef = this.papers5139.find((p) => p.staffRoomId === cfg.id);
    if (paperDef) {
      const paperGroup = new THREE.Group();
      paperGroup.position.set(deskX - 0.35, 0.835, deskZ - s * 0.14);

      const sheet = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.014, 0.36),
        new THREE.MeshStandardMaterial({
          color: 0xfef9c3,
          emissive: 0xfef08a,
          emissiveIntensity: 0.42,
          roughness: 0.75,
        })
      );
      const stamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.016, 0.06),
        new THREE.MeshBasicMaterial({ color: 0xdc2626 })
      );
      stamp.position.set(0.03, 0.002, 0.08);
      paperGroup.add(sheet, stamp);
      g.add(paperGroup);
      this.worldSyncCallbacks.push(() => {
        sheet.material.emissiveIntensity = paperDef.found ? 0.06 : 0.42;
      });

      this.interactables.push({
        id: `paper_${paperDef.id}`,
        floor,
        x: deskX - 0.35,
        z: deskZ - s * 0.85,
        radius: 2.3,
        getLabel: () =>
          paperDef.found
            ? `E: 5139 Kâğıdını Tekrar Oku (${paperDef.title})`
            : 'E: Masadaki 5139 Kâğıdını Oku',
        isAvailable: () => true,
        onInteract: () => {
          paperDef.found = true;
          sheet.material.emissiveIntensity = 0.06;
          this.activePaper = paperDef;
          this.audio.playPaperRustle();
          this.exitLock();
          this.emitSnapshot();
        },
      });
    }
  }

  private spawnNpc(
    g: THREE.Group,
    floor: FloorId,
    name: string,
    role: 'doctor' | 'nurse' | 'patient' | 'pharmacist',
    coatColor: number,
    hairColor: number,
    longHair: boolean,
    x: number,
    z: number,
    range: number,
    lines: string[],
    opts: {
      glasses?: boolean;
      mask?: boolean;
      steth?: boolean;
      clipboard?: boolean;
      staffRoomId?: string;
      injured?: { headBandage?: boolean; armSling?: boolean; legCast?: boolean };
      patientId?: string;
    } = {},
    onTalkExtra?: () => void
  ): void {
    const npcGroup = new THREE.Group();
    npcGroup.position.set(x, 0, z);

    const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.72 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0c8a8, roughness: 0.7 });
    const pantMat = new THREE.MeshStandardMaterial({ color: role === 'patient' ? 0x64748b : 0x334455, roughness: 0.8 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
    const gauzeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });

    // Body + Coat/Gown skirt
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.18, 0.34), coatMat);
    torso.position.y = 0.92;
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.48, 0.38), coatMat);
    skirt.position.y = 0.56;
    npcGroup.add(torso, skirt);

    // Head + Facial details (eyes, nose, mouth, hair, brows)
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skinMat);
    head.position.y = 1.72;
    npcGroup.add(head);

    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const browMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
    [-0.07, 0.07].forEach((ex) => {
      const eyeW = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.02), whiteMat);
      eyeW.position.set(ex, 1.75, 0.205);
      const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.02), pupilMat);
      pupil.position.set(ex, 1.75, 0.212);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.01), browMat);
      brow.position.set(ex, 1.81, 0.208);
      npcGroup.add(eyeW, pupil, brow);

      if (opts.glasses) {
        const glass = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 0.1, 0.012),
          new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.55 })
        );
        glass.position.set(ex, 1.75, 0.218);
        npcGroup.add(glass);
      }
    });

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.04), new THREE.MeshStandardMaterial({ color: 0xd9a88a }));
    nose.position.set(0, 1.7, 0.215);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.01), new THREE.MeshBasicMaterial({ color: 0x8b2a2a }));
    mouth.position.set(0, 1.64, 0.205);
    npcGroup.add(nose, mouth);

    if (opts.mask) {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.03), new THREE.MeshStandardMaterial({ color: 0x9fd8e8 }));
      mask.position.set(0, 1.65, 0.215);
      npcGroup.add(mask);
    }

    // Hair
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.42), hairMat);
    hairTop.position.set(0, 1.88, -0.01);
    npcGroup.add(hairTop);
    if (longHair) {
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.45, 0.1), hairMat);
      hairBack.position.set(0, 1.64, -0.17);
      npcGroup.add(hairBack);
    }

    // Injured head bandage wrap
    if (opts.injured?.headBandage) {
      const headWrap = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.11, 0.43), gauzeMat);
      headWrap.position.set(0, 1.83, 0);
      const spot = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.06, 0.015),
        new THREE.MeshBasicMaterial({ color: 0xdc2626 })
      );
      spot.position.set(0.11, 1.83, 0.215);
      npcGroup.add(headWrap, spot);
    }

    // Role accessories
    if (role === 'nurse') {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      cap.position.set(0, 1.96, 0);
      const redMat = new THREE.MeshBasicMaterial({ color: 0xdd2222 });
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.01), redMat);
      crossH.position.set(0, 1.96, 0.215);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.01), redMat);
      crossV.position.set(0, 1.96, 0.215);
      npcGroup.add(cap, crossH, crossV);
    } else if (role === 'pharmacist') {
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.02), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
      badge.position.set(0.16, 1.2, 0.18);
      const cH = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.01), whiteMat);
      cH.position.set(0.16, 1.2, 0.195);
      const cV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.01), whiteMat);
      cV.position.set(0.16, 1.2, 0.195);
      npcGroup.add(badge, cH, cV);
    } else if (role === 'doctor') {
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.02), new THREE.MeshBasicMaterial({ color: 0x7fe0d0 }));
      badge.position.set(0.15, 1.2, 0.18);
      npcGroup.add(badge);
      if (opts.steth) {
        const stethRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.17, 0.014, 6, 16),
          new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.4 })
        );
        stethRing.rotation.x = Math.PI / 2;
        stethRing.position.set(0, 1.44, 0.04);
        const stethDrop = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.24, 0.02), new THREE.MeshStandardMaterial({ color: 0x222222 }));
        stethDrop.position.set(0, 1.32, 0.19);
        npcGroup.add(stethRing, stethDrop);
      }
    }

    // Legs & Shoes (+ plaster leg cast for injured patients)
    const shoeMat = new THREE.MeshStandardMaterial({ color: role === 'patient' ? 0xdddddd : 0x1a1a1a });
    const legs = [-0.14, 0.14].map((lx, idx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.6, 0.19), pantMat);
      leg.geometry.translate(0, -0.3, 0);
      leg.position.set(lx, 0.6, 0);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.09, 0.32), shoeMat);
      shoe.position.set(0, -0.56, 0.05);
      leg.add(shoe);
      if (opts.injured?.legCast && idx === 1) {
        const cast = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.24), gauzeMat);
        cast.position.set(0, -0.36, 0);
        leg.add(cast);
      }
      npcGroup.add(leg);
      return leg;
    });

    // Arms & Hands (+ arm sling/cast or clipboard)
    const arms = [-0.38, 0.38].map((ax, idx) => {
      const armG = new THREE.Group();
      armG.position.set(ax, 1.32, 0);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.14), coatMat);
      sleeve.position.y = -0.32;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), skinMat);
      hand.position.y = -0.7;
      armG.add(sleeve, hand);
      if (opts.injured?.armSling && idx === 1) {
        const cast = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.4, 0.18), gauzeMat);
        cast.position.set(0, -0.46, 0.04);
        const sling = new THREE.Mesh(
          new THREE.BoxGeometry(0.19, 0.44, 0.05),
          new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.75 })
        );
        sling.position.set(-0.14, -0.3, 0.12);
        sling.rotation.z = 0.55;
        armG.add(cast, sling);
      }
      if (idx === 1 && opts.clipboard) {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.03), new THREE.MeshStandardMaterial({ color: 0x8a6a3a }));
        board.position.set(0, -0.68, 0.12);
        const paper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.25, 0.01), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        paper.position.set(0, -0.68, 0.14);
        armG.add(board, paper);
      }
      npcGroup.add(armG);
      return armG;
    });

    // Rolling IV drip stand for patients
    if (role === 'patient') {
      const metalMat = new THREE.MeshStandardMaterial({ color: 0xbbbbbb, metalness: 0.75, roughness: 0.3 });
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.9, 0.04), metalMat);
      pole.position.set(0.62, 0.95, 0.1);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), new THREE.MeshStandardMaterial({ color: 0x666666 }));
      base.position.set(0.62, 0.02, 0.1);
      const ivBag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.05), new THREE.MeshBasicMaterial({ color: 0xcce8ff }));
      ivBag.position.set(0.62, 1.8, 0.1);
      npcGroup.add(pole, base, ivBag);
    }

    const isInjuredPatient = Boolean(opts.injured);
    const tag = new THREE.Mesh(
      new THREE.PlaneGeometry(isInjuredPatient ? 1.45 : 1.15, 0.28),
      makeSignMaterial(
        name,
        isInjuredPatient ? 1.45 : 1.15,
        0.28,
        isInjuredPatient ? '#2a0f14' : role === 'pharmacist' ? '#042f2e' : '#0a2220',
        isInjuredPatient ? '#fda4af' : role === 'pharmacist' ? '#34d399' : '#7fe0d0',
        this.maxAniso
      )
    );
    tag.position.y = 2.22;
    npcGroup.add(tag);
    g.add(npcGroup);

    const staffCfg = opts.staffRoomId
      ? STAFF_ROOM_CONFIGS.find((c) => c.id === opts.staffRoomId)
      : undefined;

    const actor: NpcActor = {
      floor,
      name,
      group: npcGroup,
      legs,
      arms,
      tag,
      speed: isInjuredPatient ? 0.28 : role === 'patient' ? 0.45 : role === 'pharmacist' ? 0.35 : 0.85,
      baseX: x,
      corridorZ: z,
      range,
      lines,
      lineIdx: 0,
      onTalkExtra,
      staffRoomId: opts.staffRoomId,
      roomHomeX: staffCfg ? staffCfg.cx + 0.6 : undefined,
      roomHomeZ: staffCfg ? FLOOR_Z[floor] + staffCfg.s * 5.2 : undefined,
      outStartHour: staffCfg?.outStartHour,
      outEndHour: staffCfg?.outEndHour,
      injuredLimp: Boolean(opts.injured?.legCast),
    };
    this.npcs.push(actor);

    const pid = opts.patientId;
    this.interactables.push({
      id: `npc_${name}`,
      floor,
      x,
      z,
      getPos: () => ({ x: actor.group.position.x, z: actor.group.position.z }),
      radius: 2.6,
      getLabel: () => {
        if (pid && !this.treatedPatients.has(pid) && this.pharmacyKits > 0) {
          return `E: ${name}’ye Eczane İlacı & Pansuman Ver`;
        }
        return `E: ${name} ile Konuş`;
      },
      isAvailable: () => true,
      onInteract: () => {
        if (pid && !this.treatedPatients.has(pid) && this.pharmacyKits > 0) {
          this.pharmacyKits--;
          this.treatedPatients.add(pid);
          this.flashlightBattery = Math.min(100, this.flashlightBattery + 25);
          this.audio.playKeyPickup();
          const healLine = 'Çok teşekkürler! Eczaneden getirdiğin ağrı kesici ve pansuman hemen rahatlattı. (Fener pili +25%)';
          this.audio.speakTr(healLine, { pitch: longHair ? 1.12 : 0.94, rate: 1.0 });
          this.say(`${actor.name} · Pansuman Yapıldı`, healLine);
          this.saveGame(true);
          this.emitSnapshot();
          return;
        }
        const line = actor.lines[actor.lineIdx % actor.lines.length];
        actor.lineIdx++;
        actor.onTalkExtra?.();
        this.audio.playNpcVoice(longHair ? 'female' : 'male');
        this.audio.speakTr(line, { pitch: longHair ? 1.16 : 0.9, rate: 1.0 });
        this.say(actor.name, line);
      },
    });
  }

  private buildStalker(): void {
    // Neat, well-dressed calm silhouette (Gece Bekçisi / Gölge Adam) — NOT scary
    const g = new THREE.Group();
    const coatMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.65,
      metalness: 0.15,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.75,
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.25, 0.32), coatMat);
    torso.position.y = 0.98;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.34), trimMat);
    collar.position.y = 1.6;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), trimMat);
    head.position.y = 1.82;
    // Neat fedora hat
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.03, 16), trimMat);
    brim.position.y = 1.96;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.22, 16), trimMat);
    crown.position.y = 2.08;
    g.add(torso, collar, head, brim, crown);

    const legs = [-0.14, 0.14].map((lx) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.2), trimMat);
      l.geometry.translate(0, -0.31, 0);
      l.position.set(lx, 0.62, 0);
      g.add(l);
      return l;
    });

    const arms = [-0.38, 0.38].map((ax, idx) => {
      const ag = new THREE.Group();
      ag.position.set(ax, 1.45, 0);
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.74, 0.14), coatMat);
      a.position.y = -0.37;
      ag.add(a);
      if (idx === 1) {
        // Soft warm amber lantern instead of scary red eyes
        const lantern = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.07, 0.16, 10),
          new THREE.MeshBasicMaterial({ color: 0xfde68a })
        );
        lantern.position.set(0, -0.8, 0.08);
        ag.add(lantern);
      }
      g.add(ag);
      return ag;
    });

    const eyeLight = new THREE.PointLight(0xfbbf24, 0.9, 7);
    eyeLight.position.set(0.35, 1.0, 0.25);
    g.add(eyeLight);
    g.visible = false;
    this.scene.add(g);

    this.stalker = {
      group: g,
      floor: 2,
      x: 8,
      z: FLOOR_Z[2],
      dir: 1,
      patrolSpeed: 1.45,
      chaseSpeed: 2.2,
      chasing: false,
      alertCooldown: 0,
      legs,
      arms,
      head,
      eyeLight,
    };
  }

  // --- Controls & Lifecycle ---

  async start(): Promise<void> {
    if (this.sceneLoading) return;
    this.sceneLoading = true;
    this.loadingProgress = this.worldReady ? 85 : Math.max(15, this.loadingProgress);
    this.loadingMessage = this.worldReady
      ? 'Hastane sahnesi ve sesler hazırlanıyor...'
      : 'Hastane modelleri ve dokular yükleniyor...';
    this.emitSnapshot();

    if (!window.localStorage.getItem(SAVE_STORAGE_KEY)) {
      this.generateRandomCodes();
    }

    await this.worldBuildPromise;
    if (this.disposed) return;

    this.loadingProgress = 92;
    this.loadingMessage = 'Ses motoru ve 3D ışıklar optimize ediliyor...';
    this.emitSnapshot();
    await this.yieldFrame();
    if (this.disposed) return;

    this.applyPlayerProfileAppearance();
    this.audio.init();
    this.audio.setFloorAtmosphere(this.currentFloor);
    this.optimizeActiveFloorScene(true);
    this.updateDayNightAtmosphere(0.016);
    try {
      this.renderer.compile(this.scene, this.camera);
    } catch {
      // ignore shader precompile issues on older WebGL drivers
    }

    this.loadingProgress = 100;
    this.loadingMessage = 'Hazır!';
    this.emitSnapshot();
    await new Promise<void>((resolve) => window.setTimeout(resolve, 180));
    if (this.disposed) return;

    this.clock.getDelta();
    this.sceneLoading = false;
    this.started = true;
    this.requestPointerLock();
    const displayName = this.playerProfile.name || DEFAULT_PLAYER_PROFILE.name;
    this.say(
      `Hastane Girişi · ${displayName}`,
      `Hoş geldin ${displayName} (${this.playerProfile.badgeNo}). Şifa Hastanesi’nin önündesin; otomatik cam kapıya doğru yürü ve içeri gir.`
    );
    this.emitSnapshot();
  }

  async startNewGame(profile?: Partial<PlayerProfile>): Promise<void> {
    if (this.sceneLoading) return;
    if (profile) {
      this.setPlayerProfile(profile);
    }
    this.deleteSave();
    this.resetSessionStateForNewGame();
    this.generateRandomCodes();
    await this.start();
  }

  private resetSessionStateForNewGame(): void {
    this.over = false;
    this.inInner5139 = false;
    this.inBasement = false;
    this.inKullerden = false;
    this.worldsMerged = false;
    this.outerTrailerPending = false;
    this.basementVisited = false;
    this.outsideHospital = true;
    this.hasEnteredHospital = false;
    this.elapsedSeconds = 0;
    this.hospitalMinutes = 14.5 * 60;
    this.flashlightOn = false;
    this.flashlightBattery = 100;
    this.unlockedFloors = new Set<FloorId>([1]);
    this.elevatorAdWatchedFloors = new Set<FloorId>([1]);
    this.pdaFound.clear();
    this.puzzlesSolved.clear();
    this.trippedBreakerFloors.clear();
    this.hasAntidote = false;
    this.confrontationTriggered = false;
    this.basementCoreFound = false;
    this.basementHiddenKeyFound = false;
    this.hasEcho5132 = false;
    this.pharmacyKits = 0;
    this.treatedPatients.clear();
    this.labSamples.clear();
    this.keys.forEach((k) => {
      k.found = false;
    });
    this.papers5139.forEach((p) => {
      p.found = false;
    });
    this.staffItems.forEach((s) => {
      s.found = false;
    });
    this.basementClues.forEach((c) => {
      c.found = false;
    });
    for (const hd of this.hiddenDoors) {
      hd.opened = false;
      hd.collider.active = true;
      hd.mesh.position.copy(hd.closedPos);
    }
    for (const ld of this.lockedDoors) {
      ld.opened = false;
      ld.collider.active = true;
      ld.mesh.position.x = ld.closedX;
    }
    for (const syncFn of this.worldSyncCallbacks) {
      syncFn();
    }
    if (this.floorGroups[1]) {
      this.setFloor(1, true);
    }
  }



  private refreshSaveSummary(): void {
    try {
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) {
        this.saveSummary = null;
        return;
      }
      const parsed = JSON.parse(raw) as SavedGameData;
      if (!parsed || parsed.version !== 1) {
        this.saveSummary = null;
        return;
      }
      const loc = (parsed.inKullerden || parsed.worldsMerged)
        ? 'Küllerden · Dış Dünya'
        : parsed.inBasement
        ? 'Bodrum · +3 Milyar Yıl'
        : parsed.inInner5139
        ? 'Oda 5139 Derinliği'
        : parsed.outsideHospital
        ? 'Hastane Bahçesi'
        : FLOOR_META[parsed.currentFloor]?.name ?? `Kat ${parsed.currentFloor}`;
      this.saveSummary = {
        savedAt: parsed.savedAt,
        locationLabel: loc,
        keysFound: parsed.keysFoundIds?.length ?? 0,
        elapsedSeconds: Math.floor(parsed.elapsedSeconds ?? 0),
        worldsMerged: Boolean(parsed.worldsMerged),
        playerName: parsed.playerProfile?.name,
      };
    } catch {
      this.saveSummary = null;
    }
  }

  saveGame(silent = false): boolean {
    if (!this.started || this.over) return false;
    try {
      const data: SavedGameData = {
        version: 1,
        savedAt: Date.now(),
        currentFloor: this.currentFloor,
        inInner5139: this.inInner5139,
        inBasement: this.inBasement,
        inKullerden: this.inKullerden,
        worldsMerged: this.worldsMerged,
        basementVisited: this.basementVisited,
        outsideHospital: this.outsideHospital,
        hasEnteredHospital: this.hasEnteredHospital,
        player: { ...this.player },
        hospitalMinutes: this.hospitalMinutes,
        elapsedSeconds: this.elapsedSeconds,
        flashlightOn: this.flashlightOn,
        flashlightBattery: this.flashlightBattery,
        unlockedFloors: Array.from(this.unlockedFloors),
        elevatorAdWatchedFloors: Array.from(this.elevatorAdWatchedFloors),
        keysFoundIds: this.keys.filter((k) => k.found).map((k) => k.id),
        papersFoundIds: this.papers5139.filter((p) => p.found).map((p) => p.id),
        staffItemsFoundIds: this.staffItems.filter((s) => s.found).map((s) => s.id),
        pdaFound: Array.from(this.pdaFound),
        puzzlesSolved: Array.from(this.puzzlesSolved),
        hiddenDoorsOpenedIds: this.hiddenDoors.filter((h) => h.opened).map((h) => h.id),
        lockedDoorsOpenedIds: this.lockedDoors.filter((l) => l.opened).map((l) => l.id),
        trippedBreakerFloors: Array.from(this.trippedBreakerFloors),
        hasAntidote: this.hasAntidote,
        confrontationTriggered: this.confrontationTriggered,
        basementCoreFound: this.basementCoreFound,
        basementHiddenKeyFound: this.basementHiddenKeyFound,
        basementCluesFoundIds: this.basementClues.filter((c) => c.found).map((c) => c.id),
        pharmacyKits: this.pharmacyKits,
        treatedPatientIds: Array.from(this.treatedPatients),
        labSamplesFoundIds: Array.from(this.labSamples),
        code5139: this.code5139,
        code5132: this.code5132,
        xrayCode: this.xrayCode,
        archiveCode: this.archiveCode,
        psychDialAnswer: [...this.psychDialAnswer],
        hasEcho5132: this.hasEcho5132,
        basementCluesData: this.basementClues.map((c) => ({ id: c.id, codePart: c.codePart, found: c.found })),
        playerProfile: { ...this.playerProfile },
      };
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
      this.lastSavedAt = data.savedAt;
      this.refreshSaveSummary();
      if (!silent) {
        this.audio.playPuzzleClick(780);
        this.say('Oyun Kaydedildi', 'İlerlemen tarayıcıya güvenle kaydedildi. Çıkıp tekrar girdiğinde kaldığın yerden devam edebilirsin.');
      }
      this.emitSnapshot();
      return true;
    } catch {
      return false;
    }
  }

  async continueFromSave(): Promise<boolean> {
    if (this.sceneLoading) return false;
    try {
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw) as SavedGameData;
      if (!d || d.version !== 1) return false;

      this.sceneLoading = true;
      this.loadingProgress = this.worldReady ? 85 : Math.max(15, this.loadingProgress);
      this.loadingMessage = 'Kayıtlı hastane sahnesi yükleniyor...';
      this.emitSnapshot();

      await this.worldBuildPromise;
      if (this.disposed) return false;

      this.loadingProgress = 93;
      this.loadingMessage = 'Kayıtlı ilerleme ve sesler hazırlanıyor...';
      this.emitSnapshot();
      await this.yieldFrame();
      if (this.disposed) return false;

      this.currentFloor = d.currentFloor ?? 1;
      this.worldsMerged = Boolean(d.worldsMerged);
      this.inKullerden = Boolean(d.inKullerden) || this.worldsMerged;
      this.inInner5139 = this.inKullerden ? false : Boolean(d.inInner5139);
      this.inBasement = this.inKullerden ? false : Boolean(d.inBasement);
      this.basementVisited = Boolean(d.basementVisited);
      this.outsideHospital = Boolean(d.outsideHospital);
      this.hasEnteredHospital = Boolean(d.hasEnteredHospital);
      this.player = d.player ? { ...d.player } : { x: -39.5, z: 0, yaw: -Math.PI / 2, pitch: 0 };
      this.hospitalMinutes = typeof d.hospitalMinutes === 'number' ? d.hospitalMinutes : 14.5 * 60;
      this.elapsedSeconds = typeof d.elapsedSeconds === 'number' ? d.elapsedSeconds : 0;
      this.flashlightOn = Boolean(d.flashlightOn);
      this.flashlightBattery = typeof d.flashlightBattery === 'number' ? d.flashlightBattery : 100;

      this.unlockedFloors = new Set<FloorId>(d.unlockedFloors?.length ? d.unlockedFloors : [1]);
      for (let f = 1; f <= this.currentFloor; f++) {
        this.unlockedFloors.add(f as FloorId);
      }
      if (Array.isArray(d.elevatorAdWatchedFloors) && d.elevatorAdWatchedFloors.length > 0) {
        this.elevatorAdWatchedFloors = new Set<FloorId>([1, ...d.elevatorAdWatchedFloors]);
      } else {
        const storedWatched = this.loadStoredElevatorAdFloors();
        const seeded = new Set<FloorId>(storedWatched);
        for (let f = 1; f <= this.currentFloor; f++) {
          seeded.add(f as FloorId);
        }
        this.elevatorAdWatchedFloors = seeded;
      }
      this.persistElevatorAdFloors();
      const keySet = new Set(d.keysFoundIds ?? []);
      this.keys.forEach((k) => {
        k.found = keySet.has(k.id);
      });
      const paperSet = new Set(d.papersFoundIds ?? []);
      this.papers5139.forEach((p) => {
        p.found = paperSet.has(p.id);
      });
      const staffSet = new Set(d.staffItemsFoundIds ?? []);
      this.staffItems.forEach((s) => {
        s.found = staffSet.has(s.id);
      });
      this.pdaFound = new Set(d.pdaFound ?? []);
      this.puzzlesSolved = new Set(d.puzzlesSolved ?? []);
      this.trippedBreakerFloors = new Set<FloorId>(d.trippedBreakerFloors ?? []);
      this.hasAntidote = Boolean(d.hasAntidote);
      this.confrontationTriggered = Boolean(d.confrontationTriggered);
      this.basementCoreFound = Boolean(d.basementCoreFound);
      this.basementHiddenKeyFound = Boolean(d.basementHiddenKeyFound);
      this.pharmacyKits = typeof d.pharmacyKits === 'number' ? d.pharmacyKits : 0;
      this.treatedPatients = new Set(d.treatedPatientIds ?? []);
      this.labSamples = new Set(d.labSamplesFoundIds ?? []);
      if (d.code5139) this.code5139 = d.code5139;
      if (d.code5132) this.code5132 = d.code5132;
      if (d.xrayCode) this.xrayCode = d.xrayCode;
      if (d.archiveCode) this.archiveCode = d.archiveCode;
      if (Array.isArray(d.psychDialAnswer) && d.psychDialAnswer.length === 4) {
        this.psychDialAnswer = [...d.psychDialAnswer];
      }
      this.hasEcho5132 = Boolean(d.hasEcho5132);
      const hasStoredProfile = Boolean(window.localStorage.getItem(PROFILE_STORAGE_KEY));
      if (!hasStoredProfile && d.playerProfile) {
        this.playerProfile = this.sanitizeProfile(d.playerProfile);
        this.applyPlayerProfileAppearance();
      }
      if (this.inKullerden) {
        let seenOuterTrailer = false;
        try {
          seenOuterTrailer = window.localStorage.getItem(OUTER_TRAILER_SEEN_KEY) === '1';
        } catch {
          seenOuterTrailer = false;
        }
        this.outerTrailerPending = !seenOuterTrailer;
      } else {
        this.outerTrailerPending = false;
      }
      if (Array.isArray(d.basementCluesData)) {
        const map = new Map(d.basementCluesData.map((bc) => [bc.id, bc]));
        this.basementClues.forEach((c) => {
          const match = map.get(c.id);
          if (match) {
            c.codePart = match.codePart;
            c.found = match.found;
          }
        });
      }
      const bClueSet = new Set(d.basementCluesFoundIds ?? []);
      this.basementClues.forEach((c) => {
        c.found = bClueSet.has(c.id);
      });
      this.syncDynamicCodeClues();

      const hidSet = new Set(d.hiddenDoorsOpenedIds ?? []);
      for (const hd of this.hiddenDoors) {
        hd.opened = hidSet.has(hd.id);
        hd.collider.active = !hd.opened;
        hd.mesh.position.copy(hd.opened ? hd.openPos : hd.closedPos);
      }
      const lockSet = new Set(d.lockedDoorsOpenedIds ?? []);
      for (const ld of this.lockedDoors) {
        ld.opened = lockSet.has(ld.id);
        ld.collider.active = !ld.opened;
        ld.mesh.position.x = ld.opened ? ld.openX : ld.closedX;
      }

      // Migrate legacy seal IDs if loading an older save
      if (this.puzzlesSolved.has('seal_1001')) this.puzzlesSolved.add('seal_1101');
      if (this.puzzlesSolved.has('seal_1002')) this.puzzlesSolved.add('seal_1102');

      // Sync Kat 11 Seal Lamps & all collectible pickup meshes
      ['seal_1101', 'seal_1102'].forEach((sid, idx) => {
        if (this.floor10SealMats[idx]) {
          this.floor10SealMats[idx].color.setHex(this.puzzlesSolved.has(sid) ? 0x4ade80 : 0xef4444);
        }
      });
      for (const syncFn of this.worldSyncCallbacks) {
        syncFn();
      }

      const activeKey = this.inBasement ? 100 : this.inInner5139 ? 99 : this.currentFloor;
      Object.entries(this.floorGroups).forEach(([k, grp]) => {
        grp.visible = Number(k) === activeKey;
      });
      const stalkerActive = !this.inKullerden && !this.inBasement && !this.inInner5139 && this.currentFloor >= 2 && this.currentFloor <= 9;
      this.stalker.group.visible = stalkerActive;
      if (stalkerActive) {
        this.stalker.floor = this.currentFloor;
        this.stalker.x = -8;
        this.stalker.z = FLOOR_Z[this.currentFloor];
        this.stalker.chasing = false;
      }

      this.optimizeActiveFloorScene(true);
      this.audio.init();
      this.audio.setFloorAtmosphere(this.currentFloor);
      this.updateDayNightAtmosphere(0.016);
      if (!this.inKullerden) {
        try {
          this.renderer.compile(this.scene, this.camera);
        } catch {
          // ignore
        }
      }
      if (this.inInner5139) {
        (this.scene.background as THREE.Color).setHex(0x090205);
        (this.scene.fog as THREE.FogExp2).color.setHex(0x090205);
      } else if (this.inBasement) {
        (this.scene.background as THREE.Color).setHex(0x050908);
        (this.scene.fog as THREE.FogExp2).color.setHex(0x050908);
      } else if (this.player.x >= 23.85) {
        // Loaded inside elevator cabin: ensure doors open so player isn't trapped
        this.elevatorDoorsTargetOpen = true;
        this.elevatorOpenAmount = 1;
        this.syncElevatorRigImmediate(this.currentFloor, 1);
      }
      this.lastSavedAt = d.savedAt;
      this.lastAutoSaveElapsed = this.elapsedSeconds;
      this.audio.setExternalSuspend(this.inKullerden);

      this.loadingProgress = 100;
      this.loadingMessage = 'Hazır!';
      this.emitSnapshot();
      await new Promise<void>((resolve) => window.setTimeout(resolve, 160));
      if (this.disposed) return false;

      this.clock.getDelta();
      this.sceneLoading = false;
      this.started = true;
      if (this.inKullerden) {
        this.exitLock();
      } else {
        this.requestPointerLock();
        this.say('Kayıt Yüklendi', 'Kayıtlı oyununa kaldığın noktadan devam ediyorsun.');
      }
      this.emitSnapshot();
      return true;
    } catch {
      this.sceneLoading = false;
      this.emitSnapshot();
      return false;
    }
  }

  deleteSave(): void {
    try {
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
      window.localStorage.removeItem(ELEVATOR_AD_WATCHED_STORAGE_KEY);
    } catch {
      // ignore
    }
    this.unlockedFloors = new Set<FloorId>([1]);
    this.elevatorAdWatchedFloors = new Set<FloorId>([1]);
    this.generateRandomCodes();
    this.saveSummary = null;
    this.lastSavedAt = null;
    this.emitSnapshot();
  }

  advanceTimeHours(hours = 1): void {
    if (!this.started || this.over) return;
    const prevHour = Math.floor(this.hospitalMinutes / 60) % 24;
    const prevDay = getDayPhaseInfo(prevHour).isDaytime;
    this.hospitalMinutes = (this.hospitalMinutes + hours * 60) % (24 * 60);
    this.updateDayNightAtmosphere(0.016);
    this.audio.playPuzzleClick(640);
    const h = Math.floor(this.hospitalMinutes / 60) % 24;
    const m = Math.floor(this.hospitalMinutes % 60);
    const tStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const phase = getDayPhaseInfo(h);

    if (prevDay && !phase.isDaytime) {
      // Entered night: schedule immediate night event shortly after closing journal
      this.nextNightEventTime = this.elapsedSeconds + 2.2;
    } else if (!prevDay && phase.isDaytime) {
      this.restoreAllBreakersOnDawn();
      this.nextDayPaTime = this.elapsedSeconds + 2.2;
    }

    this.say('Hastane Saati', `Saat ${tStr} (${phase.label}) oldu. Gün ışığı ve nöbetçilerin çıkma durumları güncellendi.`);
    this.emitSnapshot();
  }

  restart(): void {
    window.location.reload();
  }

  requestPointerLock(): void {
    if (!this.touchDevice && this.started && !this.over && !this.isOverlayOpen()) {
      try {
        this.renderer.domElement.requestPointerLock();
      } catch {
        // ignore
      }
    }
  }

  private exitLock(): void {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  private isOverlayOpen(): boolean {
    return (
      this.menuOpen ||
      this.elevatorOpen ||
      this.journalOpen ||
      this.activePuzzle !== null ||
      this.activePaper !== null ||
      this.confrontationOpen ||
      this.cutscenePhase !== 'none' ||
      this.inKullerden ||
      this.over
    );
  }

  toggleMenu(open?: boolean): void {
    const next = open !== undefined ? open : !this.menuOpen;
    this.menuOpen = next;
    if (next) {
      this.exitLock();
    } else {
      this.requestPointerLock();
    }
    this.emitSnapshot();
  }

  exitToMainMenu(): void {
    if (this.started && !this.over) {
      this.saveGame(true);
    }
    this.started = false;
    this.inKullerden = false;
    this.menuOpen = false;
    this.exitLock();
    this.journalOpen = false;
    this.elevatorOpen = false;
    this.activePuzzle = null;
    this.activePaper = null;
    this.confrontationOpen = false;
    this.refreshSaveSummary();
    this.emitSnapshot();
  }

  openPaper(paperId: string): void {
    const found = this.papers5139.find((p) => p.id === paperId && p.found);
    if (!found) return;
    this.journalOpen = false;
    this.activePaper = found;
    this.audio.playPaperRustle();
    this.exitLock();
    this.emitSnapshot();
  }

  closePaper(): void {
    this.activePaper = null;
    this.requestPointerLock();
    this.emitSnapshot();
  }

  toggleFlashlight(): void {
    if (!this.started || this.isOverlayOpen()) return;
    this.flashlightOn = !this.flashlightOn;
    this.audio.playFlashlightClick();
    this.emitSnapshot();
  }

  toggleMute(): void {
    this.audio.setMuted(!this.audio.isMuted());
    this.emitSnapshot();
  }

  toggleJournal(): void {
    if (
      !this.started ||
      this.over ||
      this.inKullerden ||
      this.activePuzzle ||
      this.activePaper ||
      this.elevatorOpen ||
      this.confrontationOpen ||
      this.cutscenePhase !== 'none'
    ) {
      return;
    }
    this.journalOpen = !this.journalOpen;
    if (this.journalOpen) this.exitLock();
    else this.requestPointerLock();
    this.emitSnapshot();
  }

  closeElevator(): void {
    this.elevatorOpen = false;
    this.requestPointerLock();
    this.emitSnapshot();
  }

  private syncElevatorRigImmediate(floor: FloorId, openAmt: number): void {
    const rig = this.elevators[floor];
    if (!rig) return;
    rig.doorL.position.z = rig.oz - 0.61 - openAmt * 1.18;
    rig.doorR.position.z = rig.oz + 0.61 + openAmt * 1.18;
    rig.doorCollider.active = openAmt < 0.68;
    rig.shaftBackdrop.visible = false;
    rig.callLedMat.color.setHex(openAmt > 0.5 ? 0x4ade80 : 0xfbbf24);
    this.updateElevatorDisplayCanvas(rig, String(floor), 'idle');
  }

  async selectElevatorFloor(targetFloor: FloorId): Promise<void> {
    if (this.elevatorAdPending) return;

    // 1. Kilitli katlara reklam KESINLIKLE yasak: kart olmadan kilidi acma, reklam gosterme, hareket ettirme
    if (!this.unlockedFloors.has(targetFloor)) {
      this.audio.playLockedDoor();
      this.say(
        'Kilitli / Erişim Kartı Gerekli',
        `Kat ${targetFloor} erişimi kilitli! Önce bulmacaları çözüp Kat ${targetFloor} asansör erişim kartını al.`
      );
      return;
    }

    this.audio.playPuzzleClick(760);
    if (!this.inBasement && !this.inInner5139 && targetFloor === this.currentFloor) {
      this.closeElevator();
      this.say('Asansör', `Zaten Kat ${targetFloor} seviyesindesin.`);
      return;
    }

    // 2. Sadece kartla kilidi acilmis kata ILK CIKISTA odullu video reklam oynat (sonraki gidislerde tekrar izlenmez)
    const needsFirstAscentRewardedAd =
      targetFloor > 1 && !this.elevatorAdWatchedFloors.has(targetFloor);

    if (needsFirstAscentRewardedAd) {
      this.elevatorAdPending = true;
      this.emitSnapshot();
      try {
        const adResult = await showRewarded(`elevator_unlock_floor_${targetFloor}`);
        if (this.disposed) return;

        if (adResult.rewarded) {
          this.markElevatorFloorAdWatched(targetFloor);
        } else if (adResult.unavailable) {
          // Internet yoksa veya reklam yuklenemezse oyuncu oyunda kilitlenmesin, asansor ciksin
          this.say(
            'Asansör',
            `Kat ${targetFloor} için video reklam yüklenemedi; asansör devam ediyor.`
          );
        } else {
          // Kullanici reklami tamamlamadan erken kapattiysa beklet ve uyar
          this.say(
            'Asansör · Ödüllü Reklam',
            adResult.message || `Kat ${targetFloor} ilk çıkışı için reklamı tamamlamalısın.`
          );
          return;
        }
      } finally {
        this.elevatorAdPending = false;
        this.emitSnapshot();
      }
    }

    this.elevatorOpen = false;

    // Transitioning from Basement back into a hospital floor's elevator cabin
    if (this.inBasement) {
      this.audio.playElevatorRide(2.0);
      this.blackoutOpacity = 1;
      this.emitSnapshot();
      setTimeout(() => {
        if (this.disposed) return;
        this.setFloor(targetFloor);
        const oz = FLOOR_Z[targetFloor];
        this.player.x = 25.45;
        this.player.z = oz;
        this.player.yaw = Math.PI / 2;
        this.player.pitch = 0;
        this.elevatorDoorsTargetOpen = true;
        this.elevatorOpenAmount = 0;
        this.syncElevatorRigImmediate(targetFloor, 0);
        this.audio.playElevatorDing();
        this.audio.playAutoSlidingDoor();
        this.blackoutOpacity = 0;
        this.saveGame(true);
        this.requestPointerLock();
        this.emitSnapshot();
      }, 750);
      return;
    }

    // Ensure player is inside the elevator cabin before doors close
    const curOz = FLOOR_Z[this.currentFloor];
    if (this.player.x < 24.55) {
      this.player.x = 25.45;
      this.player.z = THREE.MathUtils.clamp(this.player.z, curOz - 0.9, curOz + 0.9);
      this.player.yaw = Math.PI / 2;
    }

    this.elevatorStartFloor = this.currentFloor;
    this.elevatorDestFloor = targetFloor;
    this.elevatorDisplayFloor = this.currentFloor;
    this.elevatorSwitchedMidRide = false;
    this.elevatorRideTimer = 0;
    const floorsDiff = Math.max(1, Math.abs(targetFloor - this.currentFloor));
    this.elevatorRideDuration = Math.min(4.2, Math.max(1.75, floorsDiff * 0.46));

    this.elevatorDoorsTargetOpen = false;
    this.elevatorPhase = 'closing';
    this.audio.playAutoSlidingDoor();
    this.requestPointerLock();
    this.emitSnapshot();
  }

  selectBasementElevator(): void {
    if (!this.worldsMerged && !this.basementVisited) {
      this.audio.playLockedDoor();
      this.say('Bodrum Erişimi Kapalı', 'Önce Oda 5139’un derinliğine inmelisin.');
      return;
    }
    this.audio.playPuzzleClick(700);
    if (this.inBasement) {
      this.closeElevator();
      return;
    }
    this.elevatorOpen = false;

    const curOz = FLOOR_Z[this.currentFloor];
    if (this.player.x < 24.55) {
      this.player.x = 25.45;
      this.player.z = THREE.MathUtils.clamp(this.player.z, curOz - 0.9, curOz + 0.9);
      this.player.yaw = Math.PI / 2;
    }

    this.elevatorStartFloor = this.currentFloor;
    this.elevatorDestFloor = 'B';
    this.elevatorDisplayFloor = this.currentFloor;
    this.elevatorSwitchedMidRide = false;
    this.elevatorRideTimer = 0;
    this.elevatorRideDuration = Math.min(4.0, Math.max(2.0, this.currentFloor * 0.36));

    this.elevatorDoorsTargetOpen = false;
    this.elevatorPhase = 'closing';
    this.audio.playAutoSlidingDoor();
    this.requestPointerLock();
    this.emitSnapshot();
  }

  chooseConfrontation(choice: 'defy' | 'plead'): void {
    if (!this.confrontationOpen || this.confrontationStage !== 'prompt') return;
    this.confrontationStage = 'reply';
    this.confrontationReply =
      choice === 'defy'
        ? 'Cesaretin boşuna... Bu sırrı taşıyacak çağda değilsin. 3 milyar yıl sonraki bodrum uykusuna hazır ol!'
        : 'Yalvarman hiçbir şeyi değiştirmeyecek. Gerçek ancak 3 milyar yıl sonra uyandığında yerini bulacak...';
    this.audio.playNpcVoice('deep');
    this.audio.speakTr(this.confrontationReply, { pitch: 0.72, rate: 0.88 });
    this.emitSnapshot();
    setTimeout(() => {
      if (!this.disposed) this.startComaCutscene();
    }, 2600);
  }

  startComaCutscene(): void {
    if (!this.confrontationOpen) return;
    this.confrontationOpen = false;
    this.cutscenePhase = 'knockout';
    this.cutsceneTimer = 0;
    this.cutsceneYears = 0;
    this.audio.playKnockout();
    this.shakeIntensity = 0.08;
    this.emitSnapshot();
  }

  playSound(type: SoundEffectKind, pitch?: number): void {
    this.audio.playPuzzleAction(type, pitch);
  }

  closePuzzle(): void {
    this.activePuzzle = null;
    this.requestPointerLock();
    this.emitSnapshot();
  }

  solveActivePuzzle(): void {
    if (!this.activePuzzle) return;
    const cb = this.activePuzzle.onSolve;
    this.activePuzzle = null;
    this.audio.playPuzzleSolve();
    cb();
    this.saveGame(true);
    this.requestPointerLock();
    this.emitSnapshot();
  }

  grantAdBatteryBoost(tier = 3): void {
    if (tier === 1) {
      this.flashlightBattery = Math.min(100, this.flashlightBattery + 35);
      this.say('Acil Jeneratör (1/3)', '1. Reklam ile el feneri pili +35% şarj edildi!');
    } else if (tier === 2) {
      this.flashlightBattery = Math.min(100, this.flashlightBattery + 35);
      this.say('Acil Jeneratör (2/3)', '2. Reklam ile el feneri pili ek +35% şarj edildi!');
    } else {
      this.flashlightBattery = 100;
      this.audio.playKeyPickup();
      this.say('Acil Jeneratör (3/3)', '3. Reklam ile el feneri pili %100 tamamen dolduruldu!');
    }
    this.saveGame(true);
    this.emitSnapshot();
  }

  private openPuzzle(puzzle: ActivePuzzle): void {
    this.activePuzzle = puzzle;
    this.exitLock();
    this.emitSnapshot();
  }

  setVirtualJoystick(x: number, z: number): void {
    this.joyX = x;
    this.joyZ = z;
  }

  setTouchKey(code: string, down: boolean): void {
    this.keyMap[code] = down;
  }

  triggerInteract(): void {
    if (!this.started || this.isOverlayOpen()) return;
    if (this.isHiding) {
      this.exitHide();
      return;
    }
    if (this.nearInteractable) {
      this.nearInteractable.onInteract();
    }
  }

  triggerJump(): void {
    if (!this.started || this.isOverlayOpen() || this.isHiding) return;
    if (this.playerY <= 0.002) {
      this.playerVelY = 4.65;
      this.audio.playPuzzleClick(260);
    }
  }

  toggleCameraMode(): void {
    if (!this.started || this.inKullerden) return;
    this.wideCamera = !this.wideCamera;
    if (this.wideCamera) this.zoomCamera = false;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.updateResponsiveCamera(w, h);
    this.audio.playPuzzleClick(this.wideCamera ? 660 : 520);
    this.say('Bakış Modu', this.wideCamera ? 'Geniş Açı Kamera açıldı.' : 'Normal 1. Şahıs Kamera açıldı.');
    this.emitSnapshot();
  }

  toggleZoom(): void {
    if (!this.started || this.inKullerden) return;
    this.zoomCamera = !this.zoomCamera;
    if (this.zoomCamera) this.wideCamera = false;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.updateResponsiveCamera(w, h);
    this.audio.playPuzzleClick(this.zoomCamera ? 760 : 540);
    this.say('Dürbün', this.zoomCamera ? 'Uzak görüş yakınlaştırıldı.' : 'Normal görüşe dönüldü.');
    this.emitSnapshot();
  }

  triggerScan(): void {
    if (!this.started || this.isOverlayOpen()) return;
    this.scanAnimTimer = 0.55;
    this.audio.playPuzzleClick(880);

    const activeFloor: FloorId | 99 | 100 = this.inBasement
      ? 100
      : this.inInner5139
      ? 99
      : this.currentFloor;

    let nearestDist = Infinity;
    let nearestIx: Interactable | null = null;
    for (const ix of this.interactables) {
      if (ix.floor !== activeFloor || !ix.isAvailable()) continue;
      if (/Dolaba Saklan|Asansör/i.test(ix.getLabel())) continue;
      const pos = ix.getPos ? ix.getPos() : ix;
      const d = Math.hypot(pos.x - this.player.x, pos.z - this.player.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIx = ix;
      }
    }

    if (!nearestIx) {
      this.say('PDA Tarama', 'Bu katta aktif bir ipucu veya anahtar kalmadı; asansörle devam edebilirsin.');
      return;
    }

    const pos = nearestIx.getPos ? nearestIx.getPos() : nearestIx;
    const dx = pos.x - this.player.x;
    const dz = pos.z - this.player.z;
    const fx = -Math.sin(this.player.yaw);
    const fz = -Math.cos(this.player.yaw);
    const rx = Math.cos(this.player.yaw);
    const rz = -Math.sin(this.player.yaw);
    const forwardDot = dx * fx + dz * fz;
    const rightDot = dx * rx + dz * rz;
    const relDir =
      Math.abs(forwardDot) >= Math.abs(rightDot)
        ? forwardDot >= 0
          ? 'tam önünde'
          : 'arkanda'
        : rightDot >= 0
        ? 'sağında'
        : 'solunda';
    const label = nearestIx.getLabel().replace(/^E:\s*/i, '');
    this.say('PDA Tarama', `${label} — ${relDir}, yaklaşık ${Math.max(1, Math.round(nearestDist))} metre uzaklıkta.`);
  }

  private switchFloorInsideElevator(floor: FloorId): void {
    const prevOz = FLOOR_Z[this.currentFloor];
    const zOffset = THREE.MathUtils.clamp(this.player.z - prevOz, -1.05, 1.05);
    const keptX = THREE.MathUtils.clamp(this.player.x, 24.55, 26.65);

    this.inInner5139 = false;
    this.inBasement = false;
    this.currentFloor = floor;
    const newOz = FLOOR_Z[floor];

    this.player.x = keptX;
    this.player.z = newOz + zOffset;
    this.outsideHospital = false;
    this.optimizeActiveFloorScene(true);

    const stalkerActive = floor >= 2 && floor <= 9;
    this.stalker.group.visible = stalkerActive;
    if (stalkerActive) {
      this.stalker.floor = floor;
      this.stalker.x = -8;
      this.stalker.z = newOz;
      this.stalker.chasing = false;
      this.stalker.patrolSpeed = 1.3 + Math.min(6, floor - 2) * 0.14;
      this.stalker.chaseSpeed = 2.05 + Math.min(6, floor - 2) * 0.16;
    }

    // Keep new floor's elevator doors closed until arrival completes
    this.syncElevatorRigImmediate(floor, this.elevatorOpenAmount);
    const rig = this.elevators[floor];
    if (rig) {
      rig.shaftBackdrop.visible = this.elevatorPhase === 'moving';
    }

    this.audio.setFloorAtmosphere(floor);
    this.updateDayNightAtmosphere(0.016);
  }

  private setFloor(floor: FloorId, instant = false): void {
    if (this.isHiding) this.exitHide();
    this.inInner5139 = false;
    this.inBasement = false;
    this.currentFloor = floor;
    this.elevatorPhase = 'idle';
    this.elevatorDoorsTargetOpen = false;
    this.elevatorOpenAmount = 0;
    this.elevatorDisplayFloor = floor;
    this.elevatorVerticalOffset = 0;
    this.syncElevatorRigImmediate(floor, 0);
    const oz = FLOOR_Z[floor];

    if (instant && floor === 1) {
      // Spawn outside the hospital courtyard facing the automatic sliding entrance doors
      this.player.x = -39.5;
      this.player.z = oz;
      this.player.yaw = -Math.PI / 2;
      this.outsideHospital = true;
    } else {
      this.player.x = 21.6;
      this.player.z = oz;
      this.player.yaw = Math.PI / 2;
      this.outsideHospital = false;
    }
    this.player.pitch = 0;

    // Toggle floor group visibility & optimize active lights/shadows
    this.optimizeActiveFloorScene(true);

    // Place watchman on floors 2..9 (Kat 10 focuses purely on the 5-room finale puzzles)
    const stalkerActive = floor >= 2 && floor <= 9;
    if (this.stalker?.group) {
      this.stalker.group.visible = stalkerActive;
      if (stalkerActive) {
        this.stalker.floor = floor;
        this.stalker.x = -8;
        this.stalker.z = oz;
        this.stalker.chasing = false;
        this.stalker.patrolSpeed = 1.3 + Math.min(6, floor - 2) * 0.14;
        this.stalker.chaseSpeed = 2.05 + Math.min(6, floor - 2) * 0.16;
      }
    }

    const meta = FLOOR_META[floor];
    this.audio.setFloorAtmosphere(floor);
    this.updateDayNightAtmosphere(0.016);

    if (!instant) {
      this.say(meta.name, `${meta.subtitle} — Zorluk: ${meta.difficultyLabel}. Dikkatli ol.`);
    }
  }

  private enterInnerChamber(): void {
    this.inInner5139 = true;
    this.inBasement = false;
    if (this.stalker?.group) this.stalker.group.visible = false;
    this.player.x = 0;
    this.player.z = -182;
    this.player.yaw = 0;
    this.player.pitch = 0;
    this.optimizeActiveFloorScene(true);
    (this.scene.background as THREE.Color).setHex(0x090205);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(0x090205);
    fog.density = 0.045;
    this.audio.playWhisper();
    this.say(
      'Oda 5139',
      'İleride koridorun ortasında duran biri var... Yaklaşıp onunla yüzleş!',
      true
    );
    this.emitSnapshot();
  }

  private openConfrontation(): void {
    if (this.confrontationTriggered) return;
    this.confrontationTriggered = true;
    this.confrontationOpen = true;
    this.confrontationStage = 'prompt';
    this.confrontationReply = '';
    this.exitLock();
    this.audio.playWhisper();
    this.audio.playNpcVoice('deep');
    this.audio.speakTr('Sen bizim sırrımızı biliyorsun.', { pitch: 0.72, rate: 0.86 });
    this.emitSnapshot();
  }

  private enterBasement(fromCutscene = false): void {
    if (this.isHiding) this.exitHide();
    this.inInner5139 = false;
    this.inBasement = true;
    this.basementVisited = true;
    this.stalker.group.visible = false;
    this.player.x = -18.0;
    this.player.z = -400;
    this.player.yaw = -Math.PI / 2;
    this.player.pitch = fromCutscene ? -0.45 : 0;
    this.optimizeActiveFloorScene(true);
    (this.scene.background as THREE.Color).setHex(0x050908);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(0x050908);
    fog.density = 0.036;
    this.audio.setFloorAtmosphere(10);
    this.updateDayNightAtmosphere(0.016);
    if (!fromCutscene) {
      this.say('Bodrum · 3 Milyar Yıl Sonra', 'Birleşmiş zaman geçidinden yeraltı bodrumuna geri döndün.');
    }
    this.saveGame(true);
    this.emitSnapshot();
  }

  enterKullerden(): void {
    if (!this.worldsMerged) return;
    if (this.isHiding) this.exitHide();
    this.elevatorOpen = false;
    this.journalOpen = false;
    this.inBasement = false;
    this.inInner5139 = false;
    this.inKullerden = true;
    this.outerTrailerPending = true;
    this.audio.setExternalSuspend(true);
    this.exitLock();
    this.saveGame(true);
    this.emitSnapshot();
  }

  dismissOuterTrailer(): void {
    this.outerTrailerPending = false;
    try {
      window.localStorage.setItem(OUTER_TRAILER_SEEN_KEY, '1');
    } catch {
      // ignore
    }
    this.emitSnapshot();
  }

  private triggerWorldMerge(): void {
    this.worldsMerged = true;
    this.puzzlesSolved.add('basement_exit_code');
    this.audio.playMergePortal();
    this.blackoutOpacity = 1;
    this.emitSnapshot();

    setTimeout(() => {
      if (this.disposed) return;
      this.inBasement = false;
      this.inInner5139 = false;
      this.inKullerden = true;
      this.outerTrailerPending = true;
      this.audio.setExternalSuspend(true);
      this.exitLock();
      this.blackoutOpacity = 0;
      this.saveGame(true);
      this.emitSnapshot();
    }, 950);
  }

  private exitInnerChamber(): void {
    this.inInner5139 = false;
    this.stalker.group.visible = false;
    this.player.x = 14;
    this.player.z = FLOOR_Z[11] - 1.2;
    this.player.yaw = Math.PI;
    this.optimizeActiveFloorScene(true);
    this.updateDayNightAtmosphere(0.016);
    this.say('Kat 11', '5139’dan çıktın! 11 anahtarla batıdaki Teras Tahliye Kapısından kaçabilirsin.');
    this.emitSnapshot();
  }

  private enterHide(cabX: number, cabZ: number): void {
    this.isHiding = true;
    this.hideReturnPos = { x: this.player.x, z: this.player.z };
    this.player.x = cabX;
    this.player.z = cabZ;
    this.flashlightOn = false;
    this.audio.playCabinetCreak();
    this.audio.playFlashlightClick();
    this.say('Dolap', 'Dolaba saklandın. Nöbetçi geçene kadar bekle. Çıkmak için E’ye bas.');
    this.emitSnapshot();
  }

  private exitHide(): void {
    this.isHiding = false;
    this.player.x = this.hideReturnPos.x;
    this.player.z = this.hideReturnPos.z;
    this.flashlightOn = true;
    this.audio.playCabinetCreak();
    this.audio.playFlashlightClick();
    this.emitSnapshot();
  }

  private triggerVictory(): void {
    this.over = true;
    this.exitLock();
    const minutes = Math.floor(this.elapsedSeconds / 60);
    const secs = Math.floor(this.elapsedSeconds % 60);
    const timeStr = `${minutes} dk ${secs} sn`;
    const echoNote = this.hasEcho5132
      ? ' Oda 5132’nin 01:53 Zaman Yankısı Kristalini de ele geçirdin — yörünge sinyali bir sonraki güncellemede seni bekliyor!'
      : '';

    const pName = this.playerProfile.name || DEFAULT_PLAYER_PROFILE.name;
    if (this.worldsMerged && this.hasAntidote) {
      this.endingGood = true;
      this.endingTitle = 'BİRLEŞİK EVREN · 3 MİLYAR YIL SONRA KURTULUŞ';
      this.endingText = `${pName} (${this.playerProfile.badgeNo}), hem 11 katlı Şifa Hastanesi’nin 11 anahtarı ve 5139 Antidotunu hem de 3 milyar yıl sonraki Bodrum’un Zaman Çekirdeğini birleştirerek zaman döngüsünü tamamen kırdın!${echoNote} (${timeStr})`;
    } else if (this.worldsMerged) {
      this.endingGood = true;
      this.endingTitle = 'BİRLEŞİK BOYUT · ZAMAN KAÇIŞI';
      this.endingText = `${pName}, 3 milyar yıl sonraki Bodrum’dan sağ çıkıp iki oyunu birleştirdin ve 11 anahtarla hastanenin teras kapısından kaçtın!${echoNote} (${timeStr})`;
    } else if (this.hasAntidote) {
      this.endingGood = true;
      this.endingTitle = 'GERÇEK KURTULUŞ · 5139 ANTİDOT SONU';
      this.endingText = `${pName}, 11 katlı Şifa Hastanesi’nin tüm gizli kapılarını açtın, 11 anahtarı topladın, Kat 10 Laboratuvarını ve Kat 11’deki mühürleri kırıp Oda 5139’daki Antidot Protokolünü ele geçirdin!${echoNote} (${timeStr})`;
    } else {
      this.endingGood = true;
      this.endingTitle = '11 KATTAN KAÇIŞ';
      this.endingText = `${pName}, 11 kat boyunca tüm gizli kapıları bulup 11 anahtarı toplayarak teras kapısından sağ çıktın! Oda 5139 ve Oda 5132’nin sırrı ise içeride keşfedilmeyi bekliyor...${echoNote} (${timeStr})`;
    }
    this.emitSnapshot();
  }

  private announce(
    mode: HospitalAnnouncement['mode'],
    title: string,
    text: string,
    floorTag?: string
  ): void {
    this.announcementSeq += 1;
    this.activeAnnouncement = {
      id: this.announcementSeq,
      mode,
      title,
      text,
      floorTag,
    };
    if (this.announcementTimer) window.clearTimeout(this.announcementTimer);
    this.announcementTimer = window.setTimeout(() => {
      this.activeAnnouncement = null;
      this.emitSnapshot();
    }, 7500);
    this.emitSnapshot();
  }

  private triggerDayPaAnnouncement(): void {
    const item = DAY_PA_ANNOUNCEMENTS[this.dayPaCursor % DAY_PA_ANNOUNCEMENTS.length];
    this.dayPaCursor += 1;
    this.audio.playPaChime();
    this.audio.speakTr(item.text, { pitch: 1.04, rate: 0.98 });
    this.announce('day_pa', item.title, item.text, FLOOR_META[this.currentFloor].name);
  }

  private triggerNightDynamicEvent(): void {
    // Alternate between emergency code lights and floor generator breaker trips
    const shouldTripBreaker =
      !this.trippedBreakerFloors.has(this.currentFloor) &&
      (this.trippedBreakerFloors.size === 0 || Math.random() < 0.55);

    if (shouldTripBreaker) {
      this.trippedBreakerFloors.add(this.currentFloor);
      this.audio.playBreakerTrip();
      this.audio.speakTr(`Dikkat! Kat ${this.currentFloor} jeneratör sigortası attı.`, { pitch: 0.9, rate: 1.0 });
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.018);
      this.announce(
        'breaker',
        `KAT ${this.currentFloor} · JENERATÖR SİGORTASI ATTI`,
        `Aşırı gece yükü nedeniyle Kat ${this.currentFloor} koridor ışıkları kesildi! Feneri (F) açıp asansör holü yanındaki sigorta panosunu kaldırabilirsin.`,
        `Kat ${this.currentFloor}`
      );
      return;
    }

    const code = NIGHT_EMERGENCY_CODES[this.nightCodeCursor % NIGHT_EMERGENCY_CODES.length];
    this.nightCodeCursor += 1;
    this.emergencyCodeActive = code.variant;
    this.emergencyCodeTimer = 15;
    this.audio.playEmergencyCodeAlarm(code.variant);
    this.audio.speakTr(code.title, { pitch: 0.94, rate: 1.0 });
    this.announce('night_code', code.title, code.text, `Kat ${this.currentFloor}`);
  }

  private resetFloorBreaker(floor: FloorId): void {
    if (!this.trippedBreakerFloors.has(floor)) return;
    this.trippedBreakerFloors.delete(floor);
    this.audio.playBreakerReset();
    this.say('Sigorta Panosu', `Kat ${floor} jeneratör sigortası kaldırıldı! Koridor aydınlatması geri geldi.`);
    this.emitSnapshot();
  }

  private restoreAllBreakersOnDawn(): void {
    this.trippedBreakerFloors.clear();
    this.emergencyCodeActive = null;
    this.emergencyCodeTimer = 0;
  }

  private say(speaker: string, text: string, isWhisper = false): void {
    this.dialogue = { speaker, text, isWhisper };
    if (this.dialogueTimer) window.clearTimeout(this.dialogueTimer);
    this.dialogueTimer = window.setTimeout(() => {
      this.dialogue = null;
      this.emitSnapshot();
    }, 6200);
    this.emitSnapshot();
  }

  private getBasementSolvedCount(): number {
    const ids = [
      'base_p1',
      'base_p2',
      'base_p3',
      'base_p4',
      'base_p5',
      'hd_puzzle_basement',
      'base_p7',
      'base_p8',
      'base_p9',
      'base_p10',
      'base_p11',
      'base_p12',
      'base_p13',
      'base_p14',
      'base_p15',
    ];
    return ids.filter((id) => this.puzzlesSolved.has(id)).length;
  }

  private getCurrentObjective(): string {
    const keysCount = this.keys.filter((k) => k.found).length;
    if (this.inBasement) {
      const done = this.getBasementSolvedCount();
      const tag = `(${done}/15)`;
      if (!this.puzzlesSolved.has('base_p1')) return `Bodrum ${tag}: Bölme A Kazan Dengelemesini (1/15) çöz`;
      if (!this.puzzlesSolved.has('base_p2')) return `Bodrum ${tag}: Bölme A Halka Mührünü (2/15) kır`;
      if (!this.basementCoreFound) return `Bodrum ${tag}: Bölme B’den Zaman Çekirdeğini al`;
      if (!this.puzzlesSolved.has('base_p3')) return `Bodrum ${tag}: Bölme B 11’li Ok Sürgüsünü (3/15) çöz`;
      if (!this.puzzlesSolved.has('base_p4')) return `Bodrum ${tag}: Bölme B Terazi Mührünü (4/15) kır`;
      if (!this.puzzlesSolved.has('hd_puzzle_basement') || !this.basementHiddenKeyFound) {
        return `Bodrum ${tag}: Bölme C arka duvar gizli ızgarasını (6/15) çöz ve Sığınak Anahtarını al`;
      }
      if (!this.puzzlesSolved.has('base_p5')) return `Bodrum ${tag}: Bölme C Lazer & Prizma Ağı I’i (5/15) çöz`;
      if (!this.puzzlesSolved.has('base_p7')) return `Bodrum ${tag}: Bölme D 4x4 Güç Matrisini (7/15) çöz`;
      if (!this.puzzlesSolved.has('base_p8')) return `Bodrum ${tag}: Bölme D Kriyo Devre Mührünü (8/15) kır`;
      if (!this.puzzlesSolved.has('base_p9')) return `Bodrum ${tag}: Bölme E 7x7 Boru Ağını (9/15) çöz`;
      if (!this.puzzlesSolved.has('base_p10')) return `Bodrum ${tag}: Bölme F 6’lı Çark Kilidini (10/15) çöz`;
      if (!this.puzzlesSolved.has('base_p11')) return `Bodrum ${tag}: Bölme G 4’lü Şifre Halkasını (11/15) çöz`;
      if (!this.puzzlesSolved.has('base_p12')) return `Bodrum ${tag}: Bölme G Lazer Ağı II Mührünü (12/15) kır`;
      if (!this.puzzlesSolved.has('base_p13')) return `Bodrum ${tag}: Bölme H 43 kg İki Kefeli Teraziyi (13/15) dengele`;
      if (!this.puzzlesSolved.has('base_p14')) return `Bodrum ${tag}: Bölme I 5x5 Usta Güç Matrisini (14/15) çöz`;
      if (!this.puzzlesSolved.has('base_p15')) return `Bodrum ${tag}: Bölme J Büyük Sürgü Kilidini (15/15) çöz`;
      if (!this.worldsMerged) {
        const baseCode = this.basementClues.map((c) => c.codePart).join('');
        return `15/15 Tamam! Doğu ucundaki Çıkış Geçidine ${baseCode} gir ve dış dünyaya çık!`;
      }
      return 'Doğu geçidinden dış dünyaya geç!';
    }
    if (this.inInner5139) {
      if (!this.confrontationTriggered) return 'Oda 5139’daki Gizemli Adamın yanına yaklaş';
      return this.hasAntidote
        ? 'Oda 5139’dan Kat 11’e dön ve batıdaki Teras Çıkışına git'
        : 'Koridorun sonundaki yataktan Antidot Protokolünü al';
    }
    if (this.currentFloor === 1) {
      if (this.outsideHospital) return 'Otomatik cam giriş kapısına doğru yürü ve hastaneye gir';
      if (!this.puzzlesSolved.has('triage_lights')) return 'Oda 103’te Triyaj Boru Ağını çöz';
      if (!this.keys[0].found) return 'Oda 104’teki gizli kapıdan Anahtar 1’i al';
      if (!this.unlockedFloors.has(2)) return 'Oda 106’dan Kat 2 Asansör Kartını al';
      return 'Asansörle Kat 2’ye (Radyoloji) çık';
    }
    if (this.currentFloor === 2) {
      if (!this.puzzlesSolved.has('xray_code')) return 'Kuzey odalarındaki röntgen kodunu okuyup Oda 205’e gir';
      if (!this.keys[1].found) return 'Oda 206 gizli kapısından Anahtar 2’yi al';
      if (!this.unlockedFloors.has(3)) return 'Oda 207’den Kat 3 Asansör Kartını al';
      return 'Asansörle Kat 3’e (Yoğun Bakım) çık';
    }
    if (this.currentFloor === 3) {
      if (!this.puzzlesSolved.has('icu_sequence')) return 'Oda 304’te Yoğun Bakım Çark Kilidini çöz';
      if (!this.keys[2].found) return 'Oda 308’deki gizli geçitten Anahtar 3’ü al';
      if (!this.unlockedFloors.has(4)) return 'Oda 308’den Kat 4 Asansör Kartını al';
      return 'Asansörle Kat 4’e (Ameliyathane) çık';
    }
    if (this.currentFloor === 4) {
      if (!this.puzzlesSolved.has('surgery_slide')) return 'Oda 405’te Cerrahi Demir Sürgü Kilidini çöz';
      if (!this.keys[3].found) return 'Oda 406 gizli duvarından Anahtar 4’ü al';
      if (!this.unlockedFloors.has(5)) return 'Oda 407’den Kat 5 Asansör Kartını al';
      return 'Asansörle Kat 5’e (Psikiyatri) çık';
    }
    if (this.currentFloor === 5) {
      if (!this.puzzlesSolved.has('psych_dial')) return 'Oda 501 duvar resmine bakıp Zaman Çark Kadranını çöz';
      if (!this.keys[4].found) return 'Oda 503 gizli kitaplığından Anahtar 5’i al';
      if (!this.unlockedFloors.has(6)) return 'Oda 503’ten Kat 6 Asansör Kartını al';
      return 'Asansörle Kat 6’ya (Biyokimya) çık';
    }
    if (this.currentFloor === 6) {
      if (!this.puzzlesSolved.has('lab_alchemy')) return 'Oda 603’te Kazan Basınç & Sıvı Dengelemeyi tamamla';
      if (!this.keys[5].found) return 'Oda 606 soğuk depo gizli kapısından Anahtar 6’yı al';
      if (!this.unlockedFloors.has(7)) return 'Oda 607’den Kat 7 Asansör Kartını al';
      return 'Asansörle Kat 7’ye (Karantina) çık';
    }
    if (this.currentFloor === 7) {
      if (!this.puzzlesSolved.has('quarantine_grid')) return 'Oda 705’te Karantina Devre Aydınlatmasını çöz';
      if (!this.keys[6].found) return 'Oda 707 dekontaminasyon gizli kapısından Anahtar 7’yi al';
      if (!this.unlockedFloors.has(8)) return 'Oda 708’den Kat 8 Asansör Kartını al';
      return 'Asansörle Kat 8’e (Nöroloji) çık';
    }
    if (this.currentFloor === 8) {
      if (!this.puzzlesSolved.has('neuro_sequence')) return 'Oda 804’te 9’lu Pirinç Ok Sürgüsünü çöz';
      if (!this.keys[7].found) return 'Oda 802 gizli duvarından Anahtar 8’i al';
      if (!this.unlockedFloors.has(9)) return 'Oda 807’den Kat 9 Asansör Kartını al';
      return 'Asansörle Kat 9’a (Başhekimlik) çık';
    }
    if (this.currentFloor === 9) {
      if (!this.puzzlesSolved.has('archive_cipher')) return 'Kuzey duvarındaki 4 altın kodu okuyup Oda 907 Başhekimlik kilidini çöz';
      if (!this.keys[8].found) return 'Oda 901 portresi arkasından Anahtar 9’u al';
      if (!this.unlockedFloors.has(10)) return 'Oda 906’dan Kat 10 · 5139 Biyo-Laboratuvar Kartını al';
      return 'Asansörle Kat 10 (5139 Biyo-Laboratuvarı)’na çık';
    }
    if (this.currentFloor === 10) {
      if (this.labSamples.size < 3) {
        return `Kat 10 Lab: Oda 1001, 1002 ve 1005’ten 3 numune topla (${this.labSamples.size}/3)`;
      }
      if (!this.puzzlesSolved.has('lab_5139_synthesis')) {
        return 'Oda 1003’teki 5139 Sentez Konsolu bulmacasını çöz';
      }
      if (!this.keys[9].found) {
        return 'Oda 1004 Biyo-Güvenlik Kasasından 10. Anahtarı al';
      }
      if (!this.unlockedFloors.has(11)) {
        return 'Oda 1003 tezgâhından Kat 11 (Oda 5139) Kartını al';
      }
      return 'Asansörle son kata (Kat 11 · Oda 5139 & 5132) çık!';
    }
    // Floor 11 (4 rooms: 1101, 1102, 5139, 5132)
    const seals = ['seal_1101', 'seal_1102'].filter((id) =>
      this.puzzlesSolved.has(id)
    ).length;
    if (seals < 2) return `Oda 1101 (Boru) ve Oda 1102 (Çark) mühürlerini çöz (${seals}/2) · Karşıda Oda 5132’yi de keşfet!`;
    if (!this.puzzlesSolved.has('door_5139')) return '6 Şifre Kâğıdındaki kodla Oda 5139’u aç (veya Oda 5132’yi çöz)';
    if (!this.hasEcho5132) return 'Oda 5132’yi açıp 01:53 Zaman Yankısı Kristalini al (veya 11. Anahtara geç)';
    if (!this.keys[10].found) return 'Oda 1102 arka duvarındaki gizli panelden 11. Anahtarı al';
    if (keysCount < 11) return `Eksik anahtarları topla (${keysCount}/11) — Asansörle alt katlara in`;
    return 'Batı ucundaki Son Teras Tahliye Kapısını aç!';
  }

  // --- Input Handlers ---

  private bindEvents(): void {
    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    window.addEventListener('beforeunload', this.onBeforeUnloadBound);
    window.addEventListener('pagehide', this.onBeforeUnloadBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('click', () => {
      if (this.started && !this.isOverlayOpen() && !this.touchDevice) {
        this.requestPointerLock();
      }
    });

    canvas.addEventListener('pointerdown', (e) => {
      if (!this.started || this.isOverlayOpen() || this.pointerLocked) return;
      if (this.lookDragId === null) {
        this.lookDragId = e.pointerId;
        this.lookLastX = e.clientX;
        this.lookLastY = e.clientY;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (this.lookDragId === e.pointerId && !this.pointerLocked) {
        const dx = e.clientX - this.lookLastX;
        const dy = e.clientY - this.lookLastY;
        const sensX = this.touchDevice ? 0.0068 : 0.0055;
        const sensY = this.touchDevice ? 0.0052 : 0.0045;
        this.player.yaw -= dx * sensX;
        this.player.pitch = Math.max(-1.15, Math.min(1.15, this.player.pitch - dy * sensY));
        this.lookLastX = e.clientX;
        this.lookLastY = e.clientY;
      }
    });

    const endDrag = (e: PointerEvent) => {
      if (this.lookDragId === e.pointerId) {
        this.lookDragId = null;
      }
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.touchDevice = this.detectTouchDevice();
    this.updateResponsiveCamera(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(w, h);
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.pointerLocked || !this.started || this.isOverlayOpen()) return;
    this.player.yaw -= e.movementX * 0.0022;
    this.player.pitch = Math.max(-1.15, Math.min(1.15, this.player.pitch - e.movementY * 0.0022));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    this.keyMap[e.code] = true;
    if (!this.started) return;

    if (e.code === 'Tab' || e.code === 'KeyJ' || e.code === 'KeyC') {
      e.preventDefault();
      this.toggleJournal();
      return;
    }

    if (e.code === 'Escape') {
      if (this.menuOpen) this.toggleMenu(false);
      else if (this.activePaper) this.closePaper();
      else if (this.elevatorOpen) this.closeElevator();
      else if (this.journalOpen) this.toggleJournal();
      else if (this.activePuzzle) this.closePuzzle();
      else this.toggleMenu(true);
      return;
    }

    if (this.isOverlayOpen()) return;

    if (e.code === 'KeyF' || e.code === 'KeyL') {
      this.toggleFlashlight();
    } else if (e.code === 'KeyE') {
      e.preventDefault();
      this.triggerInteract();
    } else if (e.code === 'Space') {
      e.preventDefault();
      this.triggerJump();
    } else if (e.code === 'KeyQ') {
      e.preventDefault();
      this.triggerScan();
    } else if (e.code === 'KeyV') {
      e.preventDefault();
      this.toggleCameraMode();
    } else if (e.code === 'KeyZ') {
      e.preventDefault();
      this.advanceTimeHours(1);
    } else if (e.code === 'KeyM') {
      e.preventDefault();
      this.toggleMute();
    } else if (
      this.elevatorPhase === 'idle' &&
      !this.inBasement &&
      !this.inInner5139 &&
      this.player.x >= 23.95
    ) {
      if (e.code >= 'Digit1' && e.code <= 'Digit9') {
        const f = Number(e.code.replace('Digit', '')) as FloorId;
        this.selectElevatorFloor(f);
      } else if (e.code === 'Digit0') {
        this.selectElevatorFloor(10);
      } else if (e.code === 'Minus' || e.code === 'Equal') {
        this.selectElevatorFloor(11);
      } else if (e.code === 'KeyB') {
        this.selectBasementElevator();
      }
    }
  }

  // --- Game Loop ---

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      if (!this.started || this.sceneLoading || this.inKullerden) {
        this.clock.getDelta();
        if (this.isSoftwareGl) {
          this.rafId = window.setTimeout(tick, 120);
        } else {
          this.rafId = requestAnimationFrame(tick);
        }
        return;
      }
      const dt = Math.min(0.05, this.clock.getDelta());
      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.rafId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.rafId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.rafId = window.setTimeout(cb, 80);
        }
      };
      this.rafId = window.setTimeout(poll, 5);
    } catch {
      this.rafId = window.setTimeout(cb, 80);
    }
  }

  private updateDayNightAtmosphere(dt: number): void {
    if (this.inInner5139 || this.inBasement) {
      this.skyGroup.visible = false;
      this.sunLight.intensity = 0;
      this.scene.environmentIntensity = this.inBasement ? 0.16 : 0.25;
      return;
    }

    this.skyGroup.visible = true;
    this.skyGroup.position.set(this.player.x, 0, this.player.z);

    // Drift clouds gently
    for (let i = 0; i < this.cloudGroups.length; i++) {
      this.cloudGroups[i].position.x += dt * (0.25 + (i % 2) * 0.15);
      if (this.cloudGroups[i].position.x > 65) this.cloudGroups[i].position.x = -65;
    }

    // Normalized day time 0..1 (0 = 00:00, 0.5 = 12:00)
    const dayFrac = (this.hospitalMinutes % 1440) / 1440;
    const sunAngle = (dayFrac - 0.25) * Math.PI * 2; // 06:00 sunrise = 0, 12:00 noon = PI/2, 18:00 sunset = PI
    const sunElev = Math.sin(sunAngle); // -1 (midnight) .. +1 (noon)
    const sunHoriz = Math.cos(sunAngle);

    // Position Sun & Moon relative to player
    const orbitDist = 92;
    this.sunMesh.position.set(sunHoriz * orbitDist, sunElev * orbitDist, -28);
    this.moonMesh.position.set(-sunHoriz * orbitDist, -sunElev * orbitDist, 28);
    this.sunMesh.visible = sunElev > -0.15;
    this.moonMesh.visible = sunElev < 0.15;

    // Directional Sun/Moon light
    if (sunElev > 0) {
      this.sunLight.position.set(
        this.player.x + sunHoriz * 35,
        Math.max(4, sunElev * 45),
        this.player.z - 16
      );
      this.sunLight.target.position.set(this.player.x, 0, this.player.z);
    } else {
      this.sunLight.position.set(
        this.player.x - sunHoriz * 28,
        Math.max(6, -sunElev * 35),
        this.player.z + 16
      );
      this.sunLight.target.position.set(this.player.x, 0, this.player.z);
    }

    // Smooth daylight factor (0 = deep night, 0.35 = dawn/sunset, 1 = bright noon)
    const dayLight = THREE.MathUtils.clamp((sunElev + 0.12) / 0.55, 0, 1);
    const sunsetFactor = Math.exp(-Math.pow((sunElev - 0.06) / 0.16, 2));

    // Sky & horizon colors (zero per-frame allocations)
    _skyColor.lerpColors(_nightSkyColor, _daySkyColor, dayLight);
    _skyColor.lerp(_sunsetSkyColor, sunsetFactor * 0.58);

    this.skyDomeMat.color.copy(_skyColor);
    this.starsMat.opacity = THREE.MathUtils.clamp((1 - dayLight) * 0.85, 0, 0.85);
    this.cloudMat.color
      .setHex(0xffffff)
      .lerp(_sunsetSkyColor, sunsetFactor * 0.45)
      .lerp(_cloudNightColor, (1 - dayLight) * 0.72);

    // Sun light color & intensity
    _sunColor.copy(_sunDayColor).lerp(_sunSunsetColor, sunsetFactor * 0.75);
    if (sunElev <= 0) _sunColor.setHex(0x88a8e6);
    this.sunLight.color.copy(_sunColor);
    this.sunLight.intensity = this.outsideHospital
      ? 0.3 + dayLight * 1.9
      : 0.18 + dayLight * 0.65;

    // Exterior streetlights & facade windows turn on at dusk/night
    const nightWeight = 1 - dayLight;
    for (const nl of this.outdoorNightLights) {
      nl.intensity = 0.15 + nightWeight * 1.65;
    }
    for (const bm of this.outdoorLampBulbMats) {
      bm.color.setHex(nightWeight > 0.35 ? 0xfde68a : 0xdbeafe);
    }
    if (this.facadeWindowMat) {
      this.facadeWindowMat.emissive.setHex(nightWeight > 0.35 ? 0xfbbf24 : 0x7dd3fc);
      this.facadeWindowMat.emissiveIntensity = nightWeight > 0.35 ? 0.45 * nightWeight : 0.18;
    }

    // Room windows glow with live sky color (bright daylight or dark night sky)
    for (const wm of this.roomWindowMats) {
      wm.color.copy(_skyColor);
      wm.emissive.copy(_skyColor);
      wm.emissiveIntensity = 0.25 + dayLight * 0.65;
    }

    // Hemisphere, environment & fog adaptation (Outside vs Inside)
    const meta = FLOOR_META[this.currentFloor];
    const bgColor = this.scene.background as THREE.Color;
    const fog = this.scene.fog as THREE.FogExp2;

    if (this.outsideHospital) {
      this.hemiLight.color.copy(_skyColor);
      this.hemiLight.groundColor.setHex(dayLight > 0.4 ? 0x4b5e4c : 0x12181c);
      this.hemiLight.intensity = 0.32 + dayLight * 0.68;
      this.scene.environmentIntensity = 0.28 + dayLight * 0.42;
      bgColor.copy(_skyColor);
      fog.color.copy(_skyColor);
      fog.density = 0.008 + nightWeight * 0.01;
    } else {
      const breakerTripped = this.trippedBreakerFloors.has(this.currentFloor);
      const floorDim = Math.max(0.68, 1 - (this.currentFloor - 1) * 0.06);
      _tmpColor.setHex(meta.ambientHex).lerp(_indoorAmbTarget, dayLight * 0.68);
      this.hemiLight.color.copy(_tmpColor);
      this.hemiLight.groundColor.setHex(dayLight > 0.4 ? 0x475554 : 0x161c1d);
      this.hemiLight.intensity = (0.28 + dayLight * 0.55) * floorDim * (breakerTripped ? 0.38 : 1);
      this.scene.environmentIntensity = breakerTripped ? 0.12 : 0.26 + dayLight * 0.34;
      _tmpColor.setHex(meta.fogHex).lerp(_indoorFogTarget, dayLight * 0.55);
      bgColor.copy(_tmpColor);
      fog.color.copy(_tmpColor);
      fog.density = 0.014 + nightWeight * 0.022 + (this.currentFloor - 1) * 0.002 + (breakerTripped ? 0.016 : 0);
    }
  }

  private update(dt: number): void {
    const activeFloor: FloorId | 99 | 100 = this.inBasement
      ? 100
      : this.inInner5139
      ? 99
      : this.currentFloor;

    if (this.started && this.cutscenePhase !== 'none') {
      this.elapsedSeconds += dt;
      this.cutsceneTimer += dt;
      this.audio.updatePlayerAudio(this.elapsedSeconds, false, false, true);

      if (this.cutscenePhase === 'knockout') {
        const p = Math.min(1, this.cutsceneTimer / 2.2);
        this.cameraRoll = p * 0.68;
        this.player.pitch = THREE.MathUtils.lerp(this.player.pitch, -0.58, dt * 4);
        this.blackoutOpacity = Math.min(1, p * 1.15);
        if (this.cutsceneTimer >= 2.2) {
          this.cutscenePhase = 'time_warp';
          this.cutsceneTimer = 0;
          this.audio.playTimeWarp();
          this.enterBasement(true);
        }
      } else if (this.cutscenePhase === 'time_warp') {
        this.blackoutOpacity = 1;
        const p = Math.min(1, this.cutsceneTimer / 4.0);
        this.cutsceneYears = Math.min(3_000_000_000, Math.floor(Math.pow(p, 2.2) * 3_000_000_000));
        if (this.cutsceneTimer >= 4.0) {
          this.cutsceneYears = 3_000_000_000;
          this.cutscenePhase = 'waking';
          this.cutsceneTimer = 0;
          this.audio.playGasp();
          this.audio.speakTr('Üç milyar yıl sonra... Bir bodrumda uyandın.', { pitch: 0.94, rate: 0.95 });
        }
      } else if (this.cutscenePhase === 'waking') {
        const p = Math.min(1, this.cutsceneTimer / 1.8);
        this.cameraRoll = (1 - p) * 0.42;
        this.player.pitch = THREE.MathUtils.lerp(-0.45, 0, p);
        this.blackoutOpacity = Math.max(0, 1 - p);
        if (this.cutsceneTimer >= 1.8) {
          this.cutscenePhase = 'none';
          this.cameraRoll = 0;
          this.blackoutOpacity = 0;
          this.requestPointerLock();
          this.say(
            '3 Milyar Yıl Sonra · Bodrum',
            'Komadan 3 milyar yıl sonra yeraltı bodrumunda uyandın! Bölme A–C şifrelerini, Zaman Çekirdeğini ve gizli Sığınak Anahtarını bul!',
            true
          );
        }
      }

      this.camera.position.set(this.player.x, 1.62, this.player.z);
      this.camera.rotation.set(this.player.pitch, this.player.yaw, this.cameraRoll, 'YXZ');
      if (this.elapsedSeconds - this.lastSnapshotTime > 0.06) {
        this.lastSnapshotTime = this.elapsedSeconds;
        this.emitSnapshot();
      }
      return;
    }

    if (this.started && !this.isOverlayOpen()) {
      this.elapsedSeconds += dt;
      // Advance hospital clock (1.8 game minutes per real second = 1 hour every ~33s)
      this.hospitalMinutes = (this.hospitalMinutes + dt * 1.8) % (24 * 60);
      const currentHour = Math.floor(this.hospitalMinutes / 60) % 24;
      this.updateDayNightAtmosphere(dt);

      let movingAndSprinting = false;
      // Player movement
      if (!this.isHiding) {
        const sprinting = Boolean(this.keyMap['ShiftLeft'] || this.keyMap['ShiftRight']);
        const speedMul = this.playerProfile.trait === 'hizli' ? 1.14 : 1.0;
        const speed = (sprinting ? 5.8 : 3.9) * speedMul * dt;
        let mx = 0;
        let mz = 0;
        if (this.keyMap['KeyW'] || this.keyMap['ArrowUp']) mz -= 1;
        if (this.keyMap['KeyS'] || this.keyMap['ArrowDown']) mz += 1;
        if (this.keyMap['KeyA']) mx -= 1;
        if (this.keyMap['KeyD']) mx += 1;
        mx += this.joyX;
        mz += this.joyZ;

        const len = Math.hypot(mx, mz);
        if (len > 1) {
          mx /= len;
          mz /= len;
        }
        movingAndSprinting = len > 0.1 && sprinting;

        if (this.keyMap['ArrowLeft']) this.player.yaw += 1.9 * dt;
        if (this.keyMap['ArrowRight']) this.player.yaw -= 1.9 * dt;

        const dx = (mx * Math.cos(this.player.yaw) + mz * Math.sin(this.player.yaw)) * speed;
        const dz = (-mx * Math.sin(this.player.yaw) + mz * Math.cos(this.player.yaw)) * speed;
        this.player.x += dx;
        this.player.z += dz;

        if (len > 0.1 && this.playerY <= 0.02) {
          this.bobPhase += dt * (sprinting ? 11.5 : 8.2);
          if (this.bobPhase > this.nextStepBob) {
            this.nextStepBob = this.bobPhase + Math.PI;
            this.audio.playFootstep(sprinting, this.outsideHospital);
          }
        }

        // Vertical jump & gravity physics
        if (this.playerY > 0 || this.playerVelY > 0) {
          this.playerVelY -= 14.5 * dt;
          this.playerY += this.playerVelY * dt;
          if (this.playerY <= 0) {
            this.playerY = 0;
            this.playerVelY = 0;
            this.audio.playFootstep(false, this.outsideHospital);
          }
        }

        // Collision resolution
        const r = 0.36;
        for (const col of this.colliders) {
          if (!col.active || col.floor !== activeFloor) continue;
          const cx = Math.max(col.minX, Math.min(this.player.x, col.maxX));
          const cz = Math.max(col.minZ, Math.min(this.player.z, col.maxZ));
          const ddx = this.player.x - cx;
          const ddz = this.player.z - cz;
          const d2 = ddx * ddx + ddz * ddz;
          if (d2 < r * r) {
            if (d2 > 1e-6) {
              const d = Math.sqrt(d2);
              this.player.x = cx + (ddx / d) * r;
              this.player.z = cz + (ddz / d) * r;
            } else {
              this.player.x += r;
            }
          }
        }
      }

      // Automatic Sliding Glass Entrance Doors (Floor 1 West Entrance)
      if (this.currentFloor === 1 && !this.inInner5139 && !this.inBasement) {
        this.outsideHospital = this.player.x < -24.2;
        const distEntrance = Math.hypot(this.player.x - (-24.2), this.player.z);
        const shouldOpen = distEntrance < 4.4;
        if (shouldOpen && !this.entranceDoorsOpen) {
          this.entranceDoorsOpen = true;
          this.audio.playAutoSlidingDoor();
        } else if (!shouldOpen && distEntrance > 5.4 && this.entranceDoorsOpen) {
          this.entranceDoorsOpen = false;
        }
        this.entranceOpenAmount = THREE.MathUtils.damp(
          this.entranceOpenAmount,
          this.entranceDoorsOpen ? 1 : 0,
          5.5,
          dt
        );
        this.entranceDoorL.position.z = -0.99 - this.entranceOpenAmount * 1.95;
        this.entranceDoorR.position.z = 0.99 + this.entranceOpenAmount * 1.95;
        this.entranceDoorCollider.active = this.entranceOpenAmount < 0.45;
        this.entranceSensorMat.color.setHex(this.entranceDoorsOpen ? 0x4ade80 : 0xf59e0b);

        if (!this.hasEnteredHospital && this.player.x > -23.3) {
          this.hasEnteredHospital = true;
          this.saveGame(true);
          this.say(
            'Şifa Hastanesi',
            'Otomatik kapıdan içeri girdin! 11 katlı hastaneden kaçmak için gizli kapıları bulup 11 anahtarı toplamalısın.'
          );
          const { isDaytime: nowDay } = getDayPhaseInfo(currentHour);
          if (nowDay) {
            this.nextDayPaTime = this.elapsedSeconds + 2.5;
          }
        }
      } else {
        this.outsideHospital = false;
      }

      // Staff Duty Room Doors (Open during staff out-hours, close when inside — never lock player inside)
      for (const sr of this.staffRooms) {
        if (sr.floor !== activeFloor) continue;
        const isOut = isHourInWindow(currentHour, sr.outStartHour, sr.outEndHour);
        const oz = FLOOR_Z[sr.floor];
        const playerInsideThisRoom =
          Math.abs(this.player.x - sr.cx) < 5.8 &&
          sr.s * (this.player.z - oz) > 2.0 &&
          sr.s * (this.player.z - oz) < 10.2;
        const doorOpen = isOut || playerInsideThisRoom;
        sr.doorCollider.active = !doorOpen;
        sr.doorMesh.position.x = THREE.MathUtils.damp(
          sr.doorMesh.position.x,
          doorOpen ? sr.openX : sr.closedX,
          5.2,
          dt
        );
        sr.statusLightMat.color.setHex(isOut ? 0x4ade80 : 0xf59e0b);
      }

      // Two-Door Walkable Hospital Elevator & Realistic Ride Simulation
      if (!this.inBasement && !this.inInner5139) {
        const rig = this.elevators[this.currentFloor];
        if (rig) {
          this.elevatorOpenAmount = THREE.MathUtils.damp(
            this.elevatorOpenAmount,
            this.elevatorDoorsTargetOpen ? 1 : 0,
            5.8,
            dt
          );
          rig.doorL.position.z = rig.oz - 0.61 - this.elevatorOpenAmount * 1.18;
          rig.doorR.position.z = rig.oz + 0.61 + this.elevatorOpenAmount * 1.18;
          rig.doorCollider.active =
            this.elevatorPhase === 'closing' ||
            this.elevatorPhase === 'moving' ||
            this.elevatorOpenAmount < 0.68;
          if (
            (this.elevatorPhase === 'closing' || this.elevatorPhase === 'moving') &&
            this.player.x < 24.55
          ) {
            this.player.x = 24.55;
          }

          if (this.elevatorPhase === 'closing') {
            this.elevatorRideTimer += dt;
            rig.callLedMat.color.setHex(0xf59e0b);
            if (this.elevatorOpenAmount < 0.06 || this.elevatorRideTimer >= 0.65) {
              this.elevatorOpenAmount = 0;
              rig.doorL.position.z = rig.oz - 0.61;
              rig.doorR.position.z = rig.oz + 0.61;
              rig.doorCollider.active = true;
              rig.shaftBackdrop.visible = true;
              this.elevatorPhase = 'moving';
              this.elevatorRideTimer = 0;
              this.elevatorShaftScroll = 0;
              this.audio.playElevatorRide(this.elevatorRideDuration);
              this.emitSnapshot();
            }
          } else if (this.elevatorPhase === 'moving') {
            this.elevatorRideTimer += dt;
            const p = Math.min(1, this.elevatorRideTimer / this.elevatorRideDuration);
            // Smooth ease-in-out S-curve for travel
            const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

            const destNumeric = this.elevatorDestFloor === 'B' ? 0 : this.elevatorDestFloor;
            const goingUp = destNumeric > this.elevatorStartFloor;
            const dirSign = goingUp ? 1 : -1;

            // Realistic elevator G-surge at start/stop + subtle cabin mechanical hum vibration
            const startSurge =
              this.elevatorRideTimer < 0.42
                ? Math.sin((this.elevatorRideTimer / 0.42) * Math.PI) * -0.022 * dirSign
                : 0;
            const remaining = this.elevatorRideDuration - this.elevatorRideTimer;
            const stopSurge =
              remaining < 0.42
                ? Math.sin((Math.max(0, remaining) / 0.42) * Math.PI) * 0.026 * dirSign
                : 0;
            const rumble =
              (Math.sin(this.elapsedSeconds * 68) * 0.0024 +
                Math.sin(this.elapsedSeconds * 29) * 0.0018) *
              Math.sin(p * Math.PI);
            this.elevatorVerticalOffset = startSurge + stopSurge + rumble;

            // Scroll shaft structural bars behind door vision slits
            const speedCurve = Math.sin(p * Math.PI);
            this.elevatorShaftScroll += dt * (2.2 + 5.8 * speedCurve) * (goingUp ? -1 : 1);
            rig.shaftBarsGroup.position.y = ((this.elevatorShaftScroll % 0.9) + 0.9) % 0.9;

            // Live floor counter ticking one floor at a time
            const rawNum = Math.round(
              THREE.MathUtils.lerp(this.elevatorStartFloor, destNumeric, ease)
            );
            const nextDisplay: FloorId | 'B' =
              rawNum <= 0 ? 'B' : (Math.max(1, Math.min(11, rawNum)) as FloorId);
            if (nextDisplay !== this.elevatorDisplayFloor) {
              this.elevatorDisplayFloor = nextDisplay;
              this.audio.playElevatorFloorTick(goingUp);
              this.emitSnapshot();
            }

            const dirState = goingUp ? 'up' : 'down';
            this.updateElevatorDisplayCanvas(rig, String(this.elevatorDisplayFloor), dirState);
            rig.callLedMat.color.setHex(
              Math.sin(this.elapsedSeconds * 12) > 0 ? 0xfbbf24 : 0x78350f
            );

            // Switch world seamlessly behind closed doors just before arrival
            if (p >= 0.85 && !this.elevatorSwitchedMidRide && this.elevatorDestFloor !== 'B') {
              this.elevatorSwitchedMidRide = true;
              this.switchFloorInsideElevator(this.elevatorDestFloor);
            }

            // Arrival & doors opening
            if (p >= 1) {
              this.elevatorVerticalOffset = 0;
              rig.shaftBackdrop.visible = false;
              this.audio.playElevatorDing();

              if (this.elevatorDestFloor === 'B') {
                this.elevatorPhase = 'idle';
                this.elevatorDoorsTargetOpen = false;
                this.blackoutOpacity = 0.85;
                this.enterBasement(false);
                this.saveGame(true);
                setTimeout(() => {
                  if (!this.disposed) {
                    this.blackoutOpacity = 0;
                    this.emitSnapshot();
                  }
                }, 400);
              } else {
                const arrivedFloor = this.elevatorDestFloor;
                this.elevatorDisplayFloor = arrivedFloor;
                this.elevatorPhase = 'arrived_opening';
                this.elevatorRideTimer = 0;
                this.elevatorDoorsTargetOpen = true;
                this.audio.playAutoSlidingDoor();
                const destRig = this.elevators[arrivedFloor];
                if (destRig) {
                  destRig.shaftBackdrop.visible = false;
                  this.updateElevatorDisplayCanvas(destRig, String(arrivedFloor), 'idle');
                }
                const meta = FLOOR_META[arrivedFloor];
                this.say(
                  meta.name,
                  `${meta.subtitle} — Kapılar açılıyor, çıkış yapabilirsin.`
                );
                this.saveGame(true);
                this.emitSnapshot();
              }
            }
          } else if (this.elevatorPhase === 'arrived_opening') {
            this.elevatorRideTimer += dt;
            // Gentle arrival suspension settle
            this.elevatorVerticalOffset =
              this.elevatorRideTimer < 0.35
                ? Math.sin((this.elevatorRideTimer / 0.35) * Math.PI) * -0.014
                : 0;
            rig.callLedMat.color.setHex(0x4ade80);
            if (this.elevatorOpenAmount > 0.92 || this.elevatorRideTimer > 0.75) {
              this.elevatorVerticalOffset = 0;
              this.elevatorPhase = 'idle';
              this.emitSnapshot();
            }
          } else {
            this.elevatorVerticalOffset = 0;
            rig.shaftBackdrop.visible = false;
            rig.callLedMat.color.setHex(this.elevatorDoorsTargetOpen ? 0x4ade80 : 0xfbbf24);
            this.updateElevatorDisplayCanvas(rig, String(this.currentFloor), 'idle');
            // Auto-close elevator doors after player walks away down the corridor
            if (this.elevatorDoorsTargetOpen && !this.elevatorOpen && this.player.x < 20.6) {
              this.elevatorDoorsTargetOpen = false;
              this.audio.playAutoSlidingDoor();
              this.emitSnapshot();
            }
          }
        }
      } else {
        this.elevatorVerticalOffset = 0;
      }

      // Flashlight battery & eerie flicker + toggle visibility to skip shadow/light shaders when off
      if (this.flashlightOn && !this.isHiding) {
        const drainRate = this.playerProfile.trait === 'enerjik' ? 0.14 : 0.25;
        this.flashlightBattery = Math.max(12, this.flashlightBattery - dt * drainRate);
        const flicker = this.stalkerDanger > 0.55 && Math.sin(this.elapsedSeconds * 34) > 0.6 ? 0.35 : 1;
        this.flashlight.visible = true;
        this.flashlight.intensity = 4.6 * flicker;
      } else {
        const chargeRate = this.playerProfile.trait === 'enerjik' ? 3.8 : 2.5;
        this.flashlightBattery = Math.min(100, this.flashlightBattery + dt * chargeRate);
        this.flashlight.intensity = 0;
        this.flashlight.visible = false;
      }

      // Dynamically optimize active floor lights & shadow casters as player walks
      this.optimizeActiveFloorScene(false);

      // Update Hidden & Locked Door sliding animations
      for (const hd of this.hiddenDoors) {
        if (hd.floor !== activeFloor) continue;
        const target = hd.opened ? hd.openPos : hd.closedPos;
        hd.mesh.position.x = THREE.MathUtils.damp(hd.mesh.position.x, target.x, 4.5, dt);
      }
      for (const ld of this.lockedDoors) {
        if (ld.floor !== activeFloor) continue;
        const targetX = ld.opened ? ld.openX : ld.closedX;
        ld.mesh.position.x = THREE.MathUtils.damp(ld.mesh.position.x, targetX, 5.2, dt);
      }

      // Update Ceiling Lights, Day-Night Dynamic Events, Emergency Beacons & Breaker Boxes
      const curHour = Math.floor(this.hospitalMinutes / 60) % 24;
      const { isDaytime } = getDayPhaseInfo(curHour);

      if (!this.inInner5139 && !this.inBasement) {
        if (isDaytime !== this.wasDaytimeState) {
          this.wasDaytimeState = isDaytime;
          if (isDaytime) {
            this.restoreAllBreakersOnDawn();
            this.audio.playPaChime();
            this.announce(
              'day_pa',
              'Sabah Vardiya Anonsu',
              'Günaydın. Şifa Hastanesi gündüz poliklinik düzenine geçmiştir; tüm katların ana güç hatları devrede.',
              FLOOR_META[this.currentFloor].name
            );
            this.nextDayPaTime = this.elapsedSeconds + 26;
          } else {
            this.nextNightEventTime = this.elapsedSeconds + 3.5;
          }
        }

        if (isDaytime) {
          if (this.elapsedSeconds >= this.nextDayPaTime) {
            this.nextDayPaTime = this.elapsedSeconds + 26 + Math.random() * 10;
            this.triggerDayPaAnnouncement();
          }
        } else {
          if (this.elapsedSeconds >= this.nextNightEventTime) {
            this.nextNightEventTime = this.elapsedSeconds + 22 + Math.random() * 10;
            this.triggerNightDynamicEvent();
          }
        }
      }

      if (this.emergencyCodeTimer > 0) {
        this.emergencyCodeTimer -= dt;
        if (this.emergencyCodeTimer <= 0) {
          this.emergencyCodeActive = null;
        }
      }

      const floorBreakerTripped =
        !this.inBasement && !this.inInner5139 && this.trippedBreakerFloors.has(this.currentFloor);
      for (const fl of this.flickerLights) {
        if (fl.floor !== activeFloor) continue;
        if (this.inBasement) {
          const wave = Math.sin(this.elapsedSeconds * 5.5 + fl.seed) * Math.sin(this.elapsedSeconds * 16 + fl.seed * 2);
          const dim = wave > 0.72;
          fl.light.intensity = dim ? 0.2 : fl.baseIntensity * 0.85;
          (fl.bulb.material as THREE.MeshBasicMaterial).color.setHex(dim ? 0x1e293b : fl.colorHex);
        } else if (floorBreakerTripped) {
          fl.light.intensity = 0;
          (fl.bulb.material as THREE.MeshBasicMaterial).color.setHex(0x111827);
        } else if (isDaytime) {
          fl.light.intensity = fl.baseIntensity * 1.15;
          (fl.bulb.material as THREE.MeshBasicMaterial).color.setHex(0xf8fafc);
        } else {
          const wave = Math.sin(this.elapsedSeconds * 7.5 + fl.seed) * Math.sin(this.elapsedSeconds * 19 + fl.seed * 2);
          const dim = fl.floor >= 3 && wave > 0.78;
          fl.light.intensity = dim ? 0.18 : fl.baseIntensity * 0.72;
          (fl.bulb.material as THREE.MeshBasicMaterial).color.setHex(dim ? 0x334155 : fl.colorHex);
        }
        fl.light.visible = fl.light.intensity > 0.01 && Math.abs(fl.light.position.x - this.player.x) < 22;
      }

      const beaconColor =
        this.emergencyCodeActive === 'blue'
          ? 0x38bdf8
          : this.emergencyCodeActive === 'crimson'
          ? 0xef4444
          : this.emergencyCodeActive === 'amber' || floorBreakerTripped
          ? 0xf59e0b
          : 0;
      for (const eb of this.emergencyBeacons) {
        if (eb.floor !== activeFloor) continue;
        if (beaconColor !== 0) {
          const pulse = 0.5 + 0.5 * Math.sin(this.elapsedSeconds * (this.emergencyCodeActive ? 10 : 4.2) + eb.phase);
          if (eb.light) {
            eb.light.color.setHex(beaconColor);
            eb.light.intensity = pulse * (this.emergencyCodeActive ? 1.8 : 1.0);
            eb.light.visible = eb.light.intensity > 0.01 && Math.abs(eb.light.position.x - this.player.x) < 24;
          }
          eb.domeMat.color.setHex(pulse > 0.35 ? beaconColor : 0x262626);
        } else {
          if (eb.light) {
            eb.light.intensity = 0;
            eb.light.visible = false;
          }
          eb.domeMat.color.setHex(0x1e293b);
        }
      }

      for (const bb of this.breakerBoxes) {
        if (bb.floor !== activeFloor) continue;
        const tripped = this.trippedBreakerFloors.has(bb.floor);
        if (tripped) {
          const blink = Math.sin(this.elapsedSeconds * 8) > 0;
          bb.ledMat.color.setHex(blink ? 0xef4444 : 0x7f1d1d);
          bb.lever.rotation.x = THREE.MathUtils.damp(bb.lever.rotation.x, 0.55, 8, dt);
        } else {
          bb.ledMat.color.setHex(0x22c55e);
          bb.lever.rotation.x = THREE.MathUtils.damp(bb.lever.rotation.x, -0.35, 8, dt);
        }
      }

      // Rotating collectibles, lobby gears & 112 Ambulance siren beacon
      for (const rm of this.rotatingMeshes) {
        if (rm.floor !== activeFloor) continue;
        rm.mesh.rotation.y += dt * rm.speed;
        if (rm.bob) {
          rm.mesh.position.y = rm.baseY + Math.sin(this.elapsedSeconds * 2.4) * 0.06;
        }
      }
      if (activeFloor === 1 && this.ambSirenRedMat && this.ambSirenBlueMat && this.ambSirenLight && this.outsideHospital) {
        const flashPhase = Math.sin(this.elapsedSeconds * 7.5) > 0;
        this.ambSirenRedMat.color.setHex(flashPhase ? 0xef4444 : 0x450a0a);
        this.ambSirenBlueMat.color.setHex(flashPhase ? 0x172554 : 0x60a5fa);
        this.ambSirenLight.color.setHex(flashPhase ? 0xef4444 : 0x3b82f6);
        this.ambSirenLight.intensity = 1.55;
      }

      // Dust drift
      const dust = this.dustPoints[activeFloor];
      if (dust && !this.inInner5139) {
        dust.position.y = Math.sin(this.elapsedSeconds * 0.4) * 0.12;
      }

      // NPCs (Corridor patrol during their leave hours, inside duty room otherwise)
      for (const npc of this.npcs) {
        if (npc.floor !== activeFloor) continue;
        const hasSchedule =
          npc.outStartHour !== undefined &&
          npc.outEndHour !== undefined &&
          npc.roomHomeX !== undefined &&
          npc.roomHomeZ !== undefined;
        const isOutOnRounds = hasSchedule
          ? isHourInWindow(currentHour, npc.outStartHour!, npc.outEndHour!)
          : true;

        if (hasSchedule && !isOutOnRounds) {
          npc.group.position.x = THREE.MathUtils.damp(npc.group.position.x, npc.roomHomeX!, 3, dt);
          npc.group.position.z = THREE.MathUtils.damp(npc.group.position.z, npc.roomHomeZ!, 3, dt);
          npc.group.rotation.y = Math.atan2(
            this.player.x - npc.group.position.x,
            this.player.z - npc.group.position.z
          );
          npc.legs[0].rotation.x = 0;
          npc.legs[1].rotation.x = 0;
          npc.arms[0].rotation.x = 0;
          npc.arms[1].rotation.x = 0;
        } else {
          npc.group.position.z = THREE.MathUtils.damp(npc.group.position.z, npc.corridorZ, 3, dt);
          const dist = Math.hypot(npc.group.position.x - this.player.x, npc.group.position.z - this.player.z);
          if (dist > 3.2) {
            npc.group.position.x += npc.speed * dt;
            if (Math.abs(npc.group.position.x - npc.baseX) > npc.range) {
              npc.speed *= -1;
            }
            npc.group.rotation.y = npc.speed > 0 ? Math.PI / 2 : -Math.PI / 2;
            const swing = Math.sin(this.elapsedSeconds * (npc.injuredLimp ? 3.5 : 5)) * (npc.injuredLimp ? 0.28 : 0.45);
            npc.legs[0].rotation.x = swing;
            npc.legs[1].rotation.x = npc.injuredLimp ? -swing * 0.35 : -swing;
            npc.arms[0].rotation.x = -swing * 0.6;
            npc.arms[1].rotation.x = npc.injuredLimp ? 0.15 : swing * 0.6;
          } else {
            npc.group.rotation.y = Math.atan2(
              this.player.x - npc.group.position.x,
              this.player.z - npc.group.position.z
            );
          }
        }
        npc.tag.lookAt(this.camera.position);
      }

      // Stalker AI on Floors 2..9
      this.updateStalker(dt);

      // 5139 Inner Chamber animations & automatic Secret-Keeper confrontation
      if (this.inInner5139) {
        this.innerClockMin.rotation.z = this.elapsedSeconds * 2.5;
        this.innerClockHour.rotation.z = this.elapsedSeconds * 0.25;
        this.innerShadow.position.set(-this.player.x * 0.8, 0, Math.max(-216, this.player.z - 6.5));
        this.innerShadow.rotation.y = Math.atan2(
          this.player.x - this.innerShadow.position.x,
          this.player.z - this.innerShadow.position.z
        );
        this.stalkerDanger = 0.45 + 0.15 * Math.sin(this.elapsedSeconds * 2);

        if (!this.confrontationTriggered && Math.hypot(this.player.x, this.player.z - (-190)) < 4.2) {
          this.openConfrontation();
        }
      }

      // Audio ambient + player breathing/heartbeat update
      this.audio.setEnvironment(
        this.inBasement
          ? 'basement'
          : this.inInner5139
          ? 'inner'
          : this.outsideHospital
          ? 'outside'
          : 'hospital'
      );
      this.audio.updateAmbient(this.elapsedSeconds, this.stalkerDanger, this.currentFloor);
      const tense =
        this.inInner5139 ||
        this.inBasement ||
        floorBreakerTripped ||
        this.stalkerDanger > 0.35;
      this.audio.updatePlayerAudio(this.elapsedSeconds, movingAndSprinting, this.isHiding, tense);

      // Nearest Interactable check
      this.nearInteractable = null;
      let bestDist = this.playerProfile.trait === 'dikkatli' ? 2.95 : 2.6;
      for (const ix of this.interactables) {
        if (ix.floor !== activeFloor || !ix.isAvailable()) continue;
        const pos = ix.getPos ? ix.getPos() : ix;
        const d = Math.hypot(pos.x - this.player.x, pos.z - this.player.z);
        if (d < (ix.radius ?? 2.4) && d < bestDist) {
          bestDist = d;
          this.nearInteractable = ix;
        }
      }
      this.promptText = this.isHiding
        ? 'E: Dolaptan Çık'
        : this.nearInteractable
        ? this.nearInteractable.getLabel()
        : '';
    }

    // Update hands & camera transform (preserving responsive portrait/landscape hand heights)
    this.handsGroup.visible = !this.isHiding && this.cutscenePhase === 'none';
    const bobOffset = this.playerY > 0.02 ? 0 : Math.sin(this.bobPhase) * 0.02;
    if (this.scanAnimTimer > 0) this.scanAnimTimer = Math.max(0, this.scanAnimTimer - dt);
    const scanLift = this.scanAnimTimer > 0 ? Math.sin((this.scanAnimTimer / 0.55) * Math.PI) * 0.09 : 0;
    this.leftHand.position.y = this.handBaseLeftY + bobOffset * 0.4;
    this.rightHand.position.y = this.handBaseRightY - bobOffset * 0.4 + scanLift;

    const sx = (Math.random() - 0.5) * this.shakeIntensity;
    const sy = (Math.random() - 0.5) * this.shakeIntensity;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 0.12);

    this.camera.position.set(
      this.player.x + sx,
      1.62 + this.playerY + bobOffset + sy + this.elevatorVerticalOffset,
      this.player.z
    );
    this.camera.rotation.set(this.player.pitch, this.player.yaw, this.cameraRoll, 'YXZ');

    // Auto-save progress periodically (every 20s)
    if (this.started && !this.over && this.elapsedSeconds - this.lastAutoSaveElapsed > 20) {
      this.lastAutoSaveElapsed = this.elapsedSeconds;
      this.saveGame(true);
    }

    // Emit UI snapshot at ~12Hz to keep React ultra-fast
    if (this.elapsedSeconds - this.lastSnapshotTime > 0.08) {
      this.lastSnapshotTime = this.elapsedSeconds;
      this.emitSnapshot();
    }
  }

  private updateStalker(dt: number): void {
    if (this.inInner5139 || this.inBasement || this.currentFloor < 2 || this.currentFloor > 9) {
      this.stalkerDanger = 0;
      return;
    }

    const st = this.stalker;
    if (!st?.group) return;
    if (st.alertCooldown > 0) st.alertCooldown -= dt;

    const dx = this.player.x - st.x;
    const dz = this.player.z - st.z;
    const dist = Math.hypot(dx, dz);

    // Calm night-watch detection (never catches player inside elevator cabin)
    const inElevator = this.player.x >= 23.9 || this.elevatorPhase !== 'idle';
    const inSameCorridor = Math.abs(this.player.z - FLOOR_Z[this.currentFloor]) < 2.4;
    const detectLimit =
      this.playerProfile.trait === 'dikkatli'
        ? this.flashlightOn
          ? 7.0
          : 3.3
        : this.flashlightOn
        ? 9.0
        : 4.5;
    const canSee = !this.isHiding && !inElevator && dist < detectLimit && inSameCorridor;

    if (canSee) {
      if (!st.chasing && st.alertCooldown <= 0) {
        st.alertCooldown = 10;
        this.audio.playPuzzleClick(320);
        this.say('Gece Bekçisi', 'Ziyaret saati bitti! İstersen bir odaya geçip dolapta bekle.');
      }
      st.chasing = true;
    } else if (this.isHiding || inElevator || dist > 13) {
      st.chasing = false;
    }

    if (st.chasing) {
      const sp = st.chaseSpeed * dt;
      if (dist > 0.05) {
        st.x = Math.min(22.2, st.x + (dx / dist) * sp);
        st.z += (dz / dist) * sp;
      }
      st.group.rotation.y = Math.atan2(dx, dz);
    } else {
      const oz = FLOOR_Z[this.currentFloor];
      st.z = THREE.MathUtils.damp(st.z, oz, 3, dt);
      st.x += st.dir * st.patrolSpeed * dt;
      if (st.x > 20) st.dir = -1;
      if (st.x < -20) st.dir = 1;
      st.group.rotation.y = st.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }

    st.group.position.set(st.x, 0, st.z);
    const animFreq = st.chasing ? 7.5 : 4.8;
    const swing = Math.sin(this.elapsedSeconds * animFreq) * 0.45;
    st.legs[0].rotation.x = swing;
    st.legs[1].rotation.x = -swing;
    st.arms[0].rotation.x = -swing * 0.5;
    st.arms[1].rotation.x = swing * 0.2;

    this.stalkerDanger = 0;

    // Gentle escort back to elevator hall if intercepted without hiding
    if (!this.isHiding && !inElevator && dist < 1.1) {
      this.audio.playDoorUnlock();
      this.blackoutOpacity = 0.85;
      this.stalker.chasing = false;
      this.stalker.x = -18;
      this.stalker.z = FLOOR_Z[this.currentFloor];
      this.player.x = 21.6;
      this.player.z = FLOOR_Z[this.currentFloor];
      this.player.yaw = Math.PI / 2;
      this.say('Gece Bekçisi', 'Bu saatte koridorda kalamazsın. Seni asansör holüne geri geçirdim.');
      setTimeout(() => {
        if (!this.disposed) {
          this.blackoutOpacity = 0;
          this.emitSnapshot();
        }
      }, 750);
    }
  }

  private emitSnapshot(): void {
    const pdaHints = Array.from(this.pdaFound)
      .sort((a, b) => a - b)
      .map((i) => PDA_CLUES[i].hint);

    const hospitalHour = Math.floor(this.hospitalMinutes / 60) % 24;
    const hospitalMin = Math.floor(this.hospitalMinutes % 60);
    const hospitalTimeStr = `${String(hospitalHour).padStart(2, '0')}:${String(hospitalMin).padStart(2, '0')}`;
    const phaseInfo = getDayPhaseInfo(hospitalHour);

    const staffSchedules = STAFF_ROOM_CONFIGS.map((cfg) => {
      const item = this.staffItems.find((it) => it.id === cfg.id);
      return {
        staffName: cfg.staffName,
        roleLabel: cfg.roleLabel,
        floor: cfg.floor,
        roomNum: cfg.roomNum,
        outStartHour: cfg.outStartHour,
        outEndHour: cfg.outEndHour,
        isCurrentlyOut: isHourInWindow(hospitalHour, cfg.outStartHour, cfg.outEndHour),
        itemFound: Boolean(item?.found),
      };
    });

    const floor10SealsSolved = ['seal_1101', 'seal_1102'].filter((id) =>
      this.puzzlesSolved.has(id)
    ).length;

    const rawSnapshot: GameSnapshot = {
      started: this.started,
      paused: this.isOverlayOpen(),
      over: this.over,
      endingTitle: this.endingTitle,
      endingText: this.endingText,
      endingGood: this.endingGood,
      outsideHospital: this.outsideHospital,
      floor: this.currentFloor,
      floorMeta: FLOOR_META[this.currentFloor],
      hospitalTimeStr,
      hospitalHour,
      dayPhaseLabel: phaseInfo.label,
      isDaytime: phaseInfo.isDaytime,
      flashlightOn: this.flashlightOn,
      flashlightBattery: Math.round(this.flashlightBattery),
      isHiding: this.isHiding,
      stalkerDanger: this.stalkerDanger,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      keys: this.keys.map((k) => ({ ...k })),
      unlockedFloors: Array.from(this.unlockedFloors).sort((a, b) => a - b),
      pdaFound: Array.from(this.pdaFound).sort((a, b) => a - b),
      pdaHints,
      papers5139: this.papers5139.map((p) => ({ ...p })),
      activePaper: this.activePaper ? { ...this.activePaper } : null,
      staffItems: this.staffItems.map((it) => ({ ...it })),
      staffSchedules,
      hiddenDoorsFound: this.hiddenDoors.filter((h) => h.opened).length,
      hiddenDoorsTotal: this.hiddenDoors.length,
      floor10SealsSolved,
      puzzlesSolved: Array.from(this.puzzlesSolved),
      currentObjective: this.getCurrentObjective(),
      promptText: this.promptText,
      dialogue: this.dialogue,
      activeAnnouncement: this.activeAnnouncement,
      trippedBreakerFloors: Array.from(this.trippedBreakerFloors).sort((a, b) => a - b),
      emergencyCodeActive: this.emergencyCodeActive,
      muted: this.audio.isMuted(),
      elevatorOpen: this.elevatorOpen,
      elevatorPhase: this.elevatorPhase,
      elevatorDisplayFloor: this.elevatorDisplayFloor,
      elevatorTargetFloor:
        this.elevatorPhase === 'idle' ? null : this.elevatorDestFloor,
      elevatorDirection:
        this.elevatorPhase === 'moving' || this.elevatorPhase === 'closing'
          ? (this.elevatorDestFloor === 'B' ? -1 : this.elevatorDestFloor) >
            this.elevatorStartFloor
            ? 'up'
            : 'down'
          : 'idle',
      elevatorDoorsOpen: this.elevatorDoorsTargetOpen,
      inElevatorCabin: !this.inBasement && !this.inInner5139 && this.player.x >= 23.95,
      journalOpen: this.journalOpen,
      menuOpen: this.menuOpen,
      activePuzzle: this.activePuzzle,
      touchDevice: this.touchDevice,
      wideCamera: this.wideCamera,
      zoomCamera: this.zoomCamera,
      blackoutOpacity: this.blackoutOpacity,
      confrontationOpen: this.confrontationOpen,
      confrontationStage: this.confrontationStage,
      confrontationReply: this.confrontationReply,
      cutscenePhase: this.cutscenePhase,
      cutsceneYears: this.cutsceneYears,
      inBasement: this.inBasement,
      inKullerden: this.inKullerden,
      worldsMerged: this.worldsMerged,
      basementVisited: this.basementVisited,
      basementClues: this.basementClues.map((c) => ({ ...c })),
      basementCoreFound: this.basementCoreFound,
      basementHiddenKeyFound: this.basementHiddenKeyFound,
      hasEcho5132: this.hasEcho5132,
      code5132Revealed: this.puzzlesSolved.has('puzzle_5132_matrix'),
      code5132Value: this.code5132,
      hasSave: this.saveSummary !== null,
      saveSummary: this.saveSummary,
      lastSavedAt: this.lastSavedAt,
      playerProfile: { ...this.playerProfile },
      sceneLoading: this.sceneLoading,
      loadingProgress: this.loadingProgress,
      loadingMessage: this.loadingMessage,
      elevatorAdPending: this.elevatorAdPending,
      elevatorAdWatchedFloors: Array.from(this.elevatorAdWatchedFloors).sort((a, b) => a - b),
      outerTrailerPending: this.outerTrailerPending,
    };
    this.onUpdate(translateHospitalSnapshot(rawSnapshot));
  }

  public refreshLanguage(): void {
    this.emitSnapshot();
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    clearTimeout(this.rafId);
    if (this.dialogueTimer) clearTimeout(this.dialogueTimer);
    if (this.announcementTimer) clearTimeout(this.announcementTimer);
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    window.removeEventListener('beforeunload', this.onBeforeUnloadBound);
    window.removeEventListener('pagehide', this.onBeforeUnloadBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.audio.dispose();
    this.renderer.dispose();
  }
}
