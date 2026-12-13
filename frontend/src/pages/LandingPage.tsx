import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchEvents } from '../services/eventService';
import { EventItem } from '../types';
import {
  getEventCoverImage,
  getGoogleMapsDirectionsUrl,
  getPricingPsychology,
} from '../utils/eventExtras';
import { formatCurrency, formatEventDate } from '../utils/formatters';

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchEvents()
      .then((data) => {
        if (!cancelled) setEvents(data);
      })
      .catch(() => {
        if (!cancelled) setEvents([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const featuredEvent = events[0] ?? null;

  return (
    <div className="relative flex min-h-[calc(100vh-122px)] w-full items-center overflow-hidden">
      {/* Fixed Full-Viewport Background Stage Image (does not shift on scroll) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-20 bg-[#0B0D12] bg-cover bg-center bg-fixed"
        style={{ backgroundImage: "url('/hero-event.jpg')" }}
      />
      {/* Balanced Contrast Scrim across the complete viewport */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 bg-gradient-to-r from-[#0B0D12]/80 via-[#0B0D12]/45 to-[#0B0D12]/25"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-between gap-10 px-4 py-14 sm:px-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/45 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-white backdrop-blur-md">
            <Calendar className="h-3.5 w-3.5 text-[#D88CFF]" />
            <span>
              {loading
                ? 'Upcoming Live Season'
                : `${events.length} Upcoming Event${events.length === 1 ? '' : 's'} · Live Passes`}
            </span>
          </div>

          <h1 className="font-display text-4xl font-bold uppercase leading-[1.03] tracking-tight text-white drop-shadow-sm sm:text-6xl lg:text-7xl">
            Live Moments,
            <br />
            <span className="text-[#D88CFF]">Suspended in Time.</span>
          </h1>

          <p className="max-w-lg text-base leading-relaxed text-white/90 drop-shadow-sm sm:text-lg">
            Experience curated engineering summits, live music nights, and hands-on workshops—with
            instant, concurrency-safe seat reservations.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              to="/events"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#3B4BFF] px-6 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-xl transition hover:bg-white hover:text-[#1C1C1E]"
            >
              <span>Explore Events</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            {!isAuthenticated ? (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-full border border-white/45 bg-black/40 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white hover:text-[#1C1C1E]"
              >
                <span>Sign In</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link
                to="/bookings"
                className="inline-flex items-center gap-2 rounded-full border border-white/45 bg-black/40 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white hover:text-[#1C1C1E]"
              >
                <span>My Bookings</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>

        {featuredEvent && (
          <Link
            to={`/events/${featuredEvent.id}`}
            className="group w-full max-w-xs shrink-0 overflow-hidden rounded-2xl border border-white/30 bg-white/95 p-4 text-[#1C1C1E] shadow-2xl backdrop-blur transition hover:-translate-y-1"
          >
            <div className="relative overflow-hidden rounded-xl">
              <img
                src={getEventCoverImage(featuredEvent)}
                alt={featuredEvent.name}
                className="h-32 w-full object-cover transition duration-300 group-hover:scale-105"
              />
              {getPricingPsychology(featuredEvent).hasEarlyBird && (
                <span className="absolute right-2 top-2 rounded-full bg-[#1C1C1E]/85 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 backdrop-blur">
                  Early Bird {formatCurrency(featuredEvent.ticketPrice)}
                </span>
              )}
            </div>
            <div className="mt-3 flex items-end justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#3B4BFF]">
                  Next Up · {featuredEvent.category}
                </span>
                <p className="font-display mt-0.5 line-clamp-1 text-sm font-bold text-[#1C1C1E]">
                  {featuredEvent.name}
                </p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-[#1C1C1E]/70">
                  <MapPin className="h-3 w-3 shrink-0 text-[#3B4BFF]" />
                  <span className="truncate">{featuredEvent.venue}</span>
                </p>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#1C1C1E]/60">
                  <span>{formatEventDate(featuredEvent.eventDate)}</span>
                  {getPricingPsychology(featuredEvent).hasEarlyBird && (
                    <span className="line-through opacity-75">
                      {formatCurrency(getPricingPsychology(featuredEvent).standardPrice)}
                    </span>
                  )}
                  <span
                    onClick={(e) => {
                      e.preventDefault();
                      window.open(getGoogleMapsDirectionsUrl(featuredEvent.venue), '_blank');
                    }}
                    className="font-semibold text-[#3B4BFF] underline"
                  >
                    Map
                  </span>
                </div>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1C1C1E] text-white transition group-hover:bg-[#3B4BFF]">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}
