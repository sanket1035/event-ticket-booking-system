import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { BadRequestError, ConflictError, NotFoundError } from '../../utils/errors';
import { EventsRepository, eventsRepository } from './events.repository';
import {
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from './events.validation';

export class EventsService {
  constructor(private readonly repository: EventsRepository = eventsRepository) {}

  async createEvent(input: CreateEventInput): Promise<Event> {
    const existing = await this.repository.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError(`Event with code "${input.eventCode}" already exists`);
    }

    return this.repository.create({
      eventCode: input.eventCode,
      name: input.name,
      description: input.description ?? '',
      venue: input.venue,
      category: input.category,
      eventDate: input.eventDate,
      ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)),
      totalSeats: input.totalSeats,
      availableSeats: input.totalSeats,
    });
  }

  async listEvents(includePast = false): Promise<Event[]> {
    return this.repository.findUpcoming(includePast);
  }

  async getEventById(id: string): Promise<Event> {
    const event = await this.repository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  async searchEvents(query: SearchEventsQuery): Promise<Event[]> {
    return this.repository.search(query);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.event.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundError('Event not found');
      }

      if (input.eventCode && input.eventCode !== existing.eventCode) {
        const collision = await tx.event.findUnique({
          where: { eventCode: input.eventCode },
        });
        if (collision) {
          throw new ConflictError(`Event with code "${input.eventCode}" already exists`);
        }
      }

      let nextAvailableSeats = existing.availableSeats;
      if (input.totalSeats !== undefined) {
        const bookedSeats = existing.totalSeats - existing.availableSeats;
        if (input.totalSeats < bookedSeats) {
          throw new BadRequestError(
            `Cannot reduce total seats below already booked seats (${bookedSeats})`,
          );
        }
        nextAvailableSeats = input.totalSeats - bookedSeats;
      }

      return tx.event.update({
        where: { id },
        data: {
          ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.venue !== undefined ? { venue: input.venue } : {}),
          ...(input.category !== undefined ? { category: input.category } : {}),
          ...(input.eventDate !== undefined ? { eventDate: input.eventDate } : {}),
          ...(input.ticketPrice !== undefined
            ? { ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)) }
            : {}),
          ...(input.totalSeats !== undefined
            ? { totalSeats: input.totalSeats, availableSeats: nextAvailableSeats }
            : {}),
        },
      });
    });
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    return this.repository.incrementSeats(id, seats);
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const bookingCount = await this.repository.countBookings(id);
    if (bookingCount > 0) {
      throw new ConflictError('Cannot delete an event that has existing bookings');
    }

    await this.repository.deleteById(id);
  }
}

export const eventsService = new EventsService();
