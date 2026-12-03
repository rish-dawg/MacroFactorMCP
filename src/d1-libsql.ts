// D1-compatible adapter over Turso / libSQL, so the original D1 query code runs unchanged on Vercel.
// Covers the subset this project uses: prepare().bind().all()/first()/run() and batch() (transactional).

import { createClient, type Client, type InArgs, type InValue, type ResultSet } from "@libsql/client";

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: { changes: number; last_row_id: number; rows_read: number; rows_written: number };
}

function toRows(rs: ResultSet): Record<string, unknown>[] {
  return rs.rows.map((row) => {
    const o: Record<string, unknown> = {};
    rs.columns.forEach((c, i) => {
      const v = row[i];
      o[c] = typeof v === "bigint" ? Number(v) : v;
    });
    return o;
  });
}

function toResult(rs: ResultSet): D1Result<any> {
  return {
    results: toRows(rs),
    success: true,
    meta: {
      changes: rs.rowsAffected,
      last_row_id: rs.lastInsertRowid != null ? Number(rs.lastInsertRowid) : 0,
      rows_read: rs.rows.length,
      rows_written: rs.rowsAffected,
    },
  };
}

function normalise(v: unknown): InValue {
  if (v === undefined) return null;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (v instanceof ArrayBuffer) return new Uint8Array(v);
  return v as InValue;
}

export class D1PreparedStatement {
  constructor(private client: Client, readonly sql: string, readonly args: InArgs = []) {}

  bind(...values: unknown[]): D1PreparedStatement {
    return new D1PreparedStatement(this.client, this.sql, values.map(normalise));
  }

  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    return toResult(await this.client.execute({ sql: this.sql, args: this.args }));
  }

  async first<T = Record<string, unknown>>(col?: string): Promise<T | null> {
    const r = await this.all<Record<string, unknown>>();
    const row = r.results[0];
    if (!row) return null;
    return (col ? (row[col] as T) : (row as T)) ?? null;
  }

  async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    return this.all<T>();
  }
}

export class D1Database {
  constructor(private client: Client) {}

  prepare(sql: string): D1PreparedStatement {
    return new D1PreparedStatement(this.client, sql);
  }

  async batch<T = Record<string, unknown>>(stmts: D1PreparedStatement[]): Promise<D1Result<T>[]> {
    if (stmts.length === 0) return [];
    const res = await this.client.batch(
      stmts.map((s) => ({ sql: s.sql, args: s.args })),
      "write",
    );
    return res.map(toResult);
  }

  async exec(sql: string): Promise<void> {
    await this.client.executeMultiple(sql);
  }
}

let cached: D1Database | null = null;

export function getDb(): D1Database {
  if (cached) return cached;
  const url = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("TURSO_DATABASE_URL is not set");
  const authToken = process.env.TURSO_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN;
  cached = new D1Database(createClient({ url, authToken }));
  return cached;
}

// Apply schema.sql once per function instance so a fresh Turso DB works without running db:init.
let schemaReady: Promise<void> | null = null;
export function ensureSchema(sql: string): Promise<void> {
  if (!schemaReady) {
    const url = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL;
    if (!url) return Promise.resolve();
    const authToken = process.env.TURSO_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN;
    const client = createClient({ url, authToken });
    schemaReady = client.executeMultiple(sql).finally(() => client.close()).catch((e) => {
      schemaReady = null;
      throw e;
    });
  }
  return schemaReady;
}
