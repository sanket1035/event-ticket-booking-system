import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { cancelBooking, getMyBookings } from './bookings.controller';

const bookingsRouter = Router();

bookingsRouter.get('/me', authenticate, getMyBookings);
bookingsRouter.post('/:id/cancel', authenticate, cancelBooking);

export { bookingsRouter };
