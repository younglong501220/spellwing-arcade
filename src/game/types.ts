export type GameState = 
  | 'TITLE'
  | 'SELECT'
  | 'PLAYING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'GAMEOVER'
  | 'VICTORY';

export type Difficulty = 'EASY' | 'NORMAL' | 'HARD';

export interface CharacterDef {
  id: string;
  name: string;
  englishName: string;
  title: string;
  speed: number;
  shotPower: number;
  bombDuration: number;
  color: string;
  accentColor: string;
  description: string;
  chargeSkillName: string;
  bombSkillName: string;
}

export interface PlayerState {
  charId: string;
  x: number;
  y: number;
  lives: number;
  maxLives: number;
  bombs: number;
  maxBombs: number;
  power: number; // 1 to 4
  invulnerableTime: number; // frames
  chargeTime: number; // current held charge frames
  maxCharge: number;
  isCharging: number;
  shootCooldown: number;
  hitRadius: number;
  tilt: number; // -1 (left) to 1 (right)
}

export interface Bullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  color: string;
  coreColor?: string;
  type?: 'normal' | 'laser' | 'homing' | 'fist' | 'wave' | 'scythe';
  angle?: number;
  life?: number;
  piercing?: boolean;
}

export interface EnemyBullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  coreColor?: string;
  isSniper?: boolean;
}

export type EnemyType = 
  | 'scout_biplane'
  | 'armored_blimp'
  | 'steam_drone'
  | 'kite_fighter'
  | 'ground_turret'
  | 'boss_golem'
  | 'boss_dreadnought';

export interface Enemy {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  width?: number;
  height?: number;
  hp: number;
  maxHp: number;
  shootTimer: number;
  shootInterval: number;
  scoreValue: number;
  dropRate: number;
  pattern: 'sine' | 'hover' | 'straight' | 'dive' | 'boss';
  tick: number;
  targetY?: number;
  phase?: number;
  parts?: Array<{
    name: string;
    offsetX: number;
    offsetY: number;
    hp: number;
    maxHp: number;
    radius: number;
    destroyed: boolean;
  }>;
}

export type ItemType = 'POWER' | 'BOMB' | 'COIN' | 'LIFE';

export interface Item {
  id: number;
  type: ItemType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  sparkleTimer: number;
  valueMultiplier?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape?: 'circle' | 'spark' | 'smoke' | 'ring' | 'star';
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale?: number;
}

export interface HighScoreEntry {
  rank: number;
  charName: string;
  score: number;
  date: string;
  stage: number;
}
