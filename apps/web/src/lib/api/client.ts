import { API_V1 } from '@/lib/constants';
import type { ApiResponse } from './types';

type AuthToken = string | null;

let userToken: AuthToken = null;
let adminToken: AuthToken = null;

export function setUserToken(token: string | null) {
  userToken = token;
}

export function setAdminToken(token: string | null) {
  adminToken = token;
}

export function getUserToken() {
  return userToken;
}

export function getAdminToken() {
  return adminToken;
}

function getHeaders(useAdmin = false): HeadersInit {
  const token = useAdmin ? adminToken : userToken;
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function handleResponse<T>(res: Response): Promise<ApiResponse<T>> {
  const json = await res.json();
  if (!res.ok) {
    const message = json?.message ?? json?.error ?? 'Request failed';
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }
  return json as ApiResponse<T>;
}

export const api = {
  async get<T>(path: string, useAdmin = false): Promise<ApiResponse<T>> {
    const res = await fetch(`${API_V1}${path}`, {
      headers: getHeaders(useAdmin),
    });
    return handleResponse<T>(res);
  },

  async post<T>(path: string, body?: unknown, useAdmin = false): Promise<ApiResponse<T>> {
    const res = await fetch(`${API_V1}${path}`, {
      method: 'POST',
      headers: getHeaders(useAdmin),
      body: body ? JSON.stringify(body) : undefined,
    });
    return handleResponse<T>(res);
  },

  async patch<T>(path: string, body: unknown, useAdmin = false): Promise<ApiResponse<T>> {
    const res = await fetch(`${API_V1}${path}`, {
      method: 'PATCH',
      headers: getHeaders(useAdmin),
      body: JSON.stringify(body),
    });
    return handleResponse<T>(res);
  },
};
