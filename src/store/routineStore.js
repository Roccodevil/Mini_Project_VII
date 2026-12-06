import { create } from 'zustand';

export const useRoutineStore = create((set) => ({
  routine: [],
  editMode: false,

  setRoutine: (routine) => set({ routine }),

  toggleEditMode: () => set((s) => ({ editMode: !s.editMode })),

  updateItem: (idx, field, value) =>
    set((state) => ({
      routine: state.routine.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    })),

  addItem: () =>
    set((state) => ({
      routine: [
        ...state.routine,
        { time: '', activity: 'New Activity', details: '' },
      ],
    })),

  removeItem: (idx) =>
    set((state) => ({
      routine: state.routine.filter((_, i) => i !== idx),
    })),
}));
