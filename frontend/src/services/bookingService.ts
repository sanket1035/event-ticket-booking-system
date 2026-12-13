import { BookingItem } from '../types';
import { apiRequest } from './api';

export async function bookTicketsRequest(
  eventId: string,
  quantity: number,
): Promise<BookingItem> {
  const data = await apiRequest<{ booking: BookingItem }>(`/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ quantity }),
  });
  return data.booking;
}

export async function fetchMyBookings(): Promise<BookingItem[]> {
  const data = await apiRequest<{ bookings: BookingItem[] }>('/bookings/me');
  return data.bookings;
}

export async function cancelBookingRequest(bookingId: string): Promise<BookingItem> {
  const data = await apiRequest<{ booking: BookingItem }>(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
  });
  return data.booking;
}
