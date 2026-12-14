<<<<<<< HEAD
import { apiFetch } from '../../shared/api';
=======
import { adminFetch, apiFetch } from '../../shared/api';
>>>>>>> origin/main
import type { AuthResponse, User } from '../../shared/types';

/** Payload accepted by the customer sign-in form. */
export interface LoginPayload {
  email: string;
  password: string;
}

/** Payload accepted by the dedicated administrator login endpoint. */
export type AdminLoginPayload = LoginPayload;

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

<<<<<<< HEAD
/** Signs in an administrator and receives only the public user profile. */
export function loginAdmin(payload: AdminLoginPayload): Promise<{ user: User }> {
  return apiFetch<{ user: User }>('/admin/auth/login', {
=======
/**
 * Starts an admin session. The API verifies email, password and TOTP, then
 * returns only the public profile: the session token stays in an httpOnly
 * cookie that JavaScript cannot read.
 */
export function loginAdmin(payload: AdminLoginPayload): Promise<{ user: User }> {
  return adminFetch<{ user: User }>('/admin/auth/login', {
>>>>>>> origin/main
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
