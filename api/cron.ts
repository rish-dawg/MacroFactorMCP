// Daily PR-alert fallback, called by Vercel Cron (see vercel.json).
import { scheduled } from "../src/index";
import { loadEnv } from "./env";

export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }
  await scheduled(loadEnv());
  return Response.json({ ok: true });
}
