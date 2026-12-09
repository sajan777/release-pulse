import { getIndex } from "./vector-store.ts";

const index = getIndex();

export const PAST_INCIDENTS = [
  {
    id: "inc-214",
    data: "checkout-api 502 Bad Gateway errors on POST /v1/checkout/confirm in ap-south-1 after deploy. Root cause: upstream payment gateway keepalive timeout was shorter than Node HTTP agent timeout. Resolution: roll back release or set keepAliveTimeout below 60s.",
    metadata: {
      source: "INC-214 (checkout-api)",
      content:
        "checkout-api 502 spikes on /v1/checkout/confirm in ap-south-1 were caused by keepalive timeout mismatch with the upstream payment gateway. Rolling back the release and lowering Node keepAliveTimeout below 60s fixed it.",
    },
  },
  {
    id: "inc-209",
    data: "billing-worker 100% failure rate and PostgreSQL connection pool exhausted after batch invoice schema migration. Root cause: missing index caused long-running table locks and held pool connections open. Resolution: roll back migration, terminate idle-in-transaction queries, and cap worker concurrency.",
    metadata: {
      source: "INC-209 (billing-worker)",
      content:
        "billing-worker went down with Postgres connection pool exhaustion after a batch invoice migration lacked an index, causing lock pileups. Rolling back the migration and capping worker concurrency restored service.",
    },
  },
  {
    id: "inc-198",
    data: "search-indexer degraded with Kafka consumer lag above 15,000 events on release-events topic and high p95 latency. Root cause: bulk reindex job flooded the shared worker group. Resolution: pause bulk reindex, scale consumer replicas from 2 to 6, and increase batch commit size.",
    metadata: {
      source: "INC-198 (search-indexer)",
      content:
        "search-indexer consumer lag >15k on release-events happened when a bulk reindex job saturated consumers. Scaling replicas to 6 and pausing the backfill cleared the lag in 12 minutes.",
    },
  },
  {
    id: "inc-187",
    data: "auth-gateway elevated 401 and 503 latency spikes during JWKS key rotation. Root cause: edge cache served stale public keys for 15 minutes after rotation. Resolution: purge auth JWKS cache and enable dual-key overlap window.",
    metadata: {
      source: "INC-187 (auth-gateway)",
      content:
        "auth-gateway intermittent 401/503s after key rotation were caused by stale cached JWKS keys. Purging the cache and keeping old+new keys active during rotation prevents future drops.",
    },
  },
  {
    id: "inc-176",
    data: "notifications-hub delayed push and email alerts during traffic surge. Root cause: single-threaded template renderer blocked the event loop. Resolution: move template rendering to worker pool and enable retry backoff.",
    metadata: {
      source: "INC-176 (notifications-hub)",
      content:
        "notifications-hub delivery delays during traffic spikes came from synchronous template rendering blocking the event loop. Offloading rendering and adding exponential backoff resolved queue buildup.",
    },
  },
  {
    id: "inc-221",
    data: "payments-ledger 409 conflict and 504 gateway timeouts on POST /v2/ledger/commit with high p95 latency. Root cause: distributed idempotency key lock held across slow downstream settlements without short TTL. Resolution: shorten lock TTL to 5s, move settlement async, and add jittered retries.",
    metadata: {
      source: "INC-221 (payments-ledger)",
      content:
        "payments-ledger 409/504 lock contention on /v2/ledger/commit was caused by long-held idempotency locks during synchronous settlement. Reducing lock TTL to 5s and moving settlement async resolved the spike.",
    },
  },
  {
    id: "inc-219",
    data: "webhook-dispatcher down with Redis OOM errors blocking outbound webhook deliveries. Root cause: unacknowledged retry payloads accumulated in Redis list without max-len eviction or dead-letter queue. Resolution: flush expired retry keys, route failing endpoints to Postgres DLQ, and raise Redis memory limit.",
    metadata: {
      source: "INC-219 (webhook-dispatcher)",
      content:
        "webhook-dispatcher went down due to Redis OOM when dead endpoints filled retry queues. Flushing stale keys and offloading retries >3 to a Postgres dead-letter queue restored deliveries.",
    },
  },
  {
    id: "inc-216",
    data: "analytics-ingest degraded with 429 rate-limit rejections from ClickHouse sink and rising p95 latency. Root cause: flush interval lowered from 5s to 200ms after v3.2 deploy, flooding ClickHouse with tiny INSERT parts. Resolution: restore 5s batch flush window and enable client-side micro-batching.",
    metadata: {
      source: "INC-216 (analytics-ingest)",
      content:
        "analytics-ingest 429s from ClickHouse were triggered by overly aggressive 200ms flush intervals creating too many tiny inserts. Restoring a 5s batch window eliminated the rate-limit errors.",
    },
  },
  {
    id: "inc-169",
    data: "api-edge-proxy elevated 502 errors and TLS handshake latency spikes after upstream certificate renewal. Root cause: proxy worker pool kept stale OCSP stapling cache. Resolution: reload edge proxy workers and refresh OCSP cache TTL.",
    metadata: {
      source: "INC-169 (api-edge-proxy)",
      content:
        "api-edge-proxy 502s after cert renewal stemmed from stale OCSP stapling cache. Reloading edge workers cleared the handshake failures.",
    },
  },
  {
    id: "inc-162",
    data: "user-profile-svc elevated p95 read latency on GET /v1/users/me during peak login traffic. Root cause: N+1 query loading user preferences per session check without cache. Resolution: batch preferences join and add 60s Redis read-through cache.",
    metadata: {
      source: "INC-162 (user-profile-svc)",
      content:
        "user-profile-svc login-hour latency spikes were caused by an uncached N+1 preferences query. Batching the join and adding a 60s read cache cut p95 latency by 80%.",
    },
  },
];
await index.upsert(PAST_INCIDENTS);
