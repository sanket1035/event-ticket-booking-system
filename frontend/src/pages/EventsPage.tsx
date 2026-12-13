import React, { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EventCard } from '../components/EventCard';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import { EventFilters, fetchEvents, searchEvents } from '../services/eventService';
import { EventItem } from '../types';
import {
  getEventCoverImage,
  getGoogleMapsDirectionsUrl,
  getPricingPsychology,
} from '../utils/eventExtras';
import { formatCurrency, formatEventDate } from '../utils/formatters';

const INITIAL_FILTERS: EventFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function EventsPage() {
  const { isAuthenticated } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [featuredEvent, setFeaturedEvent] = useState<EventItem | null>(null);
  const [filters, setFilters] = useState<EventFilters>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUpcoming = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchEvents();
      setEvents(data);
      setFeaturedEvent((prev) => prev ?? data[0] ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load upcoming events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUpcoming();
  }, []);

  const handleFilterChange = (field: keyof EventFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const results = await searchEvents(filters);
      setEvents(results);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to search events');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    setFilters(INITIAL_FILTERS);
    await loadUpcoming();
  };

  return (
    <div>
      {/* Full-Screen Event Stage Hero */}
      <section className="relative flex min-h-[calc(100vh-64px)] w-full items-center overflow-hidden bg-[#141416] text-white">
        <img
          src="/hero-event.jpg"
          alt="Live concert and conference stage with spotlights and audience"
          className="hero-live-bg absolute inset-0 h-full w-full object-cover"
        />

        {/* Balanced Contrast Scrim so stage spotlights stay bright and visible */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D12]/70 via-[#0B0D12]/35 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12]/55 via-transparent to-transparent" />

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-between gap-10 px-4 py-16 sm:px-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/35 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-white/90 backdrop-blur-md">
              <Calendar className="h-3.5 w-3.5 text-[#D88CFF]" />
              <span>
                {loading
                  ? 'Upcoming Live Season'
                  : `${events.length} Upcoming Event${events.length === 1 ? '' : 's'} · Live Passes`}
              </span>
            </div>

            <h1 className="font-display text-4xl font-bold uppercase leading-[1.03] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Live Moments,
              <br />
              <span className="text-[#D88CFF]">Suspended in Time.</span>
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-white/85 sm:text-lg">
              Experience curated conferences, live music nights, and hands-on workshops—with
              instant, concurrency-safe seat reservations.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href="#discover-events"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#3B4BFF] px-6 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-lg transition hover:bg-white hover:text-[#1C1C1E]"
              >
                <span>Get Tickets</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                  <ArrowDownRight className="h-3.5 w-3.5" />
                </span>
              </a>

              {!isAuthenticated ? (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-black/30 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white hover:text-[#1C1C1E]"
                >
                  <span>Sign In</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  to="/bookings"
                  className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-black/30 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white hover:text-[#1C1C1E]"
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
              className="group w-full max-w-xs shrink-0 overflow-hidden rounded-2xl border border-white/25 bg-white/95 p-4 text-[#1C1C1E] shadow-2xl backdrop-blur transition hover:-translate-y-1"
            >
              <div className="relative overflow-hidden rounded-xl">
                <img
                  src={getEventCoverImage(featuredEvent)}
                  alt={featuredEvent.name}
                  className="h-32 w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <span className="absolute right-2 top-2 rounded-full bg-[#1C1C1E]/85 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 backdrop-blur">
                  Early Bird {formatCurrency(featuredEvent.ticketPrice)}
                </span>
              </div>
              <div className="mt-3 flex items-end justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#3B4BFF]">
                    Next Up · {featuredEvent.category}
                  </span>
                  <p className="font-display mt-0.5 line-clamp-1 text-sm font-bold text-[#1C1C1E]">
                    {featuredEvent.name}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-[#1C1C1E]/65">
                    <MapPin className="h-3 w-3 shrink-0 text-[#3B4BFF]" />
                    <span className="truncate">{featuredEvent.venue}</span>
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#1C1C1E]/55">
                    <span>{formatEventDate(featuredEvent.eventDate)}</span>
                    {getPricingPsychology(featuredEvent).standardPrice >
                      Number(featuredEvent.ticketPrice) && (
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
      </section>

      {/* Search & Events Catalog */}
      <div id="discover-events" className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6">
        <section className="rounded-2xl border border-[#1C1C1E]/15 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#1C1C1E]">
            <SlidersHorizontal className="h-4 w-4 text-[#3B4BFF]" />
            <span>Search &amp; Filter Events</span>
          </div>

          <form onSubmit={handleSearch} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-name" className="block text-xs font-medium text-[#1C1C1E]/70">
                Event Name
              </label>
              <input
                id="filter-name"
                type="text"
                value={filters.name}
                onChange={(e) => handleFilterChange('name', e.target.value)}
                placeholder="e.g. Summit, Jazz"
                className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B4BFF]/20"
              />
            </div>

            <div>
              <label htmlFor="filter-venue" className="block text-xs font-medium text-[#1C1C1E]/70">
                Venue
              </label>
              <input
                id="filter-venue"
                type="text"
                value={filters.venue}
                onChange={(e) => handleFilterChange('venue', e.target.value)}
                placeholder="e.g. Pune, Mumbai"
                className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B4BFF]/20"
              />
            </div>

            <div>
              <label
                htmlFor="filter-category"
                className="block text-xs font-medium text-[#1C1C1E]/70"
              >
                Category
              </label>
              <input
                id="filter-category"
                type="text"
                value={filters.category}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                placeholder="Technology, Music..."
                className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B4BFF]/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="filter-min-price"
                  className="block text-xs font-medium text-[#1C1C1E]/70"
                >
                  Min Price
                </label>
                <input
                  id="filter-min-price"
                  type="number"
                  min={0}
                  value={filters.minPrice}
                  onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                  placeholder="0"
                  className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B4BFF]/20"
                />
              </div>
              <div>
                <label
                  htmlFor="filter-max-price"
                  className="block text-xs font-medium text-[#1C1C1E]/70"
                >
                  Max Price
                </label>
                <input
                  id="filter-max-price"
                  type="number"
                  min={0}
                  value={filters.maxPrice}
                  onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                  placeholder="5000"
                  className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B4BFF]/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-start-date"
                className="block text-xs font-medium text-[#1C1C1E]/70"
              >
                From Date
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B4BFF]/20"
              />
            </div>

            <div>
              <label
                htmlFor="filter-end-date"
                className="block text-xs font-medium text-[#1C1C1E]/70"
              >
                To Date
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B4BFF]/20"
              />
            </div>

            <div className="flex items-end gap-2 sm:col-span-2">
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#1C1C1E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3B4BFF]"
              >
                <Search className="h-4 w-4" />
                Search Events
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-full border border-[#1C1C1E]/20 px-4 py-2.5 text-sm font-medium text-[#1C1C1E] transition hover:bg-[#1C1C1E]/5"
              >
                <X className="h-4 w-4" />
                Clear
              </button>
            </div>
          </form>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <p className="py-12 text-center text-sm text-[#1C1C1E]/60">Loading upcoming events...</p>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#1C1C1E]/25 bg-white p-12 text-center">
            <p className="font-display text-lg font-semibold text-[#1C1C1E]">
              No matching events found
            </p>
            <p className="mt-1 text-sm text-[#1C1C1E]/60">
              Try clearing your filters or checking back later for newly announced events.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
