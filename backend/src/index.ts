import cors from "cors";
import { sql } from "drizzle-orm";
import express from "express";
import { z } from "zod";
import db from "./db/connection.ts";
import env from "./env.ts";

const app = express();

app.use(cors({ origin: env.FRONTEND_URL }));
app.use(express.json());

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, "Message is required"),
  threadId: z.string().uuid().optional(),
});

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
    res.status(500).json({ ok: false, database: "disconnected", error: message });
  }
});

app.get("/api/chat", async (_req, res) => {
  try {
    await checkDatabaseConnection();
    res.json({
      ok: true,
      service: "release-pulse-backend",
      endpoint: "/api/chat",
      database: "connected",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database connection failed";
    res.status(500).json({ ok: false, database: "disconnected", error: message });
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

  try {
    await checkDatabaseConnection();

    // TODO (Week 2): Replace this skeleton with your while-loop Gemini agent
    // calling fetchServiceHealth + createActionTicket and logging to Postgres.
    res.json({
      ok: true,
      database: "connected",
      threadId: parsed.data.threadId ?? null,
      receivedMessage: parsed.data.message,
      reply:
        "Express backend is connected to PostgreSQL. Plug your Week 2 agent loop into src/agent/.",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database connection failed";
    res.status(500).json({ ok: false, database: "disconnected", error: message });
  }
});

app.listen(env.PORT, () => {
  console.log(`ReleasePulse backend listening on http://localhost:${env.PORT}`);
});
