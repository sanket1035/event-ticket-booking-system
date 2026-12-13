import { Calendar, MapPin, Tag, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EventItem } from '../types';
import { formatCurrency, formatEventDate, isPastEvent } from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const soldOut = event.availableSeats === 0;
  const past = isPastEvent(event.eventDate);

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            <Tag className="h-3 w-3" />
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-400">{event.eventCode}</span>
        </div>

        <h3 className="text-lg font-semibold text-slate-900">{event.name}</h3>
        {event.description && (
          <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{event.description}</p>
        )}

        <dl className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <dd>{formatEventDate(event.eventDate)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <dd>{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" />
            <dd>
              {soldOut ? (
                <span className="font-medium text-rose-600">Sold Out</span>
              ) : (
                <span>
                  {event.availableSeats} / {event.totalSeats} seats left
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-base font-bold text-slate-900">
          {formatCurrency(event.ticketPrice)}
        </span>

        <Link
          to={`/events/${event.id}`}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            past || soldOut
              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              : 'bg-indigo-600 text-white hover:bg-indigo-700'
          }`}
        >
          {past ? 'Ended' : soldOut ? 'View Details' : 'Book Tickets'}
        </Link>
      </div>
    </article>
  );
}
