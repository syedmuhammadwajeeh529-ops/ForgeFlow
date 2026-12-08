import { apiRequest, setToken } from '@/api/base44Client';

export function getCurrentUser() {
  return apiRequest('/auth/me');
}

export async function logoutSession() {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } finally {
    setToken(null);
  }
}

export function redirectToLogin(returnUrl = window.location.href) {
  window.location.assign(`/login?returnTo=${encodeURIComponent(returnUrl)}`);
}
