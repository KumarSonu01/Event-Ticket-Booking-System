import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { PrivacyPage } from './PrivacyPage';
import { renderWithProviders } from '../../test/utils';

describe('PrivacyPage', () => {
  it('renders the privacy sections and fair cancellation copy', () => {
    renderWithProviders(<PrivacyPage />, { route: '/privacy' });

    expect(
      screen.getByRole('heading', { name: 'Privacy Policy & Fair Booking Terms' }),
    ).toBeInTheDocument();
    expect(screen.getByText('3. Fair Cancellation Policy')).toBeInTheDocument();
    expect(screen.getByText(/Cancelled seats are immediately released/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Browse Events/ })).toHaveAttribute('href', '/events');
  });
});
