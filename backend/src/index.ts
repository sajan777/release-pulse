import cors from "cors";
import { sql } from "drizzle-orm";
import express from "express";
import { z } from "zod";
import { runChatTurn } from "./agent/chatService.ts";
import {
  createThread,
  ensureUser,
  getThreadById,
  getThreadMessages,
  getThreadToolCallLogs,
} from "./db/chatRepository.ts";
import db from "./db/connection.ts";
import env from "./env.ts";

const DEFAULT_DEMO_EMAIL = "demo@releasepulse.dev";

const app = express();

app.use(cors({ origin: env.FRONTEND_URL }));
app.use(express.json());

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, "Message is required"),
  threadId: z.string().uuid().optional(),
  userEmail: z.string().email().optional(),
});

const threadIdQuerySchema = z.string().uuid();

async function checkDatabaseConnection() {
  await db.execute(sql`select 1 as ok`);
}

app.get("/health", async (_req, res) => {
  try {
    await checkDatabaseConnection();
    res.json({
      ok: true,
      service: "release-pulse-backend",
      database: "connected",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database connection failed";
    res
      .status(500)
      .json({ ok: false, database: "disconnected", error: message });
  }
});

app.get("/api/chat", async (req, res) => {
  const rawThreadId =
    typeof req.query.threadId === "string" ? req.query.threadId : undefined;

  try {
    if (!rawThreadId) {
      await checkDatabaseConnection();
      res.json({
        ok: true,
        service: "release-pulse-backend",
        endpoint: "/api/chat",
        database: "connected",
      });
      return;
    }

    const parsedThreadId = threadIdQuerySchema.safeParse(rawThreadId);
    if (!parsedThreadId.success) {
      res.status(400).json({
        ok: false,
        error: "Invalid threadId query parameter",
      });
      return;
    }

    const thread = await getThreadById(parsedThreadId.data);
    if (!thread) {
      res.status(404).json({ ok: false, error: "Thread not found" });
      return;
    }

    const [messages, toolCallLogs] = await Promise.all([
      getThreadMessages(thread.id),
      getThreadToolCallLogs(thread.id),
    ]);

    res.json({
      ok: true,
      thread,
      messages,
      toolCallLogs,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database request failed";
    res
      .status(500)
      .json({ ok: false, database: "disconnected", error: message });
  }
});

app.post("/api/chat", async (req, res) => {
  const parsed = chatRequestSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: "Invalid request payload",
      issues: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  if (!env.GEMINI_API_KEY) {
    res.status(503).json({
      ok: false,
      error:
        "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to backend/.env.",
    });
    return;
  }

  try {
    const user = await ensureUser(parsed.data.userEmail ?? DEFAULT_DEMO_EMAIL);
    const thread = parsed.data.threadId
      ? await getThreadById(parsed.data.threadId)
      : await createThread(user.id, parsed.data.message.slice(0, 80));

    if (!thread) {
      res.status(404).json({ ok: false, error: "Thread not found" });
      return;
    }

    const result = await runChatTurn({
      threadId: thread.id,
      userMessage: parsed.data.message,
    });

    res.json({
      ok: true,
      ...result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Agent execution failed";
    res.status(500).json({ ok: false, error: message });
  }
});

app.listen(env.PORT, () => {
  console.log(`ReleasePulse backend listening on http://localhost:${env.PORT}`);
});
