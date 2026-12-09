import { asc, eq } from "drizzle-orm";
import db from "./connection.ts";
import { services } from "./schema.ts";

/** Fetches a single monitored service by name, or null if not found. */
export async function findServiceByName(serviceName: string) {
  const [service] = await db
    .select()
    .from(services)
    .where(eq(services.serviceName, serviceName.toLowerCase()))
    .limit(1);

  return service ?? null;
}

/** Lists all monitored services ordered alphabetically. */
export async function listAllServices() {
  return db
    .select({
      serviceName: services.serviceName,
      environment: services.environment,
    })
    .from(services)
    .orderBy(asc(services.serviceName));
}
