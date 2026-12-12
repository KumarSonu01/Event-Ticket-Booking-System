import { apiFetch } from '../../shared/api';
import type { AuthResponse } from '../../shared/types';

/** Payload accepted by the customer sign-in form. */
export interface LoginPayload {
  email: string;
  password: string;
  accessCode?: string;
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

/** Signs in an organiser, including the server-verified access code. */
export function loginAdmin(payload: LoginPayload & { accessCode: string }): Promise<AuthResponse> {
  return login(payload);
}
