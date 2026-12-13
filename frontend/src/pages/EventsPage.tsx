import React, { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { EventCard } from '../components/EventCard';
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
      <div>
        <h1 className="font-display text-3xl font-bold uppercase text-[#1C1C1E]">
          Upcoming Events Catalog
        </h1>
        <p className="mt-1 text-sm text-[#1C1C1E]/65">
          Search by event name, venue, category, date range, or ticket price and inspect full
          event details before booking.
        </p>
      </div>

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
  );
}
