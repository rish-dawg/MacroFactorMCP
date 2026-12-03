// Single Vercel Function that serves every path (vercel.json rewrites /(.*) here with ?__path=/$1).
import { waitUntil } from "@vercel/functions";
import { handle } from "../src/index.js";
import { loadEnv, schemaReady } from "./env.js";

export const config = { maxDuration: 60 };

async function entry(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const original = url.searchParams.get("__path");
  if (original !== null) {
    url.pathname = original.startsWith("/") ? original : `/${original}`;
    url.searchParams.delete("__path");
  }
  const init: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers: request.headers,
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
    init.duplex = "half";
  }
  const req = new Request(url.toString(), init);
  await schemaReady();
  return handle(req, loadEnv(), { waitUntil });
}

export const GET = entry;
export const POST = entry;
export const PUT = entry;
export const DELETE = entry;
export const PATCH = entry;
export const OPTIONS = entry;
export const HEAD = entry;
