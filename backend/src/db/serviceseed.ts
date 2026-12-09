import db from "./connection.ts";
import { services } from "./schema.ts";

const SEED_SERVICES = [
  {
    serviceName: "checkout-api",
    environment: "prod",
    status: "degraded" as const,
    failingSignal:
      "502 Bad Gateway spikes on POST /v1/checkout/confirm in ap-south-1",
    metadata: {
      errorRatePct: 4.8,
      p95LatencyMs: 1420,
      activeRelease: "v2.18.4",
      recentDeploySha: "a91f3c2",
    },
  },
  {
    serviceName: "billing-worker",
    environment: "prod",
    status: "down" as const,
    failingSignal:
      "PostgreSQL connection pool exhausted after batch invoice migration",
    metadata: {
      errorRatePct: 100,
      p95LatencyMs: null,
      activeRelease: "v1.42.0",
      recentDeploySha: "e32d810",
    },
  },
  {
    serviceName: "search-indexer",
    environment: "prod",
    status: "degraded" as const,
    failingSignal: "Consumer lag > 18,000 events on release-events topic",
    metadata: {
      errorRatePct: 2.1,
      p95LatencyMs: 890,
      activeRelease: "v2.4.7",
      recentDeploySha: "c19a47e",
    },
  },
  {
    serviceName: "auth-gateway",
    environment: "prod",
    status: "healthy" as const,
    failingSignal: null,
    metadata: {
      errorRatePct: 0.04,
      p95LatencyMs: 62,
      activeRelease: "v4.3.1",
      recentDeploySha: "7c04b19",
    },
  },
  {
    serviceName: "notifications-hub",
    environment: "prod",
    status: "healthy" as const,
    failingSignal: null,
    metadata: {
      errorRatePct: 0.12,
      p95LatencyMs: 145,
      activeRelease: "v3.9.2",
      recentDeploySha: "5f81d04",
    },
  },
  {
    serviceName: "payments-ledger",
    environment: "prod",
    status: "degraded" as const,
    failingSignal:
      "Idempotency lock contention causing 409/504 timeouts on /v2/ledger/commit",
    metadata: {
      errorRatePct: 3.4,
      p95LatencyMs: 1850,
      activeRelease: "v5.1.0",
      recentDeploySha: "9d2b741",
    },
  },
  {
    serviceName: "webhook-dispatcher",
    environment: "prod",
    status: "down" as const,
    failingSignal:
      "Redis queue OOM errors blocking outbound webhook deliveries",
    metadata: {
      errorRatePct: 96.5,
      p95LatencyMs: null,
      activeRelease: "v1.19.3",
      recentDeploySha: "4a6e10b",
    },
  },
  {
    serviceName: "api-edge-proxy",
    environment: "prod",
    status: "healthy" as const,
    failingSignal: null,
    metadata: {
      errorRatePct: 0.02,
      p95LatencyMs: 28,
      activeRelease: "v6.0.8",
      recentDeploySha: "8f12c90",
    },
  },
  {
    serviceName: "user-profile-svc",
    environment: "prod",
    status: "healthy" as const,
    failingSignal: null,
    metadata: {
      errorRatePct: 0.08,
      p95LatencyMs: 74,
      activeRelease: "v2.11.0",
      recentDeploySha: "2b49e5d",
    },
  },
  {
    serviceName: "analytics-ingest",
    environment: "prod",
    status: "degraded" as const,
    failingSignal:
      "Elevated 429 rate-limit rejections from downstream clickhouse sink",
    metadata: {
      errorRatePct: 6.2,
      p95LatencyMs: 1120,
      activeRelease: "v3.2.5",
      recentDeploySha: "d73a91c",
    },
  },
];

await db.insert(services).values(SEED_SERVICES).onConflictDoNothing();
