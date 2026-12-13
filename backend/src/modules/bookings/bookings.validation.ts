import { z } from 'zod';

export const OFFER_TYPES = ['EARLY_BIRD', 'GROUP_10', 'STUDENT_ID'] as const;
export type OfferType = (typeof OFFER_TYPES)[number];

export const bookTicketsSchema = z.object({
  quantity: z
    .number({
      required_error: 'Ticket quantity is required',
      invalid_type_error: 'Ticket quantity must be a whole number',
    })
    .int('Ticket quantity must be a whole number')
    .min(1, 'Ticket quantity must be at least 1'),
  offerType: z.enum(OFFER_TYPES).optional().default('EARLY_BIRD'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
