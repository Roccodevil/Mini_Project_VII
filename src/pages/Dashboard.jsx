import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2, Circle, Pill, Utensils, Sparkles,
  TrendingUp, Brain, Calendar, Clock, Flame, Target,
  ChevronDown, ChevronUp, Zap
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid
} from 'recharts';
import toast from 'react-hot-toast';
import Navbar from '../components/common/Navbar';
import { useAuthStore } from '../store/authStore';
import { useMemoryStore } from '../store/memoryStore';
import api from '../api/axios';

const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.07 } } },
  item: { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } },
};

const TABS = [
  { key: 'today',    label: 'Today',    icon: Sparkles   },
  { key: 'routine',  label: 'Routine',  icon: Clock      },
  { key: 'progress', label: 'Progress', icon: TrendingUp },
  { key: 'memory',   label: 'Memory',   icon: Brain      },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    dailyMemory, permanentMemory,
    updateDailyProgress, markMedicineTaken,
    setDailyMemory, setPermanentMemory,
  } = useMemoryStore();

  const [activeTab, setActiveTab] = useState('today');
  const [expandedTip, setExpandedTip] = useState(null);
  const [consultations, setConsultations] = useState([]);
  const [experts, setExperts] = useState([]);

  useEffect(() => {
    api.get('/consultations/').then(({ data }) => setConsultations(data)).catch(() => setConsultations([]));
    api.get('/experts/').then(({ data }) => setExperts(data)).catch(() => setExperts([]));

    api.get('/memory/daily').then(({ data }) => {
      if (data?.length) {
        const today = new Date().toISOString().split('T')[0];
        const memoryDate = new Date(data[0].date).toISOString().split('T')[0];
        const isNewDay = memoryDate !== today;
        
        setDailyMemory((memory) => ({
          ...memory,
          date: data[0].date,
          goals: data[0].goals || [],
          progress: isNewDay ? {} : (data[0].progress || {}),
          healthTips: data[0].healthTips || memory.healthTips,
          dietSuggestions: data[0].dietSuggestions || memory.dietSuggestions,
        }));
      }
    }).catch(() => {});

    api.get('/memory/permanent').then(({ data }) => {
      setPermanentMemory((memory) => ({ ...memory, ...data }));
    }).catch(() => {});
  }, []);

  const totalGoals = dailyMemory.goals.length;
  const doneGoals  = Object.values(dailyMemory.progress).filter(Boolean).length;
  const pct        = totalGoals ? Math.round((doneGoals / totalGoals) * 100) : 0;
  const subscribedExperts = experts.filter((expert) => consultations.some((item) =>
    item.expertId === expert.id && ['paid', 'active'].includes(item.status)
 ));

  const toggleGoal = async (goalId) => {
    const current = dailyMemory.progress[goalId];
    const completed = !current;
    updateDailyProgress(goalId, completed);
    try {
      await api.patch(`/tracking/progress/${goalId}`, { completed });
      if (completed) toast.success('Goal completed! 🎉', { icon: '✅' });
    } catch (error) {
      updateDailyProgress(goalId, Boolean(current));
      toast.error(error.response?.data?.detail || 'Could not save goal progress');
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Layout wrapper — offset for sidebar on desktop */}
      <div className="md:pl-64 pb-24 md:pb-8">

        {/* ── TOP HEADER ── */}
        <header className="sticky top-0 z-20 backdrop-blur-2xl bg-dark-900/80 border-b border-white/[0.06] px-5 md:px-8 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-gray-500">
                {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
              <h1 className="text-xl font-bold">
                Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
                <span className="gradient-text">{user?.name?.split(' ')[0] || 'Achiever'}</span> 👋
              </h1>
            </div>

            {/* Progress ring */}
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 glass rounded-xl">
                <Flame size={15} className="text-orange-400" />
                <span className="text-sm font-semibold text-orange-300">{permanentMemory.streak}d</span>
              </div>
              <div className="relative w-12 h-12">
                <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                  <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
                  <circle
                    cx="24" cy="24" r="20" fill="none"
                    stroke="url(#grad)" strokeWidth="4" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 20}`}
                    strokeDashoffset={`${2 * Math.PI * 20 * (1 - pct / 100)}`}
                    style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                  />
                  <defs>
                    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#06b6d4" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold">{pct}%</span>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-5 md:px-8 py-6">

          {/* ── SUBSCRIBED EXPERTS ── */}
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {subscribedExperts.length === 0 && (
              <motion.div variants={stagger.item} className="card md:col-span-2">
                <div className="text-center py-4">
                  <p className="text-sm text-gray-500 mb-3">
                    You are not subscribed to any experts yet. Find an expert who can help you on your journey.
                  </p>
                  <Link to="/experts" className="btn-primary inline-flex !py-2 !px-4 text-sm">
                    Browse Experts
                  </Link>
                </div>
              </motion.div>
            )}
            {subscribedExperts.map((expert) => (
              <motion.div key={expert.id} variants={stagger.item} className="card">
                <div className="flex items-center gap-3">
                  <div>
                    <p className="text-sm font-medium">{expert.name}</p>
                    <p className="text-xs text-gray-500">{expert.specialty}</p>
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-sm text-gray-700 line-clamp-2">{expert.bio}</p>
                </div>
                <div className="mt-3 flex justify-end">
                  {(() => {
                    const subscription = consultations.find((item) => item.expertId === expert.id && ['paid', 'active'].includes(item.status));
                    return subscription ? (
                      <a
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/consult/${subscription.id}/chat`);
                        }}
                        className="px-3 py-2 rounded-lg bg-primary-500/20 text-primary-300 text-xs font-semibold"
                      >
                        Open Chat
                      </a>
                    ) : null;
                  })()}
                </div>
              </motion.div>
            ))}
          </div>

          {/* ── TABS ── */}
          <div className="flex gap-2 mb-6 overflow-x-auto pb-1 no-scrollbar">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`tab-btn flex-shrink-0 ${activeTab === key ? 'tab-btn-active' : 'tab-btn-inactive'}`}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>

          {/* Subscribed Experts Card */}
          {consultations.filter((item) => ['paid', 'active'].includes(item.status)).length > 0 && (
            <div className="card mb-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold">My Experts</h2>
                <Link to="/experts" className="text-xs text-primary-400 hover:underline">Browse experts</Link>
              </div>
              {consultations.filter((item) => ['paid', 'active'].includes(item.status)).map((consultation) => {
                const expert = experts.find((item) => item.id === consultation.expertId);
                return (
                  <div key={consultation.id} className="glass-strong p-3 rounded-xl flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-sm">{expert?.name || 'Subscribed Expert'}</p>
                      <p className="text-xs text-gray-500">{expert?.specialty || 'Health Expert'} · Active subscription</p>
                    </div>
                    <button
                      onClick={() => navigate(`/consult/${consultation.id}/chat`)}
                      className="px-3 py-2 rounded-lg bg-primary-500/20 text-primary-300 text-xs font-semibold"
                    >Open Chat</button>
                  </div>
                );
              })}
            </div>
          )}

          <motion.div
            key={activeTab}
            variants={stagger.container}
            initial="hidden"
            animate="show"
          >

            {/* ══════ TODAY TAB ══════ */}
            {activeTab === 'today' && (
              <div className="grid md:grid-cols-2 gap-4">

                {/* Daily Goals */}
                <motion.div variants={stagger.item} className="card md:col-span-2">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Target className="text-primary-400" size={18} />
                      <h2 className="font-semibold">Today's Goals</h2>
                    </div>
                    <span className="badge bg-primary-500/15 text-primary-300 border border-primary-500/20">
                      {doneGoals}/{totalGoals} done
                    </span>
                  </div>
                  {/* Progress */}
                  <div className="progress-track mb-4">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {dailyMemory.goals.map((goal) => {
                      const done = dailyMemory.progress[goal.id];
                      return (
                        <button
                          key={goal.id}
                          onClick={() => toggleGoal(goal.id)}
                          className={`flex items-center gap-3 p-3 rounded-xl transition-all duration-200 text-left group ${done ? 'bg-green-500/8 border border-green-500/15' : 'bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.05]'}`}
                        >
                          {done
                            ? <CheckCircle2 className="text-green-400 flex-shrink-0" size={18} />
                            : <Circle className="text-gray-600 group-hover:text-gray-400 flex-shrink-0 transition-colors" size={18} />
                          }
                          <div>
                            <p className={`text-sm font-medium ${done ? 'line-through text-gray-500' : 'text-white'}`}>{goal.title}</p>
                            <p className="text-[11px] text-gray-500 mt-0.5">{goal.category}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>

                {/* Medicine Reminders */}
                <motion.div variants={stagger.item} className="card">
                  <div className="flex items-center gap-2 mb-4">
                    <Pill className="text-red-400" size={18} />
                    <h2 className="font-semibold">Medicine Reminders</h2>
                  </div>
                  <div className="space-y-2">
                    {dailyMemory.medicineReminders.map((med, i) => (
                      <div
                        key={i}
                        className={`flex items-center justify-between p-3 rounded-xl transition-all ${med.taken ? 'bg-green-500/8 border border-green-500/15' : 'bg-white/[0.04] border border-white/[0.06]'}`}
                      >
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => markMedicineTaken(i, !med.taken)}
                            className="transition-colors"
                          >
                            {med.taken
                              ? <CheckCircle2 size={18} className="text-green-400" />
                              : <Circle size={18} className="text-gray-600 hover:text-gray-400" />
                            }
                          </button>
                          <div>
                            <p className={`text-sm font-medium ${med.taken ? 'line-through text-gray-500' : ''}`}>{med.name}</p>
                            <p className="text-[11px] text-gray-500">{med.dosage}</p>
                          </div>
                        </div>
                        <span className="text-xs text-primary-400 font-mono font-semibold">{med.time}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* AI Health Tips */}
                <motion.div variants={stagger.item} className="card">
                  <div className="flex items-center gap-2 mb-4">
                    <Zap className="text-yellow-400" size={18} />
                    <h2 className="font-semibold">AI Health Tips</h2>
                  </div>
                  <div className="space-y-2">
                    {dailyMemory.healthTips.map((tip, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-gradient-to-r from-primary-500/8 to-accent-500/8 border border-primary-500/15 cursor-pointer"
                        onClick={() => setExpandedTip(expandedTip === i ? null : i)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className={`text-sm text-gray-200 leading-relaxed ${expandedTip !== i ? 'line-clamp-2' : ''}`}>{tip}</p>
                          {expandedTip === i ? <ChevronUp size={14} className="text-gray-500 flex-shrink-0 mt-0.5" /> : <ChevronDown size={14} className="text-gray-500 flex-shrink-0 mt-0.5" />}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* Diet Suggestions */}
                <motion.div variants={stagger.item} className="card md:col-span-2">
                  <div className="flex items-center gap-2 mb-4">
                    <Utensils className="text-green-400" size={18} />
                    <h2 className="font-semibold">AI Diet Suggestions</h2>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {dailyMemory.dietSuggestions.map((meal, i) => (
                      <div key={i} className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.06] hover:bg-white/[0.07] transition-all">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <p className="font-semibold text-sm">{meal.name}</p>
                          <span className="badge bg-green-500/15 text-green-300 text-[10px] flex-shrink-0">{meal.type}</span>
                        </div>
                        <p className="text-xs text-gray-500 mb-2">{meal.time}</p>
                        <div className="flex gap-3 text-[11px]">
                          <span className="text-orange-300">🔥 {meal.calories} kcal</span>
                          <span className="text-blue-300">💪 {meal.protein}g protein</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </div>
            )}

            {/* ══════ ROUTINE TAB ══════ */}
            {activeTab === 'routine' && (
              <motion.div variants={stagger.item} className="card">
                <h2 className="font-semibold text-lg mb-5 flex items-center gap-2">
                  <Clock className="text-primary-400" size={18} />
                  Daily Routine
                </h2>
                <div className="relative space-y-0">
                  {dailyMemory.routine.map((item, i) => (
                    <div key={i} className="flex gap-4 relative">
                      {/* Timeline line */}
                      {i < dailyMemory.routine.length - 1 && (
                        <div className="absolute left-[42px] top-8 bottom-0 w-px bg-white/[0.06]" />
                      )}
                      <div className="flex flex-col items-center gap-1 w-20 flex-shrink-0 pt-3">
                        <span className="text-primary-400 font-mono text-xs font-semibold">{item.time}</span>
                        <div className="w-2 h-2 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 shadow-glow" />
                      </div>
                      <div className="flex-1 pb-5">
                        <div className="glass p-3 rounded-xl">
                          <p className="font-semibold text-sm">{item.activity}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{item.details}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* ══════ PROGRESS TAB ══════ */}
            {activeTab === 'progress' && (
              <div className="grid md:grid-cols-2 gap-4">
                {/* Body stats */}
                <motion.div variants={stagger.item} className="card md:col-span-2">
                  <h2 className="font-semibold mb-4 flex items-center gap-2">
                    <TrendingUp className="text-primary-400" size={18} /> Body Stats
                  </h2>
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { label: 'Start Weight', value: `${permanentMemory.bodyStats.startWeight} kg`, color: 'text-gray-400' },
                      { label: 'Current Weight', value: `${permanentMemory.bodyStats.currentWeight} kg`, color: 'text-primary-400' },
                      { label: 'Target Weight', value: `${permanentMemory.bodyStats.targetWeight} kg`, color: 'text-green-400' },
                      { label: 'BMI', value: permanentMemory.bodyStats.bmi, color: 'text-yellow-400' },
                      { label: 'Body Fat', value: `${permanentMemory.bodyStats.bodyFat}%`, color: 'text-orange-400' },
                      { label: 'Lost So Far', value: `${permanentMemory.bodyStats.startWeight - permanentMemory.bodyStats.currentWeight} kg`, color: 'text-accent-400' },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="glass-strong p-4 rounded-xl text-center">
                        <p className={`text-xl font-bold ${color}`}>{value}</p>
                        <p className="text-xs text-gray-500 mt-1">{label}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* Weekly chart */}
                <motion.div variants={stagger.item} className="card md:col-span-2">
                  <h2 className="font-semibold mb-4">Weekly Calorie Intake</h2>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={permanentMemory.weeklyProgress} barSize={28}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="day" />
                      <YAxis domain={[1200, 2400]} />
                      <Tooltip
                        contentStyle={{ background: '#0f172a', border: '1px solid rgba(59,130,246,0.25)', borderRadius: 12 }}
                        labelStyle={{ color: '#fff' }}
                        itemStyle={{ color: '#94a3b8' }}
                      />
                      <Bar dataKey="calories" fill="url(#barGrad)" radius={[6, 6, 0, 0]} />
                      <defs>
                        <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" />
                          <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.6} />
                        </linearGradient>
                      </defs>
                    </BarChart>
                  </ResponsiveContainer>
                </motion.div>

                {/* Weekly goals progress */}
                <motion.div variants={stagger.item} className="card">
                  <h2 className="font-semibold mb-4">Weekly Goals</h2>
                  <div className="space-y-3">
                    {permanentMemory.weeklyGoals.map((g) => (
                      <div key={g.id}>
                        <div className="flex justify-between text-sm mb-1.5">
                          <span className="text-gray-300">{g.title}</span>
                          <span className="text-primary-400 font-semibold">{g.progress}%</span>
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${g.progress}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* Milestones */}
                <motion.div variants={stagger.item} className="card">
                  <h2 className="font-semibold mb-4 flex items-center gap-2">
                    🏆 Milestones
                  </h2>
                  <div className="space-y-2">
                    {permanentMemory.milestones.map((m, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 glass rounded-xl">
                        <span className="text-xl">{m.icon}</span>
                        <div>
                          <p className="text-sm font-medium">{m.title}</p>
                          <p className="text-xs text-gray-500">{new Date(m.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* Workout line chart */}
                <motion.div variants={stagger.item} className="card md:col-span-2">
                  <h2 className="font-semibold mb-4">Weekly Workout Minutes</h2>
                  <ResponsiveContainer width="100%" height={160}>
                    <LineChart data={permanentMemory.weeklyProgress}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="day" />
                      <YAxis />
                      <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid rgba(6,182,212,0.25)', borderRadius: 12 }} />
                      <Line type="monotone" dataKey="workout" stroke="#06b6d4" strokeWidth={2.5} dot={{ fill: '#06b6d4', r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </motion.div>
              </div>
            )}

            {/* ══════ MEMORY TAB ══════ */}
            {activeTab === 'memory' && (
              <div className="grid md:grid-cols-2 gap-4">
                <motion.div variants={stagger.item} className="card">
                  <div className="flex items-center gap-2 mb-4">
                    <Brain className="text-primary-400" size={18} />
                    <h2 className="font-semibold">Daily Memory (AI)</h2>
                  </div>
                  <div className="space-y-3 text-sm">
                    <div className="glass-strong p-3 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">Date</p>
                      <p className="font-medium">{new Date(dailyMemory.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    </div>
                    <div className="glass-strong p-3 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">Goals progress</p>
                      <p className="font-medium text-primary-400">{doneGoals} / {totalGoals} completed ({pct}%)</p>
                    </div>
                    <div className="glass-strong p-3 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">AI memory status</p>
                      <p className="font-medium text-green-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-green-400 inline-block animate-pulse" />
                        Active — LangGraph agent synced
                      </p>
                    </div>
                    <div className="glass-strong p-3 rounded-xl">
                      <p className="text-xs text-gray-500 mb-2">Today's AI insights</p>
                      {dailyMemory.healthTips.slice(0, 2).map((tip, i) => (
                        <p key={i} className="text-xs text-gray-300 leading-relaxed mb-2 pb-2 border-b border-white/5 last:border-0 last:mb-0 last:pb-0">"{tip}"</p>
                      ))}
                    </div>
                  </div>
                </motion.div>

                <motion.div variants={stagger.item} className="card">
                  <div className="flex items-center gap-2 mb-4">
                    <Brain className="text-accent-400" size={18} />
                    <h2 className="font-semibold">Permanent Memory</h2>
                  </div>
                  <div className="space-y-3 text-sm">
                    <div className="glass-strong p-3 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">Current streak</p>
                      <p className="font-bold text-orange-400 text-xl flex items-center gap-2">
                        <Flame size={20} /> {permanentMemory.streak} days
                      </p>
                    </div>
                    <div className="glass-strong p-3 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">Weekly goals tracked</p>
                      <p className="font-medium">{permanentMemory.weeklyGoals.length} active goals</p>
                    </div>
                    <div className="glass-strong p-3 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">Milestones unlocked</p>
                      <p className="font-medium text-yellow-400">{permanentMemory.milestones.length} 🏆</p>
                    </div>
                    <div className="glass-strong p-3 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">Vector DB status</p>
                      <p className="font-medium text-green-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-green-400 inline-block animate-pulse" />
                        Pinecone — 42 embeddings stored
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
