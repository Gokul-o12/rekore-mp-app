import client from './client';
import type { ApiResponse } from '@/types';

export interface ActiveSubscriptionResponse {
  id: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  planType: 'MONTHLY' | 'YEARLY';
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  startDate: string;
  endDate: string;
  amount: number;
  paymentId: string;
  createdAt: string;
}

export interface SubscriptionCheckoutResponse {
  planType: 'MONTHLY' | 'YEARLY';
  baseAmount: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  gateway: string;
  publishableKey: string;
  mockOrderId: string;
}

const MODULE = '/marketplace/subscriptions';

export const subscriptionApi = {
  getActive: () =>
    client
      .get<ApiResponse<ActiveSubscriptionResponse | null>>(`${MODULE}/active`)
      .then((r) => r.data),

  checkout: (planType: 'MONTHLY' | 'YEARLY') =>
    client
      .post<ApiResponse<SubscriptionCheckoutResponse>>(`${MODULE}/checkout`, { planType })
      .then((r) => r.data),

  confirm: (data: { paymentId: string; planType: 'MONTHLY' | 'YEARLY'; amount: number }) =>
    client
      .post<ApiResponse<ActiveSubscriptionResponse>>(`${MODULE}/confirm`, data)
      .then((r) => r.data),
};
