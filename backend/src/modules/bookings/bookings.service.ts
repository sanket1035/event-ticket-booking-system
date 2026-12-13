import { BookingStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../utils/errors';
import {
  BookingsRepository,
  BookingWithEvent,
  bookingsRepository,
} from './bookings.repository';
import { OfferType } from './bookings.validation';

const TRANSACTION_OPTIONS = {
  maxWait: 10000,
  timeout: 15000,
};

function isEngineeringOrTechEvent(category: string, name: string): boolean {
  return /tech|engineer|workshop|summit|software|postgres|react|node/i.test(`${category} ${name}`);
}

function calculateTotalPrice(
  unitPrice: Prisma.Decimal,
  quantity: number,
  offerType: OfferType,
): Prisma.Decimal {
  if (offerType === 'GROUP_10') {
    const freeTickets = Math.floor(quantity / 10) * 2;
    const payableTickets = quantity - freeTickets;
    return unitPrice.mul(payableTickets).toDecimalPlaces(2);
  }
  if (offerType === 'STUDENT_ID') {
    return unitPrice.mul(quantity).mul(new Prisma.Decimal('0.80')).toDecimalPlaces(2);
  }
  return unitPrice.mul(quantity).toDecimalPlaces(2);
}

function calculateRefundBreakdown(
  totalPrice: Prisma.Decimal,
  eventDate: Date,
  now: Date,
): { refundAmount: Prisma.Decimal; cancellationFee: Prisma.Decimal } {
  const hoursUntilEvent = (eventDate.getTime() - now.getTime()) / (1000 * 60 * 60);
  let refundRate = 0.8;
  if (hoursUntilEvent <= 24) {
    refundRate = 0.3;
  } else if (hoursUntilEvent <= 72) {
    refundRate = 0.5;
  }
  const refundAmount = totalPrice.mul(new Prisma.Decimal(refundRate)).toDecimalPlaces(2);
  const cancellationFee = totalPrice.sub(refundAmount).toDecimalPlaces(2);
  return { refundAmount, cancellationFee };
}

export class BookingsService {
  constructor(private readonly repository: BookingsRepository = bookingsRepository) {}

  async bookTickets(
    userId: string,
    eventId: string,
    quantity: number,
    offerType: OfferType = 'EARLY_BIRD',
  ): Promise<BookingWithEvent> {
    if (offerType === 'GROUP_10' && quantity < 10) {
      throw new BadRequestError('Group of 10 offer requires booking at least 10 tickets');
    }

    return prisma.$transaction(async (tx) => {
      // Lock the event row for the duration of the transaction to prevent concurrent overselling
      await tx.$queryRaw`SELECT id FROM "events" WHERE id = ${eventId} FOR UPDATE`;

      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (event.eventDate <= new Date()) {
        throw new BadRequestError('Cannot book tickets for a past event');
      }

      if (offerType === 'STUDENT_ID' && !isEngineeringOrTechEvent(event.category, event.name)) {
        throw new BadRequestError(
          'Student ID 20% discount is available only for engineering and technology events',
        );
      }

      if (event.availableSeats < quantity) {
        throw new ConflictError(
          `Only ${event.availableSeats} seat(s) available for this event`,
        );
      }

      await tx.event.update({
        where: { id: eventId },
        data: { availableSeats: { decrement: quantity } },
      });

      const unitPrice = new Prisma.Decimal(event.ticketPrice);
      const totalPrice = calculateTotalPrice(unitPrice, quantity, offerType);

      return tx.booking.create({
        data: {
          userId,
          eventId,
          quantity,
          unitPrice,
          totalPrice,
          status: BookingStatus.CONFIRMED,
        },
        include: { event: true },
      });
    }, TRANSACTION_OPTIONS);
  }

  async getMyBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.repository.findByUserId(userId);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingWithEvent> {
    return prisma.$transaction(async (tx) => {
      // Lock the booking row so concurrent cancel requests cannot double-restore seats
      await tx.$queryRaw`SELECT id FROM "bookings" WHERE id = ${bookingId} FOR UPDATE`;

      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('Only the booking owner can cancel this booking');
      }

      if (booking.status === BookingStatus.CANCELLED) {
        throw new ConflictError('Booking has already been cancelled');
      }

      const now = new Date();
      if (booking.event.eventDate <= now) {
        throw new BadRequestError('Cannot cancel booking after the event has started');
      }

      const { refundAmount, cancellationFee } = calculateRefundBreakdown(
        new Prisma.Decimal(booking.totalPrice),
        booking.event.eventDate,
        now,
      );

      await tx.$queryRaw`SELECT id FROM "events" WHERE id = ${booking.eventId} FOR UPDATE`;

      await tx.event.update({
        where: { id: booking.eventId },
        data: { availableSeats: { increment: booking.quantity } },
      });

      await tx.user.update({
        where: { id: userId },
        data: { walletBalance: { increment: refundAmount } },
      });

      return tx.booking.update({
        where: { id: bookingId },
        data: {
          status: BookingStatus.CANCELLED,
          cancelledAt: now,
          refundAmount,
          cancellationFee,
        },
        include: { event: true },
      });
    }, TRANSACTION_OPTIONS);
  }
}

export const bookingsService = new BookingsService();
