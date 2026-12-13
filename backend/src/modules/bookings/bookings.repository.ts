import { Booking, Event } from '@prisma/client';
import { prisma } from '../../config/prisma';

export type BookingWithEvent = Booking & { event: Event };

export class BookingsRepository {
  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }
}

export const bookingsRepository = new BookingsRepository();
