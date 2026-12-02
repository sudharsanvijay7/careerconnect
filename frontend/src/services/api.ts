import axios, { AxiosError } from 'axios';

export const API_URL: string = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5000/api';

/** Origin of the API server, used to resolve relative file URLs like /api/files/xyz.png */
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

const TOKEN_KEY = 'cc_token';

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // httpOnly session cookie
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  // Bearer fallback for browsers that block third-party cookies (e.g. Safari)
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const AUTH_EXPIRED_EVENT = 'cc:auth-expired';

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    const url = error.config?.url ?? '';
    const isAuthCall = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/me');
    if (error.response?.status === 401 && !isAuthCall) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

export interface ApiErrorShape {
  success: false;
  message: string;
  errors?: Record<string, string>;
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Partial<ApiErrorShape> | undefined;
    if (data?.message) return data.message;
    if (error.code === 'ERR_NETWORK') return 'Cannot reach the server. Check your connection and try again.';
    if (error.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function resolveFileUrl(url?: string | null): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_ORIGIN}${url}`;
}
