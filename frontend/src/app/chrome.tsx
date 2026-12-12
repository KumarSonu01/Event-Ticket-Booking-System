import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { useAuth } from '../shared/auth';
import { initials } from '../shared/format';
import { Icon } from '../shared/ui';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'All Events', to: '/events' },
  { label: 'Live Music & Comedy', to: '/events?category=CONCERT,COMEDY' },
  { label: 'Theatre & Arts', to: '/events?category=THEATRE' },
  { label: 'Sports', to: '/events?category=SPORTS' },
  { label: 'Tech & Business', to: '/events?category=CONFERENCE' },
  { label: 'Festivals', to: '/events?category=FESTIVAL' },
];

function CustomerHeader(): JSX.Element {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get('name') ?? '');

  useEffect(() => {
    setQuery(params.get('name') ?? '');
  }, [params]);

  function onSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/events?name=${encodeURIComponent(trimmed)}` : '/events');
  }

  return (
    <header className="bg-header-bg text-on-header sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-lg flex-1 min-w-0">
          <Link to="/" className="flex items-center gap-gutter-sm shrink-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary text-light-on-primary">
              <Icon name="confirmation_number" className="text-title-lg" />
            </span>
            <span className="font-headline text-headline-md text-on-header">Stage Pass</span>
          </Link>

          <form onSubmit={onSearch} className="hidden md:flex items-center flex-1 max-w-xl relative">
            <Icon
              name="search"
              className="absolute left-gutter-md text-light-on-surface-variant text-title-md pointer-events-none"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for concerts, comedy, theatre, sports or event codes (SP-100)..."
              aria-label="Search events"
              className="w-full rounded bg-card-white text-light-on-surface placeholder:text-light-on-surface-variant pl-10 pr-gutter-md py-gutter-sm text-body-md border-0 focus:ring-2 focus:ring-light-primary"
            />
          </form>
        </div>

        <nav aria-label="Account and City" className="flex items-center gap-gutter-md shrink-0">
          <div className="hidden sm:flex items-center gap-gutter-xs text-body-md text-on-subnav px-gutter-sm py-gutter-xs rounded hover:bg-subnav-bg cursor-pointer">
            <Icon name="location_on" className="text-title-md" />
            <span>Chakradharpur</span>
          </div>
          {isAuthenticated ? (
            <>
              <Link
                to="/my-bookings"
                className="text-label-lg text-on-subnav hover:text-on-header px-gutter-sm py-gutter-xs transition-colors"
              >
                My Bookings
              </Link>
              <Link
                to="/profile"
                className="flex items-center gap-gutter-xs text-label-lg text-on-subnav hover:text-on-header px-gutter-sm py-gutter-xs transition-colors"
              >
                {user?.avatarDataUrl ? (
                  <img
                    src={user.avatarDataUrl}
                    alt=""
                    className="h-6 w-6 rounded-full object-cover ring-2 ring-light-primary"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-light-secondary-container text-[10px] font-semibold text-light-on-secondary-container">
                    {initials(user?.name ?? '')}
                  </span>
                )}
                Profile
              </Link>
              <button
                type="button"
                onClick={logout}
                className="text-label-lg text-on-subnav hover:text-on-header px-gutter-sm py-gutter-xs transition-colors"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/my-bookings"
                className="text-label-lg text-on-subnav hover:text-on-header px-gutter-sm py-gutter-xs transition-colors"
              >
                My Bookings
              </Link>
              <Link
                to="/profile"
                className="text-label-lg text-on-subnav hover:text-on-header px-gutter-sm py-gutter-xs transition-colors"
              >
                Profile
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-md py-gutter-xs rounded font-body transition-colors duration-state-change"
              >
                <span className="font-body text-label-lg">Sign In</span>
              </Link>
            </>
          )}
        </nav>
      </div>

      <div className="bg-subnav-bg text-on-subnav">
        <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-sm flex items-center justify-between gap-gutter-md overflow-x-auto">
          <nav aria-label="Event Categories" className="flex items-center gap-gutter-lg shrink-0">
            {NAV_ITEMS.map((item) => {
              const isHome = item.to === '/';
              const active = isHome
                ? location.pathname === '/' && !location.search
                : location.pathname === '/events' && location.search === item.to.slice('/events'.length);
              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={clsx(
                    'text-body-md pb-gutter-xs whitespace-nowrap transition-colors',
                    active
                      ? 'text-on-header border-b-2 border-light-primary'
                      : 'text-on-subnav hover:text-on-header',
                    isHome && active ? 'text-label-lg' : '',
                  )}
                >
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
          <Link
            to="/privacy"
            className="text-label-md text-on-subnav hover:text-on-header shrink-0 whitespace-nowrap"
          >
            Privacy &amp; Fair Cancellation
          </Link>
        </div>
      </div>
    </header>
  );
}

function CustomerFooter(): JSX.Element {
  return (
    <footer className="bg-footer-bg text-on-footer mt-auto">
      <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter-xl pb-gutter-xl border-b border-on-subnav/20">
          <div className="md:col-span-1 flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary text-light-on-primary">
                <Icon name="confirmation_number" className="text-title-md" />
              </span>
              <span className="font-headline text-headline-sm text-on-header">Stage Pass</span>
            </div>
            <p className="font-body text-body-md text-on-footer">Your next night out, one tap away.</p>
            <p className="font-body text-label-md text-on-subnav">Stage Pass Pvt. Ltd. (demo entity)</p>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-body text-label-lg text-on-header mb-gutter-xs">Contact &amp; Venue Office</h3>
            <p className="font-body text-body-md">Email: hello@stagepass.example</p>
            <p className="font-body text-body-md">Support: support@stagepass.example</p>
            <p className="font-body text-body-md tabular-nums">Phone: +91 00000 00000</p>
            <p className="font-body text-body-md">12 Market Road, Chakradharpur, Jharkhand, India</p>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-body text-label-lg text-on-header mb-gutter-xs">Explore</h3>
            <Link to="/" className="font-body text-body-md hover:text-on-header">
              About us
            </Link>
            <Link to="/events" className="font-body text-body-md hover:text-on-header">
              Events
            </Link>
            <Link to="/events" className="font-body text-body-md hover:text-on-header">
              How booking works
            </Link>
            <Link to="/privacy" className="font-body text-body-md hover:text-on-header">
              Terms
            </Link>
            <Link to="/privacy" className="font-body text-body-md hover:text-on-header">
              Privacy
            </Link>
            <Link to="/privacy" className="font-body text-body-md hover:text-on-header">
              Organisers
            </Link>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-body text-label-lg text-on-header mb-gutter-xs">Connect</h3>
            <div className="flex flex-wrap gap-gutter-md">
              <a href="#instagram" className="font-body text-body-md hover:text-on-header">
                Instagram
              </a>
              <a href="#x" className="font-body text-body-md hover:text-on-header">
                X
              </a>
              <a href="#linkedin" className="font-body text-body-md hover:text-on-header">
                LinkedIn
              </a>
            </div>
            <p className="font-body text-label-md text-on-subnav mt-gutter-sm">
              Simulated ticketing demo. No real money moves.
            </p>
          </div>
        </div>

        <div className="pt-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
          <p className="font-body text-label-md text-on-footer">© 2026 Stage Pass. All rights reserved.</p>
          <p className="font-body text-label-md text-on-footer">Fair cancellation available before showtime.</p>
        </div>
      </div>
    </footer>
  );
}

/** Customer chrome with the reference header, sub-navigation, footer and outlet. */
export function CustomerLayout(): JSX.Element {
  return (
    <div className="min-h-screen flex flex-col">
      <CustomerHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <CustomerFooter />
    </div>
  );
}

/** Admin chrome — deliberately contains no customer navigation. */
export function AdminLayout({ children }: { children: ReactNode }): JSX.Element {
  const { user } = useAuth();
  const unlocked = user?.role === 'ADMIN';

  return (
    <div className="min-h-screen flex flex-col bg-neutral-canvas">
      <header className="bg-header-bg text-on-header">
        <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md flex-wrap">
            <Link to="/admin" className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary text-light-on-primary">
                <Icon name="confirmation_number" className="text-title-lg" />
              </span>
              <span className="font-headline text-headline-md text-on-header">Stage Pass</span>
            </Link>
            <span className="inline-flex items-center gap-gutter-xs rounded-full border border-on-subnav/40 px-gutter-md py-gutter-xs text-label-md text-on-subnav">
              <Icon name="admin_panel_settings" className="text-title-md" />
              Organiser &amp; Admin Portal
            </span>
            <span
              className={clsx(
                'inline-flex items-center gap-gutter-xs rounded-full px-gutter-md py-gutter-xs text-label-md',
                unlocked
                  ? 'bg-light-tertiary text-light-on-tertiary'
                  : 'bg-light-error-container text-light-on-error-container',
              )}
            >
              <Icon name={unlocked ? 'lock_open' : 'lock'} className="text-title-md" />
              {unlocked ? 'Admin Unlocked' : 'Admin Locked'}
            </span>
          </div>
          <nav className="flex items-center gap-gutter-md">
            <Link to="/events" className="text-label-lg text-on-subnav hover:text-on-header">
              Public Events
            </Link>
            <Link to="/" className="text-label-lg text-on-subnav hover:text-on-header">
              Home
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-footer-bg text-on-footer">
        <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-md flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
          <p className="font-body text-label-md">© 2026 Stage Pass. All rights reserved.</p>
          <p className="font-body text-label-md">Simulated ticketing demo. No real money moves.</p>
        </div>
      </footer>
    </div>
  );
}
