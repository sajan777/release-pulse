import cors from "cors";
import { sql } from "drizzle-orm";
import express from "express";
import helmet from "helmet";
import db from "./db/connection.ts";
import env from "./env.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import chatRoutes from "./routes/chatRoutes.ts";
import serviceRoutes from "./routes/serviceRoutes.ts";
import ticketRoutes from "./routes/ticketRoutes.ts";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.FRONTEND_URL }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", async (_req, res) => {
  await db.execute(sql`select 1 as ok`);
  res.json({
    ok: true,
    service: "release-pulse-backend",
    database: "connected",
  });
});

app.use("/api/chat", chatRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/tickets", ticketRoutes);

app.use(errorHandler);

export default app;
