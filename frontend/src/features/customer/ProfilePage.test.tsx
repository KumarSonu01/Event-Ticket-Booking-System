import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProfilePage } from './ProfilePage';
import { customer, installFetch, renderWithProviders } from '../../test/utils';

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('ProfilePage', () => {
  it('loads the profile and saves personal details', async () => {
    const fetchMock = installFetch({
      'GET /users/me': customer,
      'PATCH /users/me': (init: RequestInit) => {
        const body = JSON.parse(String(init.body)) as { name: string };
        return { ...customer, name: body.name };
      },
    });

    renderWithProviders(<ProfilePage />, { user: customer });

    expect(await screen.findByText('Profile & Account Security')).toBeInTheDocument();
    const name = await screen.findByLabelText('Full name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Aarav S Sharma');
    await userEvent.click(screen.getByRole('button', { name: 'Save Profile' }));

    expect(await screen.findByText('Profile details saved')).toBeInTheDocument();
    const patch = fetchMock.mock.calls.find(
      ([, init]) => (init as RequestInit | undefined)?.method === 'PATCH',
    );
    expect(JSON.parse(String((patch?.[1] as RequestInit).body))).toMatchObject({
      name: 'Aarav S Sharma',
    });
  });

  it('updates the password', async () => {
    installFetch({
      'GET /users/me': customer,
      'POST /users/me/password': { message: 'Password updated.' },
    });

    renderWithProviders(<ProfilePage />, { user: customer });

    await userEvent.type(await screen.findByLabelText('Current password'), 'TestCustomerPassword!742');
    await userEvent.type(screen.getByLabelText('New password'), 'ChangedCustomerPassword!853');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'ChangedCustomerPassword!853');
    await userEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    expect(await screen.findByText('Password updated successfully')).toBeInTheDocument();
  });

  it('flags mismatched confirmation passwords before calling the API', async () => {
    installFetch({ 'GET /users/me': customer });

    renderWithProviders(<ProfilePage />, { user: customer });

    await userEvent.type(await screen.findByLabelText('Current password'), 'TestCustomerPassword!742');
    await userEvent.type(screen.getByLabelText('New password'), 'ChangedCustomerPassword!853');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'Different123!');
    await userEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match');
    });
  });
});
