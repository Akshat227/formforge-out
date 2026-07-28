import { join } from 'node:path'

// Docker/Caddy: writes to ./data (a persistent volume you mount).
// Vercel: the deployment filesystem is read-only except /tmp, and /tmp is
// wiped on cold starts and not shared across instances/regions — so this
// is fine for a quick demo but NOT durable storage. See DEPLOY-VERCEL.md.
// FORMFORGE_DATA_DIR always wins if you want to point somewhere else explicitly.
export function resolveDataDir() {
  if (process.env.FORMFORGE_DATA_DIR) return process.env.FORMFORGE_DATA_DIR
  if (process.env.VERCEL || process.env.VERCEL_ENV) return '/tmp/formforge-data'
  return join(process.cwd(), 'data')
}
