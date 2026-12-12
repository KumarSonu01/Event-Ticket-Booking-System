import { apiFetch } from '../../shared/api';
import type { User } from '../../shared/types';

/** Loads the signed-in customer's profile. */
export function fetchProfile(): Promise<User> {
  return apiFetch<User>('/users/me');
}

/** Updates name, age and/or email. */
export function updateProfile(input: {
  name?: string;
  age?: number;
  email?: string;
}): Promise<User> {
  return apiFetch<User>('/users/me', { method: 'PATCH', body: JSON.stringify(input) });
}

/** Changes the password after verifying the current one. */
export function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ message: string }> {
  return apiFetch<{ message: string }>('/users/me/password', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

/** Stores an avatar as a validated base64 data URL. */
export function updateAvatar(dataUrl: string): Promise<User> {
  return apiFetch<User>('/users/me/avatar', {
    method: 'PUT',
    body: JSON.stringify({ dataUrl }),
  });
}
