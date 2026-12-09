import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  integer,
} from "drizzle-orm/pg-core";
import type { ServiceMetadata } from "../types/index.ts";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const threads = pgTable("threads", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  threadId: uuid("thread_id")
    .references(() => threads.id, { onDelete: "cascade" })
    .notNull(),
  role: text("role", { enum: ["user", "assistant", "system"] }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const toolCallLogs = pgTable("tool_call_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  threadId: uuid("thread_id")
    .references(() => threads.id, { onDelete: "cascade" })
    .notNull(),
  messageId: uuid("message_id").references(() => messages.id, {
    onDelete: "cascade",
  }),
  toolName: text("tool_name").notNull(),
  inputArgs: jsonb("input_args").notNull(),
  outputResult: jsonb("output_result"),
  status: text("status", { enum: ["pending", "success", "error"] }).notNull(),
  durationMs: integer("duration_ms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const actionTickets = pgTable("action_tickets", {
  id: uuid("id").defaultRandom().primaryKey(),
  ticketCode: text("ticket_code").notNull().unique(),
  serviceName: text("service_name").notNull(),
  title: text("title").notNull(),
  severity: text("severity", { enum: ["sev1", "sev2", "sev3"] }).notNull(),
  status: text("status", { enum: ["open", "resolved"] })
    .default("open")
    .notNull(),
  summary: text("summary").notNull(),
  recommendedAction: text("recommended_action").notNull(),
  assignee: text("assignee").default("oncall-platform").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const services = pgTable("services", {
  id: uuid("id").defaultRandom().primaryKey(),
  serviceName: text("service_name").notNull().unique(),
  environment: text("environment").default("prod").notNull(),
  status: text("status", { enum: ["healthy", "degraded", "down"] }).notNull(),
  failingSignal: text("failing_signal"),
  metadata: jsonb("metadata").$type<ServiceMetadata>().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
