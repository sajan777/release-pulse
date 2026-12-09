import { tool } from "ai";
import { z } from "zod";
import {
  findServiceByName,
  listAllServices,
} from "../../db/serviceRepository.ts";

export const fetchServiceHealth = tool({
  description:
    "Fetch current prod or staging health telemetry, error rate, p95 latency, active release version, and failing signals for a microservice.",
  inputSchema: z.object({
    serviceName: z
      .string()
      .trim()
      .min(1)
      .describe(
        "Microservice name (e.g. checkout-api, auth-gateway, billing-worker, notifications-hub, search-indexer)",
      ),
    environment: z
      .enum(["prod", "staging"])
      .default("prod")
      .describe("Deployment environment to check"),
  }),
  execute: async ({ serviceName, environment }) => {
    const normalized = serviceName.toLowerCase();
    const entry = await findServiceByName(normalized);
    const checkedAt = new Date().toISOString();

    if (!entry) {
      const available = await listAllServices();
      return {
        serviceName: normalized,
        environment,
        status: "unknown",
        failingSignal: `Service "${serviceName}" not found in telemetry registry.`,
        availableServices: available.map((s) => s.serviceName),
        checkedAt,
      };
    }

    const { errorRatePct, ...restMetadata } = entry.metadata;

    return {
      serviceName: entry.serviceName,
      environment,
      status: entry.status,
      failingSignal: entry.failingSignal,
      ...restMetadata,
      errorRatePct:
        environment === "staging"
          ? Number((errorRatePct * 0.25).toFixed(2))
          : errorRatePct,
      checkedAt,
    };
  },
});
