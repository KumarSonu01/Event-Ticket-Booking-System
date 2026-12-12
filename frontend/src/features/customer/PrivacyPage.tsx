import { Link } from 'react-router-dom';
import { Icon } from '../../shared/ui';

/** Static privacy policy and fair booking terms page. */
export function PrivacyPage(): JSX.Element {
  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex items-center gap-gutter-sm text-body-md text-light-on-surface-variant">
        <Link to="/" className="hover:text-light-primary">
          Home
        </Link>
        <span>/</span>
        <span className="text-light-on-surface font-semibold">Privacy Policy &amp; Terms</span>
      </div>

      <article className="bg-card-white rounded-md border border-light-outline-variant shadow-sm p-gutter-xl flex flex-col gap-gutter-lg">
        <header className="border-b border-light-outline-variant pb-gutter-lg flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-xs text-light-primary">
            <Icon name="shield" className="text-title-md" />
            <span className="font-body text-label-lg">Stage Pass Pvt. Ltd. (Demo Entity)</span>
          </div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Privacy Policy &amp; Fair Booking Terms
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Effective Date: 1 January 2026 • Last Updated: December 2026
          </p>
        </header>

        <section className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-sm text-light-on-surface">
            1. Information We Collect
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
            When you create an account on Stage Pass, we collect your name, age, email address, and
            optional profile photo so we can issue digital door passes and verify age-appropriate
            entry at partner venues.
          </p>
        </section>

        <section className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-sm text-light-on-surface">
            2. How Bookings &amp; Simulated Payments Work
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
            Stage Pass locks your selected seats or standing passes atomically so the same seat is
            never sold twice. All payments in this demo are simulated: your booking records the total
            as ticket price multiplied by ticket count, and no real money or card data is processed.
          </p>
        </section>

        <section className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-sm text-light-on-surface">
            3. Fair Cancellation Policy
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
            Plans change. Audience members can cancel any confirmed booking directly from their My
            Bookings dashboard at any time before the event&apos;s scheduled start time. Cancelled
            seats are immediately released back into the venue&apos;s live inventory.
          </p>
        </section>

        <section className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-sm text-light-on-surface">
            4. Account Control &amp; Contact
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
            You can update your name, age, email, profile photo, or password at any time in your
            Profile settings. For privacy inquiries, write to support@stagepass.example or
            hello@stagepass.example.
          </p>
        </section>

        <footer className="pt-gutter-lg border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
          <Link
            to="/login"
            className="inline-flex items-center gap-gutter-xs text-light-primary hover:underline font-body text-label-lg"
          >
            <Icon name="arrow_back" className="text-title-md" />
            Return to Sign In / Sign Up
          </Link>
          <Link
            to="/events"
            className="inline-flex items-center justify-center bg-light-primary hover:bg-light-primary-container text-light-on-primary px-gutter-lg py-gutter-xs rounded font-body text-label-lg transition-colors"
          >
            Browse Events
          </Link>
        </footer>
      </article>
    </main>
  );
}
