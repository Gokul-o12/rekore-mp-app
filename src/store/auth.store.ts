import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthUser } from '@/types';

interface AuthStore {
  user: AuthUser | null;
  isLoading: boolean;
  setUser: (user: AuthUser) => Promise<void>;
  clearUser: () => Promise<void>;
  initAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isLoading: true,

  setUser: async (user) => {
    await AsyncStorage.setItem('rekore-auth', JSON.stringify(user));
    set({ user });
  },

  clearUser: async () => {
    await AsyncStorage.removeItem('rekore-auth');
    set({ user: null });
  },

  initAuth: async () => {
    try {
      const raw = await AsyncStorage.getItem('rekore-auth');
      if (raw) {
        set({ user: JSON.parse(raw) });
      }
    } finally {
      set({ isLoading: false });
    }
  },
}));
