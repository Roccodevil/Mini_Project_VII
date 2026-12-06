import { create } from 'zustand';
import { MOCK_DAILY_MEMORY, MOCK_PERMANENT_MEMORY } from '../utils/mockData';

export const useMemoryStore = create((set) => ({
  dailyMemory:     MOCK_DAILY_MEMORY,
  permanentMemory: MOCK_PERMANENT_MEMORY,
  loadingMemory:   false,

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
