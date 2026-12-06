import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Flame, Dumbbell } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import api from '../api/axios';
import {
  startOfMonth, endOfMonth, eachDayOfInterval, format,
  isSameMonth, isSameDay, startOfWeek, endOfWeek, addMonths, subMonths
} from 'date-fns';

const MOOD_COLORS = {
  great: 'text-green-400',
  good:  'text-blue-400',
  okay:  'text-yellow-400',
  bad:   'text-red-400',
};

const MOOD_EMOJI = { great: '😄', good: '🙂', okay: '😐', bad: '😔' };

function HeatCell({ data, day, isToday, isCurrentMonth, onClick }) {
  const pct = data?.percent ?? null;
  const alpha = pct === null ? 0 : pct === 0 ? 0.03 : pct < 33 ? 0.15 : pct < 66 ? 0.35 : pct < 90 ? 0.6 : 0.9;
  const dateKey = format(day, 'yyyy-MM-dd');

  return (
    <button
      onClick={() => onClick(dateKey, data)}
      className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all group relative
        ${!isCurrentMonth ? 'opacity-25' : ''}
        ${isToday ? 'ring-2 ring-primary-500 shadow-glow' : ''}
        hover:scale-105 active:scale-95
      `}
      style={{ background: pct !== null ? `rgba(59,130,246,${alpha})` : 'rgba(255,255,255,0.03)' }}
    >
      <span className={`text-[11px] font-semibold ${isToday ? 'text-primary-300' : 'text-gray-400'}`}>
        {format(day, 'd')}
      </span>
      {data?.workout && <Dumbbell size={8} className="text-accent-400" />}
    </button>
  );
}

export default function CalendarPage() {
  const [current,  setCurrent]  = useState(new Date());
  const [selected, setSelected] = useState(null);
  const [calendarData, setCalendarData] = useState({});
  const [calendarLoading, setCalendarLoading] = useState(false);

  useEffect(() => {
    setSelected(null);
    setCalendarLoading(true);
    api.get('/tracking/calendar', { params: { month: format(current, 'yyyy-MM') } })
      .then(({ data }) => setCalendarData(data))
      .catch(() => setCalendarData({}))
      .finally(() => setCalendarLoading(false));
  }, [current]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(current), { weekStartsOn: 1 });
    const end   = endOfWeek(endOfMonth(current), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [current]);

  const today = new Date();

  const handleCellClick = (key, data) => {
    setSelected({ date: key, data });
  };

  // Stats
  const monthDays = Object.entries(calendarData).filter(([k]) => k.startsWith(format(current, 'yyyy-MM')));
  const avgPct  = monthDays.length ? Math.round(monthDays.reduce((s, [, v]) => s + (v.percent ?? 0), 0) / monthDays.length) : 0;
  const workouts = monthDays.filter(([, v]) => v.workout).length;
  const perfectDays = monthDays.filter(([, v]) => (v.percent ?? 0) >= 90).length;

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="md:pl-64 pb-24 md:pb-8">
        <header className="sticky top-0 z-20 backdrop-blur-2xl bg-dark-900/80 border-b border-white/[0.06] px-5 md:px-8 py-4">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-xl font-bold">Progress Calendar</h1>
            <p className="text-sm text-gray-400">Track your daily goal completion</p>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-5 md:px-8 py-6 space-y-6">

          {/* Month stats */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Avg Completion', value: `${avgPct}%`, icon: '🎯', color: 'text-primary-400' },
              { label: 'Workouts', value: workouts, icon: '💪', color: 'text-accent-400' },
              { label: 'Perfect Days', value: perfectDays, icon: '⭐', color: 'text-yellow-400' },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="stat-card text-center">
                <span className="text-2xl">{icon}</span>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span>Goal completion:</span>
            {[
              { label: 'None', alpha: 0.03 },
              { label: 'Low', alpha: 0.15 },
              { label: 'Mid', alpha: 0.35 },
              { label: 'Good', alpha: 0.6 },
              { label: '100%', alpha: 0.9 },
            ].map(({ label, alpha }) => (
              <div key={label} className="flex items-center gap-1">
                <div className="w-4 h-4 rounded" style={{ background: `rgba(59,130,246,${alpha})` }} />
                <span>{label}</span>
              </div>
            ))}
            <span className="ml-2 flex items-center gap-1"><Dumbbell size={10} className="text-accent-400" /> Workout day</span>
          </div>

          {/* Calendar */}
          <div className="card">
            {/* Month navigation */}
            <div className="flex items-center justify-between mb-5">
              <button onClick={() => setCurrent((d) => subMonths(d, 1))} className="p-2 glass rounded-xl hover:bg-white/10 transition-all">
                <ChevronLeft size={18} />
              </button>
              <h2 className="font-bold text-lg">{format(current, 'MMMM yyyy')}</h2>
              <div className="flex items-center gap-2">
                <button onClick={() => setCurrent(new Date())} className="px-3 py-2 text-xs glass rounded-xl hover:bg-white/10 transition-all">
                  Today
                </button>
                <button onClick={() => setCurrent((d) => addMonths(d, 1))} className="p-2 glass rounded-xl hover:bg-white/10 transition-all">
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            {/* Day names */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d) => (
                <div key={d} className="text-center text-[11px] font-semibold text-gray-600 py-1">{d}</div>
              ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7 gap-1">
              {days.map((day) => {
                const key = format(day, 'yyyy-MM-dd');
                return (
                  <HeatCell
                    key={key}
                    day={day}
                    data={calendarData[key]}
                    isToday={isSameDay(day, today)}
                    isCurrentMonth={isSameMonth(day, current)}
                    onClick={handleCellClick}
                  />
                );
              })}
            </div>
          </div>

          {/* Selected day detail */}
          {selected && selected.data && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="card"
            >
              <h3 className="font-semibold mb-3">
                {format(new Date(selected.date + 'T12:00:00'), 'EEEE, MMMM d, yyyy')}
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="glass-strong p-3 rounded-xl text-center">
                  <p className="text-2xl font-bold text-primary-400">{selected.data.percent}%</p>
                  <p className="text-xs text-gray-500 mt-0.5">Goals done</p>
                </div>
                <div className="glass-strong p-3 rounded-xl text-center">
                  <p className="text-2xl font-bold">{selected.data.completed}/{selected.data.total}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Goals</p>
                </div>
                <div className="glass-strong p-3 rounded-xl text-center">
                  <p className="text-2xl">{selected.data.workout ? '✅' : '❌'}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Workout</p>
                </div>
                <div className="glass-strong p-3 rounded-xl text-center">
                  <p className="text-2xl">{MOOD_EMOJI[selected.data.mood] || '🙂'}</p>
                  <p className={`text-xs mt-0.5 capitalize ${MOOD_COLORS[selected.data.mood]}`}>{selected.data.mood}</p>
                </div>
              </div>
            </motion.div>
          )}

          {selected && !selected.data && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card text-center text-gray-500 text-sm">
              No data for this day yet.
            </motion.div>
          )}
        </main>
      </div>
    </div>
  );
}
