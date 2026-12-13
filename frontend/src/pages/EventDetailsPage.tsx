import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, CheckCircle2, MapPin, Tag, Users } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import { bookTicketsRequest } from '../services/bookingService';
import { fetchEventById } from '../services/eventService';
import { EventItem } from '../types';
import { formatCurrency, formatEventDate, isPastEvent } from '../utils/formatters';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    fetchEventById(id)
      .then((data) => {
        if (!cancelled) {
          setEvent(data);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load event details');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;

    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setError('Please enter a whole number of tickets (at least 1).');
      return;
    }

    setError('');
    setSuccessMessage('');
    setSubmitting(true);

    try {
      const booking = await bookTicketsRequest(event.id, parsedQty);
      setEvent((prev) =>
        prev ? { ...prev, availableSeats: prev.availableSeats - parsedQty } : prev,
      );
      setSuccessMessage(
        `Booking confirmed! ${booking.quantity} ticket(s) reserved for ${formatCurrency(
          booking.totalPrice,
        )}.`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <p className="py-12 text-center text-sm text-slate-500">Loading event details...</p>;
  }

  if (!event) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
        {error || 'Event not found'}
      </div>
    );
  }

  const past = isPastEvent(event.eventDate);
  const soldOut = event.availableSeats === 0;
  const numericQty = Number(quantity);
  const previewTotal =
    Number.isInteger(numericQty) && numericQty > 0
      ? Number(event.ticketPrice) * numericQty
      : 0;

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Tag className="h-3.5 w-3.5" />
              {event.category}
            </span>
            <span className="font-mono text-xs text-slate-400">Code: {event.eventCode}</span>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">{event.name}</h1>

          <dl className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 text-indigo-600" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Date &amp; Time</dt>
                <dd className="font-medium">{formatEventDate(event.eventDate)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 text-indigo-600" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Venue</dt>
                <dd className="font-medium">{event.venue}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Users className="mt-0.5 h-4 w-4 text-indigo-600" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Availability</dt>
                <dd className="font-medium">
                  {event.availableSeats} / {event.totalSeats} seats left
                </dd>
              </div>
            </div>
          </dl>

          <div className="mt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              About This Event
            </h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {event.description || 'No additional description provided for this event.'}
            </p>
          </div>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
            <span className="text-sm text-slate-600">Ticket Price</span>
            <span className="text-2xl font-bold text-slate-900">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {successMessage && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-medium">{successMessage}</p>
                  <Link
                    to="/bookings"
                    className="mt-1 inline-block text-xs font-semibold text-emerald-700 underline"
                  >
                    View My Bookings
                  </Link>
                </div>
              </div>
            </div>
          )}

          {past ? (
            <p className="mt-6 rounded-lg bg-slate-100 p-4 text-center text-sm font-medium text-slate-600">
              This event has already ended. Ticket booking is closed.
            </p>
          ) : soldOut ? (
            <p className="mt-6 rounded-lg bg-rose-50 p-4 text-center text-sm font-medium text-rose-700">
              All tickets are currently sold out.
            </p>
          ) : !isAuthenticated ? (
            <div className="mt-6 space-y-3 text-center">
              <p className="text-sm text-slate-600">Sign in to reserve your seats.</p>
              <Link
                to="/login"
                state={{ from: location }}
                className="block w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Sign in to Book
              </Link>
            </div>
          ) : (
            <form onSubmit={handleBook} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="booking-quantity"
                  className="block text-sm font-medium text-slate-700"
                >
                  Ticket Quantity
                </label>
                <input
                  id="booking-quantity"
                  type="number"
                  min={1}
                  max={event.availableSeats}
                  step={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <span className="text-slate-600">Total Amount</span>
                <span className="font-bold text-slate-900">{formatCurrency(previewTotal)}</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? 'Booking...' : 'Confirm Booking'}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
