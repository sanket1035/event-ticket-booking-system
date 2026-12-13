import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { eventsService } from './events.service';
import {
  AddSeatsInput,
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from './events.validation';

export const createEvent = asyncHandler(async (req: Request, res: Response) => {
  const event = await eventsService.createEvent(req.body as CreateEventInput);
  res.status(201).json({ event });
});

export const listEvents = asyncHandler(async (req: Request, res: Response) => {
  const includePast = (req.query as { includePast?: string }).includePast === 'true';
  const events = await eventsService.listEvents(includePast);
  res.status(200).json({ events });
});

export const getEventById = asyncHandler(async (req: Request, res: Response) => {
  const event = await eventsService.getEventById(req.params.id);
  res.status(200).json({ event });
});

export const searchEvents = asyncHandler(async (req: Request, res: Response) => {
  const events = await eventsService.searchEvents(req.query as unknown as SearchEventsQuery);
  res.status(200).json({ events });
});

export const updateEvent = asyncHandler(async (req: Request, res: Response) => {
  const event = await eventsService.updateEvent(req.params.id, req.body as UpdateEventInput);
  res.status(200).json({ event });
});

export const addSeats = asyncHandler(async (req: Request, res: Response) => {
  const { seats } = req.body as AddSeatsInput;
  const event = await eventsService.addSeats(req.params.id, seats);
  res.status(200).json({ event });
});

export const deleteEvent = asyncHandler(async (req: Request, res: Response) => {
  await eventsService.deleteEvent(req.params.id);
  res.status(200).json({ message: 'Event deleted successfully' });
});
