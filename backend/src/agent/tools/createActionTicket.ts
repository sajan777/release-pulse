import { tool } from "ai";
import { z } from "zod";
import { findOpenTickets, insertTicket } from "../../db/chatRepository.ts";

export const createActionTicket = tool({
  description:
    "Create an engineering incident or remediation action ticket for an unhealthy or degraded service.",
  inputSchema: z.object({
    title: z.string().trim().min(3).describe("Short actionable ticket title"),
    serviceName: z.string().trim().min(1).describe("Affected service name"),
    severity: z
      .enum(["sev1", "sev2", "sev3"])
      .describe(
        "Incident severity: sev1 (down), sev2 (degraded), sev3 (minor)",
      ),
    summary: z
      .string()
      .trim()
      .min(5)
      .describe("Observed metrics, error signals, and release version"),
    recommendedAction: z
      .string()
      .trim()
      .min(3)
      .describe("Concrete mitigation or rollback step"),
    assignee: z
      .string()
      .trim()
      .optional()
      .describe("Optional engineer or team handle"),
  }),
  execute: async ({
    title,
    serviceName,
    severity,
    summary,
    recommendedAction,
    assignee,
  }) => {
    const existing = await findOpenTickets(serviceName);
    if (existing) {
      return {
        alreadyExists: true,
        ticketId: existing.ticketCode,
        status: existing.status,
        ticket: existing,
        message: `An open ticket (${existing.ticketCode}) already exists for ${existing.serviceName}.`,
      };
    }

    const ticketNumber = Math.floor(1000 + Math.random() * 9000);
    const created = await insertTicket({
      ticketCode: `RP-${ticketNumber}`,
      serviceName,
      title,
      severity,
      summary,
      recommendedAction,
      assignee,
    });

    return {
      alreadyExists: false,
      ticketId: created.ticketCode,
      status: created.status,
      ticket: created,
    };
  },
});
