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
 * Customer route guard. Logged-out visitors are sent to /login; a browser
 * holding only an admin cookie is sent to the organiser console instead.
 */
export function RequireCustomer(): JSX.Element {
  const { isAuthenticated, user, isAdmin } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to={isAdmin ? '/admin' : '/login'}
        replace
        {...(isAdmin ? {} : { state: { from: location.pathname + location.search } })}
      />
    );
  }
  if (user.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }
  return <Outlet />;
}

/**
 * Role-aware route guard. ADMIN routes are satisfied by the cookie-backed admin
 * session; customer routes by the bearer session. A signed-in visitor on the
 * wrong tree sees the 403 page. When `allowAnonymous` is set the page (and its
 * Access Gate) renders while locked.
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
  const { isAuthenticated, user, isAdmin } = useAuth();
  const hasRole = role === 'ADMIN' ? isAdmin : Boolean(isAuthenticated && user?.role === role);

  if (hasRole || allowAnonymous) return <>{children}</>;
  if (isAuthenticated || isAdmin) return <ForbiddenPage />;
  return <Navigate to="/login" replace />;
}
