import { adminFetch, apiFetch } from '../../shared/api';
import type { AuthResponse, User } from '../../shared/types';

/** Payload accepted by the customer sign-in form. */
export interface LoginPayload {
  email: string;
  password: string;
}

/** Payload accepted by customer registration. `role` is never sent. */
export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  age?: number;
}

/** Credentials and one-time code accepted by the admin gate. */
export interface AdminLoginPayload {
  email: string;
  password: string;
  totpCode: string;
}

/** Signs in a customer. Admin accounts must use the TOTP pipeline. */
export function login(payload: LoginPayload): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** Registers a new customer account. */
export function register(payload: RegisterPayload): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Starts an admin session. The API verifies email, password and TOTP, then
 * returns only the public profile: the session token stays in an httpOnly
 * cookie that JavaScript cannot read.
 */
export function loginAdmin(payload: AdminLoginPayload): Promise<{ user: User }> {
  return adminFetch<{ user: User }>('/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
