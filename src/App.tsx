import { useState } from 'react';
import { format, addDays, subDays, isSameDay } from 'date-fns';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  LayoutList,
  Clock,
  Bell,
  BarChart3,
} from 'lucide-react';
import Header from './components/Header';
import Timeline from './components/Timeline';
import TaskCard from './components/TaskCard';
import AddTaskModal from './components/AddTaskModal';
import RemindersPanel from './components/RemindersPanel';
import StatsPanel from './components/StatsPanel';
import { useApp } from './store/AppContext';

type View = 'timeline' | 'list' | 'reminders' | 'stats';

export default function App() {
  const { state } = useApp();
  const [view, setView] = useState<View>('timeline');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalDefaultStart, setAddModalDefaultStart] = useState<Date | undefined>();

  const activeReminders = state.reminders.filter((r) => !r.dismissed).length;
  const procrastinationCount = state.reminders.filter(
    (r) => !r.dismissed && r.type === 'procrastination',
  ).length;

  function handleAddAtTime(time: Date) {
    setAddModalDefaultStart(time);
    setShowAddModal(true);
  }

  const todayTasks = state.tasks.filter((t) => {
    const start = new Date(t.startTime);
    return isSameDay(start, selectedDate);
  });

  const isToday = isSameDay(selectedDate, new Date());

  return (
    <div className="min-h-screen bg-bg-primary text-white">
      <Header />

      {/* Procrastination banner */}
      {procrastinationCount > 0 && (
        <div className="bg-orange-500/15 border-b border-orange-500/30 px-4 py-2">
          <p className="text-orange-300 text-sm text-center">
            ⚠️ You have {procrastinationCount} task{procrastinationCount > 1 ? 's' : ''} you've been
            putting off — act now before losing more points!
          </p>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 py-4">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6 gap-4">
          {/* Date nav */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedDate(subDays(selectedDate, 1))}
              className="p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="text-center min-w-[140px]">
              <p className="text-white font-semibold">
                {isToday ? 'Today' : format(selectedDate, 'EEEE')}
              </p>
              <p className="text-slate-500 text-xs">{format(selectedDate, 'MMMM d, yyyy')}</p>
            </div>
            <button
              onClick={() => setSelectedDate(addDays(selectedDate, 1))}
              className="p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            >
              <ChevronRight size={18} />
            </button>
            {!isToday && (
              <button
                onClick={() => setSelectedDate(new Date())}
                className="text-xs text-violet-400 hover:text-violet-300 px-2 py-1 rounded-lg hover:bg-violet-500/15 transition-all"
              >
                Today
              </button>
            )}
          </div>

          {/* Add button */}
          <button
            onClick={() => { setAddModalDefaultStart(undefined); setShowAddModal(true); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold text-sm transition-all shadow-lg shadow-violet-500/30"
          >
            <Plus size={16} />
            Add Task
          </button>
        </div>

        {/* View tabs */}
        <div className="flex gap-1 mb-6 bg-bg-card rounded-xl p-1 w-fit">
          {(
            [
              { id: 'timeline', icon: <Clock size={14} />, label: 'Timeline' },
              { id: 'list', icon: <LayoutList size={14} />, label: 'List' },
              {
                id: 'reminders',
                icon: <Bell size={14} />,
                label: 'Alerts',
                badge: activeReminders,
              },
              { id: 'stats', icon: <BarChart3 size={14} />, label: 'Stats' },
            ] as { id: View; icon: React.ReactNode; label: string; badge?: number }[]
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setView(tab.id)}
              className={`relative flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                view === tab.id
                  ? 'bg-bg-elevated text-white shadow'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {tab.icon}
              {tab.label}
              {tab.badge ? (
                <span className="ml-0.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                  {tab.badge > 9 ? '9+' : tab.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex gap-6">
          {/* Main content */}
          <div className="flex-1 min-w-0">
            {view === 'timeline' && (
              <div className="bg-bg-card rounded-2xl border border-white/10 overflow-hidden">
                <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                  <h2 className="text-white font-medium text-sm">
                    {format(selectedDate, 'EEEE, MMM d')}
                  </h2>
                  <span className="text-slate-500 text-xs">{todayTasks.length} task{todayTasks.length !== 1 ? 's' : ''}</span>
                </div>
                <Timeline date={selectedDate} onAddAtTime={handleAddAtTime} />
              </div>
            )}

            {view === 'list' && (
              <div className="space-y-3">
                {todayTasks.length === 0 ? (
                  <div className="text-center py-16">
                    <LayoutList size={40} className="text-slate-700 mx-auto mb-3" />
                    <p className="text-slate-500">No tasks for this day</p>
                    <button
                      onClick={() => setShowAddModal(true)}
                      className="mt-3 text-violet-400 text-sm hover:text-violet-300"
                    >
                      + Add your first task
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Active first */}
                    {todayTasks.filter((t) => t.status === 'active').map((t) => (
                      <TaskCard key={t.id} task={t} />
                    ))}
                    {todayTasks.filter((t) => t.status === 'pending').map((t) => (
                      <TaskCard key={t.id} task={t} />
                    ))}
                    {todayTasks.filter((t) => t.status === 'completed' || t.status === 'late_completed').map((t) => (
                      <TaskCard key={t.id} task={t} />
                    ))}
                    {todayTasks.filter((t) => t.status === 'expired').map((t) => (
                      <TaskCard key={t.id} task={t} />
                    ))}
                  </>
                )}
              </div>
            )}

            {view === 'reminders' && <RemindersPanel />}

            {view === 'stats' && <StatsPanel />}
          </div>

          {/* Sidebar — reminders (only in timeline/list views) */}
          {(view === 'timeline' || view === 'list') && activeReminders > 0 && (
            <div className="w-72 shrink-0 hidden lg:block">
              <div className="bg-bg-card rounded-2xl border border-white/10 p-4">
                <div className="flex items-center gap-2 mb-4">
                  <Bell size={14} className="text-violet-400" />
                  <h3 className="text-white font-medium text-sm">Active Alerts</h3>
                  <span className="ml-auto bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                    {activeReminders}
                  </span>
                </div>
                <RemindersPanel />
              </div>
            </div>
          )}
        </div>
      </div>

      {showAddModal && (
        <AddTaskModal
          onClose={() => { setShowAddModal(false); setAddModalDefaultStart(undefined); }}
          defaultStart={addModalDefaultStart}
        />
      )}
    </div>
  );
}
