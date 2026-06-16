import client from './client';

export interface AppConfig {
  id: string;
  webBuyNowDisabled: boolean;
  mobileBuyNowDisabled: boolean;
  eliteSubscriptionEnabled: boolean;
  createdAt: string;
  updatedAt?: string;
}

export const appConfigApi = {
  getActive: async (): Promise<AppConfig> => {
    const response = await client.get<{ data: AppConfig }>('/marketplace/app-config/active');
    return response.data.data;
  },
};
