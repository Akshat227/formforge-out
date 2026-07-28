// Vercel routes every /api/* request here (see vercel.json rewrites).
// Express apps are already valid (req, res) handlers, so we just re-export it —
// no separate serverless wrapper needed.
import { app } from '../server/index.js'

export default app
