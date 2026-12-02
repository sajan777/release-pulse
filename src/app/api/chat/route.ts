import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { z } from "zod";
import { db } from "@/db/connection";

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, "Message is required"),
  threadId: z.string().uuid().optional(),
});

async function checkDatabaseConnection() {
  await db.execute(sql`select 1 as ok`);
}

/** Health check for the /api/chat endpoint and PostgreSQL connection. */
export async function GET() {
  await connection();

  try {
    await checkDatabaseConnection();

    return Response.json({
      ok: true,
      service: "release-pulse",
      endpoint: "/api/chat",
      database: "connected",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database connection failed";

    return Response.json(
      { ok: false, database: "disconnected", error: message },
      { status: 500 },
    );
  }
}

/** Skeleton POST handler validating input and verifying PostgreSQL connectivity. */
export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "Invalid JSON request body" },
      { status: 400 },
    );
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        ok: false,
        error: "Invalid request payload",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    await checkDatabaseConnection();

    return Response.json({
      ok: true,
      database: "connected",
      threadId: parsed.data.threadId ?? null,
      receivedMessage: parsed.data.message,
      reply:
        "ReleasePulse /api/chat skeleton is connected to PostgreSQL and ready for agent integration.",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Database connection failed";

    return Response.json(
      { ok: false, database: "disconnected", error: message },
      { status: 500 },
    );
  }
}
