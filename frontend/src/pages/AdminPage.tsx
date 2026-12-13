import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ApiError } from '../services/api';
import {
  addSeatsRequest,
  createEventRequest,
  deleteEventRequest,
  fetchEvents,
  updateEventRequest,
} from '../services/eventService';
import { EventItem } from '../types';
import { formatCurrency, formatEventDate } from '../utils/formatters';

interface EventFormState {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  eventDate: string;
  ticketPrice: string;
  totalSeats: string;
}

const EMPTY_FORM: EventFormState = {
  eventCode: '',
  name: '',
  description: '',
  venue: '',
  category: '',
  eventDate: '',
  ticketPrice: '',
  totalSeats: '',
};

function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadAllEvents = async () => {
    setLoading(true);
    try {
      const data = await fetchEvents(true);
      setEvents(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAllEvents();
  }, []);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmitting(true);

    const payload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      description: form.description.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      eventDate: new Date(form.eventDate).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      totalSeats: Number(form.totalSeats),
    };

    try {
      if (editingId) {
        const updated = await updateEventRequest(editingId, payload);
        setEvents((prev) => prev.map((ev) => (ev.id === editingId ? updated : ev)));
        setFeedback(`Updated event "${updated.name}".`);
        setEditingId(null);
      } else {
        const created = await createEventRequest(payload);
        setEvents((prev) => [...prev, created]);
        setFeedback(`Created event "${created.name}".`);
      }
      setForm(EMPTY_FORM);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save event');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (event: EventItem) => {
    setEditingId(event.id);
    setError('');
    setFeedback('');
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      description: event.description,
      venue: event.venue,
      category: event.category,
      eventDate: toDateTimeLocal(event.eventDate),
      ticketPrice: String(event.ticketPrice),
      totalSeats: String(event.totalSeats),
    });
  };

  const handleAddSeats = async (eventId: string) => {
    const rawSeats = seatInputs[eventId];
    const seats = Number(rawSeats);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a valid whole number of seats to add (at least 1).');
      return;
    }

    setError('');
    setFeedback('');
    try {
      const updated = await addSeatsRequest(eventId, seats);
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
      setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
      setFeedback(`Added ${seats} seat(s) to "${updated.name}".`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to add seats');
    }
  };

  const handleDelete = async (eventId: string) => {
    setError('');
    setFeedback('');
    try {
      await deleteEventRequest(eventId);
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      setFeedback('Event deleted.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete event');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold uppercase text-[#1C1C1E]">
          Admin Event Management
        </h1>
        <p className="mt-1 text-sm text-[#1C1C1E]/65">
          Create events, update details, expand ticket capacity, and manage inventory.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      <section className="rounded-2xl border border-[#1C1C1E]/15 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold uppercase text-[#1C1C1E]">
            {editingId ? 'Edit Event' : 'Create New Event'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="text-sm font-semibold text-[#3B4BFF] hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleFormSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="admin-code" className="block text-xs font-medium text-[#1C1C1E]/70">
              Event Code
            </label>
            <input
              id="admin-code"
              type="text"
              required
              value={form.eventCode}
              onChange={(e) => setForm((f) => ({ ...f, eventCode: e.target.value }))}
              placeholder="EVT-2027-01"
              className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-name" className="block text-xs font-medium text-[#1C1C1E]/70">
              Event Name
            </label>
            <input
              id="admin-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Tech Summit"
              className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-venue" className="block text-xs font-medium text-[#1C1C1E]/70">
              Venue
            </label>
            <input
              id="admin-venue"
              type="text"
              required
              value={form.venue}
              onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
              placeholder="Pune Hall"
              className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-category"
              className="block text-xs font-medium text-[#1C1C1E]/70"
            >
              Category
            </label>
            <input
              id="admin-category"
              type="text"
              required
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              placeholder="Technology"
              className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-date" className="block text-xs font-medium text-[#1C1C1E]/70">
              Event Date
            </label>
            <input
              id="admin-date"
              type="datetime-local"
              required
              value={form.eventDate}
              onChange={(e) => setForm((f) => ({ ...f, eventDate: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-price" className="block text-xs font-medium text-[#1C1C1E]/70">
              Ticket Price
            </label>
            <input
              id="admin-price"
              type="number"
              min={0}
              step="0.01"
              required
              value={form.ticketPrice}
              onChange={(e) => setForm((f) => ({ ...f, ticketPrice: e.target.value }))}
              placeholder="500"
              className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-seats" className="block text-xs font-medium text-[#1C1C1E]/70">
              Total Seats
            </label>
            <input
              id="admin-seats"
              type="number"
              min={1}
              step={1}
              required
              value={form.totalSeats}
              onChange={(e) => setForm((f) => ({ ...f, totalSeats: e.target.value }))}
              placeholder="100"
              className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <label htmlFor="admin-desc" className="block text-xs font-medium text-[#1C1C1E]/70">
              Description
            </label>
            <textarea
              id="admin-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe the event..."
              className="mt-1 w-full rounded-xl border border-[#1C1C1E]/20 bg-[#FAF8F3]/60 px-3 py-2 text-sm focus:border-[#3B4BFF] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-[#1C1C1E] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3B4BFF] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-[#1C1C1E]/15 bg-white p-6 shadow-sm">
        <h2 className="font-display mb-4 text-lg font-bold uppercase text-[#1C1C1E]">
          Managed Events
        </h2>

        {loading ? (
          <p className="py-8 text-center text-sm text-[#1C1C1E]/60">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#1C1C1E]/60">No events created yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-[#1C1C1E]/15 text-xs uppercase text-[#1C1C1E]/55">
                <tr>
                  <th className="py-3 pr-4">Code</th>
                  <th className="py-3 pr-4">Event</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Price</th>
                  <th className="py-3 pr-4">Seats</th>
                  <th className="py-3 pr-4">Add Capacity</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C1C1E]/10">
                {events.map((event) => (
                  <tr key={event.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-[#1C1C1E]/70">
                      {event.eventCode}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#1C1C1E]">{event.name}</p>
                      <p className="text-xs text-[#1C1C1E]/60">
                        {event.venue} · {event.category}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#1C1C1E]/70">
                      {formatEventDate(event.eventDate)}
                    </td>
                    <td className="py-3 pr-4 font-semibold">{formatCurrency(event.ticketPrice)}</td>
                    <td className="py-3 pr-4 font-semibold">
                      {event.availableSeats} / {event.totalSeats}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          step={1}
                          aria-label={`Add seats for ${event.eventCode}`}
                          value={seatInputs[event.id] ?? ''}
                          onChange={(e) =>
                            setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                          }
                          placeholder="+Seats"
                          className="w-20 rounded-lg border border-[#1C1C1E]/20 bg-[#FAF8F3] px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSeats(event.id)}
                          className="rounded-full bg-[#1C1C1E] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#3B4BFF]"
                        >
                          Add Seats
                        </button>
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(event)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#1C1C1E]/20 px-3 py-1 text-xs font-medium text-[#1C1C1E] hover:bg-[#1C1C1E]/5"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(event.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-3 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
