import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import * as bookingService from '../services/bookingService';
import { BookingItem } from '../types';

vi.mock('../services/bookingService');

const futureDate = new Date(Date.now() + 6 * 86400000).toISOString();
const pastDate = new Date(Date.now() - 2 * 86400000).toISOString();

const mockBookings: BookingItem[] = [
  {
    id: 'bk-future',
    userId: 'u1',
    eventId: 'evt-1',
    quantity: 2,
    unitPrice: '500.00',
    totalPrice: '1000.00',
    status: 'CONFIRMED',
    bookedAt: new Date().toISOString(),
    cancelledAt: null,
    event: {
      id: 'evt-1',
      eventCode: 'UP-01',
      name: 'Future Concert',
      description: '',
      venue: 'Main Arena',
      category: 'Music',
      eventDate: futureDate,
      ticketPrice: '500.00',
      totalSeats: 100,
      availableSeats: 90,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  },
  {
    id: 'bk-past',
    userId: 'u1',
    eventId: 'evt-2',
    quantity: 1,
    unitPrice: '300.00',
    totalPrice: '300.00',
    status: 'CONFIRMED',
    bookedAt: pastDate,
    cancelledAt: null,
    event: {
      id: 'evt-2',
      eventCode: 'OLD-01',
      name: 'Completed Meetup',
      description: '',
      venue: 'Old Hall',
      category: 'Tech',
      eventDate: pastDate,
      ticketPrice: '300.00',
      totalSeats: 30,
      availableSeats: 5,
      createdAt: pastDate,
      updatedAt: pastDate,
    },
  },
];

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(bookingService.fetchMyBookings).mockResolvedValue(mockBookings);
    vi.mocked(bookingService.cancelBookingRequest).mockResolvedValue({
      ...mockBookings[0],
      status: 'CANCELLED',
      cancelledAt: new Date().toISOString(),
    });
  });

  it('displays booking history and allows cancelling eligible upcoming bookings', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AuthProvider>
          <MyBookingsPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Future Concert')).toBeInTheDocument();
    expect(screen.getByText('Completed Meetup')).toBeInTheDocument();
    expect(screen.getByText('80% Refund · 20% Cancellation Fee')).toBeInTheDocument();
    expect(screen.getByText('50% Refund · 50% Cancellation Fee')).toBeInTheDocument();
    expect(screen.getByText('30% Refund · 70% Cancellation Fee')).toBeInTheDocument();

    // Only 1 cancel button should be rendered (for the upcoming confirmed booking)
    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(bookingService.cancelBookingRequest).toHaveBeenCalledWith('bk-future');
    });

    expect(await screen.findByText('CANCELLED')).toBeInTheDocument();
  });
});
