import { EventItem } from '../types';
import { apiRequest } from './api';

export interface EventFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
}

export interface UpsertEventPayload {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  eventDate: string;
  ticketPrice: number;
  totalSeats: number;
}

export async function fetchEvents(includePast = false): Promise<EventItem[]> {
  const query = includePast ? '?includePast=true' : '';
  const data = await apiRequest<{ events: EventItem[] }>(`/events${query}`);
  return data.events;
}

export async function fetchEventById(id: string): Promise<EventItem> {
  const data = await apiRequest<{ event: EventItem }>(`/events/${id}`);
  return data.event;
}

export async function searchEvents(filters: EventFilters): Promise<EventItem[]> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== false) {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  const data = await apiRequest<{ events: EventItem[] }>(
    query ? `/events/search?${query}` : '/events/search',
  );
  return data.events;
}

export async function createEventRequest(payload: UpsertEventPayload): Promise<EventItem> {
  const data = await apiRequest<{ event: EventItem }>('/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.event;
}

export async function updateEventRequest(
  id: string,
  payload: Partial<UpsertEventPayload>,
): Promise<EventItem> {
  const data = await apiRequest<{ event: EventItem }>(`/events/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.event;
}

export async function deleteEventRequest(id: string): Promise<void> {
  await apiRequest<{ message: string }>(`/events/${id}`, {
    method: 'DELETE',
  });
}

export async function addSeatsRequest(id: string, seats: number): Promise<EventItem> {
  const data = await apiRequest<{ event: EventItem }>(`/events/${id}/add-seats`, {
    method: 'POST',
    body: JSON.stringify({ seats }),
  });
  return data.event;
}
