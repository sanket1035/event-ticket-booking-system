import { ArrowUpRight, Calendar, MapPin, Tag, Users } from 'lucide-react';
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
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl bg-[#1C1C1E] p-5 text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <div>
        <div className="mb-4 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#3B4BFF]/25 px-3 py-1 text-xs font-semibold text-[#A5B4FC]">
            <Tag className="h-3 w-3" />
            {event.category}
          </span>
          <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] text-white/70">
            {event.eventCode}
          </span>
        </div>

        <h3 className="font-display text-xl font-bold uppercase leading-snug text-white">
          {event.name}
        </h3>
        {event.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/65">
            {event.description}
          </p>
        )}

        <dl className="mt-5 space-y-2 text-sm text-white/80">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-[#D88CFF]" />
            <dd>{formatEventDate(event.eventDate)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#D88CFF]" />
            <dd>{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-[#D88CFF]" />
            <dd>
              {soldOut ? (
                <span className="font-semibold text-rose-400">Sold Out</span>
              ) : (
                <span>
                  {event.availableSeats} / {event.totalSeats} seats left
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="ticket-divider mt-6 flex items-center justify-between pt-4">
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-white/50">
            Ticket Price
          </span>
          <span className="font-display text-xl font-bold text-white">
            {formatCurrency(event.ticketPrice)}
          </span>
        </div>

        <Link
          to={`/events/${event.id}`}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
            past || soldOut
              ? 'border border-white/20 text-white/80 hover:bg-white/10'
              : 'bg-white text-[#1C1C1E] hover:bg-[#D88CFF] hover:text-[#1C1C1E]'
          }`}
        >
          <span>{past ? 'Ended' : soldOut ? 'View Details' : 'Book Tickets'}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
