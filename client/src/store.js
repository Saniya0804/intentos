import { create } from 'zustand';

const savedUser = localStorage.getItem('user');

export const useApp = create((set) => ({
  // auth
  user: savedUser ? JSON.parse(savedUser) : null,
  login: (token, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },
  logout: () => {
    localStorage.clear();
    set({ user: null, filters: { status: '', date: '' }, timeline: [] });
  },

  // transaction filters (the AI will change these later)
  filters: { status: '', date: '' },
    refreshKey: 0,
  bump: () => set((s) => ({ refreshKey: s.refreshKey + 1 })),
  setFilters: (filters) => set({ filters }),

  // live workflow steps (used in Phase 4)
  timeline: [],
  addStep: (step) => set((s) => ({ timeline: [...s.timeline, step] })),
  updateStep: (i, patch) =>
    set((s) => ({ timeline: s.timeline.map((x, idx) => (idx === i ? { ...x, ...patch } : x)) })),
  clearTimeline: () => set({ timeline: [] }),
}));