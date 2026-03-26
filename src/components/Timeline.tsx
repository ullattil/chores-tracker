import { useState, useRef, useEffect } from 'react';
import { format, isSameDay, getHours, getMinutes, differenceInMinutes } from 'date-fns';
import { CheckCircle2, Clock } from 'lucide-react';
import { Task, CATEGORY_CONFIG } from '../types';
import { useApp } from '../store/AppContext';

const HOUR_HEIGHT = 80; // px per hour
const START_HOUR = 5;   // 5 AM
const END_HOUR = 24;    // midnight
const TOTAL_HOURS = END_HOUR - START_HOUR;
const COL_GAP = 3;      // px gap between side-by-side columns

function timeToY(date: Date): number {
  return (getHours(date) + getMinutes(date) / 60 - START_HOUR) * HOUR_HEIGHT;
}

// ─── Column-layout algorithm ──────────────────────────────────────────────────
// Assigns each task a column index and a total column count for its overlap
// group, so overlapping tasks can be rendered side-by-side.
interface LayoutItem {
  task: Task;
  col: number;      // 0-based column within its group
  totalCols: number; // width of the group (number of parallel columns needed)
}

function computeLayout(tasks: Task[]): LayoutItem[] {
  if (tasks.length === 0) return [];

  // Sort by start time, then by end time descending (longer first)
  const sorted = [...tasks].sort((a, b) => {
    const startDiff = new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    if (startDiff !== 0) return startDiff;
    return new Date(b.endTime).getTime() - new Date(a.endTime).getTime();
  });

  // columns[c] = end time of the last task placed in column c
  const columns: number[] = [];
  const colAssignment: number[] = [];

  for (const task of sorted) {
    const start = new Date(task.startTime).getTime();
    // Find the first column whose last task ends at or before this task starts
    let placed = false;
    for (let c = 0; c < columns.length; c++) {
      if (columns[c] <= start) {
        columns[c] = new Date(task.endTime).getTime();
        colAssignment.push(c);
        placed = true;
        break;
      }
    }
    if (!placed) {
      colAssignment.push(columns.length);
      columns.push(new Date(task.endTime).getTime());
    }
  }

  // For each task, find all tasks that overlap with it and determine the
  // width of the overlap group (= 1 + max column index among all overlapping tasks).
  const result: LayoutItem[] = sorted.map((task, i) => {
    const s = new Date(task.startTime).getTime();
    const e = new Date(task.endTime).getTime();
    let groupWidth = colAssignment[i] + 1;
    for (let j = 0; j < sorted.length; j++) {
      if (i === j) continue;
      const os = new Date(sorted[j].startTime).getTime();
      const oe = new Date(sorted[j].endTime).getTime();
      if (s < oe && e > os) {
        groupWidth = Math.max(groupWidth, colAssignment[j] + 1);
      }
    }
    return { task, col: colAssignment[i], totalCols: groupWidth };
  });

  return result;
}

// ─── TimelineBlock ────────────────────────────────────────────────────────────

interface TaskBlockProps {
  item: LayoutItem;
  dayStart: Date;
  completeTask: (id: string) => void;
}

function TimelineBlock({ item, dayStart, completeTask }: TaskBlockProps) {
  const { task, col, totalCols } = item;
  const start = new Date(task.startTime);
  const end   = new Date(task.endTime);
  const catCfg = CATEGORY_CONFIG[task.category];

  // Clamp visible range to 5 AM–midnight for this day
  const dayStartMs  = new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate(), START_HOUR).getTime();
  const dayEndMs    = new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate(), END_HOUR).getTime();
  const clampedStart = new Date(Math.max(start.getTime(), dayStartMs));
  const clampedEnd   = new Date(Math.min(end.getTime(), dayEndMs));

  const top    = timeToY(clampedStart);
  const height = Math.max((differenceInMinutes(clampedEnd, clampedStart) / 60) * HOUR_HEIGHT, 28);

  // Horizontal position within the task-columns area
  // We use percentages so it adapts to the container width.
  const widthPct  = 100 / totalCols;
  const leftPct   = col * widthPct;
  // Small inset gaps so adjacent columns don't touch
  const leftPx    = col === 0 ? 2 : COL_GAP / 2;
  const rightPx   = col === totalCols - 1 ? 2 : COL_GAP / 2;

  const isActive  = task.status === 'active';
  const isDone    = task.status === 'completed' || task.status === 'late_completed';
  const isExpired = task.status === 'expired';

  return (
    <div
      className={`absolute rounded-xl border px-2 py-1.5 overflow-hidden cursor-pointer transition-all duration-200 group ${
        isActive  ? 'shadow-lg' :
        isDone    ? 'opacity-50' :
        isExpired ? 'opacity-40' : ''
      }`}
      style={{
        top,
        height,
        left:  `calc(${leftPct}% + ${leftPx}px)`,
        width: `calc(${widthPct}% - ${leftPx + rightPx}px)`,
        backgroundColor: `${catCfg.color}33`,
        borderColor:     `${catCfg.color}${isActive ? '99' : '55'}`,
        boxShadow:       isActive ? `0 0 12px ${catCfg.color}44` : undefined,
        zIndex:          isActive ? 2 : 1,
      }}
      title={`${task.title}  ${format(start, 'h:mm')}–${format(end, 'h:mm a')}`}
    >
      <div className="flex items-start justify-between gap-1 h-full">
        <div className="min-w-0 flex-1">
          <p
            className={`text-xs font-semibold leading-tight truncate ${isDone ? 'line-through opacity-60' : ''}`}
            style={{ color: isDone ? undefined : catCfg.color }}
          >
            {task.title}
          </p>
          {height > 44 && (
            <p className="text-xs text-white/50 mt-0.5 truncate">
              {format(start, 'h:mm')}–{format(end, 'h:mm a')}
            </p>
          )}
        </div>

        {isActive && (
          <button
            onClick={(e) => { e.stopPropagation(); completeTask(task.id); }}
            className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
            title="Mark complete"
          >
            <CheckCircle2 size={14} className="text-emerald-400" />
          </button>
        )}
        {isDone && <CheckCircle2 size={12} className="text-emerald-400 shrink-0 opacity-60" />}
      </div>
    </div>
  );
}

// ─── Timeline ─────────────────────────────────────────────────────────────────

interface Props {
  date: Date;
  onAddAtTime?: (time: Date) => void;
}

export default function Timeline({ date, onAddAtTime }: Props) {
  const { state, completeTask } = useApp();
  const nowLineRef = useRef<HTMLDivElement>(null);
  const [nowY, setNowY] = useState(-1);

  const todayTasks = state.tasks.filter((t) => {
    const s = new Date(t.startTime);
    const e = new Date(t.endTime);
    // Include task if it starts, ends, or spans this day
    return isSameDay(s, date) || isSameDay(e, date) || (s < date && e > date);
  });

  const layout = computeLayout(todayTasks);

  // Update "now" line every minute
  useEffect(() => {
    const update = () => {
      setNowY(isSameDay(new Date(), date) ? timeToY(new Date()) : -1);
    };
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [date]);

  // Scroll to now on mount
  useEffect(() => {
    if (nowLineRef.current && nowY >= 0) {
      nowLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [nowY]);

  const hours = Array.from({ length: TOTAL_HOURS }, (_, i) => START_HOUR + i);

  return (
    <div className="relative overflow-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
      <div
        className="relative"
        style={{ height: TOTAL_HOURS * HOUR_HEIGHT, minWidth: 280 }}
      >
        {/* Hour grid rows */}
        {hours.map((hour) => (
          <div
            key={hour}
            className="absolute left-0 right-0 flex items-start"
            style={{ top: (hour - START_HOUR) * HOUR_HEIGHT }}
          >
            {/* Hour label */}
            <span className="text-slate-600 text-xs w-14 text-right pr-3 select-none shrink-0 leading-none">
              {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
            </span>

            {/* Clickable row */}
            <div
              className="flex-1 border-t border-white/10 hover:border-violet-500/30 transition-colors cursor-pointer"
              style={{ height: HOUR_HEIGHT }}
              onClick={() => {
                if (onAddAtTime) {
                  const t = new Date(date);
                  t.setHours(hour, 0, 0, 0);
                  onAddAtTime(t);
                }
              }}
            >
              <div className="border-t border-white/[0.06]" style={{ marginTop: HOUR_HEIGHT / 2 }} />
            </div>
          </div>
        ))}

        {/* Task blocks — all rendered inside the same positioned container */}
        <div className="absolute left-14 right-0 top-0 bottom-0">
          {layout.map(({ task, col, totalCols }) => (
            <TimelineBlock
              key={task.id}
              item={{ task, col, totalCols }}
              dayStart={date}
              completeTask={completeTask}
            />
          ))}

          {/* Current-time line */}
          {nowY >= 0 && (
            <div
              ref={nowLineRef}
              className="absolute left-0 right-0 flex items-center pointer-events-none z-20"
              style={{ top: nowY }}
            >
              <div className="w-2 h-2 rounded-full bg-red-500 shrink-0 -ml-1" />
              <div className="flex-1 h-px bg-red-500/70" />
              <span className="text-red-400 text-xs pr-1 shrink-0 bg-bg-card">
                {format(new Date(), 'h:mm a')}
              </span>
            </div>
          )}
        </div>

        {/* Empty state */}
        {todayTasks.length === 0 && (
          <div
            className="absolute left-14 right-4 flex items-center justify-center"
            style={{ top: nowY >= 0 ? Math.max(nowY + 16, 80) : TOTAL_HOURS * HOUR_HEIGHT * 0.3 }}
          >
            <div className="text-center">
              <Clock size={32} className="text-slate-700 mx-auto mb-2" />
              <p className="text-slate-600 text-sm">No tasks for this day</p>
              <p className="text-slate-700 text-xs mt-1">Click any hour slot to add one</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
