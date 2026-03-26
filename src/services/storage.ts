import { AppState, UserStats, PointEvent } from '../types';

const STORAGE_KEY = 'chores_tracker_v1';

export const DEFAULT_STATS: UserStats = {
  totalPoints: 0,
  completedTasks: 0,
  expiredTasks: 0,
  lateCompletedTasks: 0,
  currentStreak: 0,
  longestStreak: 0,
  lastStreakDate: '',
  level: 1,
  pointsToNextLevel: 100,
  totalPenaltyPoints: 0,
};

export const DEFAULT_STATE: AppState = {
  tasks: [],
  reminders: [],
  stats: DEFAULT_STATS,
  pointHistory: [],
};

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as AppState;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      stats: { ...DEFAULT_STATS, ...(parsed.stats ?? {}) },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    console.error('Failed to save state to localStorage');
  }
}

export function addPointEvent(
  state: AppState,
  taskTitle: string,
  amount: number,
  reason: string,
): AppState {
  const event: PointEvent = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    taskTitle,
    amount,
    reason,
  };
  const newPoints = Math.max(0, state.stats.totalPoints + amount);
  return {
    ...state,
    stats: {
      ...state.stats,
      totalPoints: newPoints,
      totalPenaltyPoints:
        amount < 0
          ? state.stats.totalPenaltyPoints + Math.abs(amount)
          : state.stats.totalPenaltyPoints,
    },
    pointHistory: [event, ...state.pointHistory].slice(0, 200),
  };
}
