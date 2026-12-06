import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MOCK_USER, MOCK_EXPERT_USER } from '../utils/mockData';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user:               null,
      token:              null,
      isAuthenticated:    false,
      role:               null,       // 'achiever' | 'expert'
      onboardingComplete: false,

      // ── Mock login (bypasses backend) ──
      mockLogin: (role = 'achiever') => {
        const user = role === 'expert' ? MOCK_EXPERT_USER : MOCK_USER;
        set({
          user,
          token:              'mock-jwt-token',
          isAuthenticated:    true,
          role,
          onboardingComplete: user.onboardingComplete,
        });
      },

      login: (user, token, role) =>
        set({ user, token, role, isAuthenticated: true, onboardingComplete: user.onboardingComplete ?? true }),

      setOnboarding: (data) =>
        set((state) => ({
          user: { ...state.user, ...data },
          onboardingComplete: true,
        })),

      updateUser: (data) =>
        set((state) => ({ user: { ...state.user, ...data } })),

      logout: () =>
        set({
          user:               null,
          token:              null,
          isAuthenticated:    false,
          role:               null,
          onboardingComplete: false,
        }),
    }),
    {
      name:    'healthai-auth',
      partialize: (s) => ({
        user:               s.user,
        token:              s.token,
        isAuthenticated:    s.isAuthenticated,
        role:               s.role,
        onboardingComplete: s.onboardingComplete,
      }),
    }
  )
);
