export type TaskStatus = 'pending' | 'active' | 'completed' | 'expired' | 'late_completed';

export type ReminderType = 'upcoming' | 'procrastination' | 'expiring' | 'starting';

export type TaskCategory =
  | 'health'
  | 'work'
  | 'home'
  | 'personal'
  | 'fitness'
  | 'social'
  | 'learning'
  | 'other';

export interface Task {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  color: string;
  startTime: string; // ISO string
  endTime: string;   // ISO string
  status: TaskStatus;
  basePoints: number;
  earnedPoints: number;
  completedAt?: string;
  procrastinationCount: number; // times user ignored a procrastination reminder
  lastReminderSentAt?: string;
  upcomingReminderSent: boolean;
  startingReminderSent: boolean;
  expiringReminderSent: boolean;
}

export interface Reminder {
  id: string;
  taskId: string;
  taskTitle: string;
  type: ReminderType;
  message: string;
  createdAt: string;
  dismissed: boolean;
  pointsAtStake?: number; // points deducted if ignored (for procrastination type)
}

export interface UserStats {
  totalPoints: number;
  completedTasks: number;
  expiredTasks: number;
  lateCompletedTasks: number;
  currentStreak: number;
  longestStreak: number;
  lastStreakDate: string;
  level: number;
  pointsToNextLevel: number;
  totalPenaltyPoints: number;
}

export interface PointEvent {
  id: string;
  timestamp: string;
  taskTitle: string;
  amount: number; // positive = earned, negative = deducted
  reason: string;
}

export interface AppState {
  tasks: Task[];
  reminders: Reminder[];
  stats: UserStats;
  pointHistory: PointEvent[];
}

export const CATEGORY_CONFIG: Record<TaskCategory, { label: string; color: string; bg: string; border: string }> = {
  health:   { label: 'Health',    color: '#10b981', bg: 'bg-emerald-500/30', border: 'border-emerald-500/50' },
  work:     { label: 'Work',      color: '#3b82f6', bg: 'bg-blue-500/30',    border: 'border-blue-500/50'    },
  home:     { label: 'Home',      color: '#f59e0b', bg: 'bg-amber-500/30',   border: 'border-amber-500/50'   },
  personal: { label: 'Personal',  color: '#8b5cf6', bg: 'bg-violet-500/30',  border: 'border-violet-500/50'  },
  fitness:  { label: 'Fitness',   color: '#ef4444', bg: 'bg-red-500/30',     border: 'border-red-500/50'     },
  social:   { label: 'Social',    color: '#ec4899', bg: 'bg-pink-500/30',    border: 'border-pink-500/50'    },
  learning: { label: 'Learning',  color: '#06b6d4', bg: 'bg-cyan-500/30',    border: 'border-cyan-500/50'    },
  other:    { label: 'Other',     color: '#6b7280', bg: 'bg-gray-500/30',    border: 'border-gray-500/50'    },
};

export const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2200, 3000, 4000, 5500];
export const LEVEL_NAMES = [
  'Rookie', 'Apprentice', 'Achiever', 'Pro', 'Expert',
  'Master', 'Champion', 'Legend', 'Mythic', 'Grandmaster',
];

export function getLevelInfo(points: number): { level: number; name: string; progress: number; pointsToNext: number } {
  let level = 0;
  for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
    if (points >= LEVEL_THRESHOLDS[i]) level = i;
    else break;
  }
  const currentThreshold = LEVEL_THRESHOLDS[level];
  const nextThreshold = LEVEL_THRESHOLDS[level + 1] ?? currentThreshold + 1000;
  const progress = ((points - currentThreshold) / (nextThreshold - currentThreshold)) * 100;
  const pointsToNext = nextThreshold - points;
  return { level: level + 1, name: LEVEL_NAMES[level], progress: Math.min(progress, 100), pointsToNext };
}

// Point rewards / penalties
export const POINTS = {
  COMPLETE_ON_TIME: 15,
  COMPLETE_LATE: 5,
  UPCOMING_REMINDER_DISMISSED: 0,
  PROCRASTINATION_FIRST: -3,
  PROCRASTINATION_REPEAT: -5,
  TASK_EXPIRED: -10,
  STREAK_BONUS: 5,
  REMINDER_CONFIRMED: 2,
};
