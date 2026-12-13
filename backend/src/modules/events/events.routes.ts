import { Role } from '@prisma/client';
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validate';
import {
  addSeats,
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  searchEvents,
  updateEvent,
} from './events.controller';
import {
  addSeatsSchema,
  createEventSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from './events.validation';

const eventsRouter = Router();

eventsRouter.get('/search', validateRequest(searchEventsQuerySchema, 'query'), searchEvents);
eventsRouter.get('/', validateRequest(listEventsQuerySchema, 'query'), listEvents);
eventsRouter.get('/:id', getEventById);

eventsRouter.post(
  '/',
  authenticate,
  authorize(Role.ADMIN),
  validateRequest(createEventSchema),
  createEvent,
);
eventsRouter.put(
  '/:id',
  authenticate,
  authorize(Role.ADMIN),
  validateRequest(updateEventSchema),
  updateEvent,
);
eventsRouter.delete('/:id', authenticate, authorize(Role.ADMIN), deleteEvent);
eventsRouter.post(
  '/:id/add-seats',
  authenticate,
  authorize(Role.ADMIN),
  validateRequest(addSeatsSchema),
  addSeats,
);

export { eventsRouter };
