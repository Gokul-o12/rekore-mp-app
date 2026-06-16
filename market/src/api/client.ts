import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const rawBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const normalizedBaseUrl = rawBaseUrl?.replace(/\/+$/, '');

const IP_CANDIDATES = [
  'http://192.168.29.31:8080/api/v1',
  'http://10.0.2.2:8080/api/v1',
  'http://127.0.0.1:8080/api/v1',
  'http://10.83.210.181:8080/api/v1',
  'http://192.168.29.156:8080/api/v1',
];

// Prepend env baseline to candidates list to prioritize it while retaining fallback paths
const candidates = normalizedBaseUrl
  ? [normalizedBaseUrl, ...IP_CANDIDATES.filter((c) => c !== normalizedBaseUrl)]
  : IP_CANDIDATES;

let activeBaseUrl = candidates[0];

export const BASE_URL = activeBaseUrl;

const client = axios.create({ baseURL: BASE_URL, timeout: 15000 });

// Asynchronously probe active server endpoints and set the reachable connection base URL
const probeActiveIp = async () => {
  try {
    const liveUrl = await new Promise<string>((resolve, reject) => {
      let resolved = false;
      let errorsCount = 0;

      candidates.forEach(async (url) => {
        try {
          const controller = new AbortController();
          const id = setTimeout(() => controller.abort(), 2000);

          // Probe a public metadata endpoint to confirm the server is live
          const response = await fetch(`${url}/admin/master-data/by-type/WASTE_CATEGORY`, {
            signal: controller.signal,
          });
          clearTimeout(id);

          if (response.ok && !resolved) {
            resolved = true;
            resolve(url);
          } else if (!response.ok) {
            throw new Error(`Server returned status ${response.status}`);
          }
        } catch (e) {
          errorsCount++;
          if (errorsCount === candidates.length && !resolved) {
            reject(new Error('All IP probes timed out or failed'));
          }
        }
      });
    });

    client.defaults.baseURL = liveUrl;
    console.log('[Mobile API Client] Successfully connected to live backend server on:', liveUrl);
  } catch (error) {
    console.log(
      '[Mobile API Client] Could not auto-resolve live IP, falling back to default:',
      activeBaseUrl
    );
  }
};

// Initiate connection probe in background
probeActiveIp();

client.interceptors.request.use(async (config) => {
  const isPublicAuth =
    config.url &&
    (config.url.includes('/marketplace/auth/login') ||
      config.url.includes('/marketplace/auth/register') ||
      config.url.includes('/marketplace/auth/verify-otp') ||
      config.url.includes('/marketplace/auth/resend-otp'));

  console.log('[Mobile API Client] Request Interceptor:', {
    url: config.url,
    method: config.method,
    isPublicAuth,
  });

  if (!isPublicAuth) {
    const raw = await AsyncStorage.getItem('rekore-auth');
    if (raw) {
      const auth = JSON.parse(raw);
      if (auth?.token) {
        config.headers['Authorization'] = `Bearer ${auth.token}`;
      }
    }
  }
  return config;
});

client.interceptors.response.use(
  (response) => {
    console.log('[Mobile API Client] Response Success:', {
      url: response.config.url,
      status: response.status,
    });
    return response;
  },
  async (error) => {
    console.log('[Mobile API Client] Response Error:', {
      url: error.config?.url,
      status: error.response?.status,
      message: error.message,
      data: error.response?.data,
    });
    const { useAuthStore } = await import('@/store/auth.store');
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      // If unauthorized or forbidden, clear the user session
      await useAuthStore.getState().clearUser();
    }
    if (error.response?.data?.errors) {
      const details = Object.values(error.response.data.errors).join(', ');
      if (details && error.response.data) {
        error.response.data.message = `${error.response.data.message || 'Error'}: ${details}`;
      }
    }
    return Promise.reject(error);
  }
);

export default client;
