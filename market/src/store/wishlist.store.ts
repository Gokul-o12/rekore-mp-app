import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Listing } from '@/types';

interface WishlistStore {
  wishlist: Listing[];
  addToWishlist: (item: Listing) => Promise<void>;
  removeFromWishlist: (id: number) => Promise<void>;
  isInWishlist: (id: number) => boolean;
  loadWishlist: () => Promise<void>;
}

export const useWishlistStore = create<WishlistStore>((set, get) => ({
  wishlist: [],

  addToWishlist: async (item) => {
    const current = get().wishlist;
    if (current.find((i) => i.id === item.id)) return;
    const updated = [...current, item];
    await AsyncStorage.setItem('rekore-wishlist', JSON.stringify(updated));
    set({ wishlist: updated });
  },

  removeFromWishlist: async (id) => {
    const updated = get().wishlist.filter((i) => i.id !== id);
    await AsyncStorage.setItem('rekore-wishlist', JSON.stringify(updated));
    set({ wishlist: updated });
  },

  isInWishlist: (id) => {
    return !!get().wishlist.find((i) => i.id === id);
  },

  loadWishlist: async () => {
    try {
      const raw = await AsyncStorage.getItem('rekore-wishlist');
      if (raw) {
        set({ wishlist: JSON.parse(raw) });
      }
    } catch (e) {
      console.log('Load Wishlist Error:', e);
    }
  },
}));
