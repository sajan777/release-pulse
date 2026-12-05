import { tool } from "ai";
import { z } from "zod";

type ServiceTelemetry = {
  status: "healthy" | "degraded" | "down";
  errorRatePct: number;
  p95LatencyMs: number | null;
  activeRelease: string;
  recentDeploySha: string;
  failingSignal: string | null;
};

const SERVICE_REGISTRY: Record<string, ServiceTelemetry> = {
  "checkout-api": {
    status: "degraded",
    errorRatePct: 4.8,
    p95LatencyMs: 1420,
    activeRelease: "v2.18.4",
    recentDeploySha: "a91f3c2",
    failingSignal:
      "502 Bad Gateway spikes on POST /v1/checkout/confirm in ap-south-1",
  },
  "auth-gateway": {
    status: "healthy",
    errorRatePct: 0.04,
    p95LatencyMs: 62,
    activeRelease: "v4.3.1",
    recentDeploySha: "7c04b19",
    failingSignal: null,
  },
  "billing-worker": {
    status: "down",
    errorRatePct: 100,
    p95LatencyMs: null,
    activeRelease: "v1.42.0",
    recentDeploySha: "e32d810",
    failingSignal:
      "PostgreSQL connection pool exhausted after batch invoice migration",
  },
  "notifications-hub": {
    status: "healthy",
    errorRatePct: 0.12,
    p95LatencyMs: 145,
    activeRelease: "v3.9.2",
    recentDeploySha: "5f81d04",
    failingSignal: null,
  },
  "search-indexer": {
    status: "degraded",
    errorRatePct: 2.1,
    p95LatencyMs: 890,
    activeRelease: "v2.4.7",
    recentDeploySha: "c19a47e",
    failingSignal: "Consumer lag > 18,000 events on release-events topic",
  },
};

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
    const entry = SERVICE_REGISTRY[normalized];
    const checkedAt = new Date().toISOString();

    if (!entry) {
      return {
        serviceName: normalized,
        environment,
        status: "unknown",
        failingSignal: `Service "${serviceName}" not found in telemetry registry.`,
        availableServices: Object.keys(SERVICE_REGISTRY),
        checkedAt,
      };
    }

    return {
      serviceName: normalized,
      environment,
      ...entry,
      errorRatePct:
        environment === "staging"
          ? Number((entry.errorRatePct * 0.25).toFixed(2))
          : entry.errorRatePct,
      checkedAt,
    };
  },
});
