import client from './client';
import type { ApiResponse, Listing, PageResponse } from '@/types';

const MODULE = '/marketplace';

export const listingsApi = {
  search: (params: {
    keyword?: string;
    wasteCategory?: string;
    wasteSubcategory?: string;
    wasteChildCategory?: string;
    page?: number;
    size?: number;
  }) =>
    client
      .get<ApiResponse<PageResponse<Listing>>>(`${MODULE}/listings`, { params })
      .then((r) => r.data),

  getById: (id: number) =>
    client.get<ApiResponse<Listing>>(`${MODULE}/listings/${id}`).then((r) => r.data),

  getMyListings: (params: { page?: number; size?: number }) =>
    client
      .get<ApiResponse<PageResponse<Listing>>>(`${MODULE}/listings/my`, { params })
      .then((r) => r.data),

  create: (data: {
    title: string;
    description?: string;
    price: number;
    negotiable: boolean;
    condition: string;
    location: string;
    wasteCategory: string;
    wasteSubcategory: string;
    wasteChildCategory?: string;
    weight: number;
    weightUnit: string;
    imageUrls: string[];

    contactPhone?: string;
    contactEmail?: string;
  }) => client.post<ApiResponse<Listing>>(`${MODULE}/listings`, data).then((r) => r.data),

  update: (id: number, data: any) =>
    client.put<ApiResponse<Listing>>(`${MODULE}/listings/${id}`, data).then((r) => r.data),

  delete: (id: number) =>
    client.delete<ApiResponse<void>>(`${MODULE}/listings/${id}`).then((r) => r.data),
};
