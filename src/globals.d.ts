// Ambient D1 type names, now backed by the libSQL adapter instead of @cloudflare/workers-types.
import type {
  D1Database as _D1Database,
  D1PreparedStatement as _D1PreparedStatement,
  D1Result as _D1Result,
} from "./d1-libsql.js";

declare global {
  type D1Database = _D1Database;
  type D1PreparedStatement = _D1PreparedStatement;
  type D1Result<T = Record<string, unknown>> = _D1Result<T>;
}
export {};
