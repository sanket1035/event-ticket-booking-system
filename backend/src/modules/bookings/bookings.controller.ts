import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { UnauthorizedError } from '../../utils/errors';
import { bookingsService } from './bookings.service';
import { BookTicketsInput } from './bookings.validation';

export const bookTickets = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const { quantity, offerType } = req.body as BookTicketsInput;
  const booking = await bookingsService.bookTickets(
    req.user.userId,
    req.params.id,
    quantity,
    offerType,
  );
  res.status(201).json({ booking });
});

export const getMyBookings = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const bookings = await bookingsService.getMyBookings(req.user.userId);
  res.status(200).json({ bookings });
});

export const cancelBooking = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  const booking = await bookingsService.cancelBooking(req.user.userId, req.params.id);
  res.status(200).json({ booking });
});
