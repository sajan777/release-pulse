import type { Request, Response } from "express";
import {
  deleteTicket,
  listTickets,
  updateTicket,
} from "../db/ticketRepository.ts";
import { AppError } from "../middleware/errorHandler.ts";
import type { ListTicketsParams, UpdateTicketInput } from "../types/index.ts";

export async function getTickets(_req: Request, res: Response) {
  const query = res.locals.query as ListTicketsParams;
  const result = await listTickets(query);
  res.json({ ok: true, ...result });
}

export async function patchTicket(req: Request, res: Response) {
  const id = String(req.params.id);
  const updates = req.body as UpdateTicketInput;
  const ticket = await updateTicket(id, updates);

  if (!ticket) {
    throw new AppError(404, "Ticket not found");
  }

  res.json({ ok: true, ticket });
}

export async function removeTicket(req: Request, res: Response) {
  const id = String(req.params.id);
  const ticket = await deleteTicket(id);

  if (!ticket) {
    throw new AppError(404, "Ticket not found");
  }

  res.json({ ok: true, ticket });
}
