import { OfferType } from '../services/bookingService';
import { EventItem } from '../types';

export interface PricingPsychology {
  activePrice: number;
  standardPrice: number;
  savingsPercent: number;
  hasEarlyBird: boolean;
  isEngineeringEvent: boolean;
  urgencyLabel: string;
  isLowStock: boolean;
  group10RegularTotal: number;
  group10Pay8Total: number;
  studentUnitPrice: number;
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
  const isEngineeringEvent = isEngineeringOrTechEvent(event);
  const hasEarlyBird = isEngineeringEvent;
  const standardPrice =
    hasEarlyBird && activePrice > 0
      ? Math.max(activePrice + 100, Math.round((activePrice * 1.35) / 100) * 100 - 1)
      : activePrice;
  const savingsPercent =
    hasEarlyBird && standardPrice > 0
      ? Math.round(((standardPrice - activePrice) / standardPrice) * 100)
      : 0;
  const ratio = event.totalSeats > 0 ? event.availableSeats / event.totalSeats : 1;
  const isLowStock = event.availableSeats > 0 && (event.availableSeats <= 10 || ratio <= 0.25);

  let urgencyLabel = hasEarlyBird ? 'Early Bird Online Rate' : 'Live Pass Available';
  if (event.availableSeats === 0) {
    urgencyLabel = 'Sold Out';
  } else if (isLowStock) {
    urgencyLabel = `Hurry · Only ${event.availableSeats} left`;
  }

  return {
    activePrice,
    standardPrice,
    savingsPercent,
    hasEarlyBird,
    isEngineeringEvent,
    urgencyLabel,
    isLowStock,
    group10RegularTotal: Number((activePrice * 10).toFixed(2)),
    group10Pay8Total: Number((activePrice * 8).toFixed(2)),
    studentUnitPrice: Number((activePrice * 0.8).toFixed(2)),
  };
}

export function calculateOfferCheckoutTotal(
  unitPrice: number,
  quantity: number,
  offerType: OfferType,
): { regularTotal: number; finalTotal: number; savings: number; freeTickets: number } {
  const regularTotal = Number((unitPrice * quantity).toFixed(2));
  if (offerType === 'GROUP_10') {
    const freeTickets = Math.floor(quantity / 10) * 2;
    const payable = quantity - freeTickets;
    const finalTotal = Number((unitPrice * payable).toFixed(2));
    return {
      regularTotal,
      finalTotal,
      savings: Number((regularTotal - finalTotal).toFixed(2)),
      freeTickets,
    };
  }
  if (offerType === 'STUDENT_ID') {
    const finalTotal = Number((regularTotal * 0.8).toFixed(2));
    return {
      regularTotal,
      finalTotal,
      savings: Number((regularTotal - finalTotal).toFixed(2)),
      freeTickets: 0,
    };
  }
  return {
    regularTotal,
    finalTotal: regularTotal,
    savings: 0,
    freeTickets: 0,
  };
}

export function getGoogleMapsDirectionsUrl(venue: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(venue)}`;
}

export function getGoogleMapsEmbedUrl(venue: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(venue)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
}
