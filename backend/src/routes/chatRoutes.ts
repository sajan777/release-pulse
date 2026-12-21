import { Router } from "express";
import { z } from "zod";
import {
  createChatMessage,
  getChatByThreadId,
  getChatHealth,
  streamChatMessage,
} from "../controller/chatController.ts";
import { validateBody, validateParams } from "../middleware/validation.ts";

const router = Router();

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, "Message is required"),
  threadId: z.string().uuid().optional(),
  userEmail: z.string().email().optional(),
});

const threadParamsSchema = z.object({
  threadId: z.string().uuid("Invalid threadId parameter"),
});

router.get("/", getChatHealth);
router.get("/:threadId", validateParams(threadParamsSchema), getChatByThreadId);
router.post("/", validateBody(chatRequestSchema), createChatMessage);
router.post("/stream", validateBody(chatRequestSchema), streamChatMessage);
router.g;

export default router;
