import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from './LoginPage';
import { customer, installFetch, jsonResponse, renderWithProviders } from '../../test/utils';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('LoginPage', () => {
  it('signs a customer in and stores the session', async () => {
    const fetchMock = installFetch({
      'POST /auth/login': { token: 'jwt-token', user: customer },
    });

    renderWithProviders(<LoginPage />, { route: '/login' });

    await userEvent.type(screen.getByLabelText('Email address'), 'aarav.sharma@stagepass.in');
    await userEvent.type(screen.getByLabelText('Password'), 'TestCustomerPassword!742');
    await userEvent.click(screen.getByRole('button', { name: 'Sign In to Stage Pass' }));

    await waitFor(() => {
      expect(localStorage.getItem('stage-pass.session')).toContain('jwt-token');
    });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      email: 'aarav.sharma@stagepass.in',
      password: 'TestCustomerPassword!742',
    });
  });

  it('creates an account with name, age, email and password', async () => {
    installFetch({
      'POST /auth/register': { token: 'new-token', user: customer },
    });

    renderWithProviders(<LoginPage />, { route: '/login' });

    await userEvent.click(screen.getByRole('button', { name: 'Create Account' }));
    await userEvent.type(screen.getByLabelText('Full name'), 'Aarav Sharma');
    await userEvent.type(screen.getByLabelText('Age (optional)'), '26');
    await userEvent.type(screen.getByLabelText('Email address'), 'aarav.sharma@stagepass.in');
    await userEvent.type(screen.getByLabelText('Password'), 'TestCustomerPassword!742');
    await userEvent.click(screen.getByRole('checkbox'));

    await userEvent.click(screen.getByRole('button', { name: 'Create Stage Pass Account' }));

    await waitFor(() => {
      expect(localStorage.getItem('stage-pass.session')).toContain('new-token');
    });
  });

  it('shows a server error without storing a session', async () => {
    installFetch({
      'POST /auth/login': () =>
        jsonResponse(
          { error: { code: 'UNAUTHENTICATED', message: 'Email or password is incorrect.' } },
          401,
        ),
    });

    renderWithProviders(<LoginPage />, { route: '/login' });

    await userEvent.type(screen.getByLabelText('Email address'), 'wrong@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Sign In to Stage Pass' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
    expect(localStorage.getItem('stage-pass.session')).toBeNull();
  });
});
