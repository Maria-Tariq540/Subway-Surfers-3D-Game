export const LANES = [-2.5, 0, 2.5];
export const DEFAULT_LANE_INDEX = 1;

export const PLAYER_CONFIG = {
  laneLerpSpeed: 16,
  jumpVelocity: 14.8,
  springJumpVelocity: 21.5,
  gravity: -42,
  fastFallGravity: -110,
  rollDuration: 0.65,
  inputBufferTime: 0.2,
  standingHeight: 1.75,
  rollingHeight: 0.8,
  hitboxHalfWidth: 0.34,
  hitboxHalfDepth: 0.34,
};

export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: 'Easy',
    description: 'Relaxed speed, wide spacing, forgiving jumps, and frequent power-ups.',
    baseSpeed: 14.5,
    maxSpeed: 24,
    speedIncreasePerSec: 0.16,
    patternGapBase: 36,
    patternGapSpeedFactor: 0.52,
    jumpScale: 1.05,
    goalScale: 0.85,
    powerupChance: 0.38,
    expertCombos: false,
  },
  intermediate: {
    id: 'intermediate',
    label: 'Intermediate',
    description: 'Balanced arcade pace with trains, barriers, ramps, and steady escalation.',
    baseSpeed: 19.5,
    maxSpeed: 36,
    speedIncreasePerSec: 0.28,
    patternGapBase: 30,
    patternGapSpeedFactor: 0.42,
    jumpScale: 1.0,
    goalScale: 1.0,
    powerupChance: 0.28,
    expertCombos: false,
  },
  expert: {
    id: 'expert',
    label: 'Expert',
    description: 'High-velocity tracks, tight obstacle combos, and demanding level targets.',
    baseSpeed: 24.5,
    maxSpeed: 46,
    speedIncreasePerSec: 0.38,
    patternGapBase: 24,
    patternGapSpeedFactor: 0.32,
    jumpScale: 1.0,
    goalScale: 1.25,
    powerupChance: 0.22,
    expertCombos: true,
  },
};

export const ZONES = [
  {
    name: 'Sunny Metro',
    fogColor: 0x87ceeb,
    fogDensity: 0.0082,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x334155,
  },
  {
    name: 'Sunset Viaduct',
    fogColor: 0xf4a261,
    fogDensity: 0.0088,
    hemiSky: 0xffedd5,
    hemiGround: 0x3b2f4a,
  },
  {
    name: 'Neon Night Express',
    fogColor: 0x161b33,
    fogDensity: 0.0095,
    hemiSky: 0x818cf8,
    hemiGround: 0x0f172a,
  },
];

export const WORLD_CONFIG = {
  segmentLength: 24,
  segmentCount: 10,
  spawnZ: -175,
  despawnZ: 18,
};

export const OBSTACLE_TYPES = {
  LOW_BARRIER: 'low_barrier',
  HIGH_BARRIER: 'high_barrier',
  TRAIN: 'train',
  RAMP_TRAIN: 'ramp_train',
};

export const POWERUP_TYPES = {
  SHIELD: 'shield',
  MAGNET: 'magnet',
  BOOST: 'boost',
  SPRING: 'spring',
};

export const POWERUP_DURATIONS = {
  magnet: 8.5,
  boost: 3.8,
  invincibleGrace: 1.25,
};

export const HEAD_SHAPES = [
  { id: 'boxy', label: 'Boxy' },
  { id: 'round', label: 'Round' },
  { id: 'visor', label: 'Visor' },
  { id: 'mecha', label: 'Mecha' },
];

export const FACE_EXPRESSIONS = [
  { id: 'happy', label: 'Happy' },
  { id: 'determined', label: 'Determined' },
  { id: 'cool', label: 'Cool' },
  { id: 'playful', label: 'Playful' },
];

export const ROBOT_COLORS = [
  { id: 'cyan', label: 'Cyber Cyan', hex: '#00b4d8', num: 0x00b4d8 },
  { id: 'coral', label: 'Hyper Coral', hex: '#ff4d6d', num: 0xff4d6d },
  { id: 'gold', label: 'Solar Gold', hex: '#ffb703', num: 0xffb703 },
  { id: 'lime', label: 'Volt Lime', hex: '#2ec4b6', num: 0x2ec4b6 },
  { id: 'violet', label: 'Plasma Violet', hex: '#8b5cf6', num: 0x8b5cf6 },
];

export const STORAGE_KEYS = {
  highScore: 'metro_dash_high_score_v2',
  muted: 'metro_dash_muted_v1',
  difficulty: 'metro_dash_difficulty_v2',
  progress: 'metro_dash_progress_v2',
  robotConfig: 'metro_dash_robot_v2',
};
