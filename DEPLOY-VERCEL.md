# Deploying on Vercel (this fork)

This branch runs the server on Vercel instead of Cloudflare:

| Cloudflare original | Vercel port |
|---|---|
| Worker + `McpAgent` Durable Object | One Vercel Function (`api/index.ts`), stateless Streamable HTTP MCP |
| D1 database | Turso (libSQL, same SQLite schema) via `src/d1-libsql.ts` adapter |
| `ImportDO` Durable Object | Plain function (`importExport` in `src/importer.ts`) |
| Cron trigger | Vercel Cron → `/api/cron` (`vercel.json`) |
| `wrangler secret put` | Vercel environment variables |

All URLs in `ios-setup.md` that say `https://macrofactor-mcp.<you>.workers.dev` become
`https://<your-project>.vercel.app`. Paths are unchanged (`/mcp/<MCP_TOKEN>`, `/pending-all`, `/sync-ack`, ...).

## 1. Repo + project
1. Push this folder to a new **private** GitHub repo.
2. Vercel dashboard → Add New → Project → import the repo. Framework preset: **Other**. No build command needed.

## 2. Database (Turso, free tier)
1. In the Vercel project → **Storage** → Marketplace → **Turso** → create a database and connect it to the project.
   This adds `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` automatically.
2. Optional: the server applies `schema.sql` automatically on first request. To do it by hand instead, on your laptop:
   ```bash
   npm install --legacy-peer-deps
   npx vercel link
   npx vercel env pull .env.local
   set -a; source .env.local; set +a
   npm run db:init
   ```
   You should see a list of tables printed (the two migration "skipped" lines are expected).

## 3. Environment variables (Project → Settings → Environment Variables)
| Name | Value |
|---|---|
| `MCP_TOKEN` | long random string: `openssl rand -hex 24` (makes the connector URL secret) |
| `INGEST_SECRET` | another random string: `openssl rand -hex 24` (phone Shortcut endpoints) |
| `CRON_SECRET` | another random string (protects `/api/cron`) |
| `USER_TZ` | `Australia/Adelaide` (default if unset) |
| `USDA_API_KEY` | optional, free from fdc.nal.usda.gov/api-key-signup |
| `PUSHCUT_WEBHOOK_URL` | from Pushcut (step 5) |
| `PUSHCUT_REFRESH_WEBHOOK_URL` | optional, from Pushcut |

Redeploy after adding them. Check `https://<project>.vercel.app/health` → `{"ok":true,...}`.

**Turn off Deployment Protection** for Production (Settings → Deployment Protection), or Claude and
your phone will hit a Vercel login page instead of the server.

## 4. Add the connector in Claude
claude.ai → Settings → Connectors → Add custom connector →
URL: `https://<project>.vercel.app/mcp/<MCP_TOKEN>`. It then works from the Claude phone app too.

## 5. iPhone
Follow `ios-setup.md` (MF Sync Shortcut + Pushcut), swapping in your Vercel URL and `INGEST_SECRET`.
Then do one MacroFactor Data Export upload so the read tools have your history.

## Local test
`TURSO_DATABASE_URL=file:local.db npm run db:init` then `npx vercel dev`.
