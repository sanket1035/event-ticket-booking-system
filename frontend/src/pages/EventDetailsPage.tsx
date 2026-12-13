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
import { bookTicketsRequest, OfferType } from '../services/bookingService';
import { fetchEventById } from '../services/eventService';
import { EventItem } from '../types';
import {
  calculateOfferCheckoutTotal,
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
  const [selectedOffer, setSelectedOffer] = useState<OfferType>('EARLY_BIRD');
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

  const handleSelectOffer = (offer: OfferType) => {
    setSelectedOffer(offer);
    setError('');
    if (offer === 'GROUP_10') {
      const current = Number(quantity);
      if (!Number.isInteger(current) || current < 10) {
        setQuantity('10');
      }
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;

    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setError('Please enter a whole number of tickets (at least 1).');
      return;
    }

    if (selectedOffer === 'GROUP_10' && parsedQty < 10) {
      setError('Group of 10 offer requires booking at least 10 tickets (pay for 8, get 2 free).');
      return;
    }

    setError('');
    setSuccessMessage('');
    setSubmitting(true);

    try {
      const booking =
        selectedOffer === 'EARLY_BIRD'
          ? await bookTicketsRequest(event.id, parsedQty)
          : await bookTicketsRequest(event.id, parsedQty, selectedOffer);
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
  const pricing = getPricingPsychology(event);
  const checkoutCalc = calculateOfferCheckoutTotal(
    pricing.activePrice,
    validQty,
    selectedOffer,
  );
  const doorAnchorTotal = pricing.standardPrice * validQty;
  const coverImage = getEventCoverImage(event);
  const groupEligible = event.availableSeats >= 10;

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
            <div className="relative h-64 w-full sm:h-80">
              <img src={coverImage} alt={event.name} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-center justify-between gap-2 text-white">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3B4BFF] px-3 py-1 text-xs font-semibold">
                  <Tag className="h-3.5 w-3.5" />
                  {event.category}
                </span>
                <span className="rounded-md bg-black/60 px-2.5 py-1 font-mono text-xs backdrop-blur">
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

          {/* Interactive Pricing Psychology & Selectable Offers */}
          <section className="rounded-3xl border border-[#1C1C1E]/15 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold uppercase text-[#1C1C1E]">
                  Ticket Tiers &amp; Special Offers
                </h2>
                <p className="mt-0.5 text-xs text-[#1C1C1E]/65">
                  Click any offer below to apply it directly to your checkout pass.
                </p>
              </div>
              {pricing.savingsPercent > 0 && (
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  Save up to {pricing.savingsPercent}% Online
                </span>
              )}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {/* Offer 1: Early Bird (for Engineering/Tech) or Standard Pass */}
              <button
                type="button"
                onClick={() => handleSelectOffer('EARLY_BIRD')}
                className={`rounded-2xl border-2 p-4 text-left transition ${
                  selectedOffer === 'EARLY_BIRD'
                    ? 'border-[#3B4BFF] bg-[#3B4BFF]/5 shadow-sm'
                    : 'border-[#1C1C1E]/15 bg-[#FAF8F3] hover:border-[#3B4BFF]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#3B4BFF]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {pricing.hasEarlyBird ? 'Early Bird Online' : 'Standard Ticket Pass'}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      selectedOffer === 'EARLY_BIRD'
                        ? 'bg-[#3B4BFF] text-white'
                        : 'bg-[#1C1C1E]/10 text-[#1C1C1E]/70'
                    }`}
                  >
                    {selectedOffer === 'EARLY_BIRD' ? 'SELECTED' : 'APPLY'}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="font-display text-2xl font-bold text-[#1C1C1E]">
                    {formatCurrency(pricing.activePrice)}
                  </span>
                  {pricing.hasEarlyBird && pricing.standardPrice > pricing.activePrice && (
                    <span className="text-sm text-[#1C1C1E]/45 line-through">
                      {formatCurrency(pricing.standardPrice)}
                    </span>
                  )}
                  <span className="text-xs text-[#1C1C1E]/60">/ ticket</span>
                </div>
                <p className="mt-1.5 text-xs text-[#1C1C1E]/70">
                  {pricing.hasEarlyBird
                    ? 'Lower than door price — locked online rate for standard bookings.'
                    : 'Standard single-ticket entry pass for this live event.'}
                </p>
              </button>

              {/* Offer 2: Group of 10 (Pay for 8, Get 2 Free) */}
              <button
                type="button"
                disabled={!groupEligible}
                onClick={() => handleSelectOffer('GROUP_10')}
                className={`rounded-2xl border-2 p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  selectedOffer === 'GROUP_10'
                    ? 'border-[#3B4BFF] bg-[#3B4BFF]/5 shadow-sm'
                    : 'border-[#1C1C1E]/15 bg-[#FAF8F3] hover:border-[#3B4BFF]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1C1C1E]">
                    <UsersRound className="h-3.5 w-3.5 text-[#3B4BFF]" />
                    Group Booking (10+ Seats)
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      selectedOffer === 'GROUP_10'
                        ? 'bg-[#3B4BFF] text-white'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {selectedOffer === 'GROUP_10' ? 'SELECTED' : '2 FREE'}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="font-display text-2xl font-bold text-[#1C1C1E]">
                    {formatCurrency(pricing.group10Pay8Total)}
                  </span>
                  <span className="text-sm text-[#1C1C1E]/45 line-through">
                    {formatCurrency(pricing.group10RegularTotal)}
                  </span>
                  <span className="text-xs text-[#1C1C1E]/60">/ 10 tickets</span>
                </div>
                <p className="mt-1.5 text-xs text-[#1C1C1E]/70">
                  Pay for 8 tickets, get 2 tickets FREE per group of 10 — applied at checkout.
                </p>
              </button>

              {/* Offer 3: Student ID 20% Off (Engineering & Tech) */}
              {pricing.isEngineeringEvent && (
                <button
                  type="button"
                  onClick={() => handleSelectOffer('STUDENT_ID')}
                  className={`rounded-2xl border-2 p-4 text-left transition sm:col-span-2 ${
                    selectedOffer === 'STUDENT_ID'
                      ? 'border-[#3B4BFF] bg-[#D88CFF]/15 shadow-sm'
                      : 'border-[#D88CFF]/50 bg-[#D88CFF]/10 hover:border-[#3B4BFF]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1C1C1E]">
                      <GraduationCap className="h-4 w-4 text-[#3B4BFF]" />
                      Student ID Discount — 20% Off Every Ticket
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        selectedOffer === 'STUDENT_ID'
                          ? 'bg-[#3B4BFF] text-white'
                          : 'bg-[#1C1C1E] text-white'
                      }`}
                    >
                      {selectedOffer === 'STUDENT_ID' ? 'SELECTED · 20% OFF' : 'APPLY 20% OFF'}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2.5">
                    <span className="font-display text-2xl font-bold text-[#1C1C1E]">
                      {formatCurrency(pricing.studentUnitPrice)}
                    </span>
                    <span className="text-sm text-[#1C1C1E]/45 line-through">
                      {formatCurrency(pricing.activePrice)}
                    </span>
                    <span className="text-xs text-[#1C1C1E]/65">/ student ticket</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#1C1C1E]/75">
                    Applicable directly at checkout. No ID upload needed in the app — just carry
                    your valid current-year Student ID card for verification at event entry.
                  </p>
                </button>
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
                {selectedOffer === 'GROUP_10'
                  ? 'Group of 10 Pass (8+2)'
                  : selectedOffer === 'STUDENT_ID'
                    ? 'Student Pass (20% Off)'
                    : pricing.hasEarlyBird
                      ? 'Early Bird Ticket Pass'
                      : 'Standard Ticket Pass'}
              </span>
            </div>
            <div className="text-right">
              {selectedOffer === 'STUDENT_ID' ? (
                <>
                  <span className="block text-sm text-white/45 line-through">
                    {formatCurrency(pricing.activePrice)}
                  </span>
                  <span className="font-display text-3xl font-bold text-white">
                    {formatCurrency(pricing.studentUnitPrice)}
                  </span>
                </>
              ) : (
                <>
                  {pricing.hasEarlyBird && pricing.standardPrice > pricing.activePrice && (
                    <span className="block text-sm text-white/45 line-through">
                      {formatCurrency(pricing.standardPrice)}
                    </span>
                  )}
                  <span className="font-display text-3xl font-bold text-white">
                    {formatCurrency(event.ticketPrice)}
                  </span>
                </>
              )}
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
                  {pricing.hasEarlyBird
                    ? 'Sign in to lock in your Early Bird, Group, or Student pass at checkout.'
                    : 'Sign in to reserve your Standard or Group of 10 pass at checkout.'}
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
                  <span className="block text-[11px] font-medium uppercase tracking-wider text-white/60">
                    Active Offer
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectOffer('EARLY_BIRD')}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                        selectedOffer === 'EARLY_BIRD'
                          ? 'bg-[#3B4BFF] text-white'
                          : 'bg-white/10 text-white/75 hover:bg-white/20'
                      }`}
                    >
                      {pricing.hasEarlyBird ? 'Early Bird' : 'Standard'}
                    </button>
                    {groupEligible && (
                      <button
                        type="button"
                        onClick={() => handleSelectOffer('GROUP_10')}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          selectedOffer === 'GROUP_10'
                            ? 'bg-[#3B4BFF] text-white'
                            : 'bg-white/10 text-white/75 hover:bg-white/20'
                        }`}
                      >
                        Group 10 (8+2)
                      </button>
                    )}
                    {pricing.isEngineeringEvent && (
                      <button
                        type="button"
                        onClick={() => handleSelectOffer('STUDENT_ID')}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          selectedOffer === 'STUDENT_ID'
                            ? 'bg-[#D88CFF] text-[#1C1C1E]'
                            : 'bg-white/10 text-white/75 hover:bg-white/20'
                        }`}
                      >
                        Student 20% Off
                      </button>
                    )}
                  </div>
                </div>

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
                    min={selectedOffer === 'GROUP_10' ? 10 : 1}
                    max={event.availableSeats}
                    step={1}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm text-white placeholder-white/40 focus:border-[#D88CFF] focus:outline-none focus:ring-2 focus:ring-[#D88CFF]/30"
                  />
                  {selectedOffer === 'GROUP_10' && checkoutCalc.freeTickets > 0 && (
                    <p className="mt-1.5 text-xs font-medium text-emerald-300">
                      Paying for {validQty - checkoutCalc.freeTickets} tickets —{' '}
                      {checkoutCalc.freeTickets} tickets FREE!
                    </p>
                  )}
                  {selectedOffer === 'STUDENT_ID' && (
                    <p className="mt-1.5 text-xs font-medium text-[#D88CFF]">
                      20% Student ID discount applied · Show valid student ID at venue entry.
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 rounded-xl bg-white/10 px-4 py-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-white/70">Total Amount</span>
                    <div className="text-right">
                      {checkoutCalc.savings > 0 ? (
                        <span className="mr-2 text-xs text-white/45 line-through">
                          {formatCurrency(checkoutCalc.regularTotal)}
                        </span>
                      ) : (
                        doorAnchorTotal > checkoutCalc.finalTotal && (
                          <span className="mr-2 text-xs text-white/45 line-through">
                            {formatCurrency(doorAnchorTotal)}
                          </span>
                        )
                      )}
                      <span className="font-display text-lg font-bold text-white">
                        {formatCurrency(checkoutCalc.finalTotal)}
                      </span>
                    </div>
                  </div>
                  {(checkoutCalc.savings > 0 || doorAnchorTotal > checkoutCalc.finalTotal) && (
                    <div className="flex items-center justify-between text-xs text-emerald-300">
                      <span>
                        {checkoutCalc.savings > 0 ? 'Offer Discount Applied' : 'Early Bird Savings'}
                      </span>
                      <span className="font-semibold">
                        -
                        {formatCurrency(
                          checkoutCalc.savings > 0
                            ? checkoutCalc.savings
                            : doorAnchorTotal - checkoutCalc.finalTotal,
                        )}
                      </span>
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
