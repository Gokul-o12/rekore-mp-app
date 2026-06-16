import { create } from 'zustand';

interface ChatState {
  getTotalUnread: () => number;
}

export const useChatStore = create<ChatState>(() => ({
  getTotalUnread: () => 0,
}));
