import { afterEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { RequireCustomer, RequireRole } from './guards';
import { admin, customer, renderWithProviders } from '../test/utils';

afterEach(() => {
  localStorage.clear();
});

describe('route guards', () => {
  it('sends anonymous visitors to the sign-in screen', () => {
    renderWithProviders(
      <Routes>
        <Route element={<RequireCustomer />}>
          <Route path="/my-bookings" element={<p>Private dashboard</p>} />
        </Route>
        <Route path="/login" element={<p>Sign in screen</p>} />
      </Routes>,
      { route: '/my-bookings' },
    );

    expect(screen.getByText('Sign in screen')).toBeInTheDocument();
    expect(screen.queryByText('Private dashboard')).not.toBeInTheDocument();
  });

  it('lets customers through and does not trust a stale admin bearer session', () => {
    const { unmount } = renderWithProviders(
      <Routes>
        <Route element={<RequireCustomer />}>
          <Route path="/my-bookings" element={<p>Private dashboard</p>} />
        </Route>
      </Routes>,
      { route: '/my-bookings', user: customer },
    );
    expect(screen.getByText('Private dashboard')).toBeInTheDocument();
    unmount();

    renderWithProviders(
      <Routes>
        <Route element={<RequireCustomer />}>
          <Route path="/my-bookings" element={<p>Private dashboard</p>} />
        </Route>
        <Route path="/login" element={<p>Sign in screen</p>} />
        <Route path="/admin" element={<p>Admin console</p>} />
      </Routes>,
      { route: '/my-bookings', adminUser: admin },
    );
    expect(screen.getByText('Sign in screen')).toBeInTheDocument();
  });

  it('renders the admin gate anonymously and blocks customers with 403', () => {
    const { unmount } = renderWithProviders(
      <RequireRole role="ADMIN" allowAnonymous>
        <p>Locked gate</p>
      </RequireRole>,
    );
    expect(screen.getByText('Locked gate')).toBeInTheDocument();
    unmount();

    renderWithProviders(
      <RequireRole role="ADMIN">
        <p>Admin workspace</p>
      </RequireRole>,
      { user: customer },
    );
    expect(screen.getByText('403 FORBIDDEN')).toBeInTheDocument();
    expect(screen.queryByText('Admin workspace')).not.toBeInTheDocument();
  });

  it('lets a cookie-backed admin session through the admin guard', () => {
    renderWithProviders(
      <RequireRole role="ADMIN">
        <p>Admin workspace</p>
      </RequireRole>,
      { adminUser: admin },
    );
    expect(screen.getByText('Admin workspace')).toBeInTheDocument();
  });
});
