import { useState, useRef, useEffect } from 'react';
import { X, Tag, FileText, Zap, Database } from 'lucide-react';
import { addMinutes } from 'date-fns';
import { TaskCategory, CATEGORY_CONFIG } from '../types';
import { useApp } from '../store/AppContext';
import DateTimePicker from './DateTimePicker';

interface Props {
  onClose: () => void;
  defaultStart?: Date;
}

const POINT_PRESETS = [5, 10, 15, 20, 30];

const DURATIONS = [
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '1h',  minutes: 60 },
  { label: '2h',  minutes: 120 },
  { label: '3h',  minutes: 180 },
];

export default function AddTaskModal({ onClose, defaultStart }: Props) {
  const { addTask } = useApp();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('home');
  const [startTime, setStartTime] = useState<Date>(() => {
    const d = defaultStart ?? new Date();
    // Round to next 15-min mark
    const mins = d.getMinutes();
    const rounded = Math.ceil(mins / 15) * 15;
    d.setMinutes(rounded, 0, 0);
    return d;
  });
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [customDuration, setCustomDuration] = useState(false);
  const [customDurationStr, setCustomDurationStr] = useState('60');
  const [basePoints, setBasePoints] = useState(10);
  const [error, setError] = useState('');
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const endTime = addMinutes(startTime, durationMinutes);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setError('Title is required'); return; }

    addTask({
      title: title.trim(),
      description: description.trim(),
      category,
      color: CATEGORY_CONFIG[category].color,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      basePoints,
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-bg-card border border-white/15 rounded-2xl w-full max-w-md shadow-2xl animate-bounce-in max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 sticky top-0 bg-bg-card z-10">
          <h2 className="text-white font-semibold text-lg">New Time Block</h2>
          <div className="flex items-center gap-3">
            <span
              className="flex items-center gap-1.5 text-xs text-emerald-400/70"
              title="All events are saved automatically to your browser's local storage"
            >
              <Database size={11} />
              Auto-saved
            </span>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">
              Task Name
            </label>
            <input
              ref={titleRef}
              type="text"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setError(''); }}
              placeholder="e.g. Morning workout"
              className="w-full bg-bg-elevated border border-white/15 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500/70 focus:ring-1 focus:ring-violet-500/40 transition-all"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">
              <FileText size={11} className="inline mr-1" />
              Description (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Details..."
              rows={2}
              className="w-full bg-bg-elevated border border-white/15 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500/70 focus:ring-1 focus:ring-violet-500/40 transition-all resize-none"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">
              <Tag size={11} className="inline mr-1" />
              Category
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(Object.entries(CATEGORY_CONFIG) as [TaskCategory, typeof CATEGORY_CONFIG[TaskCategory]][]).map(
                ([key, cfg]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`flex flex-col items-center py-2 px-1 rounded-xl border transition-all text-xs font-medium ${
                      category === key
                        ? `${cfg.bg} ${cfg.border} text-white`
                        : 'bg-bg-elevated border-white/10 text-slate-400 hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full mb-1"
                      style={{ backgroundColor: cfg.color }}
                    />
                    {cfg.label}
                  </button>
                ),
              )}
            </div>
          </div>

          {/* Start time — custom picker */}
          <DateTimePicker
            label="Start time"
            value={startTime}
            onChange={setStartTime}
          />

          {/* Duration */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">
              Duration
            </label>
            <div className="flex gap-2 flex-wrap">
              {DURATIONS.map(({ label: lbl, minutes }) => (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => { setDurationMinutes(minutes); setCustomDuration(false); setCustomDurationStr(String(minutes)); }}
                  className={`flex-1 py-2 rounded-xl border text-sm font-semibold transition-all ${
                    !customDuration && durationMinutes === minutes
                      ? 'bg-violet-500/40 border-violet-500/70 text-violet-300'
                      : 'bg-bg-elevated border-white/15 text-slate-400 hover:border-white/25'
                  }`}
                >
                  {lbl}
                </button>
              ))}
              <button
                type="button"
                onClick={() => { setCustomDuration(true); setCustomDurationStr(String(durationMinutes)); }}
                className={`flex-1 py-2 rounded-xl border text-sm font-semibold transition-all ${
                  customDuration
                    ? 'bg-violet-500/40 border-violet-500/70 text-violet-300'
                    : 'bg-bg-elevated border-white/15 text-slate-400 hover:border-white/25'
                }`}
              >
                Custom
              </button>
            </div>

            {/* Custom duration input */}
            {customDuration && (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 45"
                  value={customDurationStr}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, '');
                    setCustomDurationStr(raw);
                    const v = parseInt(raw, 10);
                    if (!isNaN(v) && v >= 1) setDurationMinutes(v);
                  }}
                  onBlur={() => {
                    const v = parseInt(customDurationStr, 10);
                    if (isNaN(v) || v < 1) {
                      setCustomDurationStr('60');
                      setDurationMinutes(60);
                    }
                  }}
                  className="flex-1 bg-bg-elevated border border-violet-500/50 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/40 transition-all"
                  autoFocus
                />
                <span className="text-slate-400 text-sm">minutes</span>
              </div>
            )}

            <p className="text-slate-600 text-xs mt-1.5">
              {durationMinutes >= 60
                ? `${Math.floor(durationMinutes / 60)}h${durationMinutes % 60 > 0 ? ` ${durationMinutes % 60}m` : ''}`
                : `${durationMinutes}m`}
              {' · '}Ends at{' '}
              <span className="text-slate-400">
                {endTime.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
              </span>
            </p>
          </div>

          {/* Points */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wide">
              <Zap size={11} className="inline mr-1" />
              Points on completion
            </label>
            <div className="flex gap-2">
              {POINT_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setBasePoints(p)}
                  className={`flex-1 py-2 rounded-xl border text-sm font-semibold transition-all ${
                    basePoints === p
                      ? 'bg-violet-500/40 border-violet-500/70 text-violet-300'
                      : 'bg-bg-elevated border-white/15 text-slate-400 hover:border-white/25'
                  }`}
                >
                  +{p}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-red-400 text-sm bg-red-500/15 border border-red-500/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-white/15 text-slate-400 hover:text-white hover:border-white/25 transition-all font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold transition-all shadow-lg shadow-violet-500/30"
            >
              Create Block
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
