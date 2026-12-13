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

const TRANSACTION_OPTIONS = {
  maxWait: 10000,
  timeout: 15000,
};

export class BookingsService {
  constructor(private readonly repository: BookingsRepository = bookingsRepository) {}

  async bookTickets(
    userId: string,
    eventId: string,
    quantity: number,
  ): Promise<BookingWithEvent> {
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
      const totalPrice = unitPrice.mul(quantity);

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

      if (booking.event.eventDate <= new Date()) {
        throw new BadRequestError('Cannot cancel booking after the event has started');
      }

      await tx.$queryRaw`SELECT id FROM "events" WHERE id = ${booking.eventId} FOR UPDATE`;

      await tx.event.update({
        where: { id: booking.eventId },
        data: { availableSeats: { increment: booking.quantity } },
      });

      return tx.booking.update({
        where: { id: bookingId },
        data: {
          status: BookingStatus.CANCELLED,
          cancelledAt: new Date(),
        },
        include: { event: true },
      });
    }, TRANSACTION_OPTIONS);
  }
}

export const bookingsService = new BookingsService();
