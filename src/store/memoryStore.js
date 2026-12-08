import { create } from 'zustand';

const today = new Date().toISOString().split('T')[0];

export const useMemoryStore = create((set) => ({
  dailyMemory: {
    date: today,
    goals: [],
    progress: {},
    healthTips: [],
    medicineReminders: [],
    dietSuggestions: [],
  },
  permanentMemory: {
    weeklyGoals: [],
    weeklyProgress: [],
    streak: 0,
    milestones: [],
    bodyStats: { startWeight: 0, currentWeight: 0, targetWeight: 0, bmi: 0, bodyFat: 0 },
  },
  loadingMemory: false,

  setDailyMemory:     (data) => set((state) => ({
    dailyMemory: typeof data === 'function' ? data(state.dailyMemory) : data,
  })),
  setPermanentMemory: (data) => set((state) => ({
    permanentMemory: typeof data === 'function' ? data(state.permanentMemory) : data,
  })),
  setLoadingMemory:   (v) => set({ loadingMemory: v }),

  updateDailyProgress: (goalId, completed) =>
    set((state) => ({
      dailyMemory: {
        ...state.dailyMemory,
        progress: { ...state.dailyMemory.progress, [goalId]: completed },
      },
    })),

  updateRoutine: (routine) =>
    set((state) => ({ dailyMemory: { ...state.dailyMemory, routine } })),

  markMedicineTaken: (idx, taken) =>
    set((state) => {
      const reminders = [...state.dailyMemory.medicineReminders];
      reminders[idx] = { ...reminders[idx], taken };
      return { dailyMemory: { ...state.dailyMemory, medicineReminders: reminders } };
    }),
}));
