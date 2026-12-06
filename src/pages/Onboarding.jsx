import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight, ChevronLeft, CheckCircle2, Sparkles,
  Clock, Trash2, Plus
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuthStore } from '../store/authStore';
import { GOALS } from '../utils/constants';

const GOAL_QUESTIONS = {
  fat_loss: [
    { key: 'target_weight', label: 'Target weight (kg)', type: 'number', placeholder: '70' },
    { key: 'activity_level', label: 'Activity level', type: 'select', options: ['Sedentary', 'Lightly Active', 'Moderately Active', 'Very Active', 'Athlete'] },
    { key: 'diet_preference', label: 'Diet preference', type: 'select', options: ['Vegetarian', 'Vegan', 'Non-vegetarian', 'Keto', 'Balanced'] },
    { key: 'meal_timing', label: 'Preferred meal pattern', type: 'select', options: ['3 Meals/day', 'Intermittent Fasting', '5-6 Small Meals', 'Flexible'] },
  ],
  muscle_gain: [
    { key: 'target_weight', label: 'Target weight (kg)', type: 'number', placeholder: '85' },
    { key: 'experience', label: 'Training experience', type: 'select', options: ['Beginner (< 1 year)', 'Intermediate (1–3 years)', 'Advanced (3+ years)'] },
    { key: 'diet_preference', label: 'Diet preference', type: 'select', options: ['Vegetarian', 'Vegan', 'Non-vegetarian', 'High-protein', 'Balanced'] },
    { key: 'workout_days', label: 'Days per week for workout', type: 'select', options: ['3', '4', '5', '6', '7'] },
  ],
  injury_recovery: [
    { key: 'injury_type', label: 'Describe your injury', type: 'text', placeholder: 'e.g. ACL tear, lower back pain' },
    { key: 'pain_level', label: 'Current pain level (1–10)', type: 'number', placeholder: '4' },
    { key: 'surgery', label: 'Had surgery?', type: 'select', options: ['Yes', 'No'] },
    { key: 'physio', label: 'Currently doing physiotherapy?', type: 'select', options: ['Yes', 'No', 'Planning to start'] },
  ],
  diet_routine: [
    { key: 'diet_preference', label: 'Diet preference', type: 'select', options: ['Vegetarian', 'Vegan', 'Non-vegetarian', 'Jain', 'Keto', 'Mediterranean'] },
    { key: 'allergies', label: 'Food allergies / intolerances', type: 'text', placeholder: 'e.g. lactose, gluten, nuts' },
    { key: 'meal_count', label: 'Meals per day', type: 'select', options: ['2', '3', '4', '5', '6'] },
    { key: 'budget', label: 'Monthly food budget (₹)', type: 'number', placeholder: '5000' },
  ],
  medical_recovery: [
    { key: 'condition', label: 'Medical condition', type: 'text', placeholder: 'e.g. Post-COVID, Diabetes management' },
    { key: 'medicines', label: 'Current medications', type: 'text', placeholder: 'List your medicines' },
    { key: 'doctor_visits', label: 'Doctor visit frequency', type: 'select', options: ['Weekly', 'Bi-weekly', 'Monthly', 'Quarterly', 'As needed'] },
    { key: 'restrictions', label: 'Activity restrictions', type: 'text', placeholder: 'e.g. No running, avoid heavy lifting' },
  ],
  general_fitness: [
    { key: 'activity_level', label: 'Activity level', type: 'select', options: ['Sedentary', 'Lightly Active', 'Moderately Active', 'Very Active'] },
    { key: 'workout_time', label: 'Preferred workout duration (min)', type: 'number', placeholder: '45' },
    { key: 'workout_time_of_day', label: 'Preferred workout time', type: 'select', options: ['Morning (5–9 AM)', 'Afternoon (12–3 PM)', 'Evening (5–8 PM)', 'Night (8–10 PM)', 'Flexible'] },
  ],
};

const slide = {
  initial:  { opacity: 0, x: 30  },
  animate:  { opacity: 1, x: 0   },
  exit:     { opacity: 0, x: -30 },
  transition: { duration: 0.3 },
};

export default function Onboarding() {
  const [step,    setStep]    = useState(0);
  const [goal,    setGoal]    = useState(null);
  const [answers, setAnswers] = useState({});
  const [basic,   setBasic]   = useState({ age: '', weight: '', height: '' });
  const [routine, setRoutine] = useState([]);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { setOnboarding } = useAuthStore();

  const questions = goal ? (GOAL_QUESTIONS[goal] || []) : [];

  const setBasicField = (k) => (e) => setBasic((b) => ({ ...b, [k]: e.target.value }));

  const generateRoutine = async () => {
    setLoading(true);
    try {
      const res = await api.post('/onboarding/generate-routine', {
        goal,
        basic,
        answers,
      });
      const routine = (res.data.routine || []).map((item) => ({
        time: item.time,
        activity: item.activity,
        details: item.details || '',
        category: item.category || 'general',
      }));
      setRoutine(routine);
      toast.success('AI routine generated! ✨');
      setStep(3);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to generate routine');
    } finally {
      setLoading(false);
    }
  };

  const finalize = async () => {
    setLoading(true);
    try {
      await api.post('/onboarding/finalize', {
        goal,
        basic,
        answers,
        routine: routine.map((item) => ({
          time: item.time,
          activity: item.activity,
          details: item.details,
          category: item.category || 'general',
        })),
      });
      setOnboarding({ goal, basic, answers, routine });
      toast.success('Your health journey starts now! 🚀');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to complete onboarding');
    } finally {
      setLoading(false);
    }
  };

  const updateRoutineItem = (idx, field, value) =>
    setRoutine((r) => r.map((item, i) => i === idx ? { ...item, [field]: value } : item));

  const removeRoutineItem = (idx) =>
    setRoutine((r) => r.filter((_, i) => i !== idx));

  const addRoutineItem = () =>
    setRoutine((r) => [...r, { time: '', activity: 'New Activity', details: '' }]);

  const STEPS = ['Basic Info', 'Goal', 'Details', 'Routine'];

  return (
    <div className="min-h-screen flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-2xl">

        {/* Step indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            {STEPS.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all duration-300 ${
                  i < step ? 'bg-primary-500 border-primary-500 text-white' :
                  i === step ? 'border-primary-500 text-primary-400' :
                  'border-white/10 text-gray-600'
                }`}>
                  {i < step ? <CheckCircle2 size={14} /> : i + 1}
                </div>
                <span className={`hidden sm:block text-xs font-medium ${i === step ? 'text-white' : 'text-gray-500'}`}>
                  {s}
                </span>
                {i < STEPS.length - 1 && (
                  <div className={`hidden sm:block w-16 h-px mx-1 transition-all duration-500 ${i < step ? 'bg-primary-500' : 'bg-white/10'}`} />
                )}
              </div>
            ))}
          </div>
          <div className="h-1 bg-white/[0.07] rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full"
              animate={{ width: `${(step / (STEPS.length - 1)) * 100}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
        </div>

        <div className="glass-strong p-8 rounded-3xl min-h-[400px]">
          <AnimatePresence mode="wait">

            {/* ── STEP 0: Basic Info ── */}
            {step === 0 && (
              <motion.div key="step0" {...slide} className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold gradient-text">Let's get to know you</h2>
                  <p className="text-gray-400 mt-1 text-sm">Basic info to personalize your AI plan</p>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <Input label="Age" type="number" placeholder="25" value={basic.age} onChange={setBasicField('age')} />
                  <Input label="Weight (kg)" type="number" placeholder="70" value={basic.weight} onChange={setBasicField('weight')} />
                  <Input label="Height (cm)" type="number" placeholder="175" value={basic.height} onChange={setBasicField('height')} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Biological sex</label>
                  <div className="grid grid-cols-3 gap-3">
                    {['Male', 'Female', 'Other'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setAnswers((a) => ({ ...a, sex: s }))}
                        className={`py-2.5 rounded-xl text-sm font-medium transition-all ${answers.sex === s ? 'bg-gradient-to-r from-primary-500 to-accent-500 shadow-glow' : 'glass glass-hover'}`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <Button onClick={() => setStep(1)} className="w-full" icon={ChevronRight} iconRight>Continue</Button>
              </motion.div>
            )}

            {/* ── STEP 1: Goal Selection ── */}
            {step === 1 && (
              <motion.div key="step1" {...slide} className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold gradient-text">What's your goal?</h2>
                  <p className="text-gray-400 mt-1 text-sm">Your AI plan will be tailored to this</p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {GOALS.map(({ key, label, desc, color, icon }) => (
                    <button
                      key={key}
                      onClick={() => setGoal(key)}
                      className={`p-4 rounded-xl text-left transition-all duration-200 group ${
                        goal === key
                          ? 'ring-2 ring-primary-500 bg-primary-500/10'
                          : 'glass glass-hover'
                      }`}
                    >
                      <div className={`text-2xl mb-2`}>{icon}</div>
                      <div className="font-semibold text-sm">{label}</div>
                      <div className="text-xs text-gray-400 mt-0.5">{desc}</div>
                      {goal === key && (
                        <CheckCircle2 size={14} className="text-primary-400 mt-2" />
                      )}
                    </button>
                  ))}
                </div>
                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => setStep(0)} icon={ChevronLeft}>Back</Button>
                  <Button onClick={() => setStep(2)} disabled={!goal} className="flex-1" icon={ChevronRight} iconRight>Continue</Button>
                </div>
              </motion.div>
            )}

            {/* ── STEP 2: Follow-up Questions ── */}
            {step === 2 && (
              <motion.div key="step2" {...slide} className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold gradient-text">Tell us more</h2>
                  <p className="text-gray-400 mt-1 text-sm">We'll customize your AI plan based on these answers</p>
                </div>
                <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
                  {questions.map((q) => (
                    <div key={q.key}>
                      <label className="block text-sm font-medium text-gray-300 mb-1.5">{q.label}</label>
                      {q.type === 'select' ? (
                        <select
                          className="input-field select-field"
                          value={answers[q.key] || ''}
                          onChange={(e) => setAnswers((a) => ({ ...a, [q.key]: e.target.value }))}
                        >
                          <option value="" className="bg-dark-800">Select an option…</option>
                          {q.options.map((o) => (
                            <option key={o} value={o} className="bg-dark-800">{o}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={q.type}
                          className="input-field"
                          placeholder={q.placeholder || ''}
                          value={answers[q.key] || ''}
                          onChange={(e) => setAnswers((a) => ({ ...a, [q.key]: e.target.value }))}
                        />
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => setStep(1)} icon={ChevronLeft}>Back</Button>
                  <Button onClick={generateRoutine} loading={loading} className="flex-1" icon={Sparkles} iconRight>
                    {loading ? 'AI is thinking…' : 'Generate My Routine'}
                  </Button>
                </div>
              </motion.div>
            )}

            {/* ── STEP 3: Routine Preview ── */}
            {step === 3 && (
              <motion.div key="step3" {...slide} className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold gradient-text">Your AI Routine</h2>
                  <p className="text-gray-400 mt-1 text-sm">Customize any item before saving</p>
                </div>
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {routine.map((item, idx) => (
                    <div key={idx} className="glass p-3 rounded-xl grid grid-cols-[80px_1fr_auto] gap-3 items-start">
                      <input
                        className="bg-transparent border-b border-white/10 focus:outline-none focus:border-primary-500 text-primary-400 font-mono text-sm w-full py-0.5"
                        value={item.time}
                        onChange={(e) => updateRoutineItem(idx, 'time', e.target.value)}
                        placeholder="HH:MM"
                      />
                      <div className="space-y-1">
                        <input
                          className="bg-transparent font-semibold text-sm w-full focus:outline-none border-b border-transparent focus:border-white/20"
                          value={item.activity}
                          onChange={(e) => updateRoutineItem(idx, 'activity', e.target.value)}
                        />
                        <input
                          className="bg-transparent text-xs text-gray-400 w-full focus:outline-none"
                          value={item.details}
                          onChange={(e) => updateRoutineItem(idx, 'details', e.target.value)}
                          placeholder="Details…"
                        />
                      </div>
                      <button onClick={() => removeRoutineItem(idx)} className="text-gray-600 hover:text-red-400 transition-colors mt-0.5">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={addRoutineItem}
                    className="w-full py-2 glass glass-hover rounded-xl text-sm text-gray-400 hover:text-white flex items-center justify-center gap-2 transition-all"
                  >
                    <Plus size={14} /> Add activity
                  </button>
                </div>
                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => setStep(2)} icon={ChevronLeft}>Back</Button>
                  <Button onClick={finalize} loading={loading} className="flex-1" icon={CheckCircle2} iconRight>
                    Save & Start Journey
                  </Button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
