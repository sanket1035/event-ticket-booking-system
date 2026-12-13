import { ArrowUpRight, Calendar, GraduationCap, MapPin, Sparkles, Tag, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EventItem } from '../types';
import {
  getEventCoverImage,
  getGoogleMapsDirectionsUrl,
  getPricingPsychology,
} from '../utils/eventExtras';
import { formatCurrency, formatEventDate, isPastEvent } from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const soldOut = event.availableSeats === 0;
  const past = isPastEvent(event.eventDate);
  const pricing = getPricingPsychology(event);
  const coverImage = getEventCoverImage(event);

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl bg-[#1C1C1E] text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-xl">
      <div>
        <div className="relative h-36 w-full overflow-hidden">
          <img
            src={coverImage}
            alt={event.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1C1C1E] via-[#1C1C1E]/30 to-transparent" />
          <div className="absolute left-4 right-4 top-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#3B4BFF]/90 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
              <Tag className="h-3 w-3" />
              {event.category}
            </span>
            <span className="rounded-md bg-black/60 px-2 py-0.5 font-mono text-[11px] text-white/85 backdrop-blur">
              {event.eventCode}
            </span>
          </div>
          {!past && !soldOut && (
            <span
              className={`absolute bottom-2.5 left-4 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                pricing.isLowStock
                  ? 'bg-amber-400 text-[#1C1C1E]'
                  : 'bg-emerald-400/90 text-[#1C1C1E]'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              {pricing.urgencyLabel}
            </span>
          )}
        </div>

        <div className="p-5 pb-0">
          <h3 className="font-display text-xl font-bold uppercase leading-snug text-white">
            {event.name}
          </h3>
          {event.description && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/65">
              {event.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-1.5">
            {pricing.hasEarlyBird && pricing.savingsPercent > 0 && !past && (
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                Save {pricing.savingsPercent}% Early Bird
              </span>
            )}
            <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white/75">
              Group 10 (Pay 8)
            </span>
            {pricing.isEngineeringEvent && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#D88CFF]/15 px-2 py-0.5 text-[11px] font-semibold text-[#D88CFF]">
                <GraduationCap className="h-3 w-3" />
                Student 20% Off
              </span>
            )}
          </div>

          <dl className="mt-4 space-y-2 text-sm text-white/80">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-[#D88CFF]" />
              <dd>{formatEventDate(event.eventDate)}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#D88CFF]" />
                <dd>{event.venue}</dd>
              </div>
              <a
                href={getGoogleMapsDirectionsUrl(event.venue)}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 text-[11px] font-semibold text-[#A5B4FC] underline hover:text-white"
              >
                Map
              </a>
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
      </div>

      <div className="p-5 pt-0">
        <div className="ticket-divider mt-5 flex items-center justify-between pt-4">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-white/50">
              {pricing.hasEarlyBird ? 'Early Bird Pass' : 'Ticket Pass'}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-xl font-bold text-white">
                {formatCurrency(event.ticketPrice)}
              </span>
              {pricing.hasEarlyBird && pricing.standardPrice > pricing.activePrice && (
                <span className="text-xs text-white/45 line-through">
                  {formatCurrency(pricing.standardPrice)}
                </span>
              )}
            </div>
          </div>

          <Link
            to={`/events/${event.id}`}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
              past || soldOut
                ? 'border border-white/20 text-white/80 hover:bg-white/10'
                : 'bg-white text-[#1C1C1E] hover:bg-[#D88CFF] hover:text-[#1C1C1E]'
            }`}
          >
            <span>{past ? 'Ended' : soldOut ? 'Event Details' : 'View Details'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
