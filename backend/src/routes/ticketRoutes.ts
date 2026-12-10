import { Router } from "express";
import { z } from "zod";
import {
  getTickets,
  patchTicket,
  removeTicket,
} from "../controller/ticketController.ts";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middleware/validation.ts";

const router = Router();

const ticketQuerySchema = z.object({
  status: z.enum(["open", "resolved"]).optional(),
  severity: z.enum(["sev1", "sev2", "sev3"]).optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const ticketIdParamSchema = z.object({
  id: z.string().uuid("Invalid ticket id"),
});

const updateTicketSchema = z
  .object({
    status: z.enum(["open", "resolved"]).optional(),
    severity: z.enum(["sev1", "sev2", "sev3"]).optional(),
    title: z.string().trim().min(3).optional(),
    summary: z.string().trim().min(5).optional(),
    recommendedAction: z.string().trim().min(3).optional(),
    assignee: z.string().trim().min(1).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

router.get("/", validateQuery(ticketQuerySchema), getTickets);
router.patch(
  "/:id",
  validateParams(ticketIdParamSchema),
  validateBody(updateTicketSchema),
  patchTicket,
);
router.delete("/:id", validateParams(ticketIdParamSchema), removeTicket);

export default router;
