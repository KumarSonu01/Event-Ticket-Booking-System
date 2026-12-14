import { apiFetch } from '../../shared/api';
import type { AuthResponse, User } from '../../shared/types';

/** Payload accepted by the customer sign-in form. */
export interface LoginPayload {
  email: string;
  password: string;
}

/** Payload accepted by the dedicated administrator login endpoint. */
export interface AdminLoginPayload extends LoginPayload {
  totpCode: string;
}

/** Payload accepted by customer registration. `role` is never sent. */
export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  age?: number;
}

/** Signs in any Stage Pass account. */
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

/** Signs in an administrator and receives only the public user profile. */
export function loginAdmin(payload: AdminLoginPayload): Promise<{ user: User }> {
  return apiFetch<{ user: User }>('/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
