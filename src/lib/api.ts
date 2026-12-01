import { auth } from './firebase';

let cachedTokenGetter: (() => Promise<string | null>) | null = null;

export function registerTokenGetter(getter: () => Promise<string | null>) {
  cachedTokenGetter = getter;
}

import { Capacitor } from '@capacitor/core';

const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_BASE_URL = rawApiBase.replace(/\/+$/, '');

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export function resolveApiUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  if (!API_BASE_URL) return url;
  if (url.startsWith('/')) return `${API_BASE_URL}${url}`;
  return `${API_BASE_URL}/${url}`;
}

export function assertApiConfiguredForNative() {
  if (Capacitor.isNativePlatform() && !API_BASE_URL) {
    throw new Error(
      'آدرس سرور تنظیم نشده است. برای کارکرد اپ روی موبایل، VITE_API_BASE_URL را هنگام build تنظیم کنید.'
    );
  }
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  assertApiConfiguredForNative();
  let token: string | null = null;
  if (cachedTokenGetter) {
    token = await cachedTokenGetter();
  } else if (auth.currentUser) {
    token = await auth.currentUser.getIdToken();
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(resolveApiUrl(url), {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `خطای سرور (${response.status})`);
  }

  return data as T;
}
