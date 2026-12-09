import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env as loadEnv } from "custom-env";
import { z } from "zod";

function resolveBackendRoot() {
  if (typeof import.meta.dirname === "string") {
    return path.resolve(import.meta.dirname, "..");
  }
  if (typeof import.meta.url === "string") {
    return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  }
  if (fs.existsSync(path.join(process.cwd(), "drizzle.config.ts"))) {
    return process.cwd();
  }
  return path.join(process.cwd(), "backend");
}

const backendRoot = resolveBackendRoot();

process.env.APP_STAGE = process.env.APP_STAGE || "dev";

const isDevelopment = process.env.APP_STAGE === "dev";
const isTesting = process.env.APP_STAGE === "test";

if (isDevelopment) {
  loadEnv(true, backendRoot);
} else if (isTesting) {
  loadEnv("test", backendRoot);
}

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  APP_STAGE: z.enum(["dev", "test", "production"]).default("dev"),
  PORT: z.coerce.number().int().positive().default(3001),
  FRONTEND_URL: z.string().url().default("http://localhost:5173"),
  DATABASE_URL: z.string().startsWith("postgresql://"),
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
  UPSTASH_VECTOR_REST_URL: z.string(),
  UPSTASH_VECTOR_REST_TOKEN: z.string(),
});

export type ENV = z.infer<typeof envSchema>;

let env: ENV;

try {
  env = envSchema.parse(process.env);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error("❌ Invalid environment variables:");
    console.error(JSON.stringify(error.flatten().fieldErrors, null, 2));

    error.issues.forEach((err) => {
      const path = err.path.join(".");
      console.error(`  ${path}: ${err.message}`);
    });

    process.exit(1);
  }
  throw error;
}

export const isProd = () => env.NODE_ENV === "production";
export const isDev = () => env.NODE_ENV === "development";
export const isTestEnv = () => env.NODE_ENV === "test";

export { env };
export default env;
