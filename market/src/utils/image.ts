import { BASE_URL } from '@/api/client';

/**
 * Normalizes and formats an image URL to be fully qualified with the API base host
 * if it is returned as a relative path.
 */
export function formatImageUrl(url?: string): string {
  if (!url) return '';
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('file://') ||
    url.startsWith('data:')
  ) {
    return url;
  }
  // Remove /api/v1 from BASE_URL to get the domain root
  const host = BASE_URL.replace('/api/v1', '');
  // Prepend host to relative URL
  return `${host}${url.startsWith('/') ? '' : '/'}${url}`;
}
