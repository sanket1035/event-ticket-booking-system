import { useEffect, useState } from 'react';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ApiError } from '../services/api';
import { cancelBookingRequest, fetchMyBookings } from '../services/bookingService';
import { BookingItem } from '../types';
import { formatCurrency, formatEventDate, isPastEvent } from '../utils/formatters';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchMyBookings()
      .then((data) => {
        if (!cancelled) {
          setBookings(data);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load bookings');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCancel = async (bookingId: string) => {
    setError('');
    setCancellingId(bookingId);
    try {
      const updated = await cancelBookingRequest(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review your ticket history and cancel eligible bookings before an event starts.
          </p>
        </div>
        <Link
          to="/"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Browse Events
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-12 text-center text-sm text-slate-500">Loading your bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-base font-medium text-slate-700">No bookings yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Explore upcoming events and reserve your first ticket.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Discover Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = booking.event ? isPastEvent(booking.event.eventDate) : true;
            const canCancel = booking.status === 'CONFIRMED' && !eventStarted;

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {booking.event?.name || 'Event'}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  {booking.event && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        {formatEventDate(booking.event.eventDate)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {booking.event.venue}
                      </span>
                    </div>
                  )}

                  <p className="text-xs text-slate-500">
                    Booked on {formatEventDate(booking.bookedAt)} · {booking.quantity} ticket(s) ·{' '}
                    Total:{' '}
                    <span className="font-semibold text-slate-800">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </p>
                </div>

                {canCancel && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => handleCancel(booking.id)}
                    className="shrink-0 rounded-lg border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                  >
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
