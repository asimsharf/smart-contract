import { API_V1 } from '@/lib/constants';
import type { ApiResponse } from './types';
import { useUserAuthStore } from '@/stores/user-auth.store';
import { useAdminAuthStore } from '@/stores/admin-auth.store';

function getHeaders(useAdmin = false): { headers: HeadersInit; hadAuth: boolean } {
  const token = useAdmin
    ? useAdminAuthStore.getState().accessToken
    : useUserAuthStore.getState().accessToken;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return { headers, hadAuth: !!token };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(
  res: Response,
  hadAuth = false,
  useAdmin = false
): Promise<ApiResponse<T>> {
  const json = await res.json();
  if (!res.ok) {
    if (res.status === 401 && hadAuth) {
      if (useAdmin) {
        useAdminAuthStore.getState().clearAuth();
      } else {
        useUserAuthStore.getState().clearAuth();
      }
    }
    const message = json?.message ?? json?.error ?? 'Request failed';
    throw new ApiError(
      Array.isArray(message) ? message.join(', ') : message,
      res.status,
    );
  }
  return json as ApiResponse<T>;
}

export const api = {
  async get<T>(path: string, useAdmin = false): Promise<ApiResponse<T>> {
    const { headers, hadAuth } = getHeaders(useAdmin);
    const res = await fetch(`${API_V1}${path}`, { headers });
    return handleResponse<T>(res, hadAuth, useAdmin);
  },

  async post<T>(path: string, body?: unknown, useAdmin = false): Promise<ApiResponse<T>> {
    const { headers, hadAuth } = getHeaders(useAdmin);
    const res = await fetch(`${API_V1}${path}`, {
      method: 'POST',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    return handleResponse<T>(res, hadAuth, useAdmin);
  },

  async patch<T>(path: string, body: unknown, useAdmin = false): Promise<ApiResponse<T>> {
    const { headers, hadAuth } = getHeaders(useAdmin);
    const res = await fetch(`${API_V1}${path}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(body),
    });
    return handleResponse<T>(res, hadAuth, useAdmin);
  },
};
