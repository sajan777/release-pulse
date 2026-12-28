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
  listThreads,
} from "../db/chatRepository.ts";
import db from "../db/connection.ts";
import env from "../env.ts";
import { AppError } from "../middleware/errorHandler.ts";

const DEFAULT_DEMO_EMAIL = "demo@releasepulse.dev";
const uuidSchema = z.string().uuid();

interface ChatRequestBody {
  message: string;
  threadId?: string;
  userEmail?: string;
}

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

async function resolveChatContext(body: ChatRequestBody) {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(
      503,
      "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to backend/.env.",
    );
  }

  const user = await ensureUser(body.userEmail ?? DEFAULT_DEMO_EMAIL);
  const thread = body.threadId
    ? await getThreadById(body.threadId)
    : await createThread(user.id, body.message.slice(0, 80));

  if (!thread) {
    throw new AppError(404, "Thread not found");
  }

  return { thread, message: body.message };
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
  const { thread, message } = await resolveChatContext(
    req.body as ChatRequestBody,
  );

  const result = await runChatTurn({
    threadId: thread.id,
    userMessage: message,
  });

  res.json({
    ok: true,
    ...result,
  });
}

export async function streamChatMessage(req: Request, res: Response) {
  const { thread, message } = await resolveChatContext(
    req.body as ChatRequestBody,
  );

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const sendEvent = (event: string, data: unknown) => {
    if (!res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    }
  };

  const abortController = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  try {
    sendEvent("thread", { threadId: thread.id });

    const result = await runChatTurn({
      threadId: thread.id,
      userMessage: message,
      abortSignal: abortController.signal,
      onToken: (text) => sendEvent("token", { text }),
      onToolCallStart: (toolName, args) =>
        sendEvent("tool_start", { toolName, args }),
      onToolCallEnd: (toolCall) => sendEvent("tool_end", toolCall),
    });

    if (!abortController.signal.aborted) {
      sendEvent("done", result);
    }
  } catch (error) {
    if (!abortController.signal.aborted) {
      const errorMessage =
        error instanceof Error ? error.message : "Agent streaming failed";
      sendEvent("error", { error: errorMessage });
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}

export async function getThreads(req: Request, res: Response) {
  const { limit, cursor } = res.locals.query as {
    limit: number;
    cursor?: string;
  };
  const rows = await listThreads({
    limit,
    cursor,
  });

  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore
    ? items[items.length - 1].createdAt.toISOString()
    : null;

  res.json({ ok: true, threads: items, hasMore, nextCursor });
}
