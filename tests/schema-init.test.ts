import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createClient } from "@libsql/client";
import { ensureSchema } from "../src/d1-libsql";
import { SCHEMA_SQL } from "../src/schema-sql";

describe("ensureSchema", () => {
  it("creates tables on an empty DB and is idempotent", async () => {
    const url = "file:" + join(mkdtempSync(join(tmpdir(), "mf-")), "t.db");
    process.env.TURSO_DATABASE_URL = url;
    await ensureSchema(SCHEMA_SQL);
    await ensureSchema(SCHEMA_SQL);
    const c = createClient({ url });
    const r = await c.execute("select count(*) as n from sqlite_master where type='table'");
    expect(Number(r.rows[0].n)).toBeGreaterThan(10);
    c.close();
  });
});
