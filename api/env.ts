import { getDb, ensureSchema } from "../src/d1-libsql.js";
import { SCHEMA_SQL } from "../src/schema-sql.js";

export const schemaReady = () => ensureSchema(SCHEMA_SQL);
import type { Env } from "../src/index.js";

export function loadEnv(): Env {
  const e = process.env;
  return {
    DB: getDb(),
    INGEST_SECRET: e.INGEST_SECRET ?? "",
    MCP_TOKEN: e.MCP_TOKEN || undefined,
    PUSHCUT_WEBHOOK_URL: e.PUSHCUT_WEBHOOK_URL || undefined,
    PUSHCUT_REFRESH_WEBHOOK_URL: e.PUSHCUT_REFRESH_WEBHOOK_URL || undefined,
    PUSHCUT_PR_WEBHOOK_URL: e.PUSHCUT_PR_WEBHOOK_URL || undefined,
    USDA_API_KEY: e.USDA_API_KEY || undefined,
    MF_SOURCE: e.MF_SOURCE || "claude-macrofactor-mcp",
    USER_TZ: e.USER_TZ || "Australia/Adelaide",
    ENABLE_WATER_WEIGHT: e.ENABLE_WATER_WEIGHT || "false",
  };
}
