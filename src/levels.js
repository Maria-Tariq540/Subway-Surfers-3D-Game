import { DIFFICULTIES, ROBOT_COLORS, STORAGE_KEYS, ZONES } from './constants.js';

export const GOAL_TYPES = {
  DISTANCE: 'distance',
  COINS: 'coins',
  SCORE: 'score',
};

const OBJECTIVE_CYCLE = [
  GOAL_TYPES.DISTANCE,
  GOAL_TYPES.COINS,
  GOAL_TYPES.SCORE,
];

export const LEVELS = Array.from({ length: 30 }, (_, idx) => {
  const num = idx + 1;
  const zoneIndex = Math.min(2, Math.floor(idx / 10));
  const goalType = OBJECTIVE_CYCLE[idx % OBJECTIVE_CYCLE.length];

  let baseTarget;
  if (goalType === GOAL_TYPES.DISTANCE) {
    baseTarget = Math.round(160 + idx * 28);
  } else if (goalType === GOAL_TYPES.COINS) {
    baseTarget = Math.round(10 + idx * 1.7);
  } else {
    baseTarget = Math.round(320 + idx * 85);
  }

  return {
    id: num,
    name: `Stage ${num}`,
    zoneIndex,
    zoneName: ZONES[zoneIndex].name,
    goalType,
    baseTarget,
    speedBonus: idx * 0.28,
  };
});

export function getLevelTarget(level, difficultyId) {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.intermediate;
  return Math.max(5, Math.round(level.baseTarget * diff.goalScale));
}

export function formatGoalText(level, difficultyId) {
  const target = getLevelTarget(level, difficultyId);
  if (level.goalType === GOAL_TYPES.DISTANCE) return `Run ${target}m`;
  if (level.goalType === GOAL_TYPES.COINS) return `Grab ${target} Coins`;
  return `Score ${target.toLocaleString()}`;
}

export function computeStars(level, difficultyId, stats) {
  const target = getLevelTarget(level, difficultyId);
  let stars = 1;

  if (level.goalType === GOAL_TYPES.COINS) {
    if (stats.coins >= target + 6 || stats.hadShieldUnused) stars = 2;
    if (stats.coins >= target + 12 && stats.closeCalls >= 1) stars = 3;
    else if (stats.coins >= target + 15) stars = 3;
  } else if (level.goalType === GOAL_TYPES.DISTANCE) {
    if (stats.coins >= 8 + Math.floor(level.id * 0.6)) stars = 2;
    if (stats.coins >= 14 + Math.floor(level.id * 0.8) || (stats.hadShieldUnused && stats.coins >= 8)) {
      stars = 3;
    }
  } else {
    if (stats.score >= target * 1.15 || stats.coins >= 10) stars = 2;
    if (stats.score >= target * 1.3 && stats.coins >= 12) stars = 3;
  }

  return stars;
}

function createEmptyProgress() {
  return {
    easy: { unlocked: 1, stars: {}, bestScores: {} },
    intermediate: { unlocked: 1, stars: {}, bestScores: {} },
    expert: { unlocked: 1, stars: {}, bestScores: {} },
  };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.progress);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw);
    const base = createEmptyProgress();
    for (const key of ['easy', 'intermediate', 'expert']) {
      if (parsed[key]) {
        base[key].unlocked = Math.max(1, Math.min(30, Number(parsed[key].unlocked) || 1));
        base[key].stars = parsed[key].stars || {};
        base[key].bestScores = parsed[key].bestScores || {};
      }
    }
    return base;
  } catch {
    return createEmptyProgress();
  }
}

export function saveProgress(progress) {
  localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(progress));
}

export function loadDifficulty() {
  const saved = localStorage.getItem(STORAGE_KEYS.difficulty);
  return DIFFICULTIES[saved] ? saved : 'easy';
}

export function saveDifficulty(difficultyId) {
  localStorage.setItem(STORAGE_KEYS.difficulty, difficultyId);
}

export function loadRobotConfig() {
  const defaults = {
    headShape: 'boxy',
    expression: 'happy',
    colorId: ROBOT_COLORS[0].id,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.robotConfig);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      headShape: parsed.headShape || defaults.headShape,
      expression: parsed.expression || defaults.expression,
      colorId: parsed.colorId || defaults.colorId,
    };
  } catch {
    return defaults;
  }
}

export function saveRobotConfig(config) {
  localStorage.setItem(STORAGE_KEYS.robotConfig, JSON.stringify(config));
}
