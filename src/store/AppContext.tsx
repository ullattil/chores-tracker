import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  AppState,
  Task,
  TaskStatus,
  Reminder,
  POINTS,
  getLevelInfo,
} from '../types';
import { loadState, saveState, addPointEvent, DEFAULT_STATE } from '../services/storage';
import { sendNotification, requestNotificationPermission } from '../services/notifications';
import { isAfter, isBefore, differenceInMinutes, differenceInHours, format } from 'date-fns';

// ─── Action Types ──────────────────────────────────────────────────────────────

type Action =
  | { type: 'ADD_TASK'; task: Task }
  | { type: 'REMOVE_TASK'; id: string }
  | { type: 'COMPLETE_TASK'; id: string }
  | { type: 'TICK' }
  | { type: 'DISMISS_REMINDER'; id: string; confirmed: boolean }
  | { type: 'RESET_STATE' };

// ─── Helpers ───────────────────────────────────────────────────────────────────

function applyPoints(state: AppState, taskTitle: string, amount: number, reason: string): AppState {
  return addPointEvent(state, taskTitle, amount, reason);
}

function computeLevel(state: AppState): AppState {
  const info = getLevelInfo(state.stats.totalPoints);
  return {
    ...state,
    stats: {
      ...state.stats,
      level: info.level,
      pointsToNextLevel: info.pointsToNext,
    },
  };
}

function updateStreak(state: AppState): AppState {
  const today = format(new Date(), 'yyyy-MM-dd');
  const last = state.stats.lastStreakDate;
  if (last === today) return state; // already counted today

  const yesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');
  const newStreak = last === yesterday ? state.stats.currentStreak + 1 : 1;
  const longest = Math.max(newStreak, state.stats.longestStreak);

  return {
    ...state,
    stats: {
      ...state.stats,
      currentStreak: newStreak,
      longestStreak: longest,
      lastStreakDate: today,
    },
  };
}

function addReminder(
  state: AppState,
  task: Task,
  type: Reminder['type'],
  message: string,
  pointsAtStake?: number,
): AppState {
  // Don't add duplicate active reminders of same type for same task
  const alreadyExists = state.reminders.some(
    (r) => r.taskId === task.id && r.type === type && !r.dismissed,
  );
  if (alreadyExists) return state;

  const reminder: Reminder = {
    id: uuidv4(),
    taskId: task.id,
    taskTitle: task.title,
    type,
    message,
    createdAt: new Date().toISOString(),
    dismissed: false,
    pointsAtStake,
  };

  sendNotification(
    type === 'procrastination' ? '⚠️ Procrastination Alert' : '🔔 Task Reminder',
    message,
  );

  return { ...state, reminders: [reminder, ...state.reminders] };
}

// ─── Reducer ───────────────────────────────────────────────────────────────────

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'RESET_STATE':
      return DEFAULT_STATE;

    case 'ADD_TASK': {
      return { ...state, tasks: [...state.tasks, action.task] };
    }

    case 'REMOVE_TASK': {
      return {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== action.id),
        reminders: state.reminders.filter((r) => r.taskId !== action.id),
      };
    }

    case 'COMPLETE_TASK': {
      const now = new Date();
      const task = state.tasks.find((t) => t.id === action.id);
      if (!task) return state;

      const endTime = new Date(task.endTime);
      const isLate = isAfter(now, endTime);
      const status: TaskStatus = isLate ? 'late_completed' : 'completed';
      const points = isLate ? POINTS.COMPLETE_LATE : POINTS.COMPLETE_ON_TIME;
      const reason = isLate ? 'Completed late' : 'Completed on time ✓';

      let next: AppState = {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.id
            ? { ...t, status, completedAt: now.toISOString(), earnedPoints: points }
            : t,
        ),
        reminders: state.reminders.map((r) =>
          r.taskId === action.id ? { ...r, dismissed: true } : r,
        ),
        stats: {
          ...state.stats,
          completedTasks: state.stats.completedTasks + 1,
          lateCompletedTasks: isLate
            ? state.stats.lateCompletedTasks + 1
            : state.stats.lateCompletedTasks,
        },
      };

      next = applyPoints(next, task.title, points, reason);

      // Streak bonus if completed on time
      if (!isLate) {
        next = updateStreak(next);
        if (next.stats.currentStreak > 1) {
          next = applyPoints(next, task.title, POINTS.STREAK_BONUS, `🔥 Streak bonus (${next.stats.currentStreak} days)`);
        }
      }

      return computeLevel(next);
    }

    case 'DISMISS_REMINDER': {
      const reminder = state.reminders.find((r) => r.id === action.id);
      if (!reminder) return state;

      let next: AppState = {
        ...state,
        reminders: state.reminders.map((r) =>
          r.id === action.id ? { ...r, dismissed: true } : r,
        ),
      };

      if (reminder.type === 'procrastination') {
        if (action.confirmed) {
          // User confirmed the reminder — small reward
          next = applyPoints(next, reminder.taskTitle, POINTS.REMINDER_CONFIRMED, 'Reminder acknowledged ✓');
        } else {
          // User dismissed without confirming — track procrastination
          next = {
            ...next,
            tasks: next.tasks.map((t) =>
              t.id === reminder.taskId
                ? {
                    ...t,
                    procrastinationCount: t.procrastinationCount + 1,
                    lastReminderSentAt: new Date().toISOString(),
                  }
                : t,
            ),
          };
          const task = next.tasks.find((t) => t.id === reminder.taskId);
          const penaltyPts =
            (task?.procrastinationCount ?? 1) > 1
              ? POINTS.PROCRASTINATION_REPEAT
              : POINTS.PROCRASTINATION_FIRST;
          next = applyPoints(next, reminder.taskTitle, penaltyPts, '😴 Procrastination penalty');
        }
      }

      return computeLevel(next);
    }

    case 'TICK': {
      const now = new Date();
      let next = { ...state, tasks: [...state.tasks] };

      for (let i = 0; i < next.tasks.length; i++) {
        const task = { ...next.tasks[i] };
        const start = new Date(task.startTime);
        const end = new Date(task.endTime);

        // Skip already terminal tasks
        if (
          task.status === 'completed' ||
          task.status === 'expired' ||
          task.status === 'late_completed'
        ) {
          // Clean up dismissed reminders for old tasks
          continue;
        }

        // Pending → Active
        if (task.status === 'pending' && !isBefore(now, start)) {
          task.status = 'active';
        }

        // Active → Expired
        if (task.status === 'active' && isAfter(now, end)) {
          task.status = 'expired';
          next.stats = {
            ...next.stats,
            expiredTasks: next.stats.expiredTasks + 1,
          };
          next = applyPoints(next, task.title, POINTS.TASK_EXPIRED, '💀 Task expired');
          sendNotification('Task Expired', `"${task.title}" expired without completion. −10 pts`);
        }

        // Upcoming reminder (15 min before start)
        if (
          task.status === 'pending' &&
          !task.upcomingReminderSent &&
          differenceInMinutes(start, now) <= 15 &&
          differenceInMinutes(start, now) > 0
        ) {
          task.upcomingReminderSent = true;
          next = addReminder(
            next,
            task,
            'upcoming',
            `"${task.title}" starts in ${differenceInMinutes(start, now)} minutes!`,
          );
        }

        // Starting reminder (at start time)
        if (
          task.status === 'active' &&
          !task.startingReminderSent
        ) {
          task.startingReminderSent = true;
          next = addReminder(next, task, 'starting', `Time to start: "${task.title}"!`);
        }

        // Expiring soon reminder (30 min before end)
        if (
          task.status === 'active' &&
          !task.expiringReminderSent &&
          differenceInMinutes(end, now) <= 30 &&
          differenceInMinutes(end, now) > 0
        ) {
          task.expiringReminderSent = true;
          next = addReminder(
            next,
            task,
            'expiring',
            `"${task.title}" expires in ${differenceInMinutes(end, now)} minutes! Complete it now.`,
          );
        }

        // Procrastination reminder every 2 hours when active
        if (task.status === 'active') {
          const lastReminderTime = task.lastReminderSentAt
            ? new Date(task.lastReminderSentAt)
            : null;
          const hoursSinceLast = lastReminderTime
            ? differenceInHours(now, lastReminderTime)
            : null;
          const taskAgeHours = differenceInHours(now, start);

          const shouldSendProcrastination =
            taskAgeHours >= 2 &&
            (hoursSinceLast === null || hoursSinceLast >= 2);

          if (shouldSendProcrastination) {
            task.lastReminderSentAt = now.toISOString();
            const penalty =
              task.procrastinationCount > 0
                ? POINTS.PROCRASTINATION_REPEAT
                : POINTS.PROCRASTINATION_FIRST;
            next = addReminder(
              next,
              task,
              'procrastination',
              `You've been ignoring "${task.title}" for ${taskAgeHours}h. Complete it or lose ${Math.abs(penalty)} pts!`,
              Math.abs(penalty),
            );
          }
        }

        next.tasks[i] = task;
      }

      return computeLevel(next);
    }

    default:
      return state;
  }
}

// ─── Context ───────────────────────────────────────────────────────────────────

interface AppContextValue {
  state: AppState;
  addTask: (task: Omit<Task, 'id' | 'status' | 'earnedPoints' | 'procrastinationCount' | 'upcomingReminderSent' | 'startingReminderSent' | 'expiringReminderSent'>) => void;
  removeTask: (id: string) => void;
  completeTask: (id: string) => void;
  dismissReminder: (id: string, confirmed: boolean) => void;
  resetState: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Lazy initializer: state is read directly from localStorage on first render,
  // so it's never empty — survives server restarts, hot-reloads, and code updates.
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Keep a ref so the beforeunload handler always sees the latest state
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    requestNotificationPermission();
    // Save on tab/window close as a final safety-net
    const handleUnload = () => saveState(stateRef.current);
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, []);

  // Save to localStorage on every state change
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Scheduler: tick every 60 seconds
  useEffect(() => {
    dispatch({ type: 'TICK' }); // immediate tick on mount
    tickRef.current = setInterval(() => {
      dispatch({ type: 'TICK' });
    }, 60_000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, []);

  const addTask = useCallback(
    (taskData: Omit<Task, 'id' | 'status' | 'earnedPoints' | 'procrastinationCount' | 'upcomingReminderSent' | 'startingReminderSent' | 'expiringReminderSent'>) => {
      const now = new Date();
      const start = new Date(taskData.startTime);
      const status: TaskStatus = isBefore(start, now) ? 'active' : 'pending';
      const task: Task = {
        ...taskData,
        id: uuidv4(),
        status,
        earnedPoints: 0,
        procrastinationCount: 0,
        upcomingReminderSent: status === 'active', // already past start
        startingReminderSent: false,
        expiringReminderSent: false,
      };
      dispatch({ type: 'ADD_TASK', task });
    },
    [],
  );

  const removeTask = useCallback((id: string) => {
    dispatch({ type: 'REMOVE_TASK', id });
  }, []);

  const completeTask = useCallback((id: string) => {
    dispatch({ type: 'COMPLETE_TASK', id });
  }, []);

  const dismissReminder = useCallback((id: string, confirmed: boolean) => {
    dispatch({ type: 'DISMISS_REMINDER', id, confirmed });
  }, []);

  const resetState = useCallback(() => {
    dispatch({ type: 'RESET_STATE' });
  }, []);

  return (
    <AppContext.Provider value={{ state, addTask, removeTask, completeTask, dismissReminder, resetState }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
