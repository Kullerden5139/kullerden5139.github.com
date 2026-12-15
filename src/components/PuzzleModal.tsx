import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PSYCH_DIAL_ANSWER, SYMBOLS } from '../game/floors';
import { tx, useAppLang } from '../game/i18n';
import type { SoundEffectKind } from '../game/audio';
import type { ActivePuzzle } from '../game/types';
import { AdPlayerModal } from './AdPlayerModal';

interface PuzzleModalProps {
  puzzle: ActivePuzzle;
  onSolve: () => void;
  onClose: () => void;
  onSound: (type: SoundEffectKind, pitch?: number) => void;
}

const SYMBOLS_EN = ['Triangle', 'Circle', 'Square', 'Diamond', 'Star', 'Plus'] as const;
const LAB_SYNTHESIS_TARGETS = [3, 2, 4, 1] as const;
const LAB_SYNTHESIS_START = [1, 3, 1, 2] as const;
const LAB_TUBES = [
  { name: 'Kan pH', enName: 'Blood pH', code: 'A1', color: '#22d3ee', barCls: 'bg-cyan-400', link: 'Etkiler: #1 + #2', enLink: 'Affects: #1 + #2' },
  { name: 'Kriyo Soğutma', enName: 'Cryo Cooling', code: 'B2', color: '#38bdf8', barCls: 'bg-sky-400', link: 'Etkiler: #2 + #3', enLink: 'Affects: #2 + #3' },
  { name: 'Serum Dozu', enName: 'Serum Dose', code: 'C3', color: '#34d399', barCls: 'bg-emerald-400', link: 'Etkiler: #3 + #4', enLink: 'Affects: #3 + #4' },
  { name: 'Santrifüj', enName: 'Centrifuge', code: 'D4', color: '#a78bfa', barCls: 'bg-violet-400', link: 'Yalnızca #4', enLink: 'Only #4' },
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

// -------------------------------------------------------------
// Core Solvers for In-Game Hints & Visual Action Highlights
// -------------------------------------------------------------

function solveBoilerTanks(
  current: [number, number, number],
  caps: [number, number, number],
  target: [number, number]
): Array<[number, number]> | null {
  if (current[0] === target[0] && current[1] === target[1]) return [];
  const startKey = current.join(',');
  const queue: Array<{ state: [number, number, number]; path: Array<[number, number]> }> = [
    { state: [...current], path: [] },
  ];
  const visited = new Set<string>([startKey]);

  while (queue.length > 0) {
    const { state, path } = queue.shift()!;
    if (state[0] === target[0] && state[1] === target[1]) {
      return path;
    }
    if (path.length >= 20) continue;

    for (let from = 0; from < 3; from++) {
      if (state[from] <= 0) continue;
      for (let to = 0; to < 3; to++) {
        if (from === to) continue;
        const space = caps[to] - state[to];
        if (space <= 0) continue;
        const pour = Math.min(state[from], space);
        const nextState: [number, number, number] = [...state];
        nextState[from] -= pour;
        nextState[to] += pour;
        const key = nextState.join(',');
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ state: nextState, path: [...path, [from, to]] });
        }
      }
    }
  }
  return null;
}

function solveCircuit(
  pos: [number, number],
  litSet: Set<number>,
  board: CircuitBoard
): Array<[number, number]> | null {
  const wallSet = new Set(board.walls.map(([r, c]) => r * board.cols + c));
  const totalOpen = board.rows * board.cols - board.walls.length;
  const dirs: Array<[number, number]> = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  function dfs(
    curPos: [number, number],
    curLit: Set<number>,
    path: Array<[number, number]>
  ): Array<[number, number]> | null {
    if (curLit.size === totalOpen) return path;
    for (const [dr, dc] of dirs) {
      let nr = curPos[0];
      let nc = curPos[1];
      const nextLit = new Set(curLit);
      let moved = false;
      while (true) {
        const tr = nr + dr;
        const tc = nc + dc;
        if (tr < 0 || tr >= board.rows || tc < 0 || tc >= board.cols) break;
        const idx = tr * board.cols + tc;
        if (wallSet.has(idx) || nextLit.has(idx)) break;
        nr = tr;
        nc = tc;
        nextLit.add(idx);
        moved = true;
      }
      if (moved) {
        const res = dfs([nr, nc], nextLit, [...path, [dr, dc]]);
        if (res) return res;
      }
    }
    return null;
  }
  return dfs(pos, litSet, []);
}

function solveBolt(
  board: Array<{ r: number; c: number; len: number; dir: 'h' | 'v'; target?: boolean }>,
  positions: number[]
): Array<{ boltIdx: number; dir: -1 | 1 }> | null {
  const queue: Array<{ pos: number[]; moves: Array<{ boltIdx: number; dir: -1 | 1 }> }> = [
    { pos: [...positions], moves: [] },
  ];
  const visited = new Set<string>([positions.join(',')]);

  function getGrid(pos: number[]): number[][] {
    const g = Array.from({ length: 6 }, () => Array(6).fill(-1));
    board.forEach((b, i) => {
      for (let k = 0; k < b.len; k++) {
        const r = b.dir === 'h' ? b.r : pos[i] + k;
        const c = b.dir === 'h' ? pos[i] + k : b.c;
        g[r][c] = i;
      }
    });
    return g;
  }

  while (queue.length > 0) {
    const { pos, moves } = queue.shift()!;
    if (pos[0] === 4) return moves;
    if (moves.length >= 25) continue;

    const grid = getGrid(pos);
    for (let i = 0; i < board.length; i++) {
      const b = board[i];
      const p = pos[i];
      for (const d of [-1, 1] as const) {
        const np = p + d;
        if (np < 0 || np + b.len > 6) continue;
        const checkR = b.dir === 'h' ? b.r : d > 0 ? np + b.len - 1 : np;
        const checkC = b.dir === 'h' ? (d > 0 ? np + b.len - 1 : np) : b.c;
        if (grid[checkR][checkC] === -1) {
          const nextPos = [...pos];
          nextPos[i] = np;
          const key = nextPos.join(',');
          if (!visited.has(key)) {
            visited.add(key);
            queue.push({ pos: nextPos, moves: [...moves, { boltIdx: i, dir: d }] });
          }
        }
      }
    }
  }
  return null;
}

function solvePipeStep(grid: PipeCell[], n: number): { idx: number } | null {
  const curFlow = computePipeFlow(grid, n);
  if (curFlow.solved) return null;

  if (!curFlow.pressurized[0]) {
    for (let r = 1; r <= 3; r++) {
      const g = grid.map((c, i) => (i === 0 ? { ...c, rot: (c.rot + r) % 4 } : c));
      if (computePipeFlow(g, n).pressurized[0]) return { idx: 0 };
    }
  }

  const dirs: Array<[number, number, number, number]> = [
    [-1, 0, 0, 2],
    [0, 1, 1, 3],
    [1, 0, 2, 0],
    [0, -1, 3, 1],
  ];

  for (let i = 0; i < n * n; i++) {
    if (!curFlow.pressurized[i]) continue;
    const r = Math.floor(i / n);
    const c = i % n;
    const ports = getPipePorts(grid[i]);
    for (const [dr, dc, outDir, inDir] of dirs) {
      if (!ports[outDir]) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
      const nIdx = nr * n + nc;
      if (curFlow.pressurized[nIdx]) continue;
      for (let rot = 1; rot <= 3; rot++) {
        const g = grid.map((cell, idx) => (idx === nIdx ? { ...cell, rot: (cell.rot + rot) % 4 } : cell));
        if (computePipeFlow(g, n).pressurized[nIdx]) {
          return { idx: nIdx };
        }
      }
    }
  }

  let bestIdx = -1;
  let maxPress = curFlow.pressurized.filter(Boolean).length;
  for (let i = 0; i < n * n; i++) {
    for (let rot = 1; rot <= 3; rot++) {
      const g = grid.map((cell, idx) => (idx === i ? { ...cell, rot: (cell.rot + rot) % 4 } : cell));
      const count = computePipeFlow(g, n).pressurized.filter(Boolean).length;
      if (count > maxPress) {
        maxPress = count;
        bestIdx = i;
      }
    }
  }
  return bestIdx !== -1 ? { idx: bestIdx } : null;
}

function solveCoupledGears(dialValues: number[], n: number): number[] | null {
  if (dialValues.every((v) => v === 3)) return [];
  const queue: Array<{ dials: number[]; moves: number[] }> = [
    { dials: [...dialValues], moves: [] },
  ];
  const visited = new Set<string>([dialValues.join(',')]);

  while (queue.length > 0) {
    const { dials: cur, moves } = queue.shift()!;
    if (cur.every((v) => v === 3)) return moves;
    if (moves.length >= 14) continue;

    for (let i = 0; i < n; i++) {
      const next = [...cur];
      next[i] = (next[i] + 1) % 6;
      next[(i + 1) % n] = (next[(i + 1) % n] + 1) % 6;
      if (n >= 5) {
        next[(i + n - 1) % n] = (next[(i + n - 1) % n] + 1) % 6;
      }
      const key = next.join(',');
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ dials: next, moves: [...moves, i] });
      }
    }
  }
  return null;
}

function solveRings(rings: number[], ringCount: number): number[] | null {
  if (rings.every((x) => x === 0)) return [];
  const queue: Array<{ rings: number[]; moves: number[] }> = [
    { rings: [...rings], moves: [] },
  ];
  const visited = new Set<string>([rings.join(',')]);
  const step = ringCount === 4 ? 2 : 1;

  while (queue.length > 0) {
    const { rings: cur, moves } = queue.shift()!;
    if (cur.every((x) => x === 0)) return moves;
    if (moves.length >= 14) continue;

    for (let i = 0; i < ringCount; i++) {
      const next = [...cur];
      next[i] = (next[i] + step) % 8;
      next[(i + 1) % ringCount] = (next[(i + 1) % ringCount] + step) % 8;
      const key = next.join(',');
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ rings: next, moves: [...moves, i] });
      }
    }
  }
  return null;
}

function solveLightsOut(grid: boolean[][]): [number, number] | null {
  const n = grid.length;
  const size = n * n;
  const M: number[][] = Array.from({ length: size }, () => Array(size + 1).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const rowIdx = r * n + c;
      M[rowIdx][size] = grid[r][c] ? 0 : 1;
      for (const [dr, dc] of [
        [0, 0],
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
          M[nr * n + nc][rowIdx] = 1;
        }
      }
    }
  }
  let lead = 0;
  const pivotRow: number[] = Array(size).fill(-1);
  for (let col = 0; col < size && lead < size; col++) {
    let pivot = -1;
    for (let r = lead; r < size; r++) {
      if (M[r][col] === 1) {
        pivot = r;
        break;
      }
    }
    if (pivot === -1) continue;
    const temp = M[lead];
    M[lead] = M[pivot];
    M[pivot] = temp;
    pivotRow[col] = lead;
    for (let r = 0; r < size; r++) {
      if (r !== lead && M[r][col] === 1) {
        for (let k = 0; k <= size; k++) {
          M[r][k] ^= M[lead][k];
        }
      }
    }
    lead++;
  }
  for (let col = 0; col < size; col++) {
    const pr = pivotRow[col];
    if (pr !== -1 && M[pr][size] === 1) {
      return [Math.floor(col / n), col % n];
    }
  }
  return null;
}

function solveLabSynthesis(current: number[]): number[] | null {
  const targets = [3, 2, 4, 1];
  if (current.every((v, i) => v === targets[i])) return [];
  const queue: Array<{ levels: number[]; moves: number[] }> = [
    { levels: [...current], moves: [] },
  ];
  const visited = new Set<string>([current.join(',')]);

  while (queue.length > 0) {
    const { levels: cur, moves } = queue.shift()!;
    if (cur.every((v, i) => v === targets[i])) return moves;
    if (moves.length >= 12) continue;

    for (let i = 0; i < 4; i++) {
      const next = [...cur];
      next[i] = (next[i] + 1) % 5;
      if (i < 3) next[i + 1] = (next[i + 1] + 1) % 5;
      const key = next.join(',');
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ levels: next, moves: [...moves, i] });
      }
    }
  }
  return null;
}

const LASER_CANONICAL_SOLUTIONS: Record<number, Record<string, MirrorKind>> = {
  0: { '2,3': '\\', '5,3': '/', '5,0': '\\', '0,0': '/' },
  1: { '0,0': '\\', '5,0': '\\', '5,3': '/', '1,3': '/' },
};

const BALANCE_CANONICAL_SOLUTIONS: Array<Array<'bench' | 'right' | 'left'>> = [
  ['right', 'bench', 'right', 'bench', 'bench', 'right'],
  ['bench', 'right', 'right', 'left', 'right', 'right'],
];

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
  const [lang] = useAppLang();
  const symbolNames = lang === 'en' ? SYMBOLS_EN : SYMBOLS;
  const variant = puzzle.variant ?? 0;
  const psychTarget = puzzle.expectedDial ?? PSYCH_DIAL_ANSWER;
  const [statusMsg, setStatusMsg] = useState('');
  const [hintText, setHintText] = useState('');
  const [solvedAnim, setSolvedAnim] = useState(false);
  const [adBusy] = useState(false);
  const [adWatchedCount, setAdWatchedCount] = useState<number>(0);
  const [showAdPlayer, setShowAdPlayer] = useState(false);

  const triggerSuccess = useCallback(
    (msg?: string) => {
      setSolvedAnim(true);
      setStatusMsg(msg ?? tx('Mekanizma kilitlendi!', 'Mechanism unlocked!', lang));
      setTimeout(() => {
        onSolve();
      }, 550);
    },
    [lang, onSolve]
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

  // Visual action highlight states (guided moves unlocked via hints/ads)
  const [suggestedTankMove, setSuggestedTankMove] = useState<[number, number] | null>(null);
  const [suggestedCircuitDir, setSuggestedCircuitDir] = useState<[number, number] | null>(null);
  const [suggestedBoltMove, setSuggestedBoltMove] = useState<{ boltIdx: number; dir: -1 | 1 } | null>(null);
  const [suggestedPipeIdx, setSuggestedPipeIdx] = useState<number | null>(null);
  const [suggestedDialIdx, setSuggestedDialIdx] = useState<number | null>(null);
  const [suggestedRingIdx, setSuggestedRingIdx] = useState<number | null>(null);
  const [suggestedLaserCell, setSuggestedLaserCell] = useState<{ r: number; c: number; mirror: MirrorKind } | null>(null);
  const [suggestedMatrixCell, setSuggestedMatrixCell] = useState<[number, number] | null>(null);
  const [suggestedWeight, setSuggestedWeight] = useState<{ idx: number; target: 'bench' | 'right' | 'left' } | null>(null);
  const [suggestedLabIdx, setSuggestedLabIdx] = useState<number | null>(null);
  const [suggestedDigit, setSuggestedDigit] = useState<string | null>(null);

  // Handlers
  const handlePipeRotate = (idx: number) => {
    if (solvedAnim) return;
    const next = pipeGrid.map((c, i) => (i === idx ? { ...c, rot: (c.rot + 1) % 4 } : c));
    setPipeGrid(next);
    onSound('pipe', 310 + next[idx].rot * 75);
    if (suggestedPipeIdx !== null) {
      const nextStep = solvePipeStep(next, pipeSize);
      setSuggestedPipeIdx(nextStep?.idx ?? null);
    }
    if (computePipeFlow(next, pipeSize).solved) {
      setSuggestedPipeIdx(null);
      triggerSuccess(tx('Boru hattı basınçla bağlandı!', 'Pipe network pressurized and connected!', lang));
    }
  };

  const handleDigitPress = (d: string) => {
    if (solvedAnim) return;
    if (d === 'C') {
      setDigits('');
      setStatusMsg('');
      if (puzzle.expectedCode) {
        setSuggestedDigit(puzzle.expectedCode[0]);
      }
      onSound('digit', 320);
      return;
    }
    if (d === 'OK') {
      if (digits === puzzle.expectedCode) {
        setSuggestedDigit(null);
        triggerSuccess(tx('Mekanik şifre doğrulandı!', 'Mechanical passcode verified!', lang));
      } else {
        onSound('fail');
        setStatusMsg(
          tx(
            'Hatalı şifre! Notları ve duvar plakalarını kontrol et.',
            'Wrong code! Check your notes and wall plaques.',
            lang
          )
        );
        setDigits('');
        if (puzzle.expectedCode) {
          setSuggestedDigit(puzzle.expectedCode[0]);
        }
      }
      return;
    }
    if (digits.length < expectedLen) {
      const next = digits + d;
      setDigits(next);
      onSound('digit', 520 + Number(d) * 28);
      if (suggestedDigit !== null) {
        setSuggestedDigit(puzzle.expectedCode?.[next.length] ?? null);
      }
      if (next.length === expectedLen && next === puzzle.expectedCode) {
        setSuggestedDigit(null);
        triggerSuccess(tx('Mekanik şifre doğrulandı!', 'Mechanical passcode verified!', lang));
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
    if (suggestedDialIdx !== null) {
      if (puzzle.kind === 'psych_dial') {
        const mis = next.findIndex((v, i) => v !== psychTarget[i]);
        setSuggestedDialIdx(mis !== -1 ? mis : null);
      } else if (puzzle.kind === 'coupled_gears') {
        const sol = solveCoupledGears(next, gearCount);
        setSuggestedDialIdx(sol && sol.length > 0 ? sol[0] : null);
      }
    }
    if (puzzle.kind === 'coupled_gears' && next.every((v) => v === 3)) {
      setSuggestedDialIdx(null);
      triggerSuccess(tx('Tüm pirinç çarklar Elmas konumunda kilitlendi!', 'All brass gears locked on Diamond!', lang));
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
    if (suggestedRingIdx !== null) {
      const sol = solveRings(next, ringCount);
      setSuggestedRingIdx(sol && sol.length > 0 ? sol[0] : null);
    }
    if (next.every((v) => v === 0)) {
      setSuggestedRingIdx(null);
      triggerSuccess(
        tx(
          'Tüm eşmerkezli şifre halkaları üst çentikte hizalandı!',
          'All concentric cipher rings aligned at the top notch!',
          lang
        )
      );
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

    if (suggestedLaserCell !== null) {
      const sol = LASER_CANONICAL_SOLUTIONS[variant] ?? LASER_CANONICAL_SOLUTIONS[0];
      const targetKey = Object.keys(sol).find((k) => nextMap[k] !== sol[k]);
      if (targetKey) {
        const [tr, tc] = targetKey.split(',').map(Number);
        setSuggestedLaserCell({ r: tr, c: tc, mirror: sol[targetKey] });
      } else {
        setSuggestedLaserCell(null);
      }
    }

    if (traceLaserBeam(laserBoard, nextMap).solved) {
      setSuggestedLaserCell(null);
      triggerSuccess(tx('Tüm lazer sensörleri prizmalarla enerjilendi!', 'All laser sensors energized via prisms!', lang));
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

    if (suggestedMatrixCell !== null) {
      const nextCell = solveLightsOut(next);
      setSuggestedMatrixCell(nextCell);
    }

    if (next.every((row) => row.every(Boolean))) {
      setSuggestedMatrixCell(null);
      triggerSuccess(
        tx(
          'Sığınak güç matrisindeki tüm şalterler yeşile geçti!',
          'All switches in the bunker power matrix turned green!',
          lang
        )
      );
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

    if (suggestedWeight !== null) {
      const sol = BALANCE_CANONICAL_SOLUTIONS[Math.min(variant, BALANCE_CANONICAL_SOLUTIONS.length - 1)];
      const mismatchIdx = sol.findIndex((z, i) => next[i] !== z);
      setSuggestedWeight(mismatchIdx !== -1 ? { idx: mismatchIdx, target: sol[mismatchIdx] } : null);
    }

    let leftExtra = 0;
    let rightTotal = 0;
    balanceSpec.weights.forEach((w, i) => {
      if (next[i] === 'left') leftExtra += w;
      else if (next[i] === 'right') rightTotal += w;
    });
    if (balanceSpec.leftFixed + leftExtra === rightTotal) {
      setSuggestedWeight(null);
      triggerSuccess(
        tx(
          `Pirinç terazi ${rightTotal} kg’da tam dengeye oturdu!`,
          `Brass balance scale leveled perfectly at ${rightTotal} kg!`,
          lang
        )
      );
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

    if (suggestedLabIdx !== null) {
      const sol = solveLabSynthesis(next);
      setSuggestedLabIdx(sol && sol.length > 0 ? sol[0] : null);
    }

    if (next.every((v, i) => v === LAB_SYNTHESIS_TARGETS[i])) {
      setSuggestedLabIdx(null);
      triggerSuccess(
        tx(
          '5139 Biyo-Serum başarıyla sentezlendi! Laboratuvar kasası ve Kat 11 erişimi açıldı.',
          '5139 Bio-Serum synthesized! Lab vault and Floor 11 access unlocked.',
          lang
        )
      );
    }
  };

  const handleDialConfirm = () => {
    if (dialValues.every((v, i) => v === psychTarget[i])) {
      triggerSuccess(tx('Saat çarkı kilidi açıldı!', 'Clockwork gear lock opened!', lang));
    } else {
      onSound('fail');
      setStatusMsg(
        tx(
          'Semboller uymadı. Oda 501’deki duvar resmini SONDAN BAŞA oku.',
          'Symbols don’t match. Read the Room 501 mural IN REVERSE.',
          lang
        )
      );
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
      setStatusMsg(
        tx(
          'Bu ok yalnızca boş yuvaya kayabilir veya tek bir karşı okun üzerinden atlayabilir.',
          'This arrow can only slide into an empty slot or jump over one opposite arrow.',
          lang
        )
      );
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
      triggerSuccess(tx('Tüm pirinç oklar karşı tarafta kilitlendi!', 'All brass arrows locked on the opposite side!', lang));
      return;
    }

    if (suggestedArrow !== null) {
      const nextOpt = solveOptimalArrowMove(next, arrowCountEach);
      setSuggestedArrow(nextOpt);
      if (nextOpt !== null) {
        const arrowSym = next[nextOpt] === 'R' ? '▶' : '◀';
        setHintText(
          tx(
            `${nextOpt + 1}. yuvadaki "${arrowSym}" okuna tıkla`,
            `Click the "${arrowSym}" arrow in slot #${nextOpt + 1}`,
            lang
          )
        );
      } else {
        setHintText(
          tx(
            'Tıkandın! Lütfen "Baştan Başla" butonuna bas.',
            'Dead end! Press the "Restart" button.',
            lang
          )
        );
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

      if (suggestedBoltMove !== null) {
        const nextSol = solveBolt(boltTemplate, next);
        setSuggestedBoltMove(nextSol && nextSol.length > 0 ? nextSol[0] : null);
      }

      if (selectedBolt === 0 && finalPos === 4) {
        setSuggestedBoltMove(null);
        triggerSuccess(tx('Ana kızıl sürgü çıkış kanalına oturdu!', 'Main crimson bolt slid into the exit chute!', lang));
      }
    },
    [solvedAnim, boltTemplate, selectedBolt, boltPositions, boltGrid, onSound, triggerSuccess, lang, suggestedBoltMove]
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
        setStatusMsg(tx('O yöne giden açık devre hücresi kalmadı.', 'No open circuit cells left in that direction.', lang));
        return;
      }

      setStatusMsg('');
      setCircuitHistory((h) => [...h, { pos: sparkPos, lit: Array.from(litCells) }]);
      setSparkPos([nr, nc]);
      setLitCells(nextLit);
      onSound('pipe', 420 + nextLit.size * 22);

      if (suggestedCircuitDir !== null) {
        const nextSol = solveCircuit([nr, nc], nextLit, circuitSpec);
        setSuggestedCircuitDir(nextSol && nextSol.length > 0 ? nextSol[0] : null);
      }

      if (nextLit.size === circuitOpenTotal) {
        setSuggestedCircuitDir(null);
        triggerSuccess(tx('Tüm devre kanalları enerjiyle doldu!', 'All circuit channels fully energized!', lang));
      }
    },
    [solvedAnim, sparkPos, litCells, circuitSpec, circuitWallSet, circuitOpenTotal, onSound, triggerSuccess, lang, suggestedCircuitDir]
  );

  const handleTankClick = (idx: number) => {
    if (solvedAnim) return;
    if (selectedTank === null) {
      if (tanks[idx] === 0) {
        onSound('fail');
        setStatusMsg(tx('Boş kazandan sıvı aktarılamaz.', 'Cannot pour from an empty tank.', lang));
        return;
      }
      setSelectedTank(idx);
      setStatusMsg(
        tx(
          `Kazan ${idx + 1} seçildi — aktarmak istediğin hedef kazana tıkla.`,
          `Tank ${idx + 1} selected — click the target tank to pour into.`,
          lang
        )
      );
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
      setStatusMsg(tx('Hedef kazan tamamen dolu.', 'Target tank is completely full.', lang));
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

    if (suggestedTankMove !== null) {
      const nextMoves = solveBoilerTanks(next, tankSpec.caps, tankSpec.target);
      if (nextMoves && nextMoves.length > 0) {
        const [nextFrom, nextTo] = nextMoves[0];
        setSuggestedTankMove([nextFrom, nextTo]);
        setHintText(
          tx(
            `Sıradaki: Kazan ${nextFrom + 1} (${tankSpec.caps[nextFrom]}L) ➔ Kazan ${nextTo + 1} (${tankSpec.caps[nextTo]}L) (parlayan kazanlara tıkla). Kalan: ${nextMoves.length} hamle.`,
            `Next: Tank ${nextFrom + 1} (${tankSpec.caps[nextFrom]}L) ➔ Tank ${nextTo + 1} (${tankSpec.caps[nextTo]}L) (click highlighted tanks). Remaining: ${nextMoves.length} moves.`,
            lang
          )
        );
      } else {
        setSuggestedTankMove(null);
      }
    }

    if (next[0] === tankSpec.target[0] && next[1] === tankSpec.target[1]) {
      setSuggestedTankMove(null);
      triggerSuccess(
        tx(
          `Kazan basıncı ${tankSpec.target[0]}L + ${tankSpec.target[1]}L olarak dengelendi!`,
          `Boiler pressure balanced at ${tankSpec.target[0]}L + ${tankSpec.target[1]}L!`,
          lang
        )
      );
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
            <span>{tx('Mekanik Kilit Paneli', 'Mechanical Lock Panel', lang)}</span>
            <span aria-hidden="true">·</span>
            <span>
              {variant >= 2
                ? tx('Usta Seviye', 'Master Tier', lang)
                : variant === 1
                ? tx('Zor Seviye', 'Hard Tier', lang)
                : tx('Standart', 'Standard', lang)}
            </span>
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
                <span className="text-[#6ee7b7]">{tx('Giriş (Sol Üst) ➔', 'Inlet (Top Left) ➔', lang)}</span>
                <span className={pipeState.solved ? 'text-[#a7f3d0]' : 'text-[#d49a4c]'}>
                  {tx('➔ Çıkış (Sağ Alt)', '➔ Outlet (Bottom Right)', lang)}
                </span>
              </div>
              <div
                className={`grid gap-1 rounded-lg border-2 border-[#5c4024] bg-[#0e0b08] p-2 ${
                  pipeSize === 7 ? 'grid-cols-7' : pipeSize === 6 ? 'grid-cols-6' : 'grid-cols-5'
                }`}
              >
                {pipeGrid.map((cell, idx) => {
                  const isSuggested = suggestedPipeIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handlePipeRotate(idx)}
                      className={`relative overflow-hidden rounded border transition-all active:scale-95 ${
                        pipeSize === 7
                          ? 'h-10 w-10 sm:h-11 sm:w-11'
                          : pipeSize === 6
                          ? 'h-11 w-11 sm:h-12 sm:w-12'
                          : 'h-12 w-12 sm:h-14 sm:w-14'
                      } ${
                        isSuggested
                          ? 'scale-105 border-[#4ade80] ring-4 ring-[#4ade80] shadow-[0_0_18px_rgba(74,222,128,0.8)] animate-pulse'
                          : pipeState.pressurized[idx]
                          ? 'border-[#34d399]/75 bg-[#0d1f18]'
                          : 'border-[#3b2c1d] bg-[#1b1510] hover:border-[#d49a4c]'
                      }`}
                    >
                      <PipeTileSvg cell={cell} pressurized={pipeState.pressurized[idx]} />
                      {isSuggested && (
                        <span className="absolute bottom-0.5 right-0.5 z-10 rounded border border-[#34d399] bg-[#064e3b] px-1 text-[9px] font-bold text-[#a7f3d0] shadow">
                          {tx('Çevir', 'Turn', lang)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPipeGrid(generatePipeBoard(pipeSize))}
                  className="rounded-md border border-[#614426] bg-[#211810] px-3 py-1.5 text-xs text-[#d6b88d] hover:text-white"
                >
                  {tx('Yeni Boru Düzeni', 'New Pipe Layout', lang)}
                </button>
                <span className="text-xs text-[#a8957e]">
                  {tx('Borulara tıklayıp 90° döndür', 'Click pipes to rotate 90°', lang)}
                </span>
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
                  const isSuggested = suggestedDialIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleDialRotate(idx)}
                      className={`relative flex flex-col items-center gap-1 rounded-lg border p-2 transition-all hover:border-[#d49a4c] ${
                        isSuggested
                          ? 'scale-105 border-[#4ade80] bg-[#1a2e22] ring-4 ring-[#4ade80] shadow-[0_0_18px_rgba(74,222,128,0.8)] animate-pulse'
                          : 'border-[#4c351e] bg-[#1e1711]'
                      }`}
                    >
                      {isSuggested && (
                        <span className="absolute -top-2.5 rounded border border-[#4ade80] bg-[#064e3b] px-1.5 py-0.5 text-[9px] font-bold text-[#a7f3d0] shadow animate-pulse">
                          {tx('✦ Çevir', '✦ Turn', lang)}
                        </span>
                      )}
                      <div className="relative flex items-center justify-center">
                        <BrassGearSvg rotationDeg={symIdx * 60} active={lockedGreen || isSuggested} />
                        <div className={`pointer-events-none absolute ${lockedGreen || isSuggested ? 'text-[#a7f3d0]' : 'text-[#fde68a]'}`}>
                          <SymbolIcon kind={symIdx} />
                        </div>
                      </div>
                      <span className="font-mono-num text-[11px] font-semibold text-[#e6d1b3]">
                        {symbolNames[symIdx]}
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
                  {tx('Çarkları Kilitle', 'Lock Gears', lang)}
                </button>
              ) : (
                <p className="max-w-md text-center text-xs text-[#c7b296]">
                  {gearCount === 6
                    ? tx(
                        'Altılı usta çark mekanizması: Bir çarkı çevirmek iki yanındaki çarkı da (+1) döndürür. Hedef: Altısı da Elmas.',
                        '6-gear master mechanism: Turning a gear also turns both neighbors (+1). Goal: All 6 set to Diamond.',
                        lang
                      )
                    : gearCount === 5
                    ? tx(
                        'Beşli kenetli mekanizma: Bir çarkı çevirmek hem solundaki hem sağındaki çarkı (+1) döndürür. Hedef: Beşi de Elmas.',
                        '5-gear coupled mechanism: Turning a gear turns both its left and right neighbors (+1). Goal: All 5 set to Diamond.',
                        lang
                      )
                    : tx(
                        'Çarklar birbirine kenetli: Bir çarkı döndürmek sağındaki çarkı da (+1) çevirir. Hedef: Dördü de Elmas.',
                        'Gears are coupled: Turning a gear also turns the next gear (+1). Goal: All 4 set to Diamond.',
                        lang
                      )}
                </p>
              )}
            </div>
          )}

          {/* 3. Machinarium Arrow Swap (3v3 / 4v4 Brass & Copper Pegs) */}
          {puzzle.kind === 'arrow_swap' && (
            <div className="flex w-full flex-col items-center gap-4">
              <div className="flex w-full items-center justify-between px-2 font-mono-num text-xs text-[#b5976d]">
                <span>{tx('Hedef: Tüm ◀ solda · Tüm ▶ sağda', 'Goal: All ◀ left · All ▶ right', lang)}</span>
                <span>{tx('Hamle:', 'Moves:', lang)} {arrowHistory.length}</span>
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
                        const arrowSym = prev[nextOpt] === 'R' ? '▶' : '◀';
                        setHintText(
                          tx(
                            `${nextOpt + 1}. yuvadaki "${arrowSym}" okuna tıkla`,
                            `Click the "${arrowSym}" arrow in slot #${nextOpt + 1}`,
                            lang
                          )
                        );
                      }
                    }
                    onSound('click', 340);
                  }}
                  className="rounded-md border border-[#614426] bg-[#211810] px-4 py-1.5 text-xs text-[#d6b88d] hover:text-white disabled:opacity-40"
                >
                  {tx('Geri Al', 'Undo', lang)}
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
                  {tx('Baştan Başla', 'Restart', lang)}
                </button>
              </div>
            </div>
          )}

          {/* 4. Machinarium Sliding Bolt (6x6 Rush Hour Steel Lock) */}
          {puzzle.kind === 'sliding_bolt' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#c7b296]">
                <span>{tx('Kızıl Sürgüyü Sağ Çıkışa Kaydır', 'Slide Crimson Bolt to Right Exit', lang)}</span>
                <span>{tx('Hamle:', 'Moves:', lang)} {boltHistory.length}</span>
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
                    const isSuggestedPiece = suggestedBoltMove && blockIdx === suggestedBoltMove.boltIdx;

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
                      if (isSuggestedPiece) {
                        blockStyle += ' ring-4 ring-[#4ade80] shadow-[0_0_18px_rgba(74,222,128,0.85)] animate-pulse border-[#4ade80] z-20';
                      }
                    }

                    return (
                      <button
                        key={cellIdx}
                        type="button"
                        onClick={() => handleBoltCellClick(r, c)}
                        className={`flex h-11 w-11 items-center justify-center rounded border-2 font-mono-num text-xs font-bold transition-all sm:h-12 sm:w-12 ${blockStyle}`}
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
                      className={`rounded-md border px-4 py-2 text-xs font-semibold transition-all ${
                        suggestedBoltMove && selectedBolt === suggestedBoltMove.boltIdx && suggestedBoltMove.dir === -1
                          ? 'border-[#4ade80] bg-[#065f46] text-white ring-4 ring-[#4ade80] shadow-[0_0_16px_rgba(74,222,128,0.8)] animate-pulse'
                          : 'border-[#d49a4c] bg-[#2c1e12] text-[#fde68a] hover:bg-[#452c18]'
                      }`}
                    >
                      {tx('◀ Sola Kaydır', '◀ Slide Left', lang)}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSelectedBolt(1)}
                      className={`rounded-md border px-4 py-2 text-xs font-semibold transition-all ${
                        suggestedBoltMove && selectedBolt === suggestedBoltMove.boltIdx && suggestedBoltMove.dir === 1
                          ? 'border-[#4ade80] bg-[#065f46] text-white ring-4 ring-[#4ade80] shadow-[0_0_16px_rgba(74,222,128,0.8)] animate-pulse'
                          : 'border-[#d49a4c] bg-[#2c1e12] text-[#fde68a] hover:bg-[#452c18]'
                      }`}
                    >
                      {tx('Sağa Kaydır ▶', 'Slide Right ▶', lang)}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => moveSelectedBolt(-1)}
                      className={`rounded-md border px-4 py-2 text-xs font-semibold transition-all ${
                        suggestedBoltMove && selectedBolt === suggestedBoltMove.boltIdx && suggestedBoltMove.dir === -1
                          ? 'border-[#4ade80] bg-[#065f46] text-white ring-4 ring-[#4ade80] shadow-[0_0_16px_rgba(74,222,128,0.8)] animate-pulse'
                          : 'border-[#5eead4] bg-[#102e2b] text-[#99f6e4] hover:bg-[#17423e]'
                      }`}
                    >
                      {tx('▲ Yukarı Kaydır', '▲ Slide Up', lang)}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSelectedBolt(1)}
                      className={`rounded-md border px-4 py-2 text-xs font-semibold transition-all ${
                        suggestedBoltMove && selectedBolt === suggestedBoltMove.boltIdx && suggestedBoltMove.dir === 1
                          ? 'border-[#4ade80] bg-[#065f46] text-white ring-4 ring-[#4ade80] shadow-[0_0_16px_rgba(74,222,128,0.8)] animate-pulse'
                          : 'border-[#5eead4] bg-[#102e2b] text-[#99f6e4] hover:bg-[#17423e]'
                      }`}
                    >
                      {tx('Aşağı Kaydır ▼', 'Slide Down ▼', lang)}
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
                  {tx('Geri Al', 'Undo', lang)}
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
                  {tx('Sıfırla', 'Reset', lang)}
                </button>
              </div>
              <span className="text-xs text-[#a8957e]">
                {tx(
                  'Parçaya tıkla ve boş hücreye ya da ok düğmelerine bas (Yön tuşları da çalışır)',
                  'Click a piece and press an empty cell or arrow buttons (Keyboard arrows work too)',
                  lang
                )}
              </span>
            </div>
          )}

          {/* 5. Machinarium Circuit Slide (5x5 Greenhouse Illumination) */}
          {puzzle.kind === 'circuit_slide' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#a7f3d0]">
                <span>{tx('Aydınlatılan:', 'Lit:', lang)} {litCells.size} / {circuitOpenTotal}</span>
                <span className="text-[#c7b296]">{tx('Hamle:', 'Moves:', lang)} {circuitHistory.length}</span>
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
                  className={`rounded-md border px-3.5 py-2 text-xs font-semibold transition-all ${
                    suggestedCircuitDir && suggestedCircuitDir[0] === -1 && suggestedCircuitDir[1] === 0
                      ? 'scale-105 border-[#4ade80] bg-[#065f46] text-white ring-4 ring-[#4ade80] shadow-[0_0_18px_rgba(74,222,128,0.8)] animate-pulse'
                      : 'border-[#d49a4c] bg-[#2c1e12] text-[#fde68a] hover:bg-[#452c18]'
                  }`}
                >
                  {tx('▲ Yukarı', '▲ Up', lang)}
                </button>
                <button
                  type="button"
                  onClick={() => slideCircuit(1, 0)}
                  className={`rounded-md border px-3.5 py-2 text-xs font-semibold transition-all ${
                    suggestedCircuitDir && suggestedCircuitDir[0] === 1 && suggestedCircuitDir[1] === 0
                      ? 'scale-105 border-[#4ade80] bg-[#065f46] text-white ring-4 ring-[#4ade80] shadow-[0_0_18px_rgba(74,222,128,0.8)] animate-pulse'
                      : 'border-[#d49a4c] bg-[#2c1e12] text-[#fde68a] hover:bg-[#452c18]'
                  }`}
                >
                  {tx('▼ Aşağı', '▼ Down', lang)}
                </button>
                <button
                  type="button"
                  onClick={() => slideCircuit(0, -1)}
                  className={`rounded-md border px-3.5 py-2 text-xs font-semibold transition-all ${
                    suggestedCircuitDir && suggestedCircuitDir[0] === 0 && suggestedCircuitDir[1] === -1
                      ? 'scale-105 border-[#4ade80] bg-[#065f46] text-white ring-4 ring-[#4ade80] shadow-[0_0_18px_rgba(74,222,128,0.8)] animate-pulse'
                      : 'border-[#d49a4c] bg-[#2c1e12] text-[#fde68a] hover:bg-[#452c18]'
                  }`}
                >
                  {tx('◀ Sol', '◀ Left', lang)}
                </button>
                <button
                  type="button"
                  onClick={() => slideCircuit(0, 1)}
                  className={`rounded-md border px-3.5 py-2 text-xs font-semibold transition-all ${
                    suggestedCircuitDir && suggestedCircuitDir[0] === 0 && suggestedCircuitDir[1] === 1
                      ? 'scale-105 border-[#4ade80] bg-[#065f46] text-white ring-4 ring-[#4ade80] shadow-[0_0_18px_rgba(74,222,128,0.8)] animate-pulse'
                      : 'border-[#d49a4c] bg-[#2c1e12] text-[#fde68a] hover:bg-[#452c18]'
                  }`}
                >
                  {tx('▶ Sağ', '▶ Right', lang)}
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
                  {tx('Geri Al', 'Undo', lang)}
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
                  {tx('Sıfırla', 'Reset', lang)}
                </button>
              </div>
              <span className="text-xs text-[#a8957e]">
                {tx(
                  'Kıvılcım duvara veya yanmış hücreye çarpana kadar kayar — her kareyi yak',
                  'The spark slides until hitting a wall or lit cell — light every square',
                  lang
                )}
              </span>
            </div>
          )}

          {/* 6. Machinarium Boiler Pressure Tanks (3 Sight-Glass Copper Tanks) */}
          {puzzle.kind === 'boiler_tanks' && (
            <div className="flex w-full flex-col items-center gap-4">
              <div className="flex w-full items-center justify-between px-2 font-mono-num text-xs text-[#fde68a]">
                <span>
                  {tx(
                    `Hedef: Kazan 1 = ${tankSpec.target[0]} L · Kazan 2 = ${tankSpec.target[1]} L`,
                    `Goal: Tank 1 = ${tankSpec.target[0]} L · Tank 2 = ${tankSpec.target[1]} L`,
                    lang
                  )}
                </span>
                <span className="text-[#c7b296]">{tx('Hamle:', 'Moves:', lang)} {tankHistory.length}</span>
              </div>

              <div className="grid grid-cols-3 gap-4 rounded-lg border-2 border-[#5c4024] bg-[#0e0b08] px-6 py-4">
                {tanks.map((amount, idx) => {
                  const cap = tankSpec.caps[idx];
                  const pct = Math.round((amount / cap) * 100);
                  const isSel = selectedTank === idx;
                  const targetMatched = idx < 2 && amount === tankSpec.target[idx];
                  const isSource = suggestedTankMove && suggestedTankMove[0] === idx;
                  const isTarget = suggestedTankMove && suggestedTankMove[1] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleTankClick(idx)}
                      className={`relative flex flex-col items-center gap-2 rounded-lg border-2 p-3 transition-all ${
                        isSource
                          ? 'scale-105 border-[#fbbf24] bg-[#2e1e0f] ring-4 ring-[#fbbf24] shadow-[0_0_20px_rgba(251,191,36,0.9)] animate-pulse'
                          : isTarget
                          ? 'scale-105 border-[#38bdf8] bg-[#0c2b3b] ring-4 ring-[#38bdf8] shadow-[0_0_20px_rgba(56,189,248,0.9)] animate-pulse'
                          : isSel
                          ? 'border-[#fbbf24] bg-[#2e1e0f]'
                          : targetMatched
                          ? 'border-[#34d399] bg-[#0d261e]'
                          : 'border-[#4a3520] bg-[#1a130d] hover:border-[#d49a4c]'
                      }`}
                    >
                      {isSource && (
                        <span className="font-mono-num absolute -top-3 rounded border border-[#fbbf24] bg-[#2e1e0f] px-1.5 py-0.5 text-[10px] font-bold text-[#fbbf24] shadow animate-pulse">
                          {tx('1. Aktar', '1. Pour', lang)}
                        </span>
                      )}
                      {isTarget && (
                        <span className="font-mono-num absolute -top-3 rounded border border-[#38bdf8] bg-[#0c2b3b] px-1.5 py-0.5 text-[10px] font-bold text-[#38bdf8] shadow animate-pulse">
                          {tx('2. Hedef', '2. Target', lang)}
                        </span>
                      )}
                      <span className="font-mono-num text-xs font-semibold text-[#d6c7b2]">
                        {tx(`Kazan ${idx + 1}`, `Tank ${idx + 1}`, lang)}
                      </span>
                      <div className="relative flex h-36 w-14 flex-col justify-end overflow-hidden rounded border-2 border-[#8c6233] bg-[#0b0907]">
                        <div
                          style={{ height: `${pct}%` }}
                          className={`w-full transition-all duration-300 ${
                            targetMatched ? 'bg-[#10b981]' : isSource ? 'bg-[#f59e0b]' : isTarget ? 'bg-[#0284c7]' : 'bg-[#d97706]'
                          }`}
                        />
                        <span className="font-mono-num absolute inset-0 flex items-center justify-center text-sm font-bold text-white drop-shadow">
                          {amount} L
                        </span>
                      </div>
                      <span className="font-mono-num text-xs text-[#b5976d]">
                        {tx(`Kapasite: ${cap} L`, `Capacity: ${cap} L`, lang)}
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
                  {tx('Geri Al', 'Undo', lang)}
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
                  {tx('Baştan Başla', 'Restart', lang)}
                </button>
              </div>
              <span className="text-xs text-[#a8957e]">
                {tx(
                  'Önce dolu kazana, sonra boşaltmak istediğin hedef kazana tıkla',
                  'Click the source tank first, then click the target tank to pour into',
                  lang
                )}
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
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => {
                  const isSuggestedKey = suggestedDigit === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleDigitPress(k)}
                      className={`font-mono-num h-12 w-16 rounded-lg border-2 text-base font-bold transition-all ${
                        isSuggestedKey
                          ? 'scale-105 border-[#38bdf8] ring-4 ring-[#38bdf8] bg-[#16384c] text-white shadow-[0_0_18px_rgba(56,189,248,0.9)] animate-pulse'
                          : k === 'OK'
                          ? 'border-[#34d399] bg-[#0d3b2e] text-[#a7f3d0] hover:bg-[#114d3c]'
                          : k === 'C'
                          ? 'border-[#991b1b] bg-[#361113] text-[#fca5a5] hover:bg-[#4c181a]'
                          : 'border-[#5c4024] bg-[#241b13] text-[#f3e5d0] hover:border-[#d49a4c]'
                      }`}
                    >
                      {k}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 8. Basement: Concentric Ring Align */}
          {puzzle.kind === 'ring_align' && (
            <div className="flex w-full flex-col items-center gap-3">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#c7b296]">
                <span>{tx('Halka Çentiklerini Üst Okta (12 Yönü) Birleştir', 'Align Ring Notches at Top Pointer (12 O’clock)', lang)}</span>
                <span>{tx('Hamle:', 'Moves:', lang)} {ringHistory.length}</span>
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
                    const isSuggested = suggestedRingIdx === idx;
                    return (
                      <g key={idx}>
                        <circle
                          cx="120"
                          cy="120"
                          r={radius}
                          fill="none"
                          stroke={isSuggested ? '#4ade80' : aligned ? '#34d399' : '#855825'}
                          strokeWidth={isSuggested ? '14' : '12'}
                          strokeDasharray={isSuggested ? '8 4' : undefined}
                        />
                        <circle
                          cx="120"
                          cy="120"
                          r={radius}
                          fill="none"
                          stroke={isSuggested ? '#86efac' : aligned ? '#a7f3d0' : '#d49a4c'}
                          strokeWidth="2"
                          strokeDasharray="6 10"
                        />
                        <circle
                          cx={mx}
                          cy={my}
                          r={isSuggested ? '9' : '7'}
                          fill={isSuggested ? '#4ade80' : aligned ? '#6ee7b7' : '#fde68a'}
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
                  const isSuggested = suggestedRingIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleRingClick(idx)}
                      className={`relative font-mono-num min-h-[44px] rounded-lg border-2 px-3 py-2 text-xs font-bold transition-all ${
                        isSuggested
                          ? 'border-[#4ade80] bg-[#064e3b] text-white ring-4 ring-[#4ade80] shadow-[0_0_18px_rgba(74,222,128,0.9)] animate-pulse'
                          : aligned
                          ? 'border-[#34d399] bg-[#0d2e23] text-[#a7f3d0]'
                          : 'border-[#785129] bg-[#241b13] text-[#fde68a] hover:border-[#fbbf24]'
                      }`}
                    >
                      {isSuggested && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded border border-[#4ade80] bg-[#064e3b] px-1.5 py-0.2 text-[9px] font-bold text-[#4ade80] shadow">
                          {tx('✦ Çevir', '✦ Turn', lang)}
                        </span>
                      )}
                      {tx(`Halka ${idx + 1}`, `Ring ${idx + 1}`, lang)} · {val * 45}°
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
                  {tx('Geri Al', 'Undo', lang)}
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
                  {tx('Sıfırla', 'Reset', lang)}
                </button>
              </div>
              <span className="text-center text-xs text-[#a8957e]">
                {ringCount === 4
                  ? tx(
                      '4’lü kolay kenetli halka: Bir halkayı çevirmek yalnızca bir sonraki halkayı da +90° döndürür.',
                      '4-ring coupled lock: Turning one ring also turns the next ring by +90°.',
                      lang
                    )
                  : tx(
                      '3’lü kenetli halka: Bir halkayı çevirmek bir sonraki halkayı da +45° döndürür.',
                      '3-ring coupled lock: Turning one ring also turns the next ring by +45°.',
                      lang
                    )}
              </span>
            </div>
          )}

          {/* 9. Basement: Laser & Prism Mirror Network */}
          {puzzle.kind === 'laser_mirrors' && (
            <div className="flex w-full flex-col items-center gap-3">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#a7f3d0]">
                <span>
                  {tx('Sensör:', 'Sensor:', lang)} {laserTrace.hitCheckpoints.size} / {laserBoard.checkpoints.length}
                </span>
                <span className="text-[#c7b296]">
                  {tx('Tıklayarak / veya \\ Prizma Yerleştir', 'Click to Place / or \\ Prism', lang)}
                </span>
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
                    const isSuggested = suggestedLaserCell && suggestedLaserCell.r === r && suggestedLaserCell.c === c;

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={isWall || isCp}
                        onClick={() => handleLaserCellClick(r, c)}
                        className={`relative z-10 flex h-11 w-11 items-center justify-center rounded border-2 font-mono-num text-lg font-bold transition-all sm:h-12 sm:w-12 ${
                          isSuggested
                            ? 'border-[#4ade80] bg-[#064e3b] text-[#4ade80] ring-4 ring-[#4ade80] shadow-[0_0_18px_rgba(74,222,128,0.95)] animate-pulse z-30'
                            : isWall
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
                        {isSuggested && !mirror && (
                          <span className="absolute -top-2.5 rounded border border-[#4ade80] bg-[#064e3b] px-1 text-[9px] font-bold text-[#4ade80] shadow">
                            {suggestedLaserCell.mirror}
                          </span>
                        )}
                        {isWall ? '■' : isCp ? '◈' : mirror ?? (isSuggested ? suggestedLaserCell.mirror : isEmitter ? '➤' : '')}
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
                  {tx('Aynaları Temizle', 'Clear Mirrors', lang)}
                </button>
                <span className="text-xs text-[#a8957e]">
                  {tx(
                    'Işın ➤ girişinden çıkar — tüm ◈ sensörlerini aynı anda vur',
                    'Beam starts at ➤ — hit all ◈ sensors simultaneously',
                    lang
                  )}
                </span>
              </div>
            </div>
          )}

          {/* 10. Basement: Toggle Power Switch Matrix */}
          {puzzle.kind === 'toggle_matrix' && (
            <div className="flex w-full flex-col items-center gap-3">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#a7f3d0]">
                <span>
                  {tx('Aktif Şalter:', 'Active Switches:', lang)} {matrixGrid.flat().filter(Boolean).length} / {matrixSize * matrixSize}
                </span>
                <span className="text-[#c7b296]">{tx('Hamle:', 'Moves:', lang)} {matrixHistory.length}</span>
              </div>

              <div
                className={`grid gap-1.5 rounded-lg border-2 border-[#5c4024] bg-[#0e0b08] p-2.5 ${
                  matrixSize === 5 ? 'grid-cols-5' : 'grid-cols-4'
                }`}
              >
                {matrixGrid.map((row, r) =>
                  row.map((on, c) => {
                    const isSuggested =
                      suggestedMatrixCell &&
                      suggestedMatrixCell[0] === r &&
                      suggestedMatrixCell[1] === c;
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onClick={() => handleMatrixCellClick(r, c)}
                        className={`relative flex items-center justify-center rounded-md border-2 font-mono-num text-sm font-bold transition-all active:scale-95 ${
                          matrixSize === 5 ? 'h-11 w-11 sm:h-12 sm:w-12' : 'h-12 w-12 sm:h-14 sm:w-14'
                        } ${
                          isSuggested
                            ? 'border-[#4ade80] bg-[#064e3b] text-white ring-4 ring-[#4ade80] shadow-[0_0_18px_rgba(74,222,128,0.95)] animate-pulse z-20'
                            : on
                            ? 'border-[#34d399] bg-[#064e3b] text-[#a7f3d0]'
                            : 'border-[#4a3520] bg-[#1a130d] text-[#78624a] hover:border-[#d49a4c]'
                        }`}
                      >
                        {isSuggested && (
                          <span className="absolute -top-2 rounded border border-[#4ade80] bg-[#064e3b] px-1 text-[8px] font-bold text-[#4ade80] shadow">
                            ✦
                          </span>
                        )}
                        {on ? 'I' : 'O'}
                      </button>
                    );
                  })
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
                  {tx('Geri Al', 'Undo', lang)}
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
                  {tx('Sıfırla', 'Reset', lang)}
                </button>
              </div>
              <span className="text-center text-xs text-[#a8957e]">
                {tx(
                  'Her şalter kendisiyle birlikte 4 komşusunu da tersine çevirir — hepsini yeşil (I) yap',
                  'Each switch toggles itself and its 4 neighbors — turn all green (I)',
                  lang
                )}
              </span>
            </div>
          )}

          {/* 11. Basement: Twin-Pan Brass Counterweight Balance Scale */}
          {puzzle.kind === 'balance_scale' && (
            <div className="flex w-full flex-col items-center gap-4">
              <div className="flex w-full items-center justify-between px-2 font-mono-num text-xs text-[#fde68a]">
                <span>{tx('Sol Kefe:', 'Left Pan:', lang)} {balanceTotals.leftTotal} kg</span>
                <span className="text-[#c7b296]">
                  {tx('Fark:', 'Diff:', lang)} {Math.abs(balanceTotals.leftTotal - balanceTotals.rightTotal)} kg
                </span>
                <span className="text-[#a7f3d0]">{tx('Sağ Kefe:', 'Right Pan:', lang)} {balanceTotals.rightTotal} kg</span>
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
                  <span className="text-[#fbbf24]">{tx('Sabit Yük:', 'Fixed Load:', lang)} {balanceSpec.leftFixed} kg</span>
                  <span className="text-[#6ee7b7]">{tx('Hedef: İki kefe eşit olmalı', 'Goal: Both pans must match', lang)}</span>
                </div>
              </div>

              {/* Brass Weights Selector */}
              <div className="grid w-full grid-cols-3 gap-2 sm:grid-cols-6">
                {balanceSpec.weights.map((w, idx) => {
                  const zone = weightZones[idx];
                  const isSuggested = suggestedWeight && suggestedWeight.idx === idx;
                  const targetLabel = isSuggested
                    ? suggestedWeight.target === 'right'
                      ? tx('➔ Sağ Kefe', '➔ Right Pan', lang)
                      : suggestedWeight.target === 'left'
                      ? tx('➔ Sol Kefe', '➔ Left Pan', lang)
                      : tx('➔ Tezgâh', '➔ Bench', lang)
                    : null;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleWeightToggle(idx)}
                      className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-lg border-2 p-2 transition-all ${
                        isSuggested
                          ? 'border-[#4ade80] bg-[#064e3b] text-white ring-4 ring-[#4ade80] shadow-[0_0_18px_rgba(74,222,128,0.95)] animate-pulse scale-105 z-20'
                          : zone === 'right'
                          ? 'border-[#34d399] bg-[#0d2e23] text-[#a7f3d0]'
                          : zone === 'left'
                          ? 'border-[#fbbf24] bg-[#36220e] text-[#fde68a]'
                          : 'border-[#4a3520] bg-[#1a130d] text-[#d6c7b2] hover:border-[#d49a4c]'
                      }`}
                    >
                      {isSuggested && targetLabel && (
                        <span className="absolute -top-2.5 rounded border border-[#4ade80] bg-[#064e3b] px-1.5 py-0.5 text-[9px] font-bold text-[#4ade80] shadow">
                          {targetLabel}
                        </span>
                      )}
                      <span className="font-mono-num text-base font-bold">{w} kg</span>
                      <span className="text-[10px] font-medium uppercase tracking-wide">
                        {zone === 'right'
                          ? tx('Sağ Kefe', 'Right Pan', lang)
                          : zone === 'left'
                          ? tx('Sol Kefe', 'Left Pan', lang)
                          : tx('Tezgâh', 'Bench', lang)}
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
                  {tx('Ağırlıkları Sıfırla', 'Reset Weights', lang)}
                </button>
                <span className="text-xs text-[#a8957e]">
                  {tx('Tıkla: Tezgâh ➔ Sağ Kefe ➔ Sol Kefe', 'Click: Bench ➔ Right Pan ➔ Left Pan', lang)}
                </span>
              </div>
            </div>
          )}

          {/* 12. Kat 10 Laboratuvar: 5139 Bio-Reagent Synthesis */}
          {puzzle.kind === 'lab_synthesis' && (
            <div className="flex w-full flex-col items-center gap-4">
              <div className="flex w-full items-center justify-between px-1 font-mono-num text-xs text-[#a5f3fc]">
                <span>
                  {tx('Kalibre Tüp:', 'Calibrated:', lang)}{' '}
                  {labLevels.filter((v, i) => v === LAB_SYNTHESIS_TARGETS[i]).length}/4
                </span>
                <span className="text-[#86efac]">
                  {tx('Hedef Seviyeler:', 'Targets:', lang)} [{LAB_SYNTHESIS_TARGETS.join(' · ')}]
                </span>
                <span>{tx('Hamle:', 'Moves:', lang)} {labHistory.length}</span>
              </div>

              <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
                {LAB_TUBES.map((tube, idx) => {
                  const val = labLevels[idx];
                  const target = LAB_SYNTHESIS_TARGETS[idx];
                  const matched = val === target;
                  const fillPct = (val / 4) * 100;
                  const targetBottomPct = (target / 4) * 100;
                  const isSuggested = suggestedLabIdx === idx;

                  return (
                    <div
                      key={tube.code}
                      className={`relative flex flex-col items-center rounded-xl border-2 p-3 transition-all ${
                        isSuggested
                          ? 'border-[#38bdf8] bg-[#0c2b3b] ring-4 ring-[#38bdf8] shadow-[0_0_20px_rgba(56,189,248,0.95)] animate-pulse'
                          : matched
                          ? 'border-[#34d399] bg-[#072620]'
                          : 'border-[#1e3a44] bg-[#081317]'
                      }`}
                    >
                      {isSuggested && (
                        <span className="absolute -top-3 rounded border border-[#38bdf8] bg-[#0c2b3b] px-2 py-0.5 text-[10px] font-bold text-[#38bdf8] shadow animate-pulse">
                          {tx('✦ Bu Valfi Çevir', '✦ Turn This Valve', lang)}
                        </span>
                      )}
                      <div className="flex w-full items-center justify-between text-[11px] font-bold">
                        <span className="text-[#cffafe]">{lang === 'en' ? tube.enName : tube.name}</span>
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
                        {lang === 'en' ? tube.enLink : tube.link}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleLabValveClick(idx)}
                        className={`w-full rounded-lg border py-2 text-xs font-bold transition-all active:scale-95 ${
                          isSuggested
                            ? 'border-[#38bdf8] bg-[#0284c7] text-white shadow-[0_0_14px_rgba(56,189,248,0.8)]'
                            : matched
                            ? 'border-[#34d399]/70 bg-[#0d3b2e] text-[#a7f3d0] hover:bg-[#114d3c]'
                            : 'border-[#22d3ee]/60 bg-[#0b2730] text-[#cffafe] hover:bg-[#103845]'
                        }`}
                      >
                        {tx(`Valf #${idx + 1} (+1)`, `Valve #${idx + 1} (+1)`, lang)}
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
                  {tx('Geri Al', 'Undo', lang)}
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
                  {tx('Tüpleri Sıfırla', 'Reset Tubes', lang)}
                </button>
              </div>
              <span className="text-center text-xs text-[#94a3b8]">
                {tx(
                  'Not: Seviye 4’ten sonra +1 basınca 0’a döner. Soldan sağa dengelemek en hızlı yoldur!',
                  'Note: Pressing +1 at level 4 wraps back to 0. Balancing left to right is fastest!',
                  lang
                )}
              </span>
            </div>
          )}
        </div>

        {hintText && (
          <div className="mt-3 rounded-xl border-2 border-[#f59e0b]/70 bg-[#1d1207] px-4 py-3 text-center text-xs sm:text-sm font-semibold leading-relaxed text-[#fde68a] shadow-[0_0_25px_rgba(245,158,11,0.35)]">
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
              disabled={adBusy || solvedAnim || adWatchedCount >= 3}
              onClick={() => {
                if (adBusy || solvedAnim || adWatchedCount >= 3) return;
                onSound('click', 480);
                setShowAdPlayer(true);
              }}
              className="rounded-lg border border-[#f59e0b]/60 bg-[#2b1d09] px-3.5 py-2 text-xs font-semibold text-[#fde68a] hover:bg-[#3b280d] disabled:opacity-50 sm:text-sm"
            >
              {adWatchedCount === 0
                ? tx('📺 Reklam İzle (1/3) · 1. İpucu & Hamle', '📺 Watch Ad (1/3) · Hint 1 & Move', lang)
                : adWatchedCount === 1
                ? tx('📺 Reklam İzle (2/3) · 2. İpucu & Adım', '📺 Watch Ad (2/3) · Hint 2 & Step', lang)
                : adWatchedCount === 2
                ? tx('📺 Reklam İzle (3/3) · Tam Çözüm', '📺 Watch Ad (3/3) · Full Solution', lang)
                : tx('✓ Ödül Tamam', '✓ Reward Claimed', lang)}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#5c4024] bg-[#211810] px-4 py-2 text-sm font-medium text-[#d6c2a5] hover:text-white"
          >
            {tx('Kapat', 'Close', lang)}
          </button>
        </div>
      </div>

      {showAdPlayer && (
        <AdPlayerModal
          reason="puzzle_skip"
          onClose={() => setShowAdPlayer(false)}
          onReward={() => {
            setShowAdPlayer(false);
            const nextCount = adWatchedCount + 1;
            setAdWatchedCount(nextCount);

            if (nextCount === 1 || nextCount === 2) {
              if (puzzle.expectedCode) {
                if (nextCount === 1) {
                  const firstDigit = puzzle.expectedCode[0];
                  setDigits(firstDigit);
                  const nextReq = puzzle.expectedCode[1] ?? null;
                  setSuggestedDigit(nextReq);
                  setHintText(
                    tx(
                      `İpucu 1: Şifrenin 1. hanesi "${firstDigit}" girildi. Sıradaki hane için mavi parlayan tuşa bas.`,
                      `Hint 1: First digit "${firstDigit}" entered. Press the glowing blue key for the next digit.`,
                      lang
                    )
                  );
                } else {
                  const half = puzzle.expectedCode.slice(0, Math.ceil(puzzle.expectedCode.length / 2));
                  setDigits(half);
                  const nextReq = puzzle.expectedCode[half.length] ?? null;
                  setSuggestedDigit(nextReq);
                  setHintText(
                    tx(
                      `İpucu 2: Şifrenin ilk yarısı (${half}) girildi. Sıradaki hane "${nextReq ?? ''}" mavi renkte parıldıyor.`,
                      `Hint 2: First half of code (${half}) entered. Next digit "${nextReq ?? ''}" is glowing blue.`,
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'boiler_tanks') {
                const moves = solveBoilerTanks(tanks, tankSpec.caps, tankSpec.target) ??
                  solveBoilerTanks(tankSpec.start, tankSpec.caps, tankSpec.target);
                if (moves && moves.length > 0) {
                  const [from, to] = moves[0];
                  setSuggestedTankMove([from, to]);
                  if (nextCount === 1) {
                    setHintText(
                      tx(
                        `İpucu 1: Kazan ${from + 1} (${tankSpec.caps[from]}L) ➔ Kazan ${to + 1} (${tankSpec.caps[to]}L) arasına sıvı aktar (Kazan ${from + 1} ve ${to + 1} parıldıyor).`,
                        `Hint 1: Pour liquid from Tank ${from + 1} (${tankSpec.caps[from]}L) into Tank ${to + 1} (${tankSpec.caps[to]}L) (highlighted tanks).`,
                        lang
                      )
                    );
                  } else {
                    setHintText(
                      tx(
                        `İpucu 2: Kalan ${moves.length} hamlede ${tankSpec.target[0]}L + ${tankSpec.target[1]}L dengesi sağlanacak. Sıradaki: Kazan ${from + 1} ➔ Kazan ${to + 1}.`,
                        `Hint 2: Balance 4L + 4L in ${moves.length} moves. Next: Tank ${from + 1} ➔ Tank ${to + 1}.`,
                        lang
                      )
                    );
                  }
                } else {
                  setHintText(
                    tx(
                      'İpucu: Kazanlar arasındaki sıvıyı 4L + 4L olacak şekilde dengele.',
                      'Hint: Balance the liquid between tanks to 4L + 4L.',
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'circuit_slide') {
                const sol = solveCircuit(sparkPos, litCells, circuitSpec) ??
                  solveCircuit(circuitSpec.start, new Set([circuitSpec.start[0] * circuitSpec.cols + circuitSpec.start[1]]), circuitSpec);
                if (sol && sol.length > 0) {
                  const [dr, dc] = sol[0];
                  setSuggestedCircuitDir([dr, dc]);
                  const dirName =
                    dr === -1
                      ? tx('▲ Yukarı', '▲ Up', lang)
                      : dr === 1
                      ? tx('▼ Aşağı', '▼ Down', lang)
                      : dc === -1
                      ? tx('◀ Sol', '◀ Left', lang)
                      : tx('▶ Sağ', '▶ Right', lang);
                  if (nextCount === 1) {
                    setHintText(
                      tx(
                        `İpucu 1: Yeşil parlayan "${dirName}" butonuna basarak kıvılcımı kaydır ve kanalları aydınlat.`,
                        `Hint 1: Press the glowing "${dirName}" button to slide spark and energize channels.`,
                        lang
                      )
                    );
                  } else {
                    setHintText(
                      tx(
                        `İpucu 2: Sıradaki yön: ${dirName}. Kalan ${circuitOpenTotal - litCells.size} hücreyi aydınlatmak için parlayan yön tuşuna bas.`,
                        `Hint 2: Next direction: ${dirName}. Press glowing button to light remaining ${circuitOpenTotal - litCells.size} cells.`,
                        lang
                      )
                    );
                  }
                } else {
                  setHintText(
                    tx(
                      'İpucu: Tıkandıysan "Sıfırla" veya "Geri Al" butonuna basarak yeşil parlayan yönleri takip et.',
                      'Hint: If blocked, press "Reset" or "Undo" and follow the glowing arrow buttons.',
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'sliding_bolt') {
                const sol = solveBolt(boltTemplate, boltPositions);
                if (sol && sol.length > 0) {
                  const move = sol[0];
                  setSuggestedBoltMove(move);
                  setSelectedBolt(move.boltIdx);
                  const b = boltTemplate[move.boltIdx];
                  const dirName =
                    b.dir === 'h'
                      ? move.dir > 0
                        ? tx('Sağa (▶)', 'Right (▶)', lang)
                        : tx('Sola (◀)', 'Left (◀)', lang)
                      : move.dir > 0
                      ? tx('Aşağı (▼)', 'Down (▼)', lang)
                      : tx('Yukarı (▲)', 'Up (▲)', lang);
                  const boltName = b.target
                    ? tx('kızıl ana', 'crimson main', lang)
                    : b.dir === 'h'
                    ? tx('yatay pirinç', 'horizontal brass', lang)
                    : tx('dikey demir', 'vertical iron', lang);
                  if (nextCount === 1) {
                    setHintText(
                      tx(
                        `İpucu 1: Yeşil parlayan ${boltName} sürgüyü seç ve ${dirName} kaydırarak kızıl sürgünün çıkış yolunu aç.`,
                        `Hint 1: Select glowing ${boltName} bolt and slide it ${dirName} to clear the exit path.`,
                        lang
                      )
                    );
                  } else {
                    setHintText(
                      tx(
                        `İpucu 2: Sıradaki hamle: Parlayan sürgüyü ${dirName} çek. Kalan ${sol.length} hamlede kilit açılacak.`,
                        `Hint 2: Next move: Slide the glowing bolt ${dirName}. Lock will open in ${sol.length} moves.`,
                        lang
                      )
                    );
                  }
                } else {
                  setHintText(
                    tx(
                      'İpucu: Blokları kaydırarak kızıl sürgünün (◆) sağ çıkış kanalına ulaşmasını sağla.',
                      'Hint: Slide the blocks so the crimson bolt (◆) can reach the right exit chute.',
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'pipe_network') {
                const step = solvePipeStep(pipeGrid, pipeSize);
                if (step) {
                  setSuggestedPipeIdx(step.idx);
                  const r = Math.floor(step.idx / pipeSize) + 1;
                  const c = (step.idx % pipeSize) + 1;
                  if (nextCount === 1) {
                    setHintText(
                      tx(
                        `İpucu 1: Yeşil parlayan (${r}, ${c}) konumundaki boruya tıklayarak su akışını çıkışa doğru bağla.`,
                        `Hint 1: Click the glowing pipe at (${r}, ${c}) to connect water flow toward the outlet.`,
                        lang
                      )
                    );
                  } else {
                    setHintText(
                      tx(
                        `İpucu 2: Sıradaki boru: (${r}, ${c}). Yeşil hatta bağlayarak basıncı sağ alt çıkışa ilet.`,
                        `Hint 2: Next pipe: (${r}, ${c}). Connect it to route pressurized line to bottom-right.`,
                        lang
                      )
                    );
                  }
                } else {
                  setHintText(
                    tx(
                      'İpucu: Su girişini (sol üst) çıkışa (sağ alt) bağlayacak şekilde boruları çevir.',
                      'Hint: Rotate pipes to connect the top-left inlet to the bottom-right outlet.',
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'psych_dial') {
                const mismatch = dialValues.findIndex((v, i) => v !== psychTarget[i]);
                if (mismatch !== -1) {
                  setSuggestedDialIdx(mismatch);
                  const targetSym = symbolNames[psychTarget[mismatch]];
                  if (nextCount === 1) {
                    setHintText(
                      tx(
                        `İpucu 1: Parlayan ${mismatch + 1}. çarka tıklayarak sembolünü "${targetSym}" yap.`,
                        `Hint 1: Click glowing gear #${mismatch + 1} until it shows "${targetSym}".`,
                        lang
                      )
                    );
                  } else {
                    setHintText(
                      tx(
                        `İpucu 2: Sıradaki çark: ${mismatch + 1}. çark ➔ "${targetSym}". Tüm çarkları sırayla kitle.`,
                        `Hint 2: Next gear: #${mismatch + 1} ➔ "${targetSym}". Lock all gears in sequence.`,
                        lang
                      )
                    );
                  }
                } else {
                  setHintText(
                    tx(
                      'İpucu: Tüm çarklar doğru sembolde! "Çarkları Kilitle" butonuna bas.',
                      'Hint: All gears match target symbols! Click "Lock Gears".',
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'coupled_gears') {
                const sol = solveCoupledGears(dialValues, gearCount);
                if (sol && sol.length > 0) {
                  const nextGear = sol[0];
                  setSuggestedDialIdx(nextGear);
                  if (nextCount === 1) {
                    setHintText(
                      tx(
                        `İpucu 1: Kenetli çark mekanizmasında parlayan ${nextGear + 1}. çarka tıkla.`,
                        `Hint 1: Click the glowing gear #${nextGear + 1} in the coupled gear network.`,
                        lang
                      )
                    );
                  } else {
                    setHintText(
                      tx(
                        `İpucu 2: Sıradaki hamle: Parlayan ${nextGear + 1}. çarkı çevir (tüm çarkları Elmas sembolüne getir).`,
                        `Hint 2: Next move: Turn glowing gear #${nextGear + 1} (target: all gears on Diamond).`,
                        lang
                      )
                    );
                  }
                } else {
                  setHintText(
                    tx(
                      'İpucu: Bir çarkı çevirmek yanındakileri de döndürür. Hedef: Tümü Elmas.',
                      'Hint: Turning one gear rotates neighbors. Goal: All set to Diamond.',
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'ring_align') {
                const sol = solveRings(rings, ringCount);
                if (sol && sol.length > 0) {
                  const nextRing = sol[0];
                  setSuggestedRingIdx(nextRing);
                  if (nextCount === 1) {
                    setHintText(
                      tx(
                        `İpucu 1: Parlayan ${nextRing + 1}. halkayı çevirerek çentiğini üstteki 12 yönü yeşil oka hizala.`,
                        `Hint 1: Rotate the glowing Ring #${nextRing + 1} toward the 12 o'clock pointer notch.`,
                        lang
                      )
                    );
                  } else {
                    setHintText(
                      tx(
                        `İpucu 2: Sıradaki halka: ${nextRing + 1}. halkayı döndür. Kalan ${sol.length} hamlede kilit açılacak.`,
                        `Hint 2: Next ring: Rotate Ring #${nextRing + 1}. Lock will release in ${sol.length} moves.`,
                        lang
                      )
                    );
                  }
                } else {
                  setHintText(
                    tx(
                      'İpucu: Halkaları çevirerek altın çentikleri en tepedeki yeşil hatta topla.',
                      'Hint: Rotate concentric rings to align all notches with the top green marker.',
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'laser_mirrors') {
                const sol = LASER_CANONICAL_SOLUTIONS[variant] ?? LASER_CANONICAL_SOLUTIONS[0];
                const targetKey = Object.keys(sol).find((k) => mirrors[k] !== sol[k]);
                if (targetKey) {
                  const [tr, tc] = targetKey.split(',').map(Number);
                  const targetM = sol[targetKey];
                  setSuggestedLaserCell({ r: tr, c: tc, mirror: targetM });
                  if (nextCount === 1) {
                    setHintText(
                      tx(
                        `İpucu 1: Parlayan (${tr + 1}, ${tc + 1}) hücresine "${targetM}" prizması yerleştirerek lazeri yönlendir.`,
                        `Hint 1: Place a "${targetM}" prism in glowing cell (${tr + 1}, ${tc + 1}) to reflect the laser.`,
                        lang
                      )
                    );
                  } else {
                    setHintText(
                      tx(
                        `İpucu 2: Sıradaki prizma: (${tr + 1}, ${tc + 1}) hücresinde "${targetM}" olmalı. Sensörleri vur.`,
                        `Hint 2: Next prism: Set "${targetM}" at cell (${tr + 1}, ${tc + 1}) to energize sensors.`,
                        lang
                      )
                    );
                  }
                } else {
                  setHintText(
                    tx(
                      'İpucu: Lazer ışınını "/" ve "\\" prizmalarıyla yansıtıp tüm ◈ sensörleri aynı anda yak.',
                      'Hint: Reflect the laser beam with "/" and "\\" prisms to hit all ◈ sensors simultaneously.',
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'toggle_matrix') {
                const cell = solveLightsOut(matrixGrid);
                if (cell) {
                  setSuggestedMatrixCell(cell);
                  if (nextCount === 1) {
                    setHintText(
                      tx(
                        `İpucu 1: Parlayan (${cell[0] + 1}, ${cell[1] + 1}) şalterine basarak komşu lambaları yeşil (I) yap.`,
                        `Hint 1: Press the glowing switch at (${cell[0] + 1}, ${cell[1] + 1}) to toggle neighbors green (I).`,
                        lang
                      )
                    );
                  } else {
                    setHintText(
                      tx(
                        `İpucu 2: Sıradaki şalter: (${cell[0] + 1}, ${cell[1] + 1}) hücresine tıkla.`,
                        `Hint 2: Next switch: Click cell (${cell[0] + 1}, ${cell[1] + 1}).`,
                        lang
                      )
                    );
                  }
                } else {
                  setHintText(
                    tx(
                      'İpucu: Her şalter kendisini ve 4 komşusunu tersine çevirir. Hepsini yeşil (I) yap.',
                      'Hint: Each switch toggles itself and 4 neighbors. Turn all green (I).',
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'balance_scale') {
                const sol = BALANCE_CANONICAL_SOLUTIONS[Math.min(variant, BALANCE_CANONICAL_SOLUTIONS.length - 1)];
                const mismatchIdx = sol.findIndex((targetZone, i) => weightZones[i] !== targetZone);
                if (mismatchIdx !== -1) {
                  const targetZone = sol[mismatchIdx];
                  setSuggestedWeight({ idx: mismatchIdx, target: targetZone });
                  const zoneName =
                    targetZone === 'right'
                      ? tx('Sağ Kefe', 'Right Pan', lang)
                      : targetZone === 'left'
                      ? tx('Sol Kefe', 'Left Pan', lang)
                      : tx('Tezgâh', 'Bench', lang);
                  if (nextCount === 1) {
                    setHintText(
                      tx(
                        `İpucu 1: Parlayan ${balanceSpec.weights[mismatchIdx]} kg ağırlığına tıklayarak ${zoneName}'ye taşı.`,
                        `Hint 1: Click the glowing ${balanceSpec.weights[mismatchIdx]} kg weight to place it on the ${zoneName}.`,
                        lang
                      )
                    );
                  } else {
                    setHintText(
                      tx(
                        `İpucu 2: Sıradaki ağırlık: ${balanceSpec.weights[mismatchIdx]} kg ➔ ${zoneName}. Kefeleri dengele.`,
                        `Hint 2: Next weight: ${balanceSpec.weights[mismatchIdx]} kg ➔ ${zoneName}. Level the scale.`,
                        lang
                      )
                    );
                  }
                } else {
                  setHintText(
                    tx(
                      'İpucu: Ağırlıkları kefelere paylaştırarak pirinç teraziyi dengeye oturt.',
                      'Hint: Distribute weights across pans to balance the brass scale.',
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'lab_synthesis') {
                const sol = solveLabSynthesis(labLevels);
                if (sol && sol.length > 0) {
                  const nextTube = sol[0];
                  setSuggestedLabIdx(nextTube);
                  const tubeName = lang === 'en' ? LAB_TUBES[nextTube].enName : LAB_TUBES[nextTube].name;
                  if (nextCount === 1) {
                    setHintText(
                      tx(
                        `İpucu 1: Parlayan ${nextTube + 1}. tüpün (${tubeName}) vanasını çevirerek seviyesini hedef (${LAB_SYNTHESIS_TARGETS[nextTube]}) yap.`,
                        `Hint 1: Turn the valve for glowing Tube #${nextTube + 1} (${tubeName}) toward target (${LAB_SYNTHESIS_TARGETS[nextTube]}).`,
                        lang
                      )
                    );
                  } else {
                    setHintText(
                      tx(
                        `İpucu 2: Sıradaki vanayı çevir: ${nextTube + 1}. tüp (${tubeName}). Kalan ${sol.length} hamlede sentez tamamlanacak.`,
                        `Hint 2: Turn next valve: Tube #${nextTube + 1} (${tubeName}). Synthesized in ${sol.length} moves.`,
                        lang
                      )
                    );
                  }
                } else {
                  setHintText(
                    tx(
                      'İpucu: Tüplerin reaktif vanalarını çevirerek seviyeleri [3, 2, 4, 1] hedefine getir.',
                      'Hint: Turn reagent valves to calibrate levels to target [3, 2, 4, 1].',
                      lang
                    )
                  );
                }
              } else if (puzzle.kind === 'arrow_swap') {
                const opt = solveOptimalArrowMove(arrowSlots, arrowCountEach);
                setSuggestedArrow(opt);
                setHintText(
                  opt !== null
                    ? tx(
                        `İpucu ${nextCount}: ${opt + 1}. yuvadaki "${arrowSlots[opt] === 'R' ? '▶' : '◀'}" okuna tıklayıp boş yuvaya kaydır (yeşil çerçeveyle parıldıyor).`,
                        `Hint ${nextCount}: Click the "${arrowSlots[opt] === 'R' ? '▶' : '◀'}" arrow in slot #${opt + 1} (highlighted in green) to slide it into the empty slot.`,
                        lang
                      )
                    : tx(
                        'İpucu: Karşı okların üzerinden atlayarak sıradaki oku boş alana taşı.',
                        'Hint: Jump over an opposing arrow to move the next peg into the empty slot.',
                        lang
                      )
                );
              } else {
                setHintText(
                  tx(
                    'İpucu: Kilit parçalarını sırasıyla doğru konumlara getir.',
                    'Hint: Move lock components in order to their target positions.',
                    lang
                  )
                );
              }

              setStatusMsg(nextCount === 1 ? tx('1. İpucu açıldı.', 'Hint 1 unlocked.', lang) : tx('2. İpucu açıldı.', 'Hint 2 unlocked.', lang));
              onSound(nextCount === 1 ? 'digit' : 'gear', nextCount === 1 ? 520 : 600);
            } else {
              // nextCount >= 3 -> Full Solution
              if (puzzle.expectedCode) {
                setDigits(puzzle.expectedCode);
                setSuggestedDigit(null);
                setHintText(
                  tx(
                    `Tam Çözüm: Şifrenin tamamı (${puzzle.expectedCode}) otomatik girildi.`,
                    `Full Solution: Complete code (${puzzle.expectedCode}) entered automatically.`,
                    lang
                  )
                );
              } else if (puzzle.kind === 'boiler_tanks') {
                setTanks([tankSpec.target[0], tankSpec.target[1], 0]);
                setSuggestedTankMove(null);
                setHintText(
                  tx(
                    `Tam Çözüm: Kazanlar ${tankSpec.target[0]}L + ${tankSpec.target[1]}L olarak otomatik dengelendi!`,
                    `Full Solution: Tanks balanced at ${tankSpec.target[0]}L + ${tankSpec.target[1]}L automatically!`,
                    lang
                  )
                );
              } else if (puzzle.kind === 'circuit_slide') {
                const allOpen = new Set<number>();
                for (let r = 0; r < circuitSpec.rows; r++) {
                  for (let c = 0; c < circuitSpec.cols; c++) {
                    const idx = r * circuitSpec.cols + c;
                    if (!circuitWallSet.has(idx)) allOpen.add(idx);
                  }
                }
                setLitCells(allOpen);
                setSuggestedCircuitDir(null);
                setHintText(tx('Tam Çözüm: Tüm devre kanalları enerjiyle doldu!', 'Full Solution: All circuit channels energized!', lang));
              } else if (puzzle.kind === 'sliding_bolt') {
                const solvedPos = [...boltPositions];
                solvedPos[0] = 4;
                setBoltPositions(solvedPos);
                setSelectedBolt(0);
                setSuggestedBoltMove(null);
                setHintText(tx('Tam Çözüm: Kızıl sürgü çıkışa kaydırıldı!', 'Full Solution: Crimson bolt slid to exit!', lang));
              } else if (puzzle.kind === 'pipe_network') {
                setSuggestedPipeIdx(null);
                setHintText(tx('Tam Çözüm: Boru hattı basınçla kilitlendi!', 'Full Solution: Pipe network fully connected!', lang));
              } else if (puzzle.kind === 'psych_dial') {
                setDialValues([...psychTarget]);
                setSuggestedDialIdx(null);
                setHintText(tx('Tam Çözüm: Tüm çarklar hedef sembollerde kilitlendi!', 'Full Solution: All gears locked on target symbols!', lang));
              } else if (puzzle.kind === 'coupled_gears') {
                setDialValues(Array(gearCount).fill(3));
                setSuggestedDialIdx(null);
                setHintText(tx('Tam Çözüm: Tüm çarklar Elmas sembolüne getirildi!', 'Full Solution: All gears set to Diamond!', lang));
              } else if (puzzle.kind === 'ring_align') {
                setRings(Array(ringCount).fill(0));
                setSuggestedRingIdx(null);
                setHintText(tx('Tam Çözüm: Tüm eşmerkezli halkalar üst çentikte hizalandı!', 'Full Solution: All concentric rings aligned!', lang));
              } else if (puzzle.kind === 'laser_mirrors') {
                const sol = LASER_CANONICAL_SOLUTIONS[variant] ?? LASER_CANONICAL_SOLUTIONS[0];
                setMirrors(sol);
                setSuggestedLaserCell(null);
                setHintText(tx('Tam Çözüm: Prizmalar tüm sensörleri vuracak şekilde yerleştirildi!', 'Full Solution: Prisms placed to hit all sensors!', lang));
              } else if (puzzle.kind === 'toggle_matrix') {
                setMatrixGrid(Array(matrixSize).fill(true).map(() => Array(matrixSize).fill(true)));
                setSuggestedMatrixCell(null);
                setHintText(tx('Tam Çözüm: Tüm şalterler yeşil (I) yapıldı!', 'Full Solution: All switches turned green (I)!', lang));
              } else if (puzzle.kind === 'balance_scale') {
                const sol = BALANCE_CANONICAL_SOLUTIONS[Math.min(variant, BALANCE_CANONICAL_SOLUTIONS.length - 1)];
                setWeightZones(sol);
                setSuggestedWeight(null);
                setHintText(tx('Tam Çözüm: Pirinç terazi tam dengeye oturtuldu!', 'Full Solution: Brass scale leveled perfectly!', lang));
              } else if (puzzle.kind === 'lab_synthesis') {
                setLabLevels([...LAB_SYNTHESIS_TARGETS]);
                setSuggestedLabIdx(null);
                setHintText(tx('Tam Çözüm: 5139 Biyo-Serum başarıyla sentezlendi!', 'Full Solution: 5139 Bio-Serum successfully synthesized!', lang));
              } else if (puzzle.kind === 'arrow_swap') {
                setArrowSlots([...Array(arrowCountEach).fill('L'), null, ...Array(arrowCountEach).fill('R')]);
                setSuggestedArrow(null);
                setHintText(tx('Tam Çözüm: Tüm oklar kendi taraflarında kilitlendi!', 'Full Solution: All arrows locked on their target sides!', lang));
              } else {
                setHintText(tx('Tam Çözüm: Kilit mekanizması tamamen çözüldü!', 'Full Solution: Lock mechanism completely solved!', lang));
              }
              triggerSuccess(tx('Tam çözüm uygulandı!', 'Full solution applied!', lang));
            }
          }}
        />
      )}
    </div>
  );
};
