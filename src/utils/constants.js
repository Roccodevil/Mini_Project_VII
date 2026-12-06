// ===== ROUTES =====
export const ROUTES = {
  LOGIN:              '/login',
  REGISTER:           '/register',
  ONBOARDING:         '/onboarding',
  DASHBOARD:          '/',
  EXPERTS:            '/experts',
  CONSULT:            '/consult/:expertId',
  CALENDAR:           '/calendar',
  EMERGENCY:          '/emergency',
  PROFILE:            '/profile',
  EXPERT_DASHBOARD:   '/expert-dashboard',
};

// ===== API =====
export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
export const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || '';

// ===== GOAL DEFINITIONS =====
export const GOALS = [
  {
    key:   'fat_loss',
    label: 'Fat Loss',
    desc:  'Lose weight and get lean',
    color: 'from-orange-500 to-red-500',
    icon:  '🔥',
  },
  {
    key:   'muscle_gain',
    label: 'Muscle Gain',
    desc:  'Build strength and muscle mass',
    color: 'from-blue-500 to-purple-600',
    icon:  '💪',
  },
  {
    key:   'injury_recovery',
    label: 'Injury Recovery',
    desc:  'Rehabilitate and heal safely',
    color: 'from-rose-500 to-pink-500',
    icon:  '🩹',
  },
  {
    key:   'diet_routine',
    label: 'Diet Routine',
    desc:  'Custom, goal-driven nutrition',
    color: 'from-green-500 to-emerald-500',
    icon:  '🥗',
  },
  {
    key:   'medical_recovery',
    label: 'Medical Recovery',
    desc:  'Post-illness supervised recovery',
    color: 'from-teal-500 to-cyan-500',
    icon:  '🏥',
  },
  {
    key:   'general_fitness',
    label: 'General Fitness',
    desc:  'Stay active and feel great',
    color: 'from-primary-500 to-accent-500',
    icon:  '⚡',
  },
];

// ===== EXPERT SPECIALTIES =====
export const SPECIALTIES = [
  'All',
  'General Physician',
  'Dietitian',
  'Fitness Trainer',
  'Physiotherapist',
  'Cardiologist',
  'Orthopedic',
  'Dermatologist',
  'Psychologist',
];

// ===== MOCK API DELAY =====
export const MOCK_DELAY = 600;
