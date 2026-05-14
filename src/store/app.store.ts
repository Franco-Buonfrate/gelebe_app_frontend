import { create } from 'zustand';

interface AppState {
  isOnline: boolean;
  sidebarOpen: boolean;
  setOnline: (online: boolean) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  isOnline: navigator.onLine,
  sidebarOpen: false,

  setOnline: (online) => set({ isOnline: online }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}));
