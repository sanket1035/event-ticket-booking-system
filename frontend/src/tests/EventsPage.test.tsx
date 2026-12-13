import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { EventsPage } from '../pages/EventsPage';
import * as eventService from '../services/eventService';
import { EventItem } from '../types';

vi.mock('../services/eventService');

const mockEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'TECH-01',
    name: 'TDD Engineering Summit',
    description: 'Clean architecture and testing',
    venue: 'Pune Hall',
    category: 'Technology',
    eventDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    ticketPrice: '999.00',
    totalSeats: 100,
    availableSeats: 45,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'evt-2',
    eventCode: 'MUS-02',
    name: 'Acoustic Evening',
    description: 'Live indie music',
    venue: 'Mumbai Arena',
    category: 'Music',
    eventDate: new Date(Date.now() + 14 * 86400000).toISOString(),
    ticketPrice: '499.00',
    totalSeats: 50,
    availableSeats: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

describe('EventsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(eventService.fetchEvents).mockResolvedValue(mockEvents);
    vi.mocked(eventService.searchEvents).mockResolvedValue([mockEvents[0]]);
  });

  it('renders upcoming events and sold-out state', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'TDD Engineering Summit' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Acoustic Evening' })).toBeInTheDocument();
    expect(screen.getByText('Sold Out')).toBeInTheDocument();
  });

  it('searches events when filter form is submitted', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: 'TDD Engineering Summit' });

    await user.type(screen.getByLabelText(/event name/i), 'TDD');
    await user.type(screen.getByLabelText(/venue/i), 'Pune');
    await user.click(screen.getByRole('button', { name: /search events/i }));

    await waitFor(() => {
      expect(eventService.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'TDD', venue: 'Pune' }),
      );
    });

    expect(screen.getByRole('heading', { name: 'TDD Engineering Summit' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Acoustic Evening' })).not.toBeInTheDocument();
  });
});
