import { create } from 'zustand';
import { appConfigApi, type AppConfig } from '@/api/app-config.api';

interface AppConfigStore {
  config: AppConfig | null;
  loading: boolean;
  error: string | null;
  fetchConfig: () => Promise<void>;
}

export const useAppConfigStore = create<AppConfigStore>((set) => ({
  config: null,
  loading: false,
  error: null,
  fetchConfig: async () => {
    set({ loading: true, error: null });
    try {
      const config = await appConfigApi.getActive();
      set({ config, loading: false });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to fetch config', loading: false });
    }
  },
}));
