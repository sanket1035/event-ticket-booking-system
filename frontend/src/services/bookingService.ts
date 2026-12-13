import { BookingItem } from '../types';
import { apiRequest } from './api';

export type OfferType = 'EARLY_BIRD' | 'GROUP_10' | 'STUDENT_ID';

export async function bookTicketsRequest(
  eventId: string,
  quantity: number,
  offerType?: OfferType,
): Promise<BookingItem> {
  const payload = offerType && offerType !== 'EARLY_BIRD' ? { quantity, offerType } : { quantity };
  const data = await apiRequest<{ booking: BookingItem }>(`/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify(payload),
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
