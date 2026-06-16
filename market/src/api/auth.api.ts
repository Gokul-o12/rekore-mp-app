import client from './client';
import type { ApiResponse, AuthUser } from '@/types';

const MODULE = '/marketplace/auth';

export const authApi = {
  login: (data: any) =>
    client.post<ApiResponse<AuthUser>>(`${MODULE}/login`, data).then((r) => r.data),

  register: (data: any) =>
    client.post<ApiResponse<AuthUser>>(`${MODULE}/register`, data).then((r) => r.data),

  getAddress: (email: string) =>
    client.get<ApiResponse<any>>(`${MODULE}/address`, { params: { email } }).then((r) => r.data),

  getMe: (email: string) =>
    client.get<ApiResponse<AuthUser>>(`${MODULE}/me`, { params: { email } }).then((r) => r.data),

  saveAddress: (data: any) =>
    client.post<ApiResponse<any>>(`${MODULE}/address`, data).then((r) => r.data),

  verifyOtp: (data: { email: string; otp: string }) =>
    client
      .post<ApiResponse<AuthUser>>(`${MODULE}/verify-otp`, null, { params: data })
      .then((r) => r.data),

  resendOtp: (email: string) =>
    client
      .post<ApiResponse<void>>(`${MODULE}/resend-otp`, null, { params: { email } })
      .then((r) => r.data),

  updateProfile: (data: { email: string; firstName?: string; lastName?: string; phone?: string }) =>
    client.put<ApiResponse<AuthUser>>(`${MODULE}/profile`, data).then((r) => r.data),

  logout: (email: string) =>
    client
      .post<ApiResponse<void>>(`${MODULE}/logout`, null, { params: { email } })
      .then((r) => r.data),
};
