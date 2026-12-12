import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { showRewarded } from '../ads/adService';
import { PSYCH_DIAL_ANSWER, SYMBOLS } from '../game/floors';
import type { SoundEffectKind } from '../game/audio';
import type { ActivePuzzle } from '../game/types';

interface PuzzleModalProps {
  puzzle: ActivePuzzle;
  onSolve: () => void;
  onClose: () => void;
  onSound: (type: SoundEffectKind, pitch?: number) => void;
}

const LAB_SYNTHESIS_TARGETS = [3, 2, 4, 1] as const;
const LAB_SYNTHESIS_START = [1, 3, 1, 2] as const;
const LAB_TUBES = [
  { name: 'Kan pH', code: 'A1', color: '#22d3ee', barCls: 'bg-cyan-400', link: 'Etkiler: #1 + #2' },
  { name: 'Kriyo Soğutma', code: 'B2', color: '#38bdf8', barCls: 'bg-sky-400', link: 'Etkiler: #2 + #3' },
  { name: 'Serum Dozu', code: 'C3', color: '#34d399', barCls: 'bg-emerald-400', link: 'Etkiler: #3 + #4' },
  { name: 'Santrifüj', code: 'D4', color: '#a78bfa', barCls: 'bg-violet-400', link: 'Yalnızca #4' },
] as const;

type PipeType = 'I' | 'L' | 'T';
interface PipeCell {
  type: PipeType;
  rot: number;
}

const PIPE_BASE_PORTS: Record<PipeType, [boolean, boolean, boolean, boolean]> = {
  I: [false, true, false, true],
  L: [true, true, false, false],
  T: [true, true, true, false],
};

function getPipePorts(cell: PipeCell): [boolean, boolean, boolean, boolean] {
  const base = PIPE_BASE_PORTS[cell.type];
  const r = ((cell.rot % 4) + 4) % 4;
  return [
    base[(0 - r + 4) % 4],
    base[(1 - r + 4) % 4],
    base[(2 - r + 4) % 4],
    base[(3 - r + 4) % 4],
  ];
}

function computePipeFlow(grid: PipeCell[], n: number): { pressurized: boolean[]; solved: boolean } {
  const pressurized = Array(n * n).fill(false);
  const startPorts = getPipePorts(grid[0]);
  if (!startPorts[3]) {
    return { pressurized, solved: false };
  }

  const queue: number[] = [0];
  pressurized[0] = true;
  const dirs: Array<[number, number, number, number]> = [
    [-1, 0, 0, 2],
    [0, 1, 1, 3],
    [1, 0, 2, 0],
    [0, -1, 3, 1],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const r = Math.floor(cur / n);
    const c = cur % n;
    const ports = getPipePorts(grid[cur]);

    for (const [dr, dc, outDir, inDir] of dirs) {
      if (!ports[outDir]) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
      const nIdx = nr * n + nc;
      if (pressurized[nIdx]) continue;
      if (getPipePorts(grid[nIdx])[inDir]) {
        pressurized[nIdx] = true;
        queue.push(nIdx);
      }
    }
  }

  const endIdx = n * n - 1;
  const endPorts = getPipePorts(grid[endIdx]);
  return { pressurized, solved: pressurized[endIdx] && endPorts[1] };
}

function generatePipeBoard(n: number): PipeCell[] {
  const path: Array<[number, number]> = [[0, 0]];
  let r = 0;
  let c = 0;
  while (r < n - 1 || c < n - 1) {
    if (r === n - 1) c++;
    else if (c === n - 1) r++;
    else if (Math.random() < 0.52) c++;
    else r++;
    path.push([r, c]);
  }

  const grid: PipeCell[] = Array.from({ length: n * n }, () => {
    const types: PipeType[] = ['I', 'L', 'T'];
    return {
      type: types[Math.floor(Math.random() * types.length)],
      rot: Math.floor(Math.random() * 4),
    };
  });

  const dirBetween = (a: [number, number], b: [number, number]): number => {
    if (b[0] < a[0]) return 0;
    if (b[1] > a[1]) return 1;
    if (b[0] > a[0]) return 2;
    return 3;
  };

  for (let i = 0; i < path.length; i++) {
    const cur = path[i];
    const inDir = i === 0 ? 3 : dirBetween(cur, path[i - 1]);
    const outDir = i === path.length - 1 ? 1 : dirBetween(cur, path[i + 1]);
    const isStraight = Math.abs(inDir - outDir) === 2;
    const type: PipeType = isStraight ? 'I' : Math.random() < 0.25 ? 'T' : 'L';
    grid[cur[0] * n + cur[1]] = {
      type,
      rot: Math.floor(Math.random() * 4),
    };
  }

  if (computePipeFlow(grid, n).solved) {
    const mid = Math.floor((n * n) / 2);
    grid[mid].rot = (grid[mid].rot + 1) % 4;
    grid[0].rot = (grid[0].rot + 1) % 4;
  }
  return grid;
}

// Optimal BFS Solver for Toads and Frogs (Arrow Swap)
export function solveOptimalArrowMove(
  slots: Array<'R' | 'L' | null>,
  k: number
): number | null {
  const targetKey = [...Array(k).fill('L'), '_', ...Array(k).fill('R')].join('');
  const startKey = slots.map((x) => x ?? '_').join('');
  if (startKey === targetKey) return null;

  const queue: Array<{ state: Array<'R' | 'L' | null>; firstMove: number }> = [
    { state: slots, firstMove: -1 },
  ];
  const visited = new Set<string>();
  visited.add(startKey);

  let iter = 0;
  while (queue.length > 0 && iter < 3000) {
    iter++;
    const { state, firstMove } = queue.shift()!;
    const curKey = state.map((x) => x ?? '_').join('');
    if (curKey === targetKey) {
      return firstMove;
    }
    const emptyIdx = state.indexOf(null);
    if (emptyIdx === -1) continue;

    const candidates: number[] = [];
    if (emptyIdx - 1 >= 0 && state[emptyIdx - 1] === 'R') candidates.push(emptyIdx - 1);
    if (
      emptyIdx - 2 >= 0 &&
      state[emptyIdx - 2] === 'R' &&
      state[emptyIdx - 1] === 'L'
    )
      candidates.push(emptyIdx - 2);
    if (emptyIdx + 1 < state.length && state[emptyIdx + 1] === 'L') candidates.push(emptyIdx + 1);
    if (
      emptyIdx + 2 < state.length &&
      state[emptyIdx + 2] === 'L' &&
      state[emptyIdx + 1] === 'R'
    )
      candidates.push(emptyIdx + 2);

    for (const fromIdx of candidates) {
      const nextState = [...state];
      nextState[emptyIdx] = nextState[fromIdx];
      nextState[fromIdx] = null;
      const key = nextState.map((x) => x ?? '_').join('');
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({
          state: nextState,
          firstMove: firstMove === -1 ? fromIdx : firstMove,
        });
      }
    }
  }
  return null;
}

// Verified Sliding Bolt (Machinarium Rush Hour) boards on 6x6 steel frame
interface BoltBlock {
  r: number;
  c: number;
  len: 2 | 3;
  dir: 'h' | 'v';
  target?: boolean;
}

const SLIDING_BOLT_BOARDS: BoltBlock[][] = [
  // Variant 0 (11 moves)
  [
    { r: 2, c: 0, len: 2, dir: 'h', target: true },
    { r: 0, c: 2, len: 3, dir: 'v' },
    { r: 0, c: 1, len: 2, dir: 'v' },
    { r: 0, c: 3, len: 2, dir: 'h' },
    { r: 5, c: 1, len: 3, dir: 'h' },
    { r: 4, c: 2, len: 3, dir: 'h' },
    { r: 1, c: 4, len: 2, dir: 'v' },
    { r: 3, c: 0, len: 3, dir: 'v' },
    { r: 0, c: 5, len: 2, dir: 'v' },
    { r: 4, c: 5, len: 2, dir: 'v' },
  ],
  // Variant 1 (17 moves)
  [
    { r: 2, c: 0, len: 2, dir: 'h', target: true },
    { r: 4, c: 0, len: 2, dir: 'v' },
    { r: 4, c: 4, len: 2, dir: 'h' },
    { r: 1, c: 3, len: 2, dir: 'h' },
    { r: 0, c: 2, len: 3, dir: 'h' },
    { r: 1, c: 2, len: 2, dir: 'v' },
    { r: 5, c: 3, len: 3, dir: 'h' },
    { r: 0, c: 5, len: 2, dir: 'v' },
    { r: 2, c: 3, len: 2, dir: 'v' },
    { r: 2, c: 5, len: 2, dir: 'v' },
    { r: 4, c: 2, len: 2, dir: 'v' },
  ],
  // Variant 2 (22 moves - Master Machinarium lock)
  [
    { r: 2, c: 0, len: 2, dir: 'h', target: true },
    { r: 1, c: 2, len: 2, dir: 'v' },
    { r: 5, c: 3, len: 2, dir: 'h' },
    { r: 2, c: 3, len: 2, dir: 'v' },
    { r: 0, c: 0, len: 3, dir: 'h' },
    { r: 4, c: 1, len: 2, dir: 'v' },
    { r: 1, c: 0, len: 2, dir: 'h' },
    { r: 3, c: 1, len: 2, dir: 'h' },
    { r: 0, c: 5, len: 2, dir: 'v' },
    { r: 4, c: 4, len: 2, dir: 'h' },
    { r: 0, c: 4, len: 2, dir: 'v' },
    { r: 4, c: 2, len: 2, dir: 'v' },
  ],
  // Variant 3 (27 moves - Basement Ventilation Gate)
  [
    { r: 2, c: 0, len: 2, dir: 'h', target: true },
    { r: 1, c: 1, len: 3, dir: 'h' },
    { r: 1, c: 4, len: 2, dir: 'v' },
    { r: 4, c: 2, len: 2, dir: 'h' },
    { r: 0, c: 0, len: 3, dir: 'h' },
    { r: 3, c: 5, len: 3, dir: 'v' },
    { r: 2, c: 2, len: 2, dir: 'v' },
    { r: 5, c: 1, len: 3, dir: 'h' },
    { r: 0, c: 5, len: 2, dir: 'v' },
    { r: 0, c: 3, len: 2, dir: 'h' },
    { r: 3, c: 0, len: 2, dir: 'h' },
    { r: 4, c: 0, len: 2, dir: 'v' },
    { r: 2, c: 3, len: 2, dir: 'v' },
  ],
  // Variant 4 (5 moves - Simplified Basement Final Chamber Lock 15/15)
  [
    { r: 2, c: 0, len: 2, dir: 'h', target: true },
    { r: 1, c: 2, len: 3, dir: 'v' },
    { r: 4, c: 2, len: 2, dir: 'h' },
    { r: 1, c: 4, len: 2, dir: 'v' },
    { r: 3, c: 4, len: 2, dir: 'h' },
    { r: 0, c: 3, len: 2, dir: 'h' },
    { r: 5, c: 3, len: 2, dir: 'h' },
  ],
];

// Verified Circuit Slide (Machinarium Greenhouse Illumination) 5x5 boards
interface CircuitBoard {
  rows: number;
  cols: number;
  walls: Array<[number, number]>;
  start: [number, number];
}

const CIRCUIT_BOARDS: CircuitBoard[] = [
  // Variant 0 (11 slides)
  {
    rows: 5,
    cols: 5,
    walls: [
      [3, 3],
      [2, 1],
      [2, 0],
      [1, 2],
    ],
    start: [0, 0],
  },
  // Variant 1 (12 slides)
  {
    rows: 5,
    cols: 5,
    walls: [
      [2, 3],
      [3, 2],
      [2, 1],
      [4, 0],
      [0, 4],
      [4, 4],
    ],
    start: [0, 0],
  },
  // Variant 2 (13 slides)
  {
    rows: 5,
    cols: 5,
    walls: [
      [0, 2],
      [3, 1],
      [1, 0],
    ],
    start: [4, 3],
  },
  // Variant 3 (13 slides - Basement Cryo Relay)
  {
    rows: 5,
    cols: 5,
    walls: [
      [3, 2],
      [0, 2],
      [1, 3],
      [4, 0],
      [2, 1],
    ],
    start: [3, 3],
  },
];

// Verified Boiler Pressure Tanks (3 tanks, pour until exact target reached in Tank 1 & Tank 2)
interface TankSpec {
  caps: [number, number, number];
  start: [number, number, number];
  target: [number, number];
}

const BOILER_TANKS_SPECS: TankSpec[] = [
  { caps: [8, 5, 3], start: [8, 0, 0], target: [4, 4] },
  { caps: [10, 7, 3], start: [10, 0, 0], target: [5, 5] },
  { caps: [12, 7, 5], start: [12, 0, 0], target: [6, 6] },
  { caps: [14, 9, 5], start: [14, 0, 0], target: [7, 7] },
];

// Verified Laser Mirror Reflection Boards (6x6 grid, laser enters at (startRow, 0) heading East)
interface LaserMirrorBoard {
  size: number;
  startRow: number;
  walls: Array<[number, number]>;
  checkpoints: Array<[number, number]>;
}

const LASER_MIRROR_BOARDS: LaserMirrorBoard[] = [
  // Variant 0 (5 mirrors needed)
  {
    size: 6,
    startRow: 2,
    walls: [
      [2, 4],
      [1, 3],
      [3, 2],
      [5, 4],
    ],
    checkpoints: [
      [0, 4],
      [5, 1],
    ],
  },
  // Variant 1 (4+ strategic bounces around dense walls)
  {
    size: 6,
    startRow: 0,
    walls: [
      [0, 4],
      [2, 1],
      [3, 4],
      [4, 2],
      [2, 5],
    ],
    checkpoints: [
      [3, 3],
      [5, 2],
      [1, 5],
    ],
  },
];

// Verified Two-Pan Balance Scale Specs
interface BalanceScaleSpec {
  leftFixed: number;
  weights: number[];
}

const BALANCE_SCALE_SPECS: BalanceScaleSpec[] = [
  { leftFixed: 27, weights: [2, 5, 7, 11, 14, 18] },
  { leftFixed: 43, weights: [3, 5, 8, 12, 17, 25] }, // Requires placing weight(s) on left pan too!
];

type MirrorKind = '/' | '\\' | null;

function traceLaserBeam(
  board: LaserMirrorBoard,
  mirrors: Record<string, MirrorKind>
): { points: Array<[number, number]>; hitCheckpoints: Set<string>; visitedCells: Set<string>; solved: boolean } {
  const n = board.size;
  const wallSet = new Set(board.walls.map(([r, c]) => `${r},${c}`));
  const checkpointSet = new Set(board.checkpoints.map(([r, c]) => `${r},${c}`));
  const hitCheckpoints = new Set<string>();
  const visitedCells = new Set<string>();

  let r = board.startRow;
  let c = 0;
  let dr = 0;
  let dc = 1;
  const points: Array<[number, number]> = [[board.startRow + 0.5, 0]];
  const seenStates = new Set<string>();

  for (let step = 0; step < 64; step++) {
    if (r < 0 || r >= n || c < 0 || c >= n) break;
    const cellKey = `${r},${c}`;
    if (wallSet.has(cellKey)) {
      points.push([r + 0.5 - dr * 0.4, c + 0.5 - dc * 0.4]);
      break;
    }
    const stateKey = `${r},${c},${dr},${dc}`;
    if (seenStates.has(stateKey)) break;
    seenStates.add(stateKey);

    visitedCells.add(cellKey);
    if (checkpointSet.has(cellKey)) {
      hitCheckpoints.add(cellKey);
    }

    const m = mirrors[cellKey] ?? null;
    if (m === '/') {
      points.push([r + 0.5, c + 0.5]);
      const ndr = -dc;
      const ndc = -dr;
      dr = ndr;
      dc = ndc;
    } else if (m === '\\') {
      points.push([r + 0.5, c + 0.5]);
      const ndr = dc;
      const ndc = dr;
      dr = ndr;
      dc = ndc;
    }

    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr >= n || nc < 0 || nc >= n) {
      points.push([r + 0.5 + dr * 0.5, c + 0.5 + dc * 0.5]);
      break;
    }
    r = nr;
    c = nc;
  }

  return {
    points,
    hitCheckpoints,
    visitedCells,
    solved: hitCheckpoints.size === board.checkpoints.length,
  };
}

function generateSolvableRings(count: number): number[] {
  if (count === 4) {
    // 11/15 Kolaylaştırılmış 4'lü halka: 90° adımlar (0,2,4,6), sadece idx ve (idx+1)%4 döner, 2-4 tıkta çözülür
    const arr: number[] = [0, 0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const idx = Math.floor(Math.random() * 4);
      arr[idx] = (arr[idx] + 6) % 8;
      arr[(idx + 1) % 4] = (arr[(idx + 1) % 4] + 6) % 8;
    }
    if (arr.every((v) => v === 0)) {
      return [6, 4, 6, 0];
    }
    return arr;
  }
  const arr = Array(count).fill(0);
  const clicks = 9;
  for (let k = 0; k < clicks; k++) {
    const idx = Math.floor(Math.random() * count);
    arr[idx] = (arr[idx] + 1) % 8;
    arr[(idx + 1) % count] = (arr[(idx + 1) % count] + 1) % 8;
  }
  if (arr.every((v) => v === 0)) {
    arr[0] = (arr[0] + 1) % 8;
    arr[1] = (arr[1] + 1) % 8;
  }
  return arr;
}

function generateSolvableMatrix(n: number): boolean[][] {
  const grid = Array.from({ length: n }, () => Array(n).fill(true));
  const flip = (g: boolean[][], r: number, c: number) => {
    const dirs = [
      [0, 0],
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
        g[nr][nc] = !g[nr][nc];
      }
    }
  };
  const steps = n === 5 ? 11 : 8;
  for (let k = 0; k < steps; k++) {
    flip(grid, Math.floor(Math.random() * n), Math.floor(Math.random() * n));
  }
  if (grid.every((row) => row.every(Boolean))) {
    flip(grid, 1, 1);
    flip(grid, n - 2, n - 2);
  }
  return grid;
}

function SymbolIcon({ kind }: { kind: number }) {
  return (
    <svg viewBox="0 0 64 64" className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true">
      {kind === 0 && <polygon points="32,10 56,54 8,54" fill="currentColor" />}
      {kind === 1 && <circle cx="32" cy="32" r="20" fill="currentColor" />}
      {kind === 2 && <rect x="14" y="14" width="36" height="36" fill="currentColor" />}
      {kind === 3 && <polygon points="32,8 56,32 32,56 8,32" fill="currentColor" />}
      {kind === 4 && (
        <polygon
          points="32,6 39,23 58,24 43,36 48,55 32,45 16,55 21,36 6,24 25,23"
          fill="currentColor"
        />
      )}
      {kind === 5 && (
        <>
          <rect x="25" y="10" width="14" height="44" fill="currentColor" />
          <rect x="10" y="25" width="44" height="14" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

function BrassGearSvg({ rotationDeg, active }: { rotationDeg: number; active: boolean }) {
  const teeth = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <svg
      viewBox="0 0 80 80"
      style={{ transform: `rotate(${rotationDeg}deg)` }}
      className="h-12 w-12 transition-transform duration-300 sm:h-14 sm:w-14"
      aria-hidden="true"
    >
      {teeth.map((deg) => (
        <rect
          key={deg}
          x="35"
          y="3"
          width="10"
          height="13"
          rx="2"
          fill={active ? '#5eead4' : '#b47b38'}
          transform={`rotate(${deg} 40 40)`}
        />
      ))}
      <circle
        cx="40"
        cy="40"
        r="27"
        fill={active ? '#113028' : '#261a10'}
        stroke={active ? '#34d399' : '#d49a4c'}
        strokeWidth="4"
      />
      <circle cx="40" cy="40" r="21" fill="none" stroke="#855825" strokeWidth="1.5" strokeDasharray="4 3" />
      <polygon points="40,14 44,21 36,21" fill="#fde68a" />
    </svg>
  );
}

function PipeTileSvg({ cell, pressurized }: { cell: PipeCell; pressurized: boolean }) {
  const ports = getPipePorts(cell);
  const pipeOuter = '#4b3623';
  const pipeInner = pressurized ? '#34d399' : '#9c6e3b';
  const pipeRim = pressurized ? '#a7f3d0' : '#d49a4c';

  return (
    <svg viewBox="0 0 60 60" className="h-full w-full" aria-hidden="true">
      {ports[0] && (
        <>
          <rect x="21" y="0" width="18" height="32" fill={pipeOuter} />
          <rect x="24" y="0" width="12" height="30" fill={pipeInner} />
          <rect x="19" y="1" width="22" height="4" rx="1" fill={pipeRim} />
        </>
      )}
      {ports[1] && (
        <>
          <rect x="28" y="21" width="32" height="18" fill={pipeOuter} />
          <rect x="30" y="24" width="30" height="12" fill={pipeInner} />
          <rect x="55" y="19" width="4" height="22" rx="1" fill={pipeRim} />
        </>
      )}
      {ports[2] && (
        <>
          <rect x="21" y="28" width="18" height="32" fill={pipeOuter} />
          <rect x="24" y="30" width="12" height="30" fill={pipeInner} />
          <rect x="19" y="55" width="22" height="4" rx="1" fill={pipeRim} />
        </>
      )}
      {ports[3] && (
        <>
          <rect x="0" y="21" width="32" height="18" fill={pipeOuter} />
          <rect x="0" y="24" width="30" height="12" fill={pipeInner} />
          <rect x="1" y="19" width="4" height="22" rx="1" fill={pipeRim} />
        </>
      )}
      <circle cx="30" cy="30" r="11" fill={pipeOuter} stroke={pipeRim} strokeWidth="2" />
      <circle cx="30" cy="30" r="6" fill={pressurized ? '#6ee7b7' : '#785129'} />
    </svg>
  );
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({
  puzzle,
  onSolve,
  onClose,
  onSound,
}) => {
  const variant = puzzle.variant ?? 0;
  const psychTarget = puzzle.expectedDial ?? PSYCH_DIAL_ANSWER;
  const [statusMsg, setStatusMsg] = useState('');
  const [hintText, setHintText] = useState('');
  const [solvedAnim, setSolvedAnim] = useState(false);
  const [adBusy, setAdBusy] = useState(false);
  const [adWatchedCount, setAdWatchedCount] = useState<number>(0);

  const triggerSuccess = useCallback(
    (msg = 'Mekanizma kilitlendi!') => {
      setSolvedAnim(true);
      setStatusMsg(msg);
      setTimeout(() => {
        onSolve();
      }, 550);
    },
    [onSolve]
  );

  // 1. Keypad state
  const expectedLen = puzzle.expectedCode?.length ?? 4;
  const [digits, setDigits] = useState('');

  // 2. Coupled Gears & Psych Dial (4, 5, or 6 interlocking gears)
  const gearCount =
    puzzle.kind === 'coupled_gears' ? (variant >= 2 ? 6 : variant === 1 ? 5 : 4) : 4;
  const [dialValues, setDialValues] = useState<number[]>(() => {
    if (puzzle.kind === 'coupled_gears') {
      const n = variant >= 2 ? 6 : variant === 1 ? 5 : 4;
      const arr = Array(n).fill(3);
      for (let k = 0; k < n * 2 + 3; k++) {
        const idx = Math.floor(Math.random() * n);
        arr[idx] = (arr[idx] + 1) % 6;
        arr[(idx + 1) % n] = (arr[(idx + 1) % n] + 1) % 6;
        if (n >= 5) {
          arr[(idx + n - 1) % n] = (arr[(idx + n - 1) % n] + 1) % 6;
        }
      }
      if (arr.every((v) => v === 3)) {
        return n === 6 ? [1, 1, 1, 1, 5, 5] : n === 5 ? [1, 1, 1, 5, 5] : [5, 5, 1, 1];
      }
      return arr;
    }
    return [0, 0, 0, 0];
  });

  // 3. Pipe Flow Network (5x5 on v0, 6x6 on v1, 7x7 on v2+)
  const pipeSize = variant >= 2 ? 7 : variant === 1 ? 6 : 5;
  const [pipeGrid, setPipeGrid] = useState<PipeCell[]>(() =>
    generatePipeBoard(variant >= 2 ? 7 : variant === 1 ? 6 : 5)
  );
  const pipeState = useMemo(() => computePipeFlow(pipeGrid, pipeSize), [pipeGrid, pipeSize]);

  // 4. Machinarium Arrow Swap (3v3 on v0, 4v4 on v1, 5v5 on v2+)
  const arrowCountEach = variant >= 2 ? 5 : variant === 1 ? 4 : 3;
  const makeInitialArrows = useCallback((k: number): Array<'R' | 'L' | null> => {
    return [...Array(k).fill('R'), null, ...Array(k).fill('L')] as Array<'R' | 'L' | null>;
  }, []);
  const [arrowSlots, setArrowSlots] = useState<Array<'R' | 'L' | null>>(() =>
    makeInitialArrows(variant >= 2 ? 5 : variant === 1 ? 4 : 3)
  );
  const [arrowHistory, setArrowHistory] = useState<Array<Array<'R' | 'L' | null>>>([]);
  const [suggestedArrow, setSuggestedArrow] = useState<number | null>(null);

  // 5. Machinarium Sliding Bolt (6x6 Rush Hour)
  const boltTemplate = SLIDING_BOLT_BOARDS[Math.min(variant, SLIDING_BOLT_BOARDS.length - 1)];
  const [boltPositions, setBoltPositions] = useState<number[]>(() =>
    boltTemplate.map((b) => (b.dir === 'h' ? b.c : b.r))
  );
  const [selectedBolt, setSelectedBolt] = useState<number>(0);
  const [boltHistory, setBoltHistory] = useState<number[][]>([]);

  // 6. Machinarium Circuit Slide (5x5 Ice-Slide Illumination)
  const circuitSpec = CIRCUIT_BOARDS[Math.min(variant, CIRCUIT_BOARDS.length - 1)];
  const circuitWallSet = useMemo(
    () => new Set(circuitSpec.walls.map(([r, c]) => r * circuitSpec.cols + c)),
    [circuitSpec]
  );
  const circuitOpenTotal = circuitSpec.rows * circuitSpec.cols - circuitSpec.walls.length;
  const [sparkPos, setSparkPos] = useState<[number, number]>(circuitSpec.start);
  const [litCells, setLitCells] = useState<Set<number>>(
    () => new Set([circuitSpec.start[0] * circuitSpec.cols + circuitSpec.start[1]])
  );
  const [circuitHistory, setCircuitHistory] = useState<Array<{ pos: [number, number]; lit: number[] }>>([]);

  // 7. Machinarium Boiler Pressure Tanks
  const tankSpec = BOILER_TANKS_SPECS[Math.min(variant, BOILER_TANKS_SPECS.length - 1)];
  const [tanks, setTanks] = useState<[number, number, number]>(tankSpec.start);
  const [selectedTank, setSelectedTank] = useState<number | null>(null);
  const [tankHistory, setTankHistory] = useState<Array<[number, number, number]>>([]);

  // 8. Basement: Concentric Ring Align (3 or 4 rings, 8 positions)
  const ringCount = variant >= 1 ? 4 : 3;
  const [initialRings] = useState<number[]>(() => generateSolvableRings(variant >= 1 ? 4 : 3));
  const [rings, setRings] = useState<number[]>(() => [...initialRings]);
  const [ringHistory, setRingHistory] = useState<number[][]>([]);

  // 9. Basement: Laser & Prism Mirror Network (6x6)
  const laserBoard = LASER_MIRROR_BOARDS[Math.min(variant, LASER_MIRROR_BOARDS.length - 1)];
  const [mirrors, setMirrors] = useState<Record<string, MirrorKind>>({});
  const laserTrace = useMemo(() => traceLaserBeam(laserBoard, mirrors), [laserBoard, mirrors]);

  // 10. Basement: Toggle Power Switch Matrix (4x4 or 5x5)
  const matrixSize = variant >= 1 ? 5 : 4;
  const [initialMatrix] = useState<boolean[][]>(() => generateSolvableMatrix(variant >= 1 ? 5 : 4));
  const [matrixGrid, setMatrixGrid] = useState<boolean[][]>(() =>
    initialMatrix.map((row) => [...row])
  );
  const [matrixHistory, setMatrixHistory] = useState<boolean[][][]>([]);

  // 11. Basement: Twin-Pan Brass Counterweight Balance Scale
  const balanceSpec = BALANCE_SCALE_SPECS[Math.min(variant, BALANCE_SCALE_SPECS.length - 1)];
  const [weightZones, setWeightZones] = useState<Array<'bench' | 'right' | 'left'>>(() =>
    balanceSpec.weights.map(() => 'bench')
  );
  const balanceTotals = useMemo(() => {
    let leftExtra = 0;
    let rightTotal = 0;
    balanceSpec.weights.forEach((w, idx) => {
      if (weightZones[idx] === 'left') leftExtra += w;
      else if (weightZones[idx] === 'right') rightTotal += w;
    });
    return {
      leftTotal: balanceSpec.leftFixed + leftExtra,
      rightTotal,
    };
  }, [balanceSpec, weightZones]);

  // 12. Kat 10 Laboratuvar: 5139 Bio-Reagent & Centrifuge Synthesis (coupled mod-5 valves)
  const [labLevels, setLabLevels] = useState<number[]>(() => [...LAB_SYNTHESIS_START]);
  const [labHistory, setLabHistory] = useState<number[][]>([]);

  // Handlers
  const handlePipeRotate = (idx: number) => {
    if (solvedAnim) return;
    const next = pipeGrid.map((c, i) => (i === idx ? { ...c, rot: (c.rot + 1) % 4 } : c));
    setPipeGrid(next);
    onSound('pipe', 310 + next[idx].rot * 75);
    if (computePipeFlow(next, pipeSize).solved) {
      triggerSuccess('Boru hattı basınçla bağlandı!');
    }
  };

  const handleDigitPress = (d: string) => {
    if (solvedAnim) return;
    if (d === 'C') {
      setDigits('');
      setStatusMsg('');
      onSound('digit', 320);
      return;
    }
    if (d === 'OK') {
      if (digits === puzzle.expectedCode) {
        triggerSuccess('Mekanik şifre doğrulandı!');
      } else {
        onSound('fail');
        setStatusMsg('Hatalı şifre! Notları ve duvar plakalarını kontrol et.');
        setDigits('');
      }
      return;
    }
    if (digits.length < expectedLen) {
      const next = digits + d;
      setDigits(next);
      onSound('digit', 520 + Number(d) * 28);
      if (next.length === expectedLen && next === puzzle.expectedCode) {
        triggerSuccess('Mekanik şifre doğrulandı!');
      }
    }
  };

  const handleDialRotate = (idx: number) => {
    if (solvedAnim) return;
    const next = [...dialValues];
    const n = next.length;
    next[idx] = (next[idx] + 1) % 6;
    if (puzzle.kind === 'coupled_gears') {
      next[(idx + 1) % n] = (next[(idx + 1) % n] + 1) % 6;
      if (n >= 5) {
        next[(idx + n - 1) % n] = (next[(idx + n - 1) % n] + 1) % 6;
      }
    }
    setDialValues(next);
    onSound('gear', 380 + idx * 75);
    if (puzzle.kind === 'coupled_gears' && next.every((v) => v === 3)) {
      triggerSuccess('Tüm pirinç çarklar Elmas konumunda kilitlendi!');
    }
  };

  const handleRingClick = (idx: number) => {
    if (solvedAnim) return;
    setRingHistory((h) => [...h, rings]);
    const step = ringCount === 4 ? 2 : 1;
    const next = [...rings];
    next[idx] = (next[idx] + step) % 8;
    next[(idx + 1) % ringCount] = (next[(idx + 1) % ringCount] + step) % 8;
    setRings(next);
    setStatusMsg('');
    onSound('gear', 350 + idx * 65);
    if (next.every((v) => v === 0)) {
      triggerSuccess('Tüm eşmerkezli şifre halkaları üst çentikte hizalandı!');
    }
  };

  const handleLaserCellClick = (r: number, c: number) => {
    if (solvedAnim) return;
    const key = `${r},${c}`;
    const isWall = laserBoard.walls.some(([wr, wc]) => wr === r && wc === c);
    const isCp = laserBoard.checkpoints.some(([cr, cc]) => cr === r && cc === c);
    if (isWall || isCp) return;

    const cur = mirrors[key] ?? null;
    const nextMirror: MirrorKind = cur === null ? '/' : cur === '/' ? '\\' : null;
    const nextMap = { ...mirrors, [key]: nextMirror };
    setMirrors(nextMap);
    setStatusMsg('');
    onSound('click', nextMirror ? 540 : 320);

    if (traceLaserBeam(laserBoard, nextMap).solved) {
      triggerSuccess('Tüm lazer sensörleri prizmalarla enerjilendi!');
    }
  };

  const handleMatrixCellClick = (r: number, c: number) => {
    if (solvedAnim) return;
    setMatrixHistory((h) => [...h, matrixGrid.map((row) => [...row])]);
    const next = matrixGrid.map((row) => [...row]);
    const dirs = [
      [0, 0],
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < matrixSize && nc >= 0 && nc < matrixSize) {
        next[nr][nc] = !next[nr][nc];
      }
    }
    setMatrixGrid(next);
    setStatusMsg('');
    onSound('pipe', 420 + (r * matrixSize + c) * 14);
    if (next.every((row) => row.every(Boolean))) {
      triggerSuccess('Sığınak güç matrisindeki tüm şalterler yeşile geçti!');
    }
  };

  const handleWeightToggle = (idx: number) => {
    if (solvedAnim) return;
    const cur = weightZones[idx];
    const nextZone: 'bench' | 'right' | 'left' =
      cur === 'bench' ? 'right' : cur === 'right' ? 'left' : 'bench';
    const next = weightZones.map((z, i) => (i === idx ? nextZone : z));
    setWeightZones(next);
    setStatusMsg('');
    onSound('gear', nextZone === 'right' ? 500 : nextZone === 'left' ? 410 : 300);

    let leftExtra = 0;
    let rightTotal = 0;
    balanceSpec.weights.forEach((w, i) => {
      if (next[i] === 'left') leftExtra += w;
      else if (next[i] === 'right') rightTotal += w;
    });
    if (balanceSpec.leftFixed + leftExtra === rightTotal) {
      triggerSuccess(`Pirinç terazi ${rightTotal} kg’da tam dengeye oturdu!`);
    }
  };

  const handleLabValveClick = (idx: number) => {
    if (solvedAnim) return;
    setLabHistory((h) => [...h, labLevels]);
    const next = [...labLevels];
    next[idx] = (next[idx] + 1) % 5;
    if (idx < 3) {
      next[idx + 1] = (next[idx + 1] + 1) % 5;
    }
    setLabLevels(next);
    setStatusMsg('');
    onSound('pipe', 390 + idx * 55 + next[idx] * 25);

    if (next.every((v, i) => v === LAB_SYNTHESIS_TARGETS[i])) {
      triggerSuccess('5139 Biyo-Serum başarıyla sentezlendi! Laboratuvar kasası ve Kat 11 erişimi açıldı.');
    }
  };

  const handleDialConfirm = () => {
    if (dialValues.every((v, i) => v === psychTarget[i])) {
      triggerSuccess('Saat çarkı kilidi açıldı!');
    } else {
      onSound('fail');
      setStatusMsg('Semboller uymadı. Oda 501’deki duvar resmini SONDAN BAŞA oku.');
    }
  };

  const handleArrowClick = (idx: number) => {
    if (solvedAnim) return;
    const piece = arrowSlots[idx];
    if (!piece) return;
    const len = arrowSlots.length;
    let target = -1;
    if (piece === 'R') {
      if (idx + 1 < len && arrowSlots[idx + 1] === null) target = idx + 1;
      else if (idx + 2 < len && arrowSlots[idx + 1] === 'L' && arrowSlots[idx + 2] === null) target = idx + 2;
    } else {
      if (idx - 1 >= 0 && arrowSlots[idx - 1] === null) target = idx - 1;
      else if (idx - 2 >= 0 && arrowSlots[idx - 1] === 'R' && arrowSlots[idx - 2] === null) target = idx - 2;
    }
    if (target === -1) {
      onSound('fail');
      setStatusMsg('Bu ok yalnızca boş yuvaya kayabilir veya tek bir karşı okun üzerinden atlayabilir.');
      return;
    }
    setStatusMsg('');
    setArrowHistory((h) => [...h, arrowSlots]);
    const next = [...arrowSlots];
    next[target] = piece;
    next[idx] = null;
    setArrowSlots(next);
    onSound('gear', 420 + target * 35);

    const solved =
      next.slice(0, arrowCountEach).every((x) => x === 'L') &&
      next[arrowCountEach] === null &&
      next.slice(arrowCountEach + 1).every((x) => x === 'R');
    if (solved) {
      setSuggestedArrow(null);
      triggerSuccess('Tüm pirinç oklar karşı tarafta kilitlendi!');
      return;
    }

    if (suggestedArrow !== null) {
      const nextOpt = solveOptimalArrowMove(next, arrowCountEach);
      setSuggestedArrow(nextOpt);
      if (nextOpt !== null) {
        setHintText(`${nextOpt + 1}. yuvadaki "${next[nextOpt] === 'R' ? '▶' : '◀'}" okuna tıkla`);
      } else {
        setHintText('Tıkandın! Lütfen "Baştan Başla" butonuna bas.');
      }
    }
  };

  const buildBoltGrid = useCallback(
    (positions: number[]): number[][] => {
      const grid = Array.from({ length: 6 }, () => Array(6).fill(-1));
      boltTemplate.forEach((b, i) => {
        for (let k = 0; k < b.len; k++) {
          const r = b.dir === 'h' ? b.r : positions[i] + k;
          const c = b.dir === 'h' ? positions[i] + k : b.c;
          grid[r][c] = i;
        }
      });
      return grid;
    },
    [boltTemplate]
  );

  const boltGrid = useMemo(() => buildBoltGrid(boltPositions), [buildBoltGrid, boltPositions]);

  const moveSelectedBolt = useCallback(
    (delta: number) => {
      if (solvedAnim) return;
      const b = boltTemplate[selectedBolt];
      const curPos = boltPositions[selectedBolt];
      const step = delta > 0 ? 1 : -1;
      const steps = Math.abs(delta);
      let finalPos = curPos;

      for (let s = 0; s < steps; s++) {
        const nextPos = finalPos + step;
        if (nextPos < 0 || nextPos + b.len > 6) break;
        const checkR = b.dir === 'h' ? b.r : step > 0 ? nextPos + b.len - 1 : nextPos;
        const checkC = b.dir === 'h' ? (step > 0 ? nextPos + b.len - 1 : nextPos) : b.c;
        if (boltGrid[checkR][checkC] !== -1) break;
        finalPos = nextPos;
      }

      if (finalPos === curPos) {
        onSound('fail');
        return;
      }

      setStatusMsg('');
      setBoltHistory((h) => [...h, boltPositions]);
      const next = [...boltPositions];
      next[selectedBolt] = finalPos;
      setBoltPositions(next);
      onSound('gear', b.target ? 540 : 340 + selectedBolt * 22);

      if (selectedBolt === 0 && finalPos === 4) {
        triggerSuccess('Ana kızıl sürgü çıkış kanalına oturdu!');
      }
    },
    [solvedAnim, boltTemplate, selectedBolt, boltPositions, boltGrid, onSound, triggerSuccess]
  );

  const handleBoltCellClick = (r: number, c: number) => {
    if (solvedAnim) return;
    const occ = boltGrid[r][c];
    if (occ !== -1) {
      setSelectedBolt(occ);
      onSound('click', 420);
      return;
    }
    const b = boltTemplate[selectedBolt];
    const curPos = boltPositions[selectedBolt];
    if (b.dir === 'h' && r === b.r) {
      if (c < curPos) moveSelectedBolt(c - curPos);
      else if (c >= curPos + b.len) moveSelectedBolt(c - (curPos + b.len - 1));
    } else if (b.dir === 'v' && c === b.c) {
      if (r < curPos) moveSelectedBolt(r - curPos);
      else if (r >= curPos + b.len) moveSelectedBolt(r - (curPos + b.len - 1));
    }
  };

  const slideCircuit = useCallback(
    (dr: number, dc: number) => {
      if (solvedAnim) return;
      let nr = sparkPos[0];
      let nc = sparkPos[1];
      const nextLit = new Set(litCells);
      let moved = false;

      while (true) {
        const tr = nr + dr;
        const tc = nc + dc;
        if (tr < 0 || tr >= circuitSpec.rows || tc < 0 || tc >= circuitSpec.cols) break;
        const idx = tr * circuitSpec.cols + tc;
        if (circuitWallSet.has(idx) || nextLit.has(idx)) break;
        nr = tr;
        nc = tc;
        nextLit.add(idx);
        moved = true;
      }

      if (!moved) {
        onSound('fail');
        setStatusMsg('O yöne giden açık devre hücresi kalmadı.');
        return;
      }

      setStatusMsg('');
      setCircuitHistory((h) => [...h, { pos: sparkPos, lit: Array.from(litCells) }]);
      setSparkPos([nr, nc]);
      setLitCells(nextLit);
      onSound('pipe', 420 + nextLit.size * 22);

      if (nextLit.size === circuitOpenTotal) {
        triggerSuccess('Tüm devre kanalları enerjiyle doldu!');
      }
    },
    [solvedAnim, sparkPos, litCells, circuitSpec, circuitWallSet, circuitOpenTotal, onSound, triggerSuccess]
  );

  const handleTankClick = (idx: number) => {
    if (solvedAnim) return;
    if (selectedTank === null) {
      if (tanks[idx] === 0) {
        onSound('fail');
        setStatusMsg('Boş kazandan sıvı aktarılamaz.');
        return;
      }
      setSelectedTank(idx);
      setStatusMsg(`Kazan ${idx + 1} seçildi — aktarmak istediğin hedef kazana tıkla.`);
      onSound('click', 480);
      return;
    }

    if (selectedTank === idx) {
      setSelectedTank(null);
      setStatusMsg('');
      return;
    }

    const cap = tankSpec.caps[idx];
    const space = cap - tanks[idx];
    if (space <= 0 || tanks[selectedTank] <= 0) {
      onSound('fail');
      setStatusMsg('Hedef kazan tamamen dolu.');
      setSelectedTank(null);
      return;
    }

    const pour = Math.min(tanks[selectedTank], space);
    const next: [number, number, number] = [...tanks] as [number, number, number];
    next[selectedTank] -= pour;
    next[idx] += pour;

    setTankHistory((h) => [...h, tanks]);
    setTanks(next);
    setSelectedTank(null);
    setStatusMsg('');
    onSound('pipe', 360 + pour * 45);

    if (next[0] === tankSpec.target[0] && next[1] === tankSpec.target[1]) {
      triggerSuccess(`Kazan basıncı ${tankSpec.target[0]}L + ${tankSpec.target[1]}L olarak dengelendi!`);
    }
  };

  // Keyboard support for Sliding Bolt & Circuit Slide
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (puzzle.kind === 'sliding_bolt') {
        const b = boltTemplate[selectedBolt];
        if (b.dir === 'h' && (e.key === 'ArrowLeft' || e.key === 'a')) {
          e.preventDefault();
          moveSelectedBolt(-1);
        } else if (b.dir === 'h' && (e.key === 'ArrowRight' || e.key === 'd')) {
          e.preventDefault();
          moveSelectedBolt(1);
        } else if (b.dir === 'v' && (e.key === 'ArrowUp' || e.key === 'w')) {
          e.preventDefault();
          moveSelectedBolt(-1);
        } else if (b.dir === 'v' && (e.key === 'ArrowDown' || e.key === 's')) {
          e.preventDefault();
          moveSelectedBolt(1);
        }
      } else if (puzzle.kind === 'circuit_slide') {
        if (e.key === 'ArrowUp' || e.key === 'w') {
          e.preventDefault();
          slideCircuit(-1, 0);
        } else if (e.key === 'ArrowDown' || e.key === 's') {
          e.preventDefault();
          slideCircuit(1, 0);
        } else if (e.key === 'ArrowLeft' || e.key === 'a') {
          e.preventDefault();
          slideCircuit(0, -1);
        } else if (e.key === 'ArrowRight' || e.key === 'd') {
          e.preventDefault();
          slideCircuit(0, 1);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [puzzle.kind, boltTemplate, selectedBolt, moveSelectedBolt, slideCircuit]);

  const isKeypad =
    puzzle.kind === 'xray_code' ||
    puzzle.kind === 'archive_cipher' ||
    puzzle.kind === 'door_5139' ||
    puzzle.kind === 'code_5132' ||
    puzzle.kind === 'basement_exit_code';
  const isPipeFlow = puzzle.kind === 'pipe_network';
  const isGears = puzzle.kind === 'psych_dial' || puzzle.kind === 'coupled_gears';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040302]/90 p-3 sm:p-4">
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border-2 border-[#785129] bg-[#16120e] p-4 shadow-2xl sm:p-6">
        <span className="pointer-events-none absolute left-2.5 top-2.5 h-2.5 w-2.5 rounded-full border border-[#f59e0b]/70 bg-[#5c3d1e]" />
        <span className="pointer-events-none absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full border border-[#f59e0b]/70 bg-[#5c3d1e]" />
        <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 rounded-full border border-[#f59e0b]/70 bg-[#5c3d1e]" />
        <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 rounded-full border border-[#f59e0b]/70 bg-[#5c3d1e]" />

        <div className="mb-4 border-b border-[#3a2a19] pb-3 pl-2 pr-2">
          <div className="font-mono-num flex items-center gap-2 text-xs text-[#d49a4c]">
            <span>Mekanik Kilit Paneli</span>
            <span aria-hidden="true">·</span>
            <span>{variant >= 2 ? 'Usta Seviye' : variant === 1 ? 'Zor Seviye' : 'Standart'}</span>
          </div>
          <h2 className="font-display mt-1 text-xl font-semibold tracking-wide text-[#fde68a] sm:text-2xl">
            {puzzle.title}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#d6c7b2]">{puzzle.description}</p>
          {puzzle.hint && <p className="mt-2 text-xs text-[#b5976d]">{puzzle.hint}</p>}
        </div>

        <div className="flex flex-col items-center py-1">
          {/* 1. 5x5 or 6x6 Rotating Copper Pipe & Valve Network */}
          {isPipeFlow && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#d49a4c]">
                <span className="text-[#6ee7b7]">Giriş (Sol Üst) ➔</span>
                <span className={pipeState.solved ? 'text-[#a7f3d0]' : 'text-[#d49a4c]'}>
                  ➔ Çıkış (Sağ Alt)
                </span>
              </div>
              <div
                className={`grid gap-1 rounded-lg border-2 border-[#5c4024] bg-[#0e0b08] p-2 ${
                  pipeSize === 7 ? 'grid-cols-7' : pipeSize === 6 ? 'grid-cols-6' : 'grid-cols-5'
                }`}
              >
                {pipeGrid.map((cell, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePipeRotate(idx)}
                    className={`relative overflow-hidden rounded border transition-colors active:scale-95 ${
                      pipeSize === 7
                        ? 'h-10 w-10 sm:h-11 sm:w-11'
                        : pipeSize === 6
                        ? 'h-11 w-11 sm:h-12 sm:w-12'
                        : 'h-12 w-12 sm:h-14 sm:w-14'
                    } ${
                      pipeState.pressurized[idx]
                        ? 'border-[#34d399]/75 bg-[#0d1f18]'
                        : 'border-[#3b2c1d] bg-[#1b1510] hover:border-[#d49a4c]'
                    }`}
                  >
                    <PipeTileSvg cell={cell} pressurized={pipeState.pressurized[idx]} />
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPipeGrid(generatePipeBoard(pipeSize))}
                  className="rounded-md border border-[#614426] bg-[#211810] px-3 py-1.5 text-xs text-[#d6b88d] hover:text-white"
                >
                  Yeni Boru Düzeni
                </button>
                <span className="text-xs text-[#a8957e]">Borulara tıklayıp 90° döndür</span>
              </div>
            </div>
          )}

          {/* 2. Interlocking Toothed Brass Gears (4, 5, or 6) */}
          {isGears && (
            <div className="flex flex-col items-center gap-4">
              <div
                className={`grid gap-2 sm:gap-2.5 ${
                  gearCount === 6
                    ? 'grid-cols-3 sm:grid-cols-6'
                    : gearCount === 5
                    ? 'grid-cols-5'
                    : 'grid-cols-4'
                }`}
              >
                {dialValues.map((symIdx, idx) => {
                  const lockedGreen = puzzle.kind === 'coupled_gears' && symIdx === 3;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleDialRotate(idx)}
                      className="flex flex-col items-center gap-1 rounded-lg border border-[#4c351e] bg-[#1e1711] p-2 transition-colors hover:border-[#d49a4c]"
                    >
                      <div className="relative flex items-center justify-center">
                        <BrassGearSvg rotationDeg={symIdx * 60} active={lockedGreen} />
                        <div className={`pointer-events-none absolute ${lockedGreen ? 'text-[#a7f3d0]' : 'text-[#fde68a]'}`}>
                          <SymbolIcon kind={symIdx} />
                        </div>
                      </div>
                      <span className="font-mono-num text-[11px] font-semibold text-[#e6d1b3]">
                        {SYMBOLS[symIdx]}
                      </span>
                    </button>
                  );
                })}
              </div>
              {puzzle.kind === 'psych_dial' ? (
                <button
                  type="button"
                  onClick={handleDialConfirm}
                  className="rounded-lg border-2 border-[#d49a4c] bg-[#452811] px-6 py-2 text-sm font-semibold text-[#fef3c7] hover:bg-[#5e3617]"
                >
                  Çarkları Kilitle
                </button>
              ) : (
                <p className="max-w-md text-center text-xs text-[#c7b296]">
                  {gearCount === 6
                    ? 'Altılı usta çark mekanizması: Bir çarkı çevirmek iki yanındaki çarkı da (+1) döndürür. Hedef: Altısı da Elmas.'
                    : gearCount === 5
                    ? 'Beşli kenetli mekanizma: Bir çarkı çevirmek hem solundaki hem sağındaki çarkı (+1) döndürür. Hedef: Beşi de Elmas.'
                    : 'Çarklar birbirine kenetli: Bir çarkı döndürmek sağındaki çarkı da (+1) çevirir. Hedef: Dördü de Elmas.'}
                </p>
              )}
            </div>
          )}

          {/* 3. Machinarium Arrow Swap (3v3 / 4v4 Brass & Copper Pegs) */}
          {puzzle.kind === 'arrow_swap' && (
            <div className="flex w-full flex-col items-center gap-4">
              <div className="flex w-full items-center justify-between px-2 font-mono-num text-xs text-[#b5976d]">
                <span>Hedef: Tüm ◀ solda · Tüm ▶ sağda</span>
                <span>Hamle: {arrowHistory.length}</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-lg border-2 border-[#5c4024] bg-[#0e0b08] p-3">
                {arrowSlots.map((slot, idx) => {
                  const isSuggested = suggestedArrow === idx;
                  return (
                    <div key={idx} className="flex flex-col items-center gap-1">
                      <span className="font-mono text-[10px] font-bold text-[#b5976d]/70">{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => handleArrowClick(idx)}
                        disabled={!slot}
                        className={`flex h-12 w-11 items-center justify-center rounded-md border-2 text-xl font-bold transition-all active:scale-95 sm:h-14 sm:w-12 ${
                          isSuggested
                            ? 'scale-105 border-[#4ade80] ring-4 ring-[#4ade80] shadow-[0_0_16px_rgba(74,222,128,0.7)] animate-pulse'
                            : ''
                        } ${
                          slot === 'R'
                            ? 'border-[#d49a4c] bg-[#452811] text-[#fde68a] hover:border-[#fbbf24]'
                            : slot === 'L'
                            ? 'border-[#34d399] bg-[#0d3328] text-[#a7f3d0] hover:border-[#6ee7b7]'
                            : 'border-dashed border-[#3b2c1d] bg-[#16110d] text-transparent'
                        }`}
                      >
                        {slot === 'R' ? '▶' : slot === 'L' ? '◀' : '·'}
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={arrowHistory.length === 0}
                  onClick={() => {
                    if (arrowHistory.length === 0) return;
                    const prev = arrowHistory[arrowHistory.length - 1];
                    setArrowSlots(prev);
                    setArrowHistory((h) => h.slice(0, -1));
                    setStatusMsg('');
                    if (suggestedArrow !== null) {
                      const nextOpt = solveOptimalArrowMove(prev, arrowCountEach);
                      setSuggestedArrow(nextOpt);
                      if (nextOpt !== null) {
                        setHintText(`${nextOpt + 1}. yuvadaki "${prev[nextOpt] === 'R' ? '▶' : '◀'}" okuna tıkla`);
                      }
                    }
                    onSound('click', 340);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-4 py-1.5 text-xs text-[#d6b88d] hover:text-white disabled:opacity-40"
                >
                  Geri Al
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setArrowSlots(makeInitialArrows(arrowCountEach));
                    setArrowHistory([]);
                    setSuggestedArrow(null);
                    setStatusMsg('');
                    setHintText('');
                    onSound('click', 280);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-4 py-1.5 text-xs text-[#d6b88d] hover:text-white"
                >
                  Baştan Başla
                </button>
              </div>
            </div>
          )}

          {/* 4. Machinarium Sliding Bolt (6x6 Rush Hour Steel Lock) */}
          {puzzle.kind === 'sliding_bolt' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#c7b296]">
                <span>Kızıl Sürgüyü Sağ Çıkışa Kaydır</span>
                <span>Hamle: {boltHistory.length}</span>
              </div>

              <div className="relative rounded-lg border-2 border-[#6e4c28] bg-[#0e0b08] p-2">
                {/* Right Exit Chute Indicator at Row 2 */}
                <div className="grid grid-cols-6 gap-1">
                  {Array.from({ length: 36 }).map((_, cellIdx) => {
                    const r = Math.floor(cellIdx / 6);
                    const c = cellIdx % 6;
                    const blockIdx = boltGrid[r][c];
                    const isExitCell = r === 2 && c === 5;
                    const block = blockIdx !== -1 ? boltTemplate[blockIdx] : null;
                    const isSelected = blockIdx === selectedBolt;

                    let blockStyle = 'border-[#2c2117] bg-[#16110d] hover:border-[#6e4c28]';
                    if (block) {
                      if (block.target) {
                        blockStyle = isSelected
                          ? 'border-[#fda4af] bg-[#9f1239] text-[#fff1f2]'
                          : 'border-[#fb7185] bg-[#881337] text-[#ffe4e6]';
                      } else if (block.dir === 'h') {
                        blockStyle = isSelected
                          ? 'border-[#fde68a] bg-[#78491d] text-[#fef3c7]'
                          : 'border-[#b47b38] bg-[#4a2f15] text-[#e7d3b5]';
                      } else {
                        blockStyle = isSelected
                          ? 'border-[#5eead4] bg-[#134e4a] text-[#ccfbf1]'
                          : 'border-[#475569] bg-[#1e293b] text-[#cbd5e1]';
                      }
                    }

                    return (
                      <button
                        key={cellIdx}
                        type="button"
                        onClick={() => handleBoltCellClick(r, c)}
                        className={`flex h-11 w-11 items-center justify-center rounded border-2 font-mono-num text-xs font-bold transition-colors sm:h-12 sm:w-12 ${blockStyle}`}
                      >
                        {block
                          ? block.target
                            ? '◆'
                            : block.dir === 'h'
                            ? '⇄'
                            : '⇅'
                          : isExitCell
                          ? '➔'
                          : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Directional controls for selected bolt */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {boltTemplate[selectedBolt]?.dir === 'h' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => moveSelectedBolt(-1)}
                      className="rounded-md border border-[#d49a4c] bg-[#2c1e12] px-4 py-2 text-xs font-semibold text-[#fde68a] hover:bg-[#452c18]"
                    >
                      ◀ Sola Kaydır
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSelectedBolt(1)}
                      className="rounded-md border border-[#d49a4c] bg-[#2c1e12] px-4 py-2 text-xs font-semibold text-[#fde68a] hover:bg-[#452c18]"
                    >
                      Sağa Kaydır ▶
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => moveSelectedBolt(-1)}
                      className="rounded-md border border-[#5eead4] bg-[#102e2b] px-4 py-2 text-xs font-semibold text-[#99f6e4] hover:bg-[#17423e]"
                    >
                      ▲ Yukarı Kaydır
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSelectedBolt(1)}
                      className="rounded-md border border-[#5eead4] bg-[#102e2b] px-4 py-2 text-xs font-semibold text-[#99f6e4] hover:bg-[#17423e]"
                    >
                      Aşağı Kaydır ▼
                    </button>
                  </>
                )}

                <button
                  type="button"
                  disabled={boltHistory.length === 0}
                  onClick={() => {
                    if (boltHistory.length === 0) return;
                    setBoltPositions(boltHistory[boltHistory.length - 1]);
                    setBoltHistory((h) => h.slice(0, -1));
                    onSound('click', 320);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-3 py-2 text-xs text-[#d6b88d] hover:text-white disabled:opacity-40"
                >
                  Geri Al
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBoltPositions(boltTemplate.map((b) => (b.dir === 'h' ? b.c : b.r)));
                    setSelectedBolt(0);
                    setBoltHistory([]);
                    setStatusMsg('');
                    onSound('click', 260);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-3 py-2 text-xs text-[#d6b88d] hover:text-white"
                >
                  Sıfırla
                </button>
              </div>
              <span className="text-xs text-[#a8957e]">
                Parçaya tıkla ve boş hücreye ya da ok düğmelerine bas (Yön tuşları da çalışır)
              </span>
            </div>
          )}

          {/* 5. Machinarium Circuit Slide (5x5 Greenhouse Illumination) */}
          {puzzle.kind === 'circuit_slide' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#a7f3d0]">
                <span>Aydınlatılan: {litCells.size} / {circuitOpenTotal}</span>
                <span className="text-[#c7b296]">Hamle: {circuitHistory.length}</span>
              </div>

              <div className="grid grid-cols-5 gap-1.5 rounded-lg border-2 border-[#5c4024] bg-[#0e0b08] p-2.5">
                {Array.from({ length: circuitSpec.rows * circuitSpec.cols }).map((_, idx) => {
                  const r = Math.floor(idx / circuitSpec.cols);
                  const c = idx % circuitSpec.cols;
                  const isWall = circuitWallSet.has(idx);
                  const isSpark = sparkPos[0] === r && sparkPos[1] === c;
                  const isLit = litCells.has(idx);

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isWall}
                      onClick={() => {
                        if (r === sparkPos[0] && c < sparkPos[1]) slideCircuit(0, -1);
                        else if (r === sparkPos[0] && c > sparkPos[1]) slideCircuit(0, 1);
                        else if (c === sparkPos[1] && r < sparkPos[0]) slideCircuit(-1, 0);
                        else if (c === sparkPos[1] && r > sparkPos[0]) slideCircuit(1, 0);
                      }}
                      className={`flex h-12 w-12 items-center justify-center rounded border-2 text-base font-bold transition-colors sm:h-13 sm:w-13 ${
                        isWall
                          ? 'border-[#33261a] bg-[#2a2119] text-[#594737]'
                          : isSpark
                          ? 'border-[#fde68a] bg-[#065f46] text-[#fef08a]'
                          : isLit
                          ? 'border-[#34d399]/70 bg-[#0d2e23] text-[#6ee7b7]'
                          : 'border-[#4a3520] bg-[#18120d] text-[#78624a] hover:border-[#d49a4c]'
                      }`}
                    >
                      {isWall ? '■' : isSpark ? '◉' : isLit ? '✦' : '·'}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => slideCircuit(-1, 0)}
                  className="rounded-md border border-[#d49a4c] bg-[#2c1e12] px-3.5 py-2 text-xs font-semibold text-[#fde68a] hover:bg-[#452c18]"
                >
                  ▲ Yukarı
                </button>
                <button
                  type="button"
                  onClick={() => slideCircuit(1, 0)}
                  className="rounded-md border border-[#d49a4c] bg-[#2c1e12] px-3.5 py-2 text-xs font-semibold text-[#fde68a] hover:bg-[#452c18]"
                >
                  ▼ Aşağı
                </button>
                <button
                  type="button"
                  onClick={() => slideCircuit(0, -1)}
                  className="rounded-md border border-[#d49a4c] bg-[#2c1e12] px-3.5 py-2 text-xs font-semibold text-[#fde68a] hover:bg-[#452c18]"
                >
                  ◀ Sol
                </button>
                <button
                  type="button"
                  onClick={() => slideCircuit(0, 1)}
                  className="rounded-md border border-[#d49a4c] bg-[#2c1e12] px-3.5 py-2 text-xs font-semibold text-[#fde68a] hover:bg-[#452c18]"
                >
                  ▶ Sağ
                </button>
                <button
                  type="button"
                  disabled={circuitHistory.length === 0}
                  onClick={() => {
                    if (circuitHistory.length === 0) return;
                    const prev = circuitHistory[circuitHistory.length - 1];
                    setSparkPos(prev.pos);
                    setLitCells(new Set(prev.lit));
                    setCircuitHistory((h) => h.slice(0, -1));
                    onSound('click', 320);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-3 py-2 text-xs text-[#d6b88d] hover:text-white disabled:opacity-40"
                >
                  Geri Al
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSparkPos(circuitSpec.start);
                    setLitCells(new Set([circuitSpec.start[0] * circuitSpec.cols + circuitSpec.start[1]]));
                    setCircuitHistory([]);
                    setStatusMsg('');
                    onSound('click', 260);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-3 py-2 text-xs text-[#d6b88d] hover:text-white"
                >
                  Sıfırla
                </button>
              </div>
              <span className="text-xs text-[#a8957e]">
                Kıvılcım duvara veya yanmış hücreye çarpana kadar kayar — her kareyi yak
              </span>
            </div>
          )}

          {/* 6. Machinarium Boiler Pressure Tanks (3 Sight-Glass Copper Tanks) */}
          {puzzle.kind === 'boiler_tanks' && (
            <div className="flex w-full flex-col items-center gap-4">
              <div className="flex w-full items-center justify-between px-2 font-mono-num text-xs text-[#fde68a]">
                <span>
                  Hedef: Kazan 1 = {tankSpec.target[0]} L · Kazan 2 = {tankSpec.target[1]} L
                </span>
                <span className="text-[#c7b296]">Hamle: {tankHistory.length}</span>
              </div>

              <div className="grid grid-cols-3 gap-4 rounded-lg border-2 border-[#5c4024] bg-[#0e0b08] px-6 py-4">
                {tanks.map((amount, idx) => {
                  const cap = tankSpec.caps[idx];
                  const pct = Math.round((amount / cap) * 100);
                  const isSel = selectedTank === idx;
                  const targetMatched = idx < 2 && amount === tankSpec.target[idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleTankClick(idx)}
                      className={`flex flex-col items-center gap-2 rounded-lg border-2 p-3 transition-colors ${
                        isSel
                          ? 'border-[#fbbf24] bg-[#2e1e0f]'
                          : targetMatched
                          ? 'border-[#34d399] bg-[#0d261e]'
                          : 'border-[#4a3520] bg-[#1a130d] hover:border-[#d49a4c]'
                      }`}
                    >
                      <span className="font-mono-num text-xs font-semibold text-[#d6c7b2]">
                        Kazan {idx + 1}
                      </span>
                      <div className="relative flex h-36 w-14 flex-col justify-end overflow-hidden rounded border-2 border-[#8c6233] bg-[#0b0907]">
                        <div
                          style={{ height: `${pct}%` }}
                          className={`w-full transition-all duration-300 ${
                            targetMatched ? 'bg-[#10b981]' : 'bg-[#d97706]'
                          }`}
                        />
                        <span className="font-mono-num absolute inset-0 flex items-center justify-center text-sm font-bold text-white drop-shadow">
                          {amount} L
                        </span>
                      </div>
                      <span className="font-mono-num text-xs text-[#b5976d]">
                        Kapasite: {cap} L
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={tankHistory.length === 0}
                  onClick={() => {
                    if (tankHistory.length === 0) return;
                    setTanks(tankHistory[tankHistory.length - 1]);
                    setTankHistory((h) => h.slice(0, -1));
                    setSelectedTank(null);
                    setStatusMsg('');
                    onSound('click', 320);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-4 py-1.5 text-xs text-[#d6b88d] hover:text-white disabled:opacity-40"
                >
                  Geri Al
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTanks(tankSpec.start);
                    setTankHistory([]);
                    setSelectedTank(null);
                    setStatusMsg('');
                    onSound('click', 260);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-4 py-1.5 text-xs text-[#d6b88d] hover:text-white"
                >
                  Baştan Başla
                </button>
              </div>
              <span className="text-xs text-[#a8957e]">
                Önce dolu kazana, sonra boşaltmak istediğin hedef kazana tıkla
              </span>
            </div>
          )}

          {/* 7. Numeric Keypad (X-Ray / Archive / 5139 / Basement Exit) */}
          {isKeypad && (
            <div className="flex flex-col items-center gap-4">
              <div className="font-mono-num flex h-14 w-56 items-center justify-center rounded-lg border-2 border-[#6b4823] bg-[#0b0806] text-2xl tracking-[0.32em] text-[#fbbf24] shadow-inner sm:text-3xl">
                {digits.padEnd(expectedLen, '·')}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleDigitPress(k)}
                    className={`font-mono-num h-12 w-16 rounded-lg border-2 text-base font-bold transition-colors ${
                      k === 'OK'
                        ? 'border-[#34d399] bg-[#0d3b2e] text-[#a7f3d0] hover:bg-[#114d3c]'
                        : k === 'C'
                        ? 'border-[#991b1b] bg-[#361113] text-[#fca5a5] hover:bg-[#4c181a]'
                        : 'border-[#5c4024] bg-[#241b13] text-[#f3e5d0] hover:border-[#d49a4c]'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 8. Basement: Concentric Ring Align */}
          {puzzle.kind === 'ring_align' && (
            <div className="flex w-full flex-col items-center gap-3">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#c7b296]">
                <span>Halka Çentiklerini Üst Okta (12 Yönü) Birleştir</span>
                <span>Hamle: {ringHistory.length}</span>
              </div>

              <div className="relative rounded-xl border-2 border-[#5c4024] bg-[#0e0b08] p-3">
                <svg viewBox="0 0 240 240" className="h-52 w-52 sm:h-56 sm:w-56" aria-hidden="true">
                  {/* Fixed Top Target Pointer */}
                  <polygon points="120,20 112,6 128,6" fill="#34d399" />
                  <line x1="120" y1="20" x2="120" y2="120" stroke="#34d399" strokeOpacity="0.28" strokeDasharray="4 4" />
                  {rings.map((val, idx) => {
                    const radius = 92 - idx * 21;
                    const angleDeg = val * 45;
                    const rad = ((angleDeg - 90) * Math.PI) / 180;
                    const mx = 120 + Math.cos(rad) * radius;
                    const my = 120 + Math.sin(rad) * radius;
                    const aligned = val === 0;
                    return (
                      <g key={idx}>
                        <circle
                          cx="120"
                          cy="120"
                          r={radius}
                          fill="none"
                          stroke={aligned ? '#34d399' : '#855825'}
                          strokeWidth="12"
                        />
                        <circle
                          cx="120"
                          cy="120"
                          r={radius}
                          fill="none"
                          stroke={aligned ? '#a7f3d0' : '#d49a4c'}
                          strokeWidth="2"
                          strokeDasharray="6 10"
                        />
                        <circle
                          cx={mx}
                          cy={my}
                          r="7"
                          fill={aligned ? '#6ee7b7' : '#fde68a'}
                          stroke="#16120e"
                          strokeWidth="2"
                        />
                      </g>
                    );
                  })}
                  <circle cx="120" cy="120" r="14" fill="#261a10" stroke="#d49a4c" strokeWidth="2.5" />
                </svg>
              </div>

              <div className={`grid gap-2 ${ringCount === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
                {rings.map((val, idx) => {
                  const aligned = val === 0;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleRingClick(idx)}
                      className={`font-mono-num min-h-[44px] rounded-lg border-2 px-3 py-2 text-xs font-bold transition-colors ${
                        aligned
                          ? 'border-[#34d399] bg-[#0d2e23] text-[#a7f3d0]'
                          : 'border-[#785129] bg-[#241b13] text-[#fde68a] hover:border-[#fbbf24]'
                      }`}
                    >
                      Halka {idx + 1} · {val * 45}°
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={ringHistory.length === 0}
                  onClick={() => {
                    if (ringHistory.length === 0) return;
                    setRings(ringHistory[ringHistory.length - 1]);
                    setRingHistory((h) => h.slice(0, -1));
                    onSound('click', 320);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-4 py-1.5 text-xs text-[#d6b88d] hover:text-white disabled:opacity-40"
                >
                  Geri Al
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRings([...initialRings]);
                    setRingHistory([]);
                    setStatusMsg('');
                    onSound('click', 260);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-4 py-1.5 text-xs text-[#d6b88d] hover:text-white"
                >
                  Sıfırla
                </button>
              </div>
              <span className="text-center text-xs text-[#a8957e]">
                {ringCount === 4
                  ? '4’lü kolay kenetli halka: Bir halkayı çevirmek yalnızca bir sonraki halkayı da +90° döndürür.'
                  : '3’lü kenetli halka: Bir halkayı çevirmek bir sonraki halkayı da +45° döndürür.'}
              </span>
            </div>
          )}

          {/* 9. Basement: Laser & Prism Mirror Network */}
          {puzzle.kind === 'laser_mirrors' && (
            <div className="flex w-full flex-col items-center gap-3">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#a7f3d0]">
                <span>
                  Sensör: {laserTrace.hitCheckpoints.size} / {laserBoard.checkpoints.length}
                </span>
                <span className="text-[#c7b296]">Tıklayarak / veya \ Prizma Yerleştir</span>
              </div>

              <div className="relative rounded-lg border-2 border-[#5c4024] bg-[#0e0b08] p-2">
                <div className="relative grid grid-cols-6 gap-1">
                  {Array.from({ length: 36 }).map((_, idx) => {
                    const r = Math.floor(idx / 6);
                    const c = idx % 6;
                    const key = `${r},${c}`;
                    const isWall = laserBoard.walls.some(([wr, wc]) => wr === r && wc === c);
                    const isCp = laserBoard.checkpoints.some(([cr, cc]) => cr === r && cc === c);
                    const isHit = laserTrace.hitCheckpoints.has(key);
                    const isEmitter = r === laserBoard.startRow && c === 0;
                    const mirror = mirrors[key] ?? null;

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={isWall || isCp}
                        onClick={() => handleLaserCellClick(r, c)}
                        className={`relative z-10 flex h-11 w-11 items-center justify-center rounded border-2 font-mono-num text-lg font-bold transition-colors sm:h-12 sm:w-12 ${
                          isWall
                            ? 'border-[#33261a] bg-[#2a2119] text-[#594737]'
                            : isCp
                            ? isHit
                              ? 'border-[#34d399] bg-[#064e3b] text-[#a7f3d0]'
                              : 'border-[#f59e0b] bg-[#291b0c] text-[#fde68a]'
                            : mirror
                            ? 'border-[#fbbf24] bg-[#2b1e11]/90 text-[#fef08a]'
                            : 'border-[#3b2c1d] bg-[#16110d]/85 text-[#78624a] hover:border-[#d49a4c]'
                        }`}
                      >
                        {isWall ? '■' : isCp ? '◈' : mirror ?? (isEmitter ? '➤' : '')}
                      </button>
                    );
                  })}

                  {/* Live Laser Beam Overlay */}
                  <svg
                    viewBox="0 0 6 6"
                    className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <polyline
                      fill="none"
                      stroke={laserTrace.solved ? '#34d399' : '#fb7185'}
                      strokeWidth="0.11"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={laserTrace.points.map(([pr, pc]) => `${pc},${pr}`).join(' ')}
                    />
                  </svg>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMirrors({});
                    setStatusMsg('');
                    onSound('click', 260);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-4 py-1.5 text-xs text-[#d6b88d] hover:text-white"
                >
                  Aynaları Temizle
                </button>
                <span className="text-xs text-[#a8957e]">
                  Işın ➤ girişinden çıkar — tüm ◈ sensörlerini aynı anda vur
                </span>
              </div>
            </div>
          )}

          {/* 10. Basement: Toggle Power Switch Matrix */}
          {puzzle.kind === 'toggle_matrix' && (
            <div className="flex w-full flex-col items-center gap-3">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#a7f3d0]">
                <span>
                  Aktif Şalter: {matrixGrid.flat().filter(Boolean).length} / {matrixSize * matrixSize}
                </span>
                <span className="text-[#c7b296]">Hamle: {matrixHistory.length}</span>
              </div>

              <div
                className={`grid gap-1.5 rounded-lg border-2 border-[#5c4024] bg-[#0e0b08] p-2.5 ${
                  matrixSize === 5 ? 'grid-cols-5' : 'grid-cols-4'
                }`}
              >
                {matrixGrid.map((row, r) =>
                  row.map((on, c) => (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => handleMatrixCellClick(r, c)}
                      className={`flex items-center justify-center rounded-md border-2 font-mono-num text-sm font-bold transition-all active:scale-95 ${
                        matrixSize === 5 ? 'h-11 w-11 sm:h-12 sm:w-12' : 'h-12 w-12 sm:h-14 sm:w-14'
                      } ${
                        on
                          ? 'border-[#34d399] bg-[#064e3b] text-[#a7f3d0]'
                          : 'border-[#4a3520] bg-[#1a130d] text-[#78624a] hover:border-[#d49a4c]'
                      }`}
                    >
                      {on ? 'I' : 'O'}
                    </button>
                  ))
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={matrixHistory.length === 0}
                  onClick={() => {
                    if (matrixHistory.length === 0) return;
                    setMatrixGrid(matrixHistory[matrixHistory.length - 1]);
                    setMatrixHistory((h) => h.slice(0, -1));
                    onSound('click', 320);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-4 py-1.5 text-xs text-[#d6b88d] hover:text-white disabled:opacity-40"
                >
                  Geri Al
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMatrixGrid(initialMatrix.map((row) => [...row]));
                    setMatrixHistory([]);
                    setStatusMsg('');
                    onSound('click', 260);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-4 py-1.5 text-xs text-[#d6b88d] hover:text-white"
                >
                  Sıfırla
                </button>
              </div>
              <span className="text-center text-xs text-[#a8957e]">
                Her şalter kendisiyle birlikte 4 komşusunu da tersine çevirir — hepsini yeşil (I) yap
              </span>
            </div>
          )}

          {/* 11. Basement: Twin-Pan Brass Counterweight Balance Scale */}
          {puzzle.kind === 'balance_scale' && (
            <div className="flex w-full flex-col items-center gap-4">
              <div className="flex w-full items-center justify-between px-2 font-mono-num text-xs text-[#fde68a]">
                <span>Sol Kefe: {balanceTotals.leftTotal} kg</span>
                <span className="text-[#c7b296]">
                  Fark: {Math.abs(balanceTotals.leftTotal - balanceTotals.rightTotal)} kg
                </span>
                <span className="text-[#a7f3d0]">Sağ Kefe: {balanceTotals.rightTotal} kg</span>
              </div>

              {/* Visual Balance Beam */}
              <div className="flex w-full max-w-md flex-col items-center rounded-lg border-2 border-[#5c4024] bg-[#0e0b08] p-4">
                <svg viewBox="0 0 280 96" className="h-24 w-full" aria-hidden="true">
                  {(() => {
                    const diff = Math.max(-24, Math.min(24, balanceTotals.rightTotal - balanceTotals.leftTotal));
                    const tilt = (diff / 24) * 14;
                    const balanced = balanceTotals.leftTotal === balanceTotals.rightTotal;
                    return (
                      <>
                        <polygon points="140,36 128,88 152,88" fill="#5c4024" />
                        <g transform={`rotate(${tilt} 140 36)`}>
                          <rect x="34" y="32" width="212" height="8" rx="4" fill={balanced ? '#34d399' : '#d49a4c'} />
                          <line x1="50" y1="36" x2="50" y2="62" stroke="#8c6233" strokeWidth="2" />
                          <line x1="230" y1="36" x2="230" y2="62" stroke="#8c6233" strokeWidth="2" />
                          <rect x="24" y="62" width="52" height="10" rx="3" fill="#b47b38" />
                          <rect x="204" y="62" width="52" height="10" rx="3" fill={balanced ? '#10b981' : '#b47b38'} />
                        </g>
                        <circle cx="140" cy="36" r="6" fill="#fde68a" />
                      </>
                    );
                  })()}
                </svg>
                <div className="mt-1 flex w-full justify-between px-3 font-mono-num text-xs">
                  <span className="text-[#fbbf24]">Sabit Yük: {balanceSpec.leftFixed} kg</span>
                  <span className="text-[#6ee7b7]">Hedef: İki kefe eşit olmalı</span>
                </div>
              </div>

              {/* Brass Weights Selector */}
              <div className="grid w-full grid-cols-3 gap-2 sm:grid-cols-6">
                {balanceSpec.weights.map((w, idx) => {
                  const zone = weightZones[idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleWeightToggle(idx)}
                      className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-lg border-2 p-2 transition-colors ${
                        zone === 'right'
                          ? 'border-[#34d399] bg-[#0d2e23] text-[#a7f3d0]'
                          : zone === 'left'
                          ? 'border-[#fbbf24] bg-[#36220e] text-[#fde68a]'
                          : 'border-[#4a3520] bg-[#1a130d] text-[#d6c7b2] hover:border-[#d49a4c]'
                      }`}
                    >
                      <span className="font-mono-num text-base font-bold">{w} kg</span>
                      <span className="text-[10px] font-medium uppercase tracking-wide">
                        {zone === 'right' ? 'Sağ Kefe' : zone === 'left' ? 'Sol Kefe' : 'Tezgâh'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setWeightZones(balanceSpec.weights.map(() => 'bench'));
                    setStatusMsg('');
                    onSound('click', 260);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-4 py-1.5 text-xs text-[#d6b88d] hover:text-white"
                >
                  Ağırlıkları Sıfırla
                </button>
                <span className="text-xs text-[#a8957e]">
                  Tıkla: Tezgâh ➔ Sağ Kefe ➔ Sol Kefe
                </span>
              </div>
            </div>
          )}

          {/* 12. Kat 10 Laboratuvar: 5139 Bio-Reagent Synthesis */}
          {puzzle.kind === 'lab_synthesis' && (
            <div className="flex w-full flex-col items-center gap-4">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#a5f3fc]">
                <span>
                  Kalibre Tüp:{' '}
                  {labLevels.filter((v, i) => v === LAB_SYNTHESIS_TARGETS[i]).length}/4
                </span>
                <span className="text-[#86efac]">
                  Hedef Seviyeler: [{LAB_SYNTHESIS_TARGETS.join(' · ')}]
                </span>
                <span>Hamle: {labHistory.length}</span>
              </div>

              <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
                {LAB_TUBES.map((tube, idx) => {
                  const val = labLevels[idx];
                  const target = LAB_SYNTHESIS_TARGETS[idx];
                  const matched = val === target;
                  const fillPct = (val / 4) * 100;
                  const targetBottomPct = (target / 4) * 100;

                  return (
                    <div
                      key={tube.code}
                      className={`flex flex-col items-center rounded-xl border-2 p-3 transition-colors ${
                        matched
                          ? 'border-[#34d399] bg-[#072620]'
                          : 'border-[#1e3a44] bg-[#081317]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between text-[11px] font-bold">
                        <span className="text-[#cffafe]">{tube.name}</span>
                        <span className="font-mono-num text-[#67e8f9]">
                          {val}/{target}
                        </span>
                      </div>

                      {/* Glass Graduated Cylinder Gauge */}
                      <div className="relative my-2.5 h-32 w-12 overflow-hidden rounded-b-full rounded-t-md border-2 border-[#38606c] bg-[#040a0c]">
                        <div
                          className={`absolute inset-x-0 bottom-0 transition-all duration-300 ${
                            matched ? 'bg-emerald-400/85' : `${tube.barCls}/75`
                          }`}
                          style={{ height: `${fillPct}%` }}
                        />
                        {/* Scale ticks 1..4 */}
                        {[1, 2, 3, 4].map((tick) => (
                          <div
                            key={tick}
                            className="pointer-events-none absolute inset-x-0 border-t border-white/15"
                            style={{ bottom: `${(tick / 4) * 100}%` }}
                          />
                        ))}
                        {/* Dashed Target Line */}
                        <div
                          className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-[#fde047]"
                          style={{ bottom: `${targetBottomPct}%` }}
                        />
                      </div>

                      <div className="mb-2 text-[10px] font-medium text-[#7dd3fc]">
                        {tube.link}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleLabValveClick(idx)}
                        className={`w-full rounded-lg border py-2 text-xs font-bold transition-all active:scale-95 ${
                          matched
                            ? 'border-[#34d399]/70 bg-[#0d3b2e] text-[#a7f3d0] hover:bg-[#114d3c]'
                            : 'border-[#22d3ee]/60 bg-[#0b2730] text-[#cffafe] hover:bg-[#103845]'
                        }`}
                      >
                        Valf #{idx + 1} (+1)
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={labHistory.length === 0}
                  onClick={() => {
                    const prev = labHistory[labHistory.length - 1];
                    if (!prev) return;
                    setLabLevels(prev);
                    setLabHistory((h) => h.slice(0, -1));
                    setStatusMsg('');
                    onSound('click', 330);
                  }}
                  className="rounded-md border border-[#1e3a44] bg-[#0b191f] px-3.5 py-1.5 text-xs text-[#bae6fd] hover:text-white disabled:opacity-40"
                >
                  Geri Al
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLabLevels([...LAB_SYNTHESIS_START]);
                    setLabHistory([]);
                    setStatusMsg('');
                    onSound('click', 260);
                  }}
                  className="rounded-md border border-[#1e3a44] bg-[#0b191f] px-3.5 py-1.5 text-xs text-[#bae6fd] hover:text-white"
                >
                  Tüpleri Sıfırla
                </button>
              </div>
              <span className="text-center text-xs text-[#94a3b8]">
                Not: Seviye 4’ten sonra +1 basınca 0’a döner. Soldan sağa dengelemek en hızlı yoldur!
              </span>
            </div>
          )}
        </div>

        {hintText && (
          <div className="mt-3 rounded-lg border border-[#2dd4bf]/50 bg-[#0b2421] px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#a7f3d0]">
            <span className="font-bold text-[#5eead4]">🤖 Rehber Robot Yardımı: </span>
            {hintText}
          </div>
        )}

        <div className="mt-3 flex min-h-[24px] items-center justify-center text-center text-sm font-medium text-[#fbbf24]">
          {statusMsg}
        </div>

        <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-[#3a2a19] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onSound('click', 520);
                let guide = 'Adım adım ilerleyerek mekanizmayı kendin tamamla!';
                if (puzzle.kind === 'pipe_network') {
                  const startPorts = getPipePorts(pipeGrid[0]);
                  if (!startPorts[3]) {
                    guide = 'Sol üst (1. satır, 1. sütun) borusuna tıklayıp sol girişe bağla.';
                  } else {
                    const firstUnlit = pipeState.pressurized.findIndex((p) => !p);
                    if (firstUnlit !== -1) {
                      const r = Math.floor(firstUnlit / pipeSize) + 1;
                      const c = (firstUnlit % pipeSize) + 1;
                      guide = `Basınçlı yeşil hattın devamındaki ${r}. satır ${c}. sütun (veya komşu yanan) boruyu döndürerek akışı sağ alta ulaştır.`;
                    } else {
                      guide = `Sağ alt (${pipeSize}, ${pipeSize}) çıkış borusunu sağa bakacak şekilde çevir.`;
                    }
                  }
                } else if (puzzle.kind === 'psych_dial') {
                  const diffIdx = dialValues.findIndex((v, i) => v !== psychTarget[i]);
                  guide =
                    diffIdx >= 0
                      ? `${diffIdx + 1}. çarkı "${SYMBOLS[psychTarget[diffIdx]]}" simgesine getir, sonra "Çarkları Kilitle" butonuna bas.`
                      : 'Tüm çarklar doğru simgede! Şimdi "Çarkları Kilitle" butonuna bas.';
                } else if (puzzle.kind === 'coupled_gears') {
                  const badIdx = dialValues.findIndex((v) => v !== 3);
                  guide =
                    badIdx >= 0
                      ? `Henüz Elmas olmayan ${badIdx + 1}. çarka bas (hedef tüm çarkları "Elmas" yapmak). Çark ${badIdx + 1} şu an "${SYMBOLS[dialValues[badIdx]]}".`
                      : 'Tüm çarklar Elmas konumunda!';
                } else if (puzzle.kind === 'arrow_swap') {
                  const opt = solveOptimalArrowMove(arrowSlots, arrowCountEach);
                  setSuggestedArrow(opt);
                  if (opt !== null) {
                    guide = `${opt + 1}. yuvadaki "${arrowSlots[opt] === 'R' ? '▶' : '◀'}" okuna tıkla (yeşil çerçeveyle parıldıyor!).`;
                  } else {
                    guide = 'Mevcut dizilim kilitlendi! Lütfen "Baştan Başla" butonuna bas ve tekrar rehbere tıkla.';
                  }
                } else if (puzzle.kind === 'sliding_bolt') {
                  type BoltStep = { idx: number; delta: number };
                  const q: Array<{ pos: number[]; first: BoltStep | null }> = [{ pos: [...boltPositions], first: null }];
                  const seen = new Set<string>([boltPositions.join(',')]);
                  let bestStep: BoltStep | null = null;
                  let visited = 0;
                  while (q.length > 0 && visited < 6000) {
                    const cur = q.shift()!;
                    visited++;
                    if (cur.pos[0] === 4) {
                      bestStep = cur.first;
                      break;
                    }
                    const g = buildBoltGrid(cur.pos);
                    for (let i = 0; i < boltTemplate.length; i++) {
                      const blk = boltTemplate[i];
                      const curPos = cur.pos[i];
                      for (const dirSign of [-1, 1] as const) {
                        let np = curPos;
                        while (true) {
                          const test = np + dirSign;
                          if (test < 0 || test + blk.len > 6) break;
                          const checkR = blk.dir === 'h' ? blk.r : dirSign < 0 ? test : test + blk.len - 1;
                          const checkC = blk.dir === 'h' ? (dirSign < 0 ? test : test + blk.len - 1) : blk.c;
                          if (g[checkR][checkC] !== -1) break;
                          np = test;
                          const next = [...cur.pos];
                          next[i] = np;
                          const key = next.join(',');
                          if (!seen.has(key)) {
                            seen.add(key);
                            q.push({
                              pos: next,
                              first: cur.first ?? { idx: i, delta: np - curPos },
                            });
                          }
                        }
                      }
                    }
                  }
                  if (bestStep) {
                    setSelectedBolt(bestStep.idx);
                    const blk = boltTemplate[bestStep.idx];
                    const dist = Math.abs(bestStep.delta);
                    const dirLabel =
                      blk.dir === 'h'
                        ? bestStep.delta > 0
                          ? 'Sağa ▶'
                          : '◀ Sola'
                        : bestStep.delta > 0
                        ? 'Aşağı ▼'
                        : '▲ Yukarı';
                    const pieceName = blk.target ? 'Kızıl sürgü (◆)' : `${bestStep.idx + 1}. blok (${blk.dir === 'h' ? '⇄' : '⇅'})`;
                    guide = `${pieceName} senin için seçildi! Şimdi "${dirLabel}" yönüne ${dist} kare kaydır.`;
                  } else {
                    const [r, c] = [2, boltPositions[0] + 2];
                    const blocker = c < 6 ? boltGrid[r][c] : -1;
                    guide =
                      blocker > 0
                        ? `Kızıl sürgü ◆ parçasının önünü ${blocker + 1}. blok kapatıyor! Önce ${r + 1}. satır ${c + 1}. sütundaki o bloğu seçip yukarı/aşağı çek.`
                        : 'Önü açık! Kızıl sürgü ◆ parçasını seç ve "Sağa Kaydır ▶" ile çıkış okuna götür.';
                  }
                } else if (puzzle.kind === 'circuit_slide') {
                  const dirs: Array<[number, number, string]> = [
                    [-1, 0, 'Yukarı ▲'],
                    [1, 0, 'Aşağı ▼'],
                    [0, -1, 'Sol ◀'],
                    [0, 1, 'Sağ ▶'],
                  ];
                  let bestLabel = 'Yukarı ▲';
                  let bestGain = -1;
                  for (const [dr, dc, lbl] of dirs) {
                    let cr = sparkPos[0];
                    let cc = sparkPos[1];
                    let gain = 0;
                    while (true) {
                      const nr = cr + dr;
                      const nc = cc + dc;
                      const idx = nr * circuitSpec.cols + nc;
                      if (nr < 0 || nr >= circuitSpec.rows || nc < 0 || nc >= circuitSpec.cols) break;
                      if (circuitWallSet.has(idx)) break;
                      cr = nr;
                      cc = nc;
                      if (!litCells.has(idx)) gain++;
                    }
                    if (gain > bestGain) {
                      bestGain = gain;
                      bestLabel = lbl;
                    }
                  }
                  guide =
                    bestGain > 0
                      ? `Şu an "${bestLabel}" yönüne kaydırırsan ${bestGain} yeni devre karesi aydınlanacak!`
                      : 'Etrafın aydınlatılmış karelerle sarılıysa "Geri Al" ile önceki kavşaktan farklı yöne kaydır.';
                } else if (puzzle.kind === 'boiler_tanks') {
                  const [c1, c2, c3] = tankSpec.caps;
                  guide = `Büyük kazan (${c1}L) doluysa önce Kazan 2 (${c2}L)’ye dök, sonra Kazan 2’den Kazan 3 (${c3}L)’e aktar ve Kazan 3’ü tekrar Kazan 1’e boşalt! Hedef: ${tankSpec.target[0]}L & ${tankSpec.target[1]}L.`;
                } else if (puzzle.kind === 'ring_align') {
                  if (rings.every((v) => v === 0)) {
                    guide = 'Tüm halkalar hizalandı!';
                  } else {
                    const step = ringCount === 4 ? 2 : 1;
                    const enc = (a: number[]) => a.join(',');
                    const q: Array<[number[], number]> = [[rings, -1]];
                    const seen = new Set<string>([enc(rings)]);
                    let bestRing = -1;
                    while (q.length > 0) {
                      const [cur, first] = q.shift()!;
                      if (cur.every((v) => v === 0)) {
                        bestRing = first;
                        break;
                      }
                      for (let i = 0; i < ringCount; i++) {
                        const nxt = [...cur];
                        nxt[i] = (nxt[i] + step) % 8;
                        nxt[(i + 1) % ringCount] = (nxt[(i + 1) % ringCount] + step) % 8;
                        const key = enc(nxt);
                        if (!seen.has(key)) {
                          seen.add(key);
                          q.push([nxt, first === -1 ? i : first]);
                        }
                      }
                    }
                    guide =
                      bestRing >= 0
                        ? `Halka ${bestRing + 1} düğmesine 1 kez bas (seni en kısa yoldan 0° hedefine götürür!).`
                        : 'Sıfırla butonuna basıp halkaları yeniden hizalayabilirsin.';
                  }
                } else if (puzzle.kind === 'laser_mirrors') {
                  const nextCp = laserBoard.checkpoints.find(([cr, cc]) => !laserTrace.hitCheckpoints.has(`${cr},${cc}`));
                  guide = nextCp
                    ? `Işın şu an (${nextCp[0] + 1}. satır, ${nextCp[1] + 1}. sütun) ◈ sensörüne ulaşmıyor. Işının geçtiği bir köşeye "/" veya "\\" prizması yerleştirip yönünü çevir.`
                    : 'Tüm sensörler aydınlandı!';
                } else if (puzzle.kind === 'toggle_matrix') {
                  let darkR = -1;
                  let darkC = -1;
                  for (let rr = 0; rr < matrixSize && darkR === -1; rr++) {
                    for (let cc = 0; cc < matrixSize; cc++) {
                      if (!matrixGrid[rr][cc]) {
                        darkR = rr;
                        darkC = cc;
                        break;
                      }
                    }
                  }
                  guide =
                    darkR >= 0
                      ? `${darkR + 1}. satır ${darkC + 1}. sütun karanlık (O). Onu ve komşularını yakmak için (${darkR + 1}, ${darkC + 1}) hücresine veya hemen komşusuna bas.`
                      : 'Tüm şalterler aktif!';
                } else if (puzzle.kind === 'balance_scale') {
                  guide =
                    variant === 0
                      ? 'Sağ Kefeye 2 kg + 7 kg + 18 kg ağırlıklarını yerleştir (Toplam 27 kg olur ve Sol Kefe 27 kg ile dengelenir)!'
                      : 'Sağ Kefeye 25 kg + 17 kg + 12 kg (54 kg), Sol Kefeye de 8 kg + 3 kg (43+11 = 54 kg) yerleştir!';
                } else if (puzzle.kind === 'lab_synthesis') {
                  const p0 = (LAB_SYNTHESIS_TARGETS[0] - labLevels[0] + 5) % 5;
                  const l1 = (labLevels[1] + p0) % 5;
                  const p1 = (LAB_SYNTHESIS_TARGETS[1] - l1 + 5) % 5;
                  const l2 = (labLevels[2] + p1) % 5;
                  const p2 = (LAB_SYNTHESIS_TARGETS[2] - l2 + 5) % 5;
                  const l3 = (labLevels[3] + p2) % 5;
                  const p3 = (LAB_SYNTHESIS_TARGETS[3] - l3 + 5) % 5;
                  const steps = [p0, p1, p2, p3];
                  const nextIdx = steps.findIndex((s) => s > 0);
                  guide =
                    nextIdx >= 0
                      ? `Soldan sağa ilerle: Önce Valf #${nextIdx + 1} butonuna ${steps[nextIdx]} kez bas (${LAB_TUBES[nextIdx].name} tüpünü ${LAB_SYNTHESIS_TARGETS[nextIdx]} hedefine sabitler).`
                      : 'Tüm tüpler hedefte!';
                } else if (puzzle.expectedCode) {
                  const nextPos = digits.length;
                  guide =
                    nextPos < puzzle.expectedCode.length
                      ? `Sıradaki ${nextPos + 1}. rakam için "${puzzle.expectedCode[nextPos]}" tuşuna bas (Toplam şifre uzunluğu: ${puzzle.expectedCode.length}).`
                      : 'Tüm rakamlar girildi — OK tuşuna bas.';
                }
                setHintText(guide);
              }}
              className="rounded-lg border border-[#2dd4bf]/60 bg-[#0d2e23] px-3.5 py-2 text-xs font-semibold text-[#a7f3d0] hover:bg-[#114235] sm:text-sm"
            >
              🤖 Rehber Yardımı
            </button>
            <button
              type="button"
              disabled={adBusy || solvedAnim || adWatchedCount >= 3}
              onClick={async () => {
                if (adBusy || solvedAnim || adWatchedCount >= 3) return;
                onSound('click', 480);
                setAdBusy(true);
                setStatusMsg('Ödüllü reklam yükleniyor...');
                try {
                  const res = await showRewarded('puzzle_skip');
                  if (res.rewarded) {
                    const nextCount = adWatchedCount + 1;
                    setAdWatchedCount(nextCount);
                    if (nextCount === 1) {
                      if (puzzle.expectedCode) {
                        setDigits(puzzle.expectedCode[0]);
                        setHintText(`1. hane açıldı: "${puzzle.expectedCode[0]}"`);
                      } else if (puzzle.kind === 'psych_dial') {
                        setHintText(`1. çark simgesi: "${SYMBOLS[psychTarget[0]]}"`);
                      } else if (puzzle.kind === 'ring_align') {
                        setHintText('İpucu (1/3): Tüm halkaları üstteki altın 0° çentiğine hizalaman gerekir.');
                      } else if (puzzle.kind === 'laser_mirrors') {
                        setHintText('İpucu (1/3): Önce ilk ◈ sensör hizasına "/" veya "\\" prizması yerleştir.');
                      } else if (puzzle.kind === 'toggle_matrix') {
                        setHintText('İpucu (1/3): Sol üstten sağ alta satır satır ilerleyerek karanlık hücreleri söndür.');
                      } else if (puzzle.kind === 'lab_synthesis') {
                        setHintText(`İpucu (1/3): Valf #1'i ${LAB_SYNTHESIS_TARGETS[0]} seviyesine sabitleyerek başla.`);
                      } else {
                        setHintText('İpucu (1/3): İstersen "Rehber Yardımı" ile adım adım sıradaki hamleyi görebilirsin.');
                      }
                      setStatusMsg('1/3 video izlendi: Tek bir ipucu / ilk şifre rakamı verildi.');
                      onSound('digit', 520);
                    } else if (nextCount === 2) {
                      if (puzzle.expectedCode) {
                        const half = puzzle.expectedCode.slice(0, Math.ceil(puzzle.expectedCode.length / 2));
                        setDigits(half);
                        setHintText(`İlk ${half.length} hane açıldı: "${half}"`);
                      } else if (puzzle.kind === 'psych_dial') {
                        setDialValues((prev) => [psychTarget[0], psychTarget[1], prev[2], prev[3]]);
                        setHintText(`İlk 2 çark hizalandı! 3. çark: "${SYMBOLS[psychTarget[2]]}"`);
                      } else if (puzzle.kind === 'ring_align') {
                        setRings((prev) => prev.map((v, i) => (i < Math.ceil(prev.length / 2) ? 0 : v)));
                      } else if (puzzle.kind === 'toggle_matrix') {
                        setMatrixGrid((prev) =>
                          prev.map((row, r) => (r < Math.floor(prev.length / 2) ? row.map(() => true) : [...row]))
                        );
                      } else if (puzzle.kind === 'lab_synthesis') {
                        setLabLevels((prev) => [LAB_SYNTHESIS_TARGETS[0], LAB_SYNTHESIS_TARGETS[1], prev[2], prev[3]]);
                      }
                      setStatusMsg('2/3 video izlendi: Şifrenin veya bulmacanın bir bölümü açıldı.');
                      onSound('gear', 600);
                    } else {
                      triggerSuccess('3 video izlendi · Tam ödül verildi ve kilit açıldı!');
                    }
                  } else {
                    setStatusMsg(res.message || 'Reklam tamamlanmadı.');
                  }
                } finally {
                  setAdBusy(false);
                }
              }}
              className="rounded-lg border border-[#f59e0b]/60 bg-[#2b1d09] px-3.5 py-2 text-xs font-semibold text-[#fde68a] hover:bg-[#3b280d] disabled:opacity-50 sm:text-sm"
            >
              {adBusy
                ? 'Reklam Yükleniyor...'
                : adWatchedCount === 0
                ? '📺 Reklam İzle (1/3) · İpucu / Rakam'
                : adWatchedCount === 1
                ? '📺 Reklam İzle (2/3) · Bölüm / Kısım'
                : adWatchedCount === 2
                ? '📺 Reklam İzle (3/3) · Tam Çözüm'
                : '✓ Ödül Tamam'}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#5c4024] bg-[#211810] px-4 py-2 text-sm font-medium text-[#d6c2a5] hover:text-white"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
