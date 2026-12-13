import { z } from 'zod';

const emptyStringToUndefined = (val: unknown) =>
  typeof val === 'string' && val.trim() === '' ? undefined : val;

const optionalNumberQuery = (minVal = 0) =>
  z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().min(minVal, `Must be at least ${minVal}`).optional(),
  );

const optionalDateQuery = () =>
  z.preprocess(
    emptyStringToUndefined,
    z.coerce.date({ invalid_type_error: 'Invalid date format' }).optional(),
  );

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code is required').max(50),
  name: z.string().trim().min(2, 'Event name is required').max(150),
  description: z.string().trim().max(2000).optional().default(''),
  venue: z.string().trim().min(2, 'Venue is required').max(200),
  category: z.string().trim().min(2, 'Category is required').max(80),
  eventDate: z.coerce.date({ invalid_type_error: 'Valid event date is required' }),
  ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative'),
  totalSeats: z
    .number()
    .int('Total seats must be a whole number')
    .min(1, 'Total seats must be at least 1'),
});

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(2).max(50).optional(),
    name: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().max(2000).optional(),
    venue: z.string().trim().min(2).max(200).optional(),
    category: z.string().trim().min(2).max(80).optional(),
    eventDate: z.coerce.date({ invalid_type_error: 'Valid event date is required' }).optional(),
    ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative').optional(),
    totalSeats: z
      .number()
      .int('Total seats must be a whole number')
      .min(1, 'Total seats must be at least 1')
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a whole number' })
    .int('Seats must be a whole number')
    .min(1, 'Must add at least 1 seat'),
});

export const listEventsQuerySchema = z.object({
  includePast: z.preprocess(
    emptyStringToUndefined,
    z.enum(['true', 'false']).optional().default('false'),
  ),
});

export const searchEventsQuerySchema = z
  .object({
    q: z.preprocess(emptyStringToUndefined, z.string().trim().optional()),
    name: z.preprocess(emptyStringToUndefined, z.string().trim().optional()),
    venue: z.preprocess(emptyStringToUndefined, z.string().trim().optional()),
    category: z.preprocess(emptyStringToUndefined, z.string().trim().optional()),
    startDate: optionalDateQuery(),
    endDate: optionalDateQuery(),
    minPrice: optionalNumberQuery(0),
    maxPrice: optionalNumberQuery(0),
    includePast: z.preprocess(
      emptyStringToUndefined,
      z.enum(['true', 'false']).optional().default('false'),
    ),
  })
  .refine(
    (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { message: 'minPrice cannot exceed maxPrice' },
  )
  .refine(
    (q) => q.startDate === undefined || q.endDate === undefined || q.startDate <= q.endDate,
    { message: 'startDate cannot be after endDate' },
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
