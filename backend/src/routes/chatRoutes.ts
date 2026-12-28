import { Router } from "express";
import { z } from "zod";
import {
  createChatMessage,
  getChatByThreadId,
  getChatHealth,
  streamChatMessage,
  getThreads,
} from "../controller/chatController.ts";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validation.ts";

const router = Router();

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, "Message is required"),
  threadId: z.uuid().optional(),
  userEmail: z.email().optional(),
});

const threadParamsSchema = z.object({
  threadId: z.uuid("Invalid threadId parameter"),
});

const allthreadsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(5),
  cursor: z.iso.datetime().optional(),
});

router.get("/", getChatHealth);
router.get("/threads", validateQuery(allthreadsSchema), getThreads);
router.get("/:threadId", validateParams(threadParamsSchema), getChatByThreadId);
router.post("/", validateBody(chatRequestSchema), createChatMessage);
router.post("/stream", validateBody(chatRequestSchema), streamChatMessage);

export default router;
