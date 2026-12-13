import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { SearchEventsQuery } from './events.validation';

export interface CreateEventRecord {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  eventDate: Date;
  ticketPrice: Prisma.Decimal | number | string;
  totalSeats: number;
  availableSeats: number;
}

export class EventsRepository {
  async findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { eventCode } });
  }

  async create(data: CreateEventRecord): Promise<Event> {
    return prisma.event.create({ data });
  }

  async findUpcoming(includePast = false): Promise<Event[]> {
    const where: Prisma.EventWhereInput = includePast
      ? {}
      : { eventDate: { gt: new Date() } };

    return prisma.event.findMany({
      where,
      orderBy: { eventDate: 'asc' },
    });
  }

  async search(query: SearchEventsQuery): Promise<Event[]> {
    const filters: Prisma.EventWhereInput[] = [];

    if (query.includePast !== 'true') {
      filters.push({ eventDate: { gt: new Date() } });
    }

    if (query.q) {
      filters.push({
        OR: [
          { name: { contains: query.q, mode: 'insensitive' } },
          { description: { contains: query.q, mode: 'insensitive' } },
          { venue: { contains: query.q, mode: 'insensitive' } },
          { eventCode: { contains: query.q, mode: 'insensitive' } },
        ],
      });
    }

    if (query.name) {
      filters.push({ name: { contains: query.name, mode: 'insensitive' } });
    }

    if (query.venue) {
      filters.push({ venue: { contains: query.venue, mode: 'insensitive' } });
    }

    if (query.category) {
      filters.push({ category: { contains: query.category, mode: 'insensitive' } });
    }

    if (query.startDate) {
      filters.push({ eventDate: { gte: query.startDate } });
    }

    if (query.endDate) {
      filters.push({ eventDate: { lte: query.endDate } });
    }

    if (query.minPrice !== undefined) {
      filters.push({ ticketPrice: { gte: query.minPrice } });
    }

    if (query.maxPrice !== undefined) {
      filters.push({ ticketPrice: { lte: query.maxPrice } });
    }

    return prisma.event.findMany({
      where: filters.length > 0 ? { AND: filters } : {},
      orderBy: { eventDate: 'asc' },
    });
  }

  async updateById(id: string, data: Prisma.EventUpdateInput): Promise<Event> {
    return prisma.event.update({ where: { id }, data });
  }

  async incrementSeats(id: string, seats: number): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data: {
        totalSeats: { increment: seats },
        availableSeats: { increment: seats },
      },
    });
  }

  async countBookings(eventId: string): Promise<number> {
    return prisma.booking.count({ where: { eventId } });
  }

  async deleteById(id: string): Promise<void> {
    await prisma.event.delete({ where: { id } });
  }
}

export const eventsRepository = new EventsRepository();
