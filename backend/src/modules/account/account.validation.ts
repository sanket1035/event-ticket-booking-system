import { z } from 'zod';

export const withdrawSchema = z.object({
  amount: z
    .number({
      required_error: 'Withdrawal amount is required',
      invalid_type_error: 'Withdrawal amount must be a number',
    })
    .positive('Withdrawal amount must be greater than zero')
    .finite('Withdrawal amount must be finite'),
});

export type WithdrawInput = z.infer<typeof withdrawSchema>;
