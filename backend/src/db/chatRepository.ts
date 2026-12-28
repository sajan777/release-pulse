import { and, asc, desc, eq, inArray, lt } from "drizzle-orm";
import type { MessageRole, ToolCallStatus } from "../types/index.ts";
import db from "./connection.ts";
import {
  actionTickets,
  messages,
  threads,
  toolCallLogs,
  users,
} from "./schema.ts";

/** Ensures a user exists for the given email and returns the user row. */
export async function ensureUser(email: string) {
  const [inserted] = await db
    .insert(users)
    .values({ email })
    .onConflictDoNothing({ target: users.email })
    .returning();

  if (inserted) return inserted;

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!existing) {
    throw new Error(`Failed to resolve user for email: ${email}`);
  }

  return existing;
}

/** Fetches a single thread by ID, or returns null if not found. */
export async function getThreadById(threadId: string) {
  const [thread] = await db
    .select()
    .from(threads)
    .where(eq(threads.id, threadId))
    .limit(1);

  return thread ?? null;
}

/** Creates a new conversation thread for a user. */
export async function createThread(userId: string, title: string) {
  const [thread] = await db
    .insert(threads)
    .values({ userId, title })
    .returning();

  return thread;
}

/** Lists all messages in a thread ordered chronologically. */
export async function getThreadMessages(threadId: string) {
  return db
    .select()
    .from(messages)
    .where(eq(messages.threadId, threadId))
    .orderBy(asc(messages.createdAt));
}

/** Lists all tool call logs in a thread ordered chronologically. */
export async function getThreadToolCallLogs(threadId: string) {
  return db
    .select()
    .from(toolCallLogs)
    .where(eq(toolCallLogs.threadId, threadId))
    .orderBy(asc(toolCallLogs.createdAt));
}

/** Inserts a user, assistant, or system message in a thread. */
export async function createMessage(
  threadId: string,
  role: MessageRole,
  content: string,
) {
  const [message] = await db
    .insert(messages)
    .values({ threadId, role, content })
    .returning();

  return message;
}

/** Inserts a completed tool call log row into tool_call_logs. */
export async function createToolCallLog(params: {
  threadId: string;
  toolName: string;
  inputArgs: Record<string, unknown>;
  outputResult: Record<string, unknown>;
  status: Exclude<ToolCallStatus, "pending">;
  durationMs: number;
}) {
  const [log] = await db.insert(toolCallLogs).values(params).returning();

  return log;
}

/** Links tool call logs produced during a turn to the saved assistant message. */
export async function attachMessageToToolCallLogs(
  logIds: string[],
  messageId: string,
) {
  if (logIds.length === 0) return;

  await db
    .update(toolCallLogs)
    .set({ messageId })
    .where(inArray(toolCallLogs.id, logIds));
}

export async function findOpenTickets(serviceName: string) {
  if (!serviceName) return null;
  const normalizedService = serviceName.toLowerCase();

  const [existing] = await db
    .select()
    .from(actionTickets)
    .where(
      and(
        eq(actionTickets.serviceName, normalizedService),
        eq(actionTickets.status, "open"),
      ),
    )
    .limit(1);

  return existing ?? null;
}

export async function insertTicket(params: {
  ticketCode: string;
  serviceName: string;
  title: string;
  severity: "sev1" | "sev2" | "sev3";
  summary: string;
  recommendedAction: string;
  assignee?: string;
}) {
  const [created] = await db
    .insert(actionTickets)
    .values({
      ticketCode: params.ticketCode,
      serviceName: params.serviceName.toLowerCase(),
      title: params.title,
      severity: params.severity,
      summary: params.summary,
      recommendedAction: params.recommendedAction,
      assignee: params.assignee ?? "oncall-platform",
    })
    .returning();

  return created;
}

export async function listThreads({
  limit,
  cursor,
}: {
  limit: number;
  cursor?: string;
}) {
  const allThreads = await db
    .select()
    .from(threads)
    .where(cursor ? lt(threads.createdAt, new Date(cursor)) : undefined)
    .orderBy(desc(threads.createdAt))
    .limit(limit + 1);

  return allThreads;
}
