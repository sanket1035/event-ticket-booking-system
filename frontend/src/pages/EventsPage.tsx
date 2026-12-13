import React, { useEffect, useState } from 'react';
import { ArrowDownRight, Search, SlidersHorizontal, Sparkles, Ticket, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EventCard } from '../components/EventCard';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import { EventFilters, fetchEvents, searchEvents } from '../services/eventService';
import { EventItem } from '../types';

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
  const [filters, setFilters] = useState<EventFilters>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUpcoming = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchEvents();
      setEvents(data);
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
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-[#1C1C1E] p-6 text-white shadow-md sm:p-10">
        <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#3B4BFF]/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-16 h-64 w-64 rounded-full bg-[#D88CFF]/20 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#D88CFF]">
              <Sparkles className="h-3.5 w-3.5" />
              Live Event Passes
            </span>

            <h1 className="font-display text-3xl font-bold uppercase leading-[1.08] sm:text-5xl">
              Get Ready To Experience The Best Live Events
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
              Discover curated tech summits, live concerts, and hands-on workshops. Reserve verified
              seats with instant transactional locking and hassle-free cancellation.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#discover-events"
                className="inline-flex items-center gap-2 rounded-full bg-[#3B4BFF] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#D88CFF] hover:text-[#1C1C1E]"
              >
                <span>Explore Events</span>
                <ArrowDownRight className="h-4 w-4" />
              </a>

              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white hover:text-[#1C1C1E]"
                >
                  Login to Book
                </Link>
              )}

              <div className="ml-auto flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 sm:ml-2">
                <Ticket className="h-4 w-4 text-[#D88CFF]" />
                <span>
                  {loading ? '...' : `${events.length} Upcoming Event${events.length === 1 ? '' : 's'}`}
                </span>
              </div>
            </div>
          </div>

          <div className="relative lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-black/40 shadow-xl">
              <img
                src="/hero-event.jpg"
                alt="Live conference and concert stage lighting"
                className="h-56 w-full object-cover sm:h-64 lg:h-72"
              />
              <div className="flex items-center justify-between border-t border-white/10 bg-[#141416] px-4 py-3 text-xs">
                <span className="font-medium text-white/85">Real-Time Seat Inventory</span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300">
                  Live Booking
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="discover-events"
        className="rounded-2xl border border-[#1C1C1E]/15 bg-white p-5 shadow-sm sm:p-6"
      >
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
  );
}
