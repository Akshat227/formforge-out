# Deploying FormForge to Vercel

This covers the Vercel-specific setup added on top of the existing Docker + Caddy
deployment. The Docker/Caddy path (`npm run build && npm start` behind a reverse
proxy, writing to a mounted `data/` volume) still works exactly as before — nothing
about it changed.

## Read this first: data persistence

FormForge stores everything as files on disk — `data/forms.json` (form metadata),
`data/admin.json` (admin credentials, only if you change them from the default env
values), and `data/sheets/*.xml` (one response workbook per form). That's exactly
why it works so well behind Docker + Caddy with a mounted volume.

**Vercel Functions have a read-only filesystem, with the exception of `/tmp`, which
is scratch space: it is wiped on cold starts and is not shared across regions or
concurrent instances.** With this setup, a form created (or a submission received)
on one function instance may simply not be visible on the next request. In practice
that means:

- Forms an admin creates can "disappear" from the dashboard on the next request.
- Public form links can 404 for the same reason.
- Changing the admin password can get reset by a later cold start.

This is fine for kicking the tyres on Vercel, but **it is not durable storage** —
don't rely on it for real form data. Two ways forward if you want a production
Vercel deployment:

1. **Easiest — keep production on Docker + Caddy.** Use Vercel only for previews/demos,
   and point real users at the Docker deployment with its persistent volume.
2. **Swap the storage layer for something durable** — Vercel Postgres/Neon, Vercel
   Blob, or Upstash Redis are the usual choices. That means rewriting `server/store.js`,
   `server/credentials.js`, and `server/excel.js` (the three files that currently do
   `readFile`/`writeFile`) to talk to that service instead of the filesystem. Happy to
   do that migration if you want to actually run this on Vercel long-term — just say
   the word.

## What was changed to make this deployable on Vercel

- `api/index.js` — new serverless entry point that re-exports the existing Express
  `app` from `server/index.js` (Express apps are valid Vercel Node function handlers
  as-is).
- `server/index.js` — `app.listen(...)` and the Docker-only static/catch-all
  middleware are now skipped when running on Vercel (detected via the `VERCEL` /
  `VERCEL_ENV` system env vars), since Vercel's own edge layer serves `dist/` and
  there's no port to bind inside a function.
- `server/data-dir.js` — new shared helper that all three storage modules
  (`store.js`, `credentials.js`, `excel.js`) now use consistently. It resolves to
  `./data` for Docker, `/tmp/formforge-data` for Vercel, or `FORMFORGE_DATA_DIR` if
  you set it explicitly.
- `vercel.json` — builds the Vite frontend to `dist/`, rewrites `/api/*` to the
  serverless function, and falls back to `index.html` for everything else (needed
  because `/f/<token>` and `/admin` are handled client-side in `App.vue`, not by a
  router with real routes).
- `package.json` — added `"engines": { "node": "22.x" }` so the deployment doesn't
  land on Node 20, which Vercel is deprecating on October 1, 2026.

## Deploy steps

1. Push this repo to GitHub/GitLab/Bitbucket and import it in Vercel, or run
   `vercel` from the project root with the Vercel CLI installed.
2. In the Vercel project's **Settings → Environment Variables**, set:
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD_HASH` — generate with `node server/password-hash.js "a-long-password"`
   - `SESSION_SECRET` — a long random string
   - `APP_ORIGIN` — your Vercel production URL, e.g. `https://your-project.vercel.app`
   - Do **not** commit your local `.env` — it's already gitignored.
3. Deploy. Vercel runs `npm run build` (via `vercel.json`) and serves `dist/` as
   static output, routing `/api/*` to the function in `api/index.js`.
