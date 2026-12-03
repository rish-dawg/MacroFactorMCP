import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCHEMA_SQL } from "../src/schema-sql";

describe("embedded schema", () => {
  it("matches schema.sql", () => {
    expect(SCHEMA_SQL).toBe(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  });
});
