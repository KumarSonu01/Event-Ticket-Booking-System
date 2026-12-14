import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { login, register } from '../auth/auth.api';
import { useAuth } from '../../shared/auth';
import { ApiError } from '../../shared/api';
import { Alert, Icon } from '../../shared/ui';

type Mode = 'signin' | 'signup';

/** Customer sign-in / sign-up screen with the reference split hero layout. */
export function LoginPage(): JSX.Element {
  const { login: storeSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [terms, setTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  async function handleSignIn(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const result = await login({ email: email.trim(), password });
      storeSession(result);
      navigate(result.user.role === 'ADMIN' ? '/admin' : from, { replace: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignUp(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setInfo(null);
    if (!terms) {
      setError('Please accept the privacy policy and fair cancellation terms.');
      return;
    }
    setBusy(true);
    try {
      const result = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        ...(age.trim() ? { age: Number(age) } : {}),
      });
      storeSession(result);
      navigate('/', { replace: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not create your account.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-neutral-canvas">
      <header className="bg-header-bg text-on-header">
        <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-md flex items-center justify-between">
          <Link to="/" className="flex items-center gap-gutter-sm">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary text-light-on-primary">
              <Icon name="confirmation_number" className="text-title-lg" />
            </span>
            <span className="font-headline text-headline-md text-on-header">Stage Pass</span>
          </Link>
          <Link
            to="/"
            className="font-body text-label-lg text-on-subnav hover:text-on-header"
          >
            Back to Home
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-gutter-lg py-gutter-xl">
        <div className="w-full max-w-5xl bg-card-white rounded-lg border border-light-outline-variant shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <section className="lg:col-span-5 relative bg-header-bg text-on-header p-gutter-xl flex flex-col justify-between min-h-80 gap-gutter-xl">
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded bg-light-primary text-light-on-primary">
                <Icon name="confirmation_number" className="text-headline-sm" />
              </span>
              <span className="font-body text-label-lg uppercase tracking-wide">Chakradharpur Live</span>
            </div>

            <div className="flex flex-col gap-gutter-md">
              <h1 className="font-headline text-headline-lg text-on-header text-balance">
                Your next night out, one tap away.
              </h1>
              <p className="font-body text-body-md text-on-subnav text-pretty">
                Sign in to book concerts, stand-up comedy, theatre, sports, and summits in under a
                minute.
              </p>
              <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-on-subnav">
                {[
                  ['event_seat', 'Exact seat & standing zone selection'],
                  ['qr_code_2', 'Instant digital QR pass at your door'],
                  ['verified_user', 'Fair cancellation before showtime'],
                ].map(([icon, label]) => (
                  <li key={label} className="flex items-center gap-gutter-sm">
                    <Icon name={icon} className="text-title-md text-light-primary" />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="lg:col-span-7 p-gutter-xl flex flex-col justify-center gap-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Sign In or Create Account
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Access your bookings, digital passes, and profile settings.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-gutter-xs bg-neutral-canvas p-gutter-xs rounded-md">
              {(['signin', 'signup'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setMode(option);
                    setError(null);
                    setInfo(null);
                  }}
                  className={clsx(
                    'py-gutter-xs rounded font-body text-label-lg transition-colors',
                    mode === option
                      ? 'bg-card-white text-light-primary shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-on-surface',
                  )}
                >
                  {option === 'signin' ? 'Sign In' : 'Create Account'}
                </button>
              ))}
            </div>

            {error ? <Alert tone="error">{error}</Alert> : null}
            {info ? <Alert tone="info">{info}</Alert> : null}

            {mode === 'signin' ? (
              <form onSubmit={handleSignIn} className="flex flex-col gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-lg text-light-on-surface">Email address</span>
                  <div className="relative">
                    <Icon
                      name="mail"
                      className="absolute left-gutter-md top-1/2 -translate-y-1/2 text-light-on-surface-variant"
                    />
                    <input
                      type="email"
                      aria-label="Email address"
                      required
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="w-full rounded border-light-outline-variant bg-card-white pl-10 font-body text-body-md"
                    />
                  </div>
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-body text-label-lg text-light-on-surface">Password</span>
                    <button
                      type="button"
                      onClick={() =>
                        setInfo(
                          'Password reset email is not enabled in this simulated demo. Seed accounts keep their configured password.',
                        )
                      }
                      className="font-body text-label-md text-light-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  </span>
                  <div className="relative">
                    <Icon
                      name="lock"
                      className="absolute left-gutter-md top-1/2 -translate-y-1/2 text-light-on-surface-variant"
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      aria-label="Password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="w-full rounded border-light-outline-variant bg-card-white pl-10 pr-10 font-body text-body-md"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label="Toggle password visibility"
                      className="absolute right-gutter-sm top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface"
                    >
                      <Icon name="visibility" />
                    </button>
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full bg-light-primary hover:bg-light-primary-container text-light-on-primary py-gutter-sm rounded font-body text-label-lg flex items-center justify-center gap-gutter-sm disabled:opacity-60"
                >
                  <Icon name="login" />
                  {busy ? 'Signing in…' : 'Sign In to Stage Pass'}
                </button>

                <Link
                  to="/admin"
                  className="text-center font-body text-label-md text-light-on-surface-variant hover:text-light-primary"
                >
                  Organiser? Open the Admin Console →
                </Link>
              </form>
            ) : (
              <form onSubmit={handleSignUp} className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-lg text-light-on-surface">Full name</span>
                  <input
                    aria-label="Full name"
                    required
                    minLength={2}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-lg text-light-on-surface">Age (optional)</span>
                  <input
                    type="number"
                    aria-label="Age (optional)"
                    min={13}
                    max={120}
                    value={age}
                    onChange={(event) => setAge(event.target.value)}
                    className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-lg text-light-on-surface">Email address</span>
                  <input
                    type="email"
                    aria-label="Email address"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="rounded border-light-outline-variant bg-card-white font-body text-body-md"
                  />
                </label>
                <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-lg text-light-on-surface">Password</span>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      aria-label="Password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="w-full rounded border-light-outline-variant bg-card-white pr-10 font-body text-body-md"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label="Toggle password visibility"
                      className="absolute right-gutter-sm top-1/2 -translate-y-1/2 text-light-on-surface-variant hover:text-light-on-surface"
                    >
                      <Icon name="visibility" />
                    </button>
                  </div>
                </label>

                <label className="sm:col-span-2 flex items-start gap-gutter-sm text-body-md text-light-on-surface-variant">
                  <input
                    type="checkbox"
                    checked={terms}
                    onChange={(event) => setTerms(event.target.checked)}
                    className="mt-1 rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                  />
                  <span>
                    I agree to the Stage Pass{' '}
                    <Link to="/privacy" className="text-light-primary hover:underline">
                      Privacy Policy
                    </Link>{' '}
                    and fair cancellation terms.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="sm:col-span-2 w-full bg-light-primary hover:bg-light-primary-container text-light-on-primary py-gutter-sm rounded font-body text-label-lg disabled:opacity-60"
                >
                  {busy ? 'Creating account…' : 'Create Stage Pass Account'}
                </button>
                <p className="sm:col-span-2 font-body text-label-md text-light-on-surface-variant text-center">
                  By continuing, you agree to our{' '}
                  <Link to="/privacy" className="text-light-primary hover:underline">
                    Privacy Policy &amp; Terms
                  </Link>
                  .
                </p>
              </form>
            )}
          </section>
        </div>
      </main>

      <footer className="bg-footer-bg text-on-footer">
        <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-md flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
          <p className="font-body text-label-md">© 2026 Stage Pass. All rights reserved.</p>
          <p className="font-body text-label-md">Simulated ticketing demo. No real money moves.</p>
        </div>
      </footer>
    </div>
  );
}
