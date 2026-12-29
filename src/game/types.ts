/**
 * Infernal Delver Types & Constants
 */

export const GRID_COLS = 16;
export const GRID_ROWS = 16;
export const CELL_SIZE = 36; // 576 x 576 (1:1 aspect ratio)

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'NONE';

export const CELL_TYPES = {
  EMPTY: 0,
  DIRT_1: 1, // Ashen Soil & Charred Brimstone
  DIRT_2: 2, // Calcified Bone Crust
  DIRT_3: 3, // Molten Bedrock & Magma Strata
  DIRT_4: 4, // Abyssal Void & Obsidian Tartarus
} as const;

export type CellType = typeof CELL_TYPES[keyof typeof CELL_TYPES];

export type DemonType = 'CACODEMON' | 'HELL_DRAKE';

export type DemonState =
  | 'PATROL'
  | 'CHASE'
  | 'PHASING'
  | 'INFLATED'
  | 'BREATHING_FIRE'
  | 'FLEEING'
  | 'SQUASHED';

export interface Demon {
  id: string;
  type: DemonType;
  x: number; // grid float coordinates
  y: number;
  targetX: number;
  targetY: number;
  dir: Direction;
  state: DemonState;
  speed: number;
  baseSpeed: number;
  // Inflation mechanics
  inflateStage: number; // 0 = normal, 1 = hooked, 2 = bloated, 3 = glowing danger, 4 = bursting
  deflateTimer: number; // counts down when player stops pumping
  // Phasing mechanics (through rock)
  phaseTimer: number;
  phaseCooldown: number;
  isPhasing: boolean;
  // Hell Drake special
  fireTimer: number;
  fireCooldown: number;
  isFiring: boolean;
  fireFrame: number;
  // Visuals
  animFrame: number;
  eyeLookDir: Direction;
}

export interface Player {
  x: number;
  y: number;
  dir: Direction;
  nextDir: Direction;
  isDigging: boolean;
  isPumping: boolean;
  pumpTargetId: string | null;
  lives: number;
  invulnerableTimer: number;
  animFrame: number;
  walkFrame: number;
  isAlive: boolean;
  deathTimer: number;
  maxDeathTimer: number;
  deathReason: string;
  surfaceRadiationTimer: number;
  maxRadiationTimer: number;
}

export interface HarpoonTether {
  active: boolean;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  dir: Direction;
  range: number; // current length in pixels
  maxRange: number;
  targetDemonId: string | null;
}

export type BoulderState = 'RESTING' | 'SHAKING' | 'FALLING' | 'CRACKING' | 'DESTROYED';

export interface Boulder {
  id: string;
  col: number;
  row: number;
  exactY: number; // pixel float position while falling
  state: BoulderState;
  shakeTimer: number;
  fallSpeed: number;
  crushCount: number;
}

export interface CrumbleZone {
  id: string;
  col: number;
  row: number;
  timer: number; // countdown until cave-in
  state: 'WARNING' | 'COLLAPSING' | 'SETTLED';
  collapsingTimer: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  type?: 'ember' | 'rock' | 'fire' | 'dust' | 'soul';
}

export interface FloatingText {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface RelicItem {
  active: boolean;
  col: number;
  row: number;
  type: string;
  name: string;
  points: number;
  timer: number;
}

export type GameScreen =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'GAME_OVER'
  | 'BESTIARY'
  | 'HIGHSCORES';

export interface HighScoreRecord {
  id?: string;
  name: string;
  score: number;
  level: number;
  date: string;
}
