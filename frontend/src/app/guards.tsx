import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../shared/auth';
import type { Role } from '../shared/types';
import { Link } from 'react-router-dom';
import { Icon } from '../shared/ui';

/** Renders a styled 403 page for authenticated users on the wrong route tree. */
export function ForbiddenPage(): JSX.Element {
  return (
    <div className="max-w-3xl mx-auto px-gutter-lg py-gutter-xl">
      <div className="bg-card-white rounded-md border border-light-outline-variant p-gutter-xl flex flex-col items-center gap-gutter-md text-center">
        <Icon name="lock" className="text-[48px] text-light-primary" />
        <p className="font-mono text-mono-md text-light-on-surface-variant">403 FORBIDDEN</p>
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          This area is for customers only
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-lg">
          Your admin session cannot browse the customer ticket dashboard. Use the Organiser &amp; Admin
          Console to manage events and seats.
        </p>
        <Link
          to="/admin"
          className="inline-flex items-center gap-gutter-sm bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-lg py-gutter-sm rounded font-body text-label-lg"
        >
          <Icon name="admin_panel_settings" />
          Go to Admin Console
        </Link>
      </div>
    </div>
  );
}

/**
 * Customer route guard. Logged-out visitors are sent to /login; admins are
 * redirected to their own console.
 */
export function RequireCustomer(): JSX.Element {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (user.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }
  return <Outlet />;
}

/**
 * Admin route guard. When `allowAnonymous` is set the page (and its Access
 * Gate) renders while locked; a customer sees the 403 page.
 */
export function RequireRole({
  role,
  allowAnonymous = false,
  children,
}: {
  role: Role;
  allowAnonymous?: boolean;
  children: ReactNode;
}): JSX.Element {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated || !user) {
    if (allowAnonymous) return <>{children}</>;
    return <Navigate to="/login" replace />;
  }
  if (user.role !== role) {
    return <ForbiddenPage />;
  }
  return <>{children}</>;
}
