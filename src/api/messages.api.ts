import client from './client';
import type { ApiResponse, Message } from '@/types';

const MODULE = '/marketplace';

export const messagesApi = {
  getMessages: (orderId: number) =>
    client.get<ApiResponse<Message[]>>(`${MODULE}/orders/${orderId}/messages`).then((r) => r.data),

  sendMessage: (orderId: number, content: string) =>
    client
      .post<ApiResponse<Message>>(`${MODULE}/orders/${orderId}/messages`, { content })
      .then((r) => r.data),
};
