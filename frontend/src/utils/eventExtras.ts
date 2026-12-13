import { EventItem } from '../types';

export interface PricingPsychology {
  activePrice: number;
  standardPrice: number;
  savingsPercent: number;
  isEngineeringEvent: boolean;
  urgencyLabel: string;
  isLowStock: boolean;
}

export function isEngineeringOrTechEvent(event: Pick<EventItem, 'category' | 'name'>): boolean {
  return /tech|engineer|workshop|summit|software|postgres|react|node/i.test(
    `${event.category} ${event.name}`,
  );
}

export function getEventCoverImage(event: Pick<EventItem, 'category' | 'name'>): string {
  return isEngineeringOrTechEvent(event) ? '/engineering-summit.jpg' : '/hero-event.jpg';
}

export function getPricingPsychology(event: EventItem): PricingPsychology {
  const activePrice = Number(event.ticketPrice);
  const standardPrice =
    activePrice > 0 ? Math.max(activePrice + 100, Math.round((activePrice * 1.35) / 100) * 100 - 1) : 0;
  const savingsPercent =
    standardPrice > 0 ? Math.round(((standardPrice - activePrice) / standardPrice) * 100) : 0;
  const isEngineeringEvent = isEngineeringOrTechEvent(event);
  const ratio = event.totalSeats > 0 ? event.availableSeats / event.totalSeats : 1;
  const isLowStock = event.availableSeats > 0 && (event.availableSeats <= 10 || ratio <= 0.25);

  let urgencyLabel = 'Early Bird Online Rate';
  if (event.availableSeats === 0) {
    urgencyLabel = 'Sold Out';
  } else if (isLowStock) {
    urgencyLabel = `Hurry · Only ${event.availableSeats} left`;
  }

  return {
    activePrice,
    standardPrice,
    savingsPercent,
    isEngineeringEvent,
    urgencyLabel,
    isLowStock,
  };
}

export function getGoogleMapsDirectionsUrl(venue: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(venue)}`;
}

export function getGoogleMapsEmbedUrl(venue: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(venue)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
}
