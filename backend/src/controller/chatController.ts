import { sql } from "drizzle-orm";
import type { Request, Response } from "express";
import { z } from "zod";
import { runChatTurn } from "../agent/chatService.ts";
import {
  createThread,
  ensureUser,
  getThreadById,
  getThreadMessages,
  getThreadToolCallLogs,
} from "../db/chatRepository.ts";
import db from "../db/connection.ts";
import env from "../env.ts";
import { AppError } from "../middleware/errorHandler.ts";

const DEFAULT_DEMO_EMAIL = "demo@releasepulse.dev";
const uuidSchema = z.string().uuid();

async function fetchThreadPayload(threadId: string) {
  const thread = await getThreadById(threadId);
  if (!thread) {
    throw new AppError(404, "Thread not found");
  }

  const [messages, toolCallLogs] = await Promise.all([
    getThreadMessages(thread.id),
    getThreadToolCallLogs(thread.id),
  ]);

  return { ok: true, thread, messages, toolCallLogs };
}

export async function getChatHealth(req: Request, res: Response) {
  const rawThreadId =
    typeof req.query.threadId === "string" ? req.query.threadId : undefined;

  if (rawThreadId) {
    const parsed = uuidSchema.safeParse(rawThreadId);
    if (!parsed.success) {
      throw new AppError(400, "Invalid threadId query parameter");
    }
    const payload = await fetchThreadPayload(parsed.data);
    res.json(payload);
    return;
  }

  await db.execute(sql`select 1 as ok`);
  res.json({
    ok: true,
    service: "release-pulse-backend",
    endpoint: "/api/chat",
    database: "connected",
  });
}

export async function getChatByThreadId(req: Request, res: Response) {
  const threadId = String(req.params.threadId);
  const payload = await fetchThreadPayload(threadId);
  res.json(payload);
}

export async function createChatMessage(req: Request, res: Response) {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(
      503,
      "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to backend/.env.",
    );
  }

  const { message, threadId, userEmail } = req.body as {
    message: string;
    threadId?: string;
    userEmail?: string;
  };

  const user = await ensureUser(userEmail ?? DEFAULT_DEMO_EMAIL);
  const thread = threadId
    ? await getThreadById(threadId)
    : await createThread(user.id, message.slice(0, 80));

  if (!thread) {
    throw new AppError(404, "Thread not found");
  }

  const result = await runChatTurn({
    threadId: thread.id,
    userMessage: message,
  });

  res.json({
    ok: true,
    ...result,
  });
}
