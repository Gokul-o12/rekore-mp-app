import client from './client';
import type { ApiResponse, MasterData } from '@/types';

const MODULE = '/admin/master-data';

export const masterDataApi = {
  getByType: (type: string) =>
    client.get<ApiResponse<MasterData[]>>(`${MODULE}/by-type/${type}`).then((r) => r.data),
};
