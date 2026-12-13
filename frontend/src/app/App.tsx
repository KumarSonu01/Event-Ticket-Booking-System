import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { CustomerLayout, AdminLayout } from './chrome';
import { ForbiddenPage, RequireCustomer, RequireRole } from './guards';
import { LoginPage } from '../features/auth/LoginPage';
import { HomePage } from '../features/customer/HomePage';
import { EventsPage } from '../features/customer/EventsPage';
import { BookPage } from '../features/customer/BookPage';
import { MyBookingsPage } from '../features/customer/MyBookingsPage';
import { ProfilePage } from '../features/customer/ProfilePage';
import { PrivacyPage } from '../features/customer/PrivacyPage';
import { AdminPage } from '../features/admin/AdminPage';

function ScrollToTop(): null {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

/** Application route tree: public catalogue, customer area and admin area. */
export function App(): JSX.Element {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<CustomerLayout />}>
          <Route path="/privacy" element={<PrivacyPage />} />
        </Route>

        <Route element={<RequireCustomer />}>
          <Route element={<CustomerLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/book/:eventId" element={<BookPage />} />
            <Route path="/my-bookings" element={<MyBookingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route
          path="/admin"
          element={
            <RequireRole role="ADMIN" allowAnonymous>
              <AdminLayout>
                <AdminPage />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route path="/forbidden" element={<ForbiddenPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

function NotFoundPage(): JSX.Element {
  return (
    <div className="min-h-screen bg-neutral-canvas flex items-center justify-center p-gutter-lg">
      <div className="bg-card-white rounded-md border border-light-outline-variant p-gutter-xl text-center max-w-lg flex flex-col gap-gutter-md items-center">
        <p className="font-mono text-mono-md text-light-error">404 NOT FOUND</p>
        <h1 className="font-headline text-headline-lg">This page is off stage.</h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          The link may have expired, or the show has moved. Head back to the catalogue to find your
          next night out.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-gutter-sm bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-lg py-gutter-sm rounded font-body text-label-lg"
        >
          Browse Stage Pass
        </Link>
      </div>
    </div>
  );
}
