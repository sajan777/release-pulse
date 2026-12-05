import { tool } from "ai";
import { z } from "zod";

export const createActionTicket = tool({
  description:
    "Create an engineering incident or remediation action ticket for an unhealthy or degraded service.",
  inputSchema: z.object({
    title: z.string().trim().min(3).describe("Short actionable ticket title"),
    serviceName: z.string().trim().min(1).describe("Affected service name"),
    severity: z
      .enum(["sev1", "sev2", "sev3"])
      .describe("Incident severity: sev1 (down), sev2 (degraded), sev3 (minor)"),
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
    const ticketNumber = Math.floor(1000 + Math.random() * 9000);

    return {
      ticketId: `RP-${ticketNumber}`,
      status: "open",
      title,
      serviceName: serviceName.toLowerCase(),
      severity,
      summary,
      recommendedAction,
      assignee: assignee ?? "oncall-platform",
      createdAt: new Date().toISOString(),
    };
  },
});
