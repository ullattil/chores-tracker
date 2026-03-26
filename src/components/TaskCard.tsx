import { CheckCircle2, Clock, Trash2, XCircle, AlertTriangle, Hourglass } from 'lucide-react';
import { format, formatDistance } from 'date-fns';
import { Task, CATEGORY_CONFIG } from '../types';
import { useApp } from '../store/AppContext';

interface Props {
  task: Task;
  compact?: boolean;
}

const STATUS_CONFIG = {
  pending: {
    label: 'Upcoming',
    icon: <Clock size={12} />,
    classes: 'bg-slate-500/30 text-slate-400 border-slate-500/40',
  },
  active: {
    label: 'Active',
    icon: <Hourglass size={12} />,
    classes: 'bg-blue-500/30 text-blue-400 border-blue-500/40',
  },
  completed: {
    label: 'Done',
    icon: <CheckCircle2 size={12} />,
    classes: 'bg-emerald-500/30 text-emerald-400 border-emerald-500/40',
  },
  late_completed: {
    label: 'Late',
    icon: <CheckCircle2 size={12} />,
    classes: 'bg-amber-500/30 text-amber-400 border-amber-500/40',
  },
  expired: {
    label: 'Expired',
    icon: <XCircle size={12} />,
    classes: 'bg-red-500/30 text-red-400 border-red-500/40',
  },
};

export default function TaskCard({ task, compact = false }: Props) {
  const { completeTask, removeTask } = useApp();
  const catCfg = CATEGORY_CONFIG[task.category];
  const statusCfg = STATUS_CONFIG[task.status];
  const isActionable = task.status === 'active';
  const isDone = task.status === 'completed' || task.status === 'late_completed';
  const isExpired = task.status === 'expired';

  const now = new Date();
  const endTime = new Date(task.endTime);
  const startTime = new Date(task.startTime);

  const timeLabel =
    task.status === 'pending'
      ? `Starts ${formatDistance(startTime, now, { addSuffix: true })}`
      : task.status === 'active'
      ? `Ends ${formatDistance(endTime, now, { addSuffix: true })}`
      : task.status === 'completed' || task.status === 'late_completed'
      ? `Done ${formatDistance(new Date(task.completedAt!), now, { addSuffix: true })}`
      : `Expired ${formatDistance(endTime, now, { addSuffix: true })}`;

  return (
    <div
      className={`group relative bg-bg-card rounded-2xl border transition-all duration-200 overflow-hidden ${
        isActionable
          ? 'border-blue-500/40 shadow-lg shadow-blue-500/10'
          : isExpired
          ? 'border-red-500/30 opacity-70'
          : isDone
          ? 'border-emerald-500/30'
          : 'border-white/5'
      }`}
    >
      {/* Left color accent */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl"
        style={{ backgroundColor: catCfg.color }}
      />

      <div className={`pl-4 pr-3 ${compact ? 'py-3' : 'py-4'}`}>
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div
            className="mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${catCfg.color}33` }}
          >
            <span className="text-sm">
              {task.category === 'health' ? '🏥' :
               task.category === 'work' ? '💼' :
               task.category === 'home' ? '🏠' :
               task.category === 'personal' ? '✨' :
               task.category === 'fitness' ? '💪' :
               task.category === 'social' ? '👥' :
               task.category === 'learning' ? '📚' : '📌'}
            </span>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3
                className={`font-semibold text-sm truncate ${
                  isDone ? 'line-through text-slate-400' : 'text-white'
                }`}
              >
                {task.title}
              </h3>
              <span
                className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border shrink-0 ${statusCfg.classes}`}
              >
                {statusCfg.icon}
                {statusCfg.label}
              </span>
            </div>

            {task.description && !compact && (
              <p className="text-slate-400 text-xs mt-0.5 line-clamp-1">{task.description}</p>
            )}

            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <span className="text-slate-500 text-xs flex items-center gap-1">
                <Clock size={10} />
                {format(startTime, 'h:mm a')} – {format(endTime, 'h:mm a')}
              </span>
              <span className="text-slate-500 text-xs">{timeLabel}</span>

              {task.procrastinationCount > 0 && (
                <span className="text-orange-400/80 text-xs flex items-center gap-1">
                  <AlertTriangle size={10} />
                  {task.procrastinationCount} snooze{task.procrastinationCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>

          {/* Points + actions */}
          <div className="shrink-0 flex flex-col items-end gap-2">
            <div className="flex items-center gap-1">
              {isDone ? (
                <span className="text-emerald-400 text-xs font-bold">+{task.earnedPoints} pts</span>
              ) : isExpired ? (
                <span className="text-red-400 text-xs font-bold">−10 pts</span>
              ) : (
                <span className="text-violet-400 text-xs font-bold">+{task.basePoints} pts</span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {isActionable && (
                <button
                  onClick={() => completeTask(task.id)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/30 border border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/40 text-xs font-semibold transition-all"
                >
                  <CheckCircle2 size={12} />
                  Done
                </button>
              )}
              <button
                onClick={() => removeTask(task.id)}
                className="p-1.5 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-500/15 transition-all opacity-0 group-hover:opacity-100"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
