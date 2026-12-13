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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold uppercase text-[#1C1C1E]">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-[#1C1C1E]/65">
            Your digital ticket passes and booking history. Eligible passes can be cancelled before
            an event starts.
          </p>
        </div>
        <Link
          to="/"
          className="rounded-full border border-[#1C1C1E]/20 bg-white px-4 py-2 text-sm font-semibold text-[#1C1C1E] transition hover:bg-[#1C1C1E] hover:text-white"
        >
          Browse Events
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-12 text-center text-sm text-[#1C1C1E]/60">Loading your bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#1C1C1E]/25 bg-white p-12 text-center">
          <Ticket className="mx-auto h-9 w-9 text-[#3B4BFF]" />
          <p className="font-display mt-3 text-lg font-semibold text-[#1C1C1E]">No bookings yet</p>
          <p className="mt-1 text-sm text-[#1C1C1E]/60">
            Explore upcoming events and reserve your first ticket pass.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-full bg-[#1C1C1E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3B4BFF]"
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
                className="flex flex-col overflow-hidden rounded-2xl border border-[#1C1C1E]/15 bg-white shadow-sm sm:flex-row"
              >
                <div className="flex-1 space-y-2 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-xl font-bold uppercase text-[#1C1C1E]">
                      {booking.event?.name || 'Event'}
                    </h2>
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  {booking.event && (
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#1C1C1E]/75">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-[#3B4BFF]" />
                        {formatEventDate(booking.event.eventDate)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-[#3B4BFF]" />
                        {booking.event.venue}
                      </span>
                    </div>
                  )}

                  <p className="pt-1 text-xs text-[#1C1C1E]/60">
                    Booked on {formatEventDate(booking.bookedAt)} · {booking.quantity} ticket(s) ·{' '}
                    Total:{' '}
                    <span className="font-semibold text-[#1C1C1E]">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </p>
                </div>

                <div className="flex flex-row items-center justify-between gap-4 border-t border-dashed border-[#1C1C1E]/20 bg-[#1C1C1E] px-5 py-4 text-white sm:w-64 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0">
                  <div className="sm:text-right">
                    <span className="block text-[10px] uppercase tracking-wider text-white/55">
                      Pass Total
                    </span>
                    <span className="font-display text-xl font-bold">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="shrink-0 rounded-full border border-rose-400/50 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500 hover:text-white disabled:opacity-50"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
