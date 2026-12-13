import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { EventDetailsPage } from '../pages/EventDetailsPage';
import * as bookingService from '../services/bookingService';
import * as eventService from '../services/eventService';
import { EventItem } from '../types';

vi.mock('../services/eventService');
vi.mock('../services/bookingService');

const upcomingEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CONF-100',
  name: 'Distributed Systems Live',
  description: 'Deep dive into transactions and locking.',
  venue: 'Bangalore Center',
  category: 'Technology',
  eventDate: new Date(Date.now() + 5 * 86400000).toISOString(),
  ticketPrice: '600.00',
  totalSeats: 50,
  availableSeats: 10,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('EventDetailsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(eventService.fetchEventById).mockResolvedValue(upcomingEvent);
  });

  it('prompts unauthenticated visitors to sign in before booking', async () => {
    render(
      <MemoryRouter initialEntries={['/events/evt-1']}>
        <AuthProvider>
          <Routes>
            <Route path="/events/:id" element={<EventDetailsPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Distributed Systems Live')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in to book/i })).toBeInTheDocument();
    expect(screen.getByText(/student id discount/i)).toBeInTheDocument();
    expect(screen.getByText(/group booking \(10\+ seats\)/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open in google maps/i })).toHaveAttribute(
      'href',
      expect.stringContaining('Bangalore%20Center'),
    );
  });

  it('applies Group 10 (pay for 8) and Student 20% discount offers at checkout', async () => {
    localStorage.setItem(
      'eventhub_user',
      JSON.stringify({ id: 'u1', name: 'Alice', email: 'alice@test.com', role: 'USER' }),
    );
    localStorage.setItem('eventhub_token', 'fake-jwt');

    vi.mocked(bookingService.bookTicketsRequest).mockResolvedValue({
      id: 'bk-stu',
      userId: 'u1',
      eventId: 'evt-1',
      quantity: 10,
      unitPrice: '600.00',
      totalPrice: '4800.00',
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      cancelledAt: null,
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/events/evt-1']}>
        <AuthProvider>
          <Routes>
            <Route path="/events/:id" element={<EventDetailsPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await screen.findByText('Distributed Systems Live');

    // Selecting Group Booking auto-sets quantity to 10 (pay for 8, get 2 free)
    await user.click(screen.getByRole('button', { name: /group booking \(10\+ seats\)/i }));
    expect(screen.getByLabelText(/ticket quantity/i)).toHaveValue(10);
    expect(screen.getByText(/2 tickets FREE!/i)).toBeInTheDocument();

    // Selecting Student 20% off passes STUDENT_ID offerType at checkout
    await user.click(screen.getByRole('button', { name: /student 20% off/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingService.bookTicketsRequest).toHaveBeenCalledWith('evt-1', 10, 'STUDENT_ID');
    });
  });

  it('books tickets for authenticated users and updates remaining seats', async () => {
    localStorage.setItem(
      'eventhub_user',
      JSON.stringify({ id: 'u1', name: 'Alice', email: 'alice@test.com', role: 'USER' }),
    );
    localStorage.setItem('eventhub_token', 'fake-jwt');

    vi.mocked(bookingService.bookTicketsRequest).mockResolvedValue({
      id: 'bk-1',
      userId: 'u1',
      eventId: 'evt-1',
      quantity: 3,
      unitPrice: '600.00',
      totalPrice: '1800.00',
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      cancelledAt: null,
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/events/evt-1']}>
        <AuthProvider>
          <Routes>
            <Route path="/events/:id" element={<EventDetailsPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await screen.findByText('Distributed Systems Live');

    const qtyInput = screen.getByLabelText(/ticket quantity/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingService.bookTicketsRequest).toHaveBeenCalledWith('evt-1', 3);
    });

    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
    expect(screen.getByText(/7 \/ 50 seats left/i)).toBeInTheDocument();
  });
});
