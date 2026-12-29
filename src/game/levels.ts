/**
 * Level & Underworld Circle Configurations
 */

import { GRID_COLS, GRID_ROWS } from './types.ts';

export interface LevelConfig {
  levelNum: number;
  name: string;
  depthTitle: string;
  cacoCount: number;
  drakeCount: number;
  boulderCount: number;
  crumbleFrequency: number; // lower means more frequent crumbling ceiling tremors
  demonSpeedMultiplier: number;
  relicName: string;
  relicPoints: number;
  palette: {
    strata1: string; // Top dirt
    strata2: string; // Middle dirt
    strata3: string; // Deep dirt
    strata4: string; // Tartarus dirt
    tunnelBg: string; // Excavated tunnel floor
    sky: string;
    rimGlow: string;
  };
}

export const LEVELS: LevelConfig[] = [
  {
    levelNum: 1,
    name: 'Ashen Limbo',
    depthTitle: 'Depth I · The Gateway of Cinders',
    cacoCount: 3,
    drakeCount: 1,
    boulderCount: 3,
    crumbleFrequency: 18, // seconds between structural stress tremors
    demonSpeedMultiplier: 1.0,
    relicName: 'Cursed Chalice',
    relicPoints: 400,
    palette: {
      strata1: '#44281d', // Charred umber
      strata2: '#36221c',
      strata3: '#2a1a16',
      strata4: '#1e1210',
      tunnelBg: '#120d0c',
      sky: '#3b1212',
      rimGlow: '#f97316',
    },
  },
  {
    levelNum: 2,
    name: 'Bone Catacombs',
    depthTitle: 'Depth II · Crypts of the Damned',
    cacoCount: 3,
    drakeCount: 2,
    boulderCount: 4,
    crumbleFrequency: 14,
    demonSpeedMultiplier: 1.12,
    relicName: 'Brimstone Skull',
    relicPoints: 800,
    palette: {
      strata1: '#4a3b2c', // Calcified bone ochre
      strata2: '#3d2e20',
      strata3: '#2d1f14',
      strata4: '#1a110b',
      tunnelBg: '#0f0a07',
      sky: '#451a03',
      rimGlow: '#eab308',
    },
  },
  {
    levelNum: 3,
    name: "Phlegethon's Maw",
    depthTitle: 'Depth III · River of Boiling Blood',
    cacoCount: 4,
    drakeCount: 2,
    boulderCount: 4,
    crumbleFrequency: 11,
    demonSpeedMultiplier: 1.25,
    relicName: 'Molten Heart',
    relicPoints: 1200,
    palette: {
      strata1: '#5c1d1d', // Incandescent crimson
      strata2: '#451414',
      strata3: '#310d0d',
      strata4: '#1c0707',
      tunnelBg: '#140505',
      sky: '#7f1d1d',
      rimGlow: '#ef4444',
    },
  },
  {
    levelNum: 4,
    name: 'The Malebolge',
    depthTitle: 'Depth IV · The Chasm of Frauds',
    cacoCount: 4,
    drakeCount: 3,
    boulderCount: 5,
    crumbleFrequency: 9,
    demonSpeedMultiplier: 1.35,
    relicName: 'Soul Sigil',
    relicPoints: 2000,
    palette: {
      strata1: '#3b1d4a', // Dark abyssal violet
      strata2: '#2b1437',
      strata3: '#1f0d28',
      strata4: '#14081a',
      tunnelBg: '#0b040e',
      sky: '#581c87',
      rimGlow: '#c084fc',
    },
  },
  {
    levelNum: 5,
    name: 'Tartarus Abyss',
    depthTitle: 'Depth V · The Frozen Obsidian Vault',
    cacoCount: 5,
    drakeCount: 3,
    boulderCount: 5,
    crumbleFrequency: 7.5,
    demonSpeedMultiplier: 1.45,
    relicName: 'Archdemon Crown',
    relicPoints: 3000,
    palette: {
      strata1: '#1e293b', // Eerie cold obsidian slate
      strata2: '#172033',
      strata3: '#0f172a',
      strata4: '#0a0f1d',
      tunnelBg: '#05070e',
      sky: '#1e1b4b',
      rimGlow: '#38bdf8',
    },
  },
];

export function getLevelConfig(level: number): LevelConfig {
  const baseIndex = Math.min(level - 1, LEVELS.length - 1);
  const base = LEVELS[baseIndex];

  // For endless scaling past level 5
  if (level > LEVELS.length) {
    const extra = level - LEVELS.length;
    return {
      ...base,
      levelNum: level,
      name: `Tartarus Circle ${level}`,
      depthTitle: `Infernal Void · Tier ${level}`,
      cacoCount: Math.min(6, base.cacoCount + Math.floor(extra / 2)),
      drakeCount: Math.min(4, base.drakeCount + Math.floor((extra + 1) / 2)),
      boulderCount: 5,
      crumbleFrequency: Math.max(5.5, base.crumbleFrequency - extra * 0.4),
      demonSpeedMultiplier: Math.min(1.85, base.demonSpeedMultiplier + extra * 0.08),
      relicPoints: base.relicPoints + extra * 1000,
    };
  }

  return base;
}

export interface InitialLevelLayout {
  grid: number[][];
  boulderPositions: { col: number; row: number }[];
  cacoPositions: { col: number; row: number; dir: 'LEFT' | 'RIGHT' }[];
  drakePositions: { col: number; row: number; dir: 'LEFT' | 'RIGHT' }[];
  playerStart: { col: number; row: number };
}

/**
 * Builds the initial subterranean labyrinth for a given level.
 * Features:
 * - Pre-excavated starting descent tunnel for the Delver
 * - 3 to 4 distinct underworld monster chambers
 * - Strategic boulder placements
 */
export function generateLevelLayout(levelNum: number): InitialLevelLayout {
  const grid: number[][] = [];

  // Initialize all subterranean strata (14 ground rows: 2 to 15)
  for (let r = 0; r < GRID_ROWS; r++) {
    const row: number[] = [];
    for (let c = 0; c < GRID_COLS; c++) {
      if (r < 2) {
        // Surface rows
        row.push(0);
      } else if (r < 5) {
        row.push(1); // Strata 1: rows 2, 3, 4
      } else if (r < 9) {
        row.push(2); // Strata 2: rows 5, 6, 7, 8
      } else if (r < 12) {
        row.push(3); // Strata 3: rows 9, 10, 11
      } else {
        row.push(4); // Strata 4: rows 12, 13, 14, 15
      }
    }
    grid.push(row);
  }

  // Pre-carve Player's starting tunnel (descent from surface down the middle)
  const startCol = 7;
  for (let r = 0; r <= 5; r++) {
    grid[r][startCol] = 0;
  }
  // Short horizontal starting nook
  grid[5][startCol - 1] = 0;
  grid[5][startCol + 1] = 0;

  // Carve 4 distinct monster chambers
  // Chamber 1: Upper-left
  for (let c = 2; c <= 5; c++) {
    grid[3][c] = 0;
  }
  grid[4][3] = 0;

  // Chamber 2: Right middle
  for (let c = 10; c <= 14; c++) {
    grid[7][c] = 0;
  }
  grid[8][12] = 0;

  // Chamber 3: Lower-left
  for (let c = 2; c <= 6; c++) {
    grid[10][c] = 0;
  }
  grid[11][4] = 0;

  // Chamber 4: Deep bottom
  for (let c = 8; c <= 13; c++) {
    grid[14][c] = 0;
  }

  // Boulder spawn spots (placed resting on solid dirt, never directly above empty caverns initially)
  const candidateBoulders = [
    { col: 3, row: 2 },
    { col: 12, row: 4 },
    { col: 4, row: 7 },
    { col: 11, row: 9 },
    { col: 6, row: 12 },
    { col: 13, row: 12 },
  ];

  const config = getLevelConfig(levelNum);
  const boulderPositions = candidateBoulders.slice(0, config.boulderCount);

  // Position enemies in the pre-carved chambers
  const cacoCandidates = [
    { col: 3, row: 3, dir: 'RIGHT' as const },
    { col: 4, row: 10, dir: 'LEFT' as const },
    { col: 10, row: 14, dir: 'RIGHT' as const },
    { col: 5, row: 3, dir: 'LEFT' as const },
    { col: 12, row: 14, dir: 'LEFT' as const },
    { col: 2, row: 10, dir: 'RIGHT' as const },
  ];

  const drakeCandidates = [
    { col: 12, row: 7, dir: 'LEFT' as const },
    { col: 9, row: 14, dir: 'RIGHT' as const },
    { col: 3, row: 10, dir: 'RIGHT' as const },
    { col: 11, row: 7, dir: 'RIGHT' as const },
  ];

  const cacoPositions = cacoCandidates.slice(0, config.cacoCount);
  const drakePositions = drakeCandidates.slice(0, config.drakeCount);

  return {
    grid,
    boulderPositions,
    cacoPositions,
    drakePositions,
    playerStart: { col: startCol, row: 5 },
  };
}
