import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import type { ListTicketsParams, UpdateTicketInput } from "../types/index.ts";
import db from "./connection.ts";
import { actionTickets } from "./schema.ts";

/** Lists action tickets with optional filtering, search, and pagination. */
export async function listTickets(params: ListTicketsParams) {
  const conditions: SQL[] = [];

  if (params.status) {
    conditions.push(eq(actionTickets.status, params.status));
  }
  if (params.severity) {
    conditions.push(eq(actionTickets.severity, params.severity));
  }
  if (params.search) {
    const pattern = `%${params.search}%`;
    const searchCondition = or(
      ilike(actionTickets.ticketCode, pattern),
      ilike(actionTickets.serviceName, pattern),
      ilike(actionTickets.title, pattern),
    );
    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const offset = (params.page - 1) * params.limit;

  const [items, [{ total }]] = await Promise.all([
    db
      .select()
      .from(actionTickets)
      .where(whereClause)
      .orderBy(desc(actionTickets.createdAt))
      .limit(params.limit)
      .offset(offset),
    db.select({ total: count() }).from(actionTickets).where(whereClause),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / params.limit));

  return {
    items,
    total,
    page: params.page,
    limit: params.limit,
    totalPages,
  };
}

/** Updates a ticket by ID, returning null if it does not exist. */
export async function updateTicket(id: string, updates: UpdateTicketInput) {
  const [updated] = await db
    .update(actionTickets)
    .set(updates)
    .where(eq(actionTickets.id, id))
    .returning();

  return updated ?? null;
}

/** Deletes a ticket by ID, returning null if it does not exist. */
export async function deleteTicket(id: string) {
  const [deleted] = await db
    .delete(actionTickets)
    .where(eq(actionTickets.id, id))
    .returning();

  return deleted ?? null;
}
