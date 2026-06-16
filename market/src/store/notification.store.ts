import { create } from 'zustand';
import { ordersApi } from '@/api/orders.api';

interface NotificationState {
  unreadCount: number;
  lastChecked: number;
  loading: boolean;
  fetchUnreadCount: () => Promise<void>;
  clearUnread: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  unreadCount: 0,
  lastChecked: 0,
  loading: false,

  fetchUnreadCount: async () => {
    const now = Date.now();
    // Throttle: don't re-fetch within 5 seconds
    if (now - get().lastChecked < 5000) return;

    set({ loading: true });
    try {
      const res = await ordersApi.getUnreadCount();
      if (res.success && typeof res.data === 'number') {
        set({ unreadCount: res.data, lastChecked: now });
      }
    } catch {
      // Keep the last known count
    } finally {
      set({ loading: false });
    }
  },

  clearUnread: () => set({ unreadCount: 0 }),
}));
