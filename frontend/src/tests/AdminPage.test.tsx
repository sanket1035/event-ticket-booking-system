import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { AdminPage } from '../pages/AdminPage';
import * as eventService from '../services/eventService';
import { EventItem } from '../types';

vi.mock('../services/eventService');

const existingEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'ADM-01',
  name: 'Existing Summit',
  description: 'Admin managed event',
  venue: 'Pune Hall',
  category: 'Technology',
  eventDate: new Date(Date.now() + 10 * 86400000).toISOString(),
  ticketPrice: '800.00',
  totalSeats: 40,
  availableSeats: 20,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('AdminPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(eventService.fetchEvents).mockResolvedValue([existingEvent]);
    vi.mocked(eventService.addSeatsRequest).mockResolvedValue({
      ...existingEvent,
      totalSeats: 55,
      availableSeats: 35,
    });
    vi.mocked(eventService.createEventRequest).mockResolvedValue({
      ...existingEvent,
      id: 'evt-2',
      eventCode: 'NEW-02',
      name: 'Brand New Workshop',
    });
  });

  it('creates an event and adds seats to an existing event', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Existing Summit')).toBeInTheDocument();

    // Add seats to existing event
    const addSeatsInput = screen.getByLabelText(/add seats for ADM-01/i);
    await user.clear(addSeatsInput);
    await user.type(addSeatsInput, '15');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    await waitFor(() => {
      expect(eventService.addSeatsRequest).toHaveBeenCalledWith('evt-1', 15);
    });
    expect(await screen.findByText('35 / 55')).toBeInTheDocument();

    // Create new event
    await user.type(screen.getByLabelText(/event code/i), 'NEW-02');
    await user.type(screen.getByLabelText(/event name/i), 'Brand New Workshop');
    await user.type(screen.getByLabelText(/venue/i), 'Mumbai Hub');
    await user.type(screen.getByLabelText(/category/i), 'Workshop');
    await user.type(screen.getByLabelText(/event date/i), '2027-05-10T18:00');
    await user.type(screen.getByLabelText(/ticket price/i), '450');
    await user.type(screen.getByLabelText(/total seats/i), '60');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(eventService.createEventRequest).toHaveBeenCalled();
    });
    expect(await screen.findByText('Brand New Workshop')).toBeInTheDocument();
  });
});
