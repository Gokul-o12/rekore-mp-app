import client from './client';
import type { ApiResponse } from '@/types';

export const uploadApi = {
  /**
   * Upload a local image URI to the server.
   * Returns the public HTTP URL of the saved image.
   */
  uploadImage: async (localUri: string): Promise<string> => {
    const filename = localUri.split('/').pop() || 'photo.jpg';
    const ext = filename.split('.').pop()?.toLowerCase() || 'jpg';
    const mimeType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

    const formData = new FormData();
    formData.append('file', {
      uri: localUri,
      name: filename,
      type: mimeType,
    } as any);

    const res = await client.post<ApiResponse<string>>('/marketplace/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Image upload failed');
    }

    return res.data.data;
  },
};
