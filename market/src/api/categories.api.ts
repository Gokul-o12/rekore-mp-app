import client from './client';
import type { ApiResponse, Category } from '@/types';

const MODULE = '/marketplace';

export const categoriesApi = {
  getAll: () => client.get<ApiResponse<Category[]>>(`${MODULE}/categories`).then((r) => r.data),

  getRoots: () =>
    client.get<ApiResponse<Category[]>>(`${MODULE}/categories/roots`).then((r) => r.data),

  getById: (id: string) =>
    client.get<ApiResponse<Category>>(`${MODULE}/categories/${id}`).then((r) => r.data),

  getSubcategories: (id: string) =>
    client
      .get<ApiResponse<Category[]>>(`${MODULE}/categories/${id}/subcategories`)
      .then((r) => r.data),

  getTree: () =>
    client.get<ApiResponse<CategoryTree[]>>(`${MODULE}/categories/tree`).then((r) => r.data),
};

export interface CategoryTree {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  active: boolean;
  sortOrder: number;
  level: number;
  children: CategoryTree[];
}
