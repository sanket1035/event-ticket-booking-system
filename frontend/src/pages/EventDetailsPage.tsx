import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
  UsersRound,
} from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import { bookTicketsRequest } from '../services/bookingService';
import { fetchEventById } from '../services/eventService';
import { EventItem } from '../types';
import {
  getEventCoverImage,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsEmbedUrl,
  getPricingPsychology,
} from '../utils/eventExtras';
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
    return <p className="py-12 text-center text-sm text-[#1C1C1E]/60">Loading event details...</p>;
  }

  if (!event) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">
        {error || 'Event not found'}
      </div>
    );
  }

  const past = isPastEvent(event.eventDate);
  const soldOut = event.availableSeats === 0;
  const numericQty = Number(quantity);
  const validQty = Number.isInteger(numericQty) && numericQty > 0 ? numericQty : 0;
  const previewTotal = Number(event.ticketPrice) * validQty;
  const pricing = getPricingPsychology(event);
  const totalSavingsVsDoor =
    pricing.standardPrice > pricing.activePrice
      ? (pricing.standardPrice - pricing.activePrice) * validQty
      : 0;
  const coverImage = getEventCoverImage(event);

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1C1C1E] transition hover:text-[#3B4BFF]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Event Banner & Core Details */}
          <div className="overflow-hidden rounded-3xl border border-[#1C1C1E]/15 bg-white shadow-sm">
            <div className="relative h-56 w-full sm:h-64">
              <img src={coverImage} alt={event.name} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-center justify-between gap-2 text-white">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3B4BFF] px-3 py-1 text-xs font-semibold">
                  <Tag className="h-3.5 w-3.5" />
                  {event.category}
                </span>
                <span className="rounded-md bg-black/55 px-2.5 py-1 font-mono text-xs backdrop-blur">
                  Code: {event.eventCode}
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <h1 className="font-display text-3xl font-bold uppercase text-[#1C1C1E] sm:text-4xl">
                {event.name}
              </h1>

              <dl className="mt-6 grid gap-4 rounded-2xl border border-[#1C1C1E]/10 bg-[#FAF8F3] p-5 text-sm text-[#1C1C1E] sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#3B4BFF]" />
                  <div>
                    <dt className="text-xs font-medium text-[#1C1C1E]/60">Date &amp; Time</dt>
                    <dd className="mt-0.5 font-semibold">{formatEventDate(event.eventDate)}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#3B4BFF]" />
                  <div>
                    <dt className="text-xs font-medium text-[#1C1C1E]/60">Venue</dt>
                    <dd className="mt-0.5 font-semibold">{event.venue}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#3B4BFF]" />
                  <div>
                    <dt className="text-xs font-medium text-[#1C1C1E]/60">Availability</dt>
                    <dd className="mt-0.5 font-semibold">
                      {event.availableSeats} / {event.totalSeats} seats left
                    </dd>
                  </div>
                </div>
              </dl>

              <div className="mt-7">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#1C1C1E]/55">
                  About This Event
                </h2>
                <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-[#1C1C1E]/80">
                  {event.description || 'No additional description provided for this event.'}
                </p>
              </div>
            </div>
          </div>

          {/* Pricing Psychology & Offers Section */}
          <section className="rounded-3xl border border-[#1C1C1E]/15 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold uppercase text-[#1C1C1E]">
                Ticket Tiers &amp; Special Perks
              </h2>
              {pricing.savingsPercent > 0 && (
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  Save {pricing.savingsPercent}% vs Gate Price
                </span>
              )}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border-2 border-[#3B4BFF] bg-[#3B4BFF]/5 p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#3B4BFF]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Early Bird Online
                  </span>
                  <span className="rounded-full bg-[#3B4BFF] px-2 py-0.5 text-[10px] font-bold text-white">
                    ACTIVE
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="font-display text-2xl font-bold text-[#1C1C1E]">
                    {formatCurrency(pricing.activePrice)}
                  </span>
                  {pricing.standardPrice > pricing.activePrice && (
                    <span className="text-sm text-[#1C1C1E]/50 line-through">
                      {formatCurrency(pricing.standardPrice)}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-[#1C1C1E]/70">
                  Locked price guarantee when booked online before seats transition to last-minute
                  gate pricing.
                </p>
              </div>

              <div className="rounded-2xl border border-[#1C1C1E]/15 bg-[#FAF8F3] p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1C1C1E]">
                  <UsersRound className="h-3.5 w-3.5 text-[#3B4BFF]" />
                  Group Booking (10+ Seats)
                </div>
                <p className="mt-2 text-sm font-semibold text-[#1C1C1E]">
                  Reserved Team Row + Priority Check-In
                </p>
                <p className="mt-1 text-xs text-[#1C1C1E]/70">
                  Select 10+ tickets to unlock dedicated block seating and fast-track entry badges
                  for your team or college cohort.
                </p>
              </div>

              {pricing.isEngineeringEvent && (
                <div className="rounded-2xl border border-[#D88CFF]/50 bg-[#D88CFF]/10 p-4 sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1C1C1E]">
                      <GraduationCap className="h-4 w-4 text-[#3B4BFF]" />
                      Student ID Benefit — Engineering &amp; Tech Pass
                    </span>
                    <span className="rounded-full bg-[#1C1C1E] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      VALID STUDENT ID AT VENUE
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#1C1C1E]/75">
                    Students presenting a valid college ID at check-in receive complimentary
                    workshop lab access, swag kit, and priority Q&amp;A seating.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Venue & Google Maps Directions */}
          <section className="rounded-3xl border border-[#1C1C1E]/15 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold uppercase text-[#1C1C1E]">
                  Venue &amp; Directions
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-[#1C1C1E]/70">
                  <MapPin className="h-4 w-4 text-[#3B4BFF]" />
                  <span>{event.venue}</span>
                </p>
              </div>

              <a
                href={getGoogleMapsDirectionsUrl(event.venue)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#1C1C1E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#3B4BFF]"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-[#1C1C1E]/15 bg-[#FAF8F3]">
              <iframe
                title={`Map for ${event.venue}`}
                src={getGoogleMapsEmbedUrl(event.venue)}
                className="h-64 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </section>
        </div>

        {/* Sticky Checkout Ticket Stub */}
        <aside className="h-fit overflow-hidden rounded-3xl bg-[#1C1C1E] p-6 text-white shadow-md lg:sticky lg:top-24">
          <div className="flex items-start justify-between gap-2 pb-4">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <Clock className="h-3 w-3" />
                {pricing.urgencyLabel}
              </span>
              <span className="mt-2 block text-xs uppercase tracking-wider text-white/60">
                Early Bird Ticket Pass
              </span>
            </div>
            <div className="text-right">
              {pricing.standardPrice > pricing.activePrice && (
                <span className="block text-sm text-white/45 line-through">
                  {formatCurrency(pricing.standardPrice)}
                </span>
              )}
              <span className="font-display text-3xl font-bold text-white">
                {formatCurrency(event.ticketPrice)}
              </span>
            </div>
          </div>

          <div className="ticket-divider pt-5">
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200"
              >
                {error}
              </div>
            )}

            {successMessage && (
              <div className="mb-4 rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-sm text-emerald-200">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <div>
                    <p className="font-medium">{successMessage}</p>
                    <Link
                      to="/bookings"
                      className="mt-1 inline-block text-xs font-semibold text-white underline"
                    >
                      View My Bookings
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {past ? (
              <p className="rounded-xl bg-white/10 p-4 text-center text-sm font-medium text-white/75">
                This event has already ended. Ticket booking is closed.
              </p>
            ) : soldOut ? (
              <p className="rounded-xl bg-rose-500/20 p-4 text-center text-sm font-medium text-rose-200">
                All tickets are currently sold out.
              </p>
            ) : !isAuthenticated ? (
              <div className="space-y-4 text-center">
                <p className="text-sm text-white/70">
                  Sign in to lock in your Early Bird pass before gate prices apply.
                </p>
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#1C1C1E] transition hover:bg-[#D88CFF]"
                >
                  <span>Sign in to Book</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <form onSubmit={handleBook} className="space-y-4">
                <div>
                  <label
                    htmlFor="booking-quantity"
                    className="block text-xs font-medium uppercase tracking-wider text-white/70"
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
                    className="mt-1.5 w-full rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#D88CFF] focus:outline-none focus:ring-2 focus:ring-[#D88CFF]/30"
                  />
                  {validQty >= 10 && (
                    <p className="mt-1.5 text-xs font-medium text-[#D88CFF]">
                      Group 10+ perk unlocked: Reserved team seating &amp; fast-track check-in!
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 rounded-xl bg-white/10 px-4 py-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Total Amount</span>
                    <span className="font-display text-lg font-bold text-white">
                      {formatCurrency(previewTotal)}
                    </span>
                  </div>
                  {totalSavingsVsDoor > 0 && (
                    <div className="flex items-center justify-between text-xs text-emerald-300">
                      <span>Your Early Bird Savings</span>
                      <span className="font-semibold">-{formatCurrency(totalSavingsVsDoor)}</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#3B4BFF] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#D88CFF] hover:text-[#1C1C1E] disabled:opacity-60"
                >
                  <span>{submitting ? 'Booking...' : 'Confirm Booking'}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-white/55">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Free cancellation anytime before event start</span>
                </p>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
