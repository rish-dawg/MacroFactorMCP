// Create / migrate the Turso database: node scripts/db-init.mjs
// Needs TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in the environment (e.g. from `vercel env pull`).
import { readFileSync, readdirSync } from "node:fs";
import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN;
if (!url) { console.error("Set TURSO_DATABASE_URL"); process.exit(1); }
const db = createClient({ url, authToken });

await db.executeMultiple(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
console.log("schema.sql applied");
const dir = new URL("../migrations/", import.meta.url);
for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  try {
    await db.executeMultiple(readFileSync(new URL(f, dir), "utf8"));
    console.log(`${f} applied`);
  } catch (e) {
    // Migrations are ALTERs already folded into schema.sql on fresh installs; "duplicate column" is fine.
    console.log(`${f} skipped (${String(e.message || e).split("\n")[0]})`);
  }
}
const r = await db.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
console.log("tables:", r.rows.map((x) => x.name).join(", "));
