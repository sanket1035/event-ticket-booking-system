import { useEffect, useState } from 'react';
import { Calendar, Info, MapPin, Ticket, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ApiError } from '../services/api';
import { cancelBookingRequest, fetchMyBookings } from '../services/bookingService';
import { BookingItem } from '../types';
import { formatCurrency, formatEventDate, isPastEvent } from '../utils/formatters';

function getEstimatedRefund(
  totalPrice: string | number,
  eventDateIso: string,
): { refundPercent: number; feePercent: number; refundAmount: number } {
  const hoursUntilEvent = (new Date(eventDateIso).getTime() - Date.now()) / (1000 * 60 * 60);
  let refundPercent = 80;
  if (hoursUntilEvent <= 24) {
    refundPercent = 30;
  } else if (hoursUntilEvent <= 72) {
    refundPercent = 50;
  }
  const total = Number(totalPrice);
  return {
    refundPercent,
    feePercent: 100 - refundPercent,
    refundAmount: Number(((total * refundPercent) / 100).toFixed(2)),
  };
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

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
    setNotice('');
    setCancellingId(bookingId);
    try {
      const updated = await cancelBookingRequest(bookingId);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? updated : b)));
      const refunded = Number(updated.refundAmount ?? 0);
      setNotice(
        `Booking cancelled. ${formatCurrency(refunded)} has been credited to your My Account wallet.`,
      );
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
        <div className="flex items-center gap-2">
          <Link
            to="/account"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1C1E] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#3B4BFF]"
          >
            <Wallet className="h-4 w-4 text-[#D88CFF]" />
            My Account
          </Link>
          <Link
            to="/events"
            className="rounded-full border border-[#1C1C1E]/20 bg-white px-4 py-2 text-sm font-semibold text-[#1C1C1E] transition hover:bg-[#1C1C1E] hover:text-white"
          >
            Browse Events
          </Link>
        </div>
      </div>

      {/* Cancellation & Refund Policy Banner */}
      <section className="rounded-2xl border border-[#1C1C1E]/15 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[#1C1C1E]">
          <Info className="h-4 w-4 text-[#3B4BFF]" />
          <span>Cancellation &amp; Refund Policy</span>
        </div>
        <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <span className="font-bold text-emerald-900">&gt; 72 Hours Before Event</span>
            <p className="mt-1 text-emerald-800">80% Refund · 20% Cancellation Fee</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <span className="font-bold text-amber-900">24 – 72 Hours (48h Window)</span>
            <p className="mt-1 text-amber-800">50% Refund · 50% Cancellation Fee</p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
            <span className="font-bold text-rose-900">Within 24 Hours of Event</span>
            <p className="mt-1 text-rose-800">30% Refund · 70% Cancellation Fee</p>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{notice}</span>
          <Link to="/account" className="font-bold underline">
            Withdraw in My Account
          </Link>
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
            to="/events"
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
            const estimate =
              canCancel && booking.event
                ? getEstimatedRefund(booking.totalPrice, booking.event.eventDate)
                : null;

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
                    Paid:{' '}
                    <span className="font-semibold text-[#1C1C1E]">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </p>

                  {estimate && (
                    <p className="text-xs font-medium text-[#3B4BFF]">
                      Policy preview: Cancel now for {estimate.refundPercent}% refund (
                      {formatCurrency(estimate.refundAmount)}) · {estimate.feePercent}% fee
                    </p>
                  )}

                  {booking.status === 'CANCELLED' && Number(booking.refundAmount ?? 0) > 0 && (
                    <p className="text-xs font-medium text-emerald-700">
                      Refunded {formatCurrency(booking.refundAmount ?? 0)} to My Account wallet (Fee:{' '}
                      {formatCurrency(booking.cancellationFee ?? 0)})
                    </p>
                  )}
                </div>

                <div className="flex flex-row items-center justify-between gap-4 border-t border-dashed border-[#1C1C1E]/20 bg-[#1C1C1E] px-5 py-4 text-white sm:w-64 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0">
                  <div className="sm:text-right">
                    <span className="block text-[10px] uppercase tracking-wider text-white/55">
                      {booking.status === 'CANCELLED' ? 'Refund Credited' : 'Pass Total'}
                    </span>
                    <span className="font-display text-xl font-bold">
                      {booking.status === 'CANCELLED'
                        ? formatCurrency(booking.refundAmount ?? 0)
                        : formatCurrency(booking.totalPrice)}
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
