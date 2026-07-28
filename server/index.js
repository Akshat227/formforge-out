import 'dotenv/config'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import express from 'express'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { z } from 'zod'
import { addForm, findForm, listForms, setStatus } from './store.js'
import { buildForm, templates } from './forms.js'
import { appendSubmission, createWorkbook, workbookPath } from './excel.js'
import { adminEmail, updateCredentials, verifyCredentials } from './credentials.js'

const app = express(), port = Number(process.env.PORT || 8787)
const production = process.env.NODE_ENV === 'production'
const required = ['ADMIN_EMAIL', 'ADMIN_PASSWORD_HASH', 'SESSION_SECRET']
if (required.some(key => !process.env[key])) console.warn(`Missing config: ${required.filter(key => !process.env[key]).join(', ')}`)
app.set('trust proxy', 1)
app.use(helmet({ contentSecurityPolicy: production ? { directives: { ...helmet.contentSecurityPolicy.getDefaultDirectives(), 'style-src': ["'self'", 'https://fonts.googleapis.com'], 'font-src': ["'self'", 'https://fonts.gstatic.com'] } } : false, crossOriginEmbedderPolicy: false }))
app.use(express.json({ limit: '32kb' }))
app.use(cookieParser())

const authCookie = 'formforge_session'
const sign = value => `${value}.${createHmac('sha256', process.env.SESSION_SECRET || 'unsafe-dev-secret').update(value).digest('base64url')}`
function authenticated(req) { const [payload, signature] = (req.cookies[authCookie] || '').split('.'); const expected = payload ? sign(payload).split('.')[1] : ''; if (!payload || !signature || signature.length !== expected.length) return false; return timingSafeEqual(Buffer.from(expected), Buffer.from(signature)) && Buffer.from(payload, 'base64url').toString() === adminEmail() }
function adminOnly(req, res, next) { if (!authenticated(req)) return res.status(401).json({ error: 'Authentication required.' }); next() }
function cookies(res, value) { res.cookie(authCookie, value, { httpOnly: true, secure: production, sameSite: 'strict', maxAge: 8 * 60 * 60 * 1000, path: '/api' }) }

app.post('/api/auth/login', (req, res) => {
  const input = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body)
  if (!input.success || !verifyCredentials(input.data.email, input.data.password)) return res.status(401).json({ error: 'Invalid email or password.' })
  cookies(res, sign(Buffer.from(adminEmail()).toString('base64url'))); res.json({ ok: true })
})
app.post('/api/auth/logout', adminOnly, (_, res) => { res.clearCookie(authCookie, { path: '/api' }); res.status(204).end() })
app.get('/api/auth/me', (req, res) => { const isAuthenticated = authenticated(req); res.json({ authenticated: isAuthenticated, email: isAuthenticated ? adminEmail() : undefined }) })
app.patch('/api/auth/credentials', adminOnly, async (req, res) => {
  const input = z.object({ email: z.string().email(), currentPassword: z.string().min(1), newPassword: z.string().min(10).max(128) }).safeParse(req.body)
  if (!input.success) return res.status(400).json({ error: 'Enter a valid email and a new password of at least 10 characters.' })
  if (!await updateCredentials(input.data)) return res.status(401).json({ error: 'Your current password is incorrect.' })
  cookies(res, sign(Buffer.from(adminEmail()).toString('base64url')))
  res.json({ ok: true })
})

app.get('/api/forms', adminOnly, async (_, res) => res.json(await listForms()))
app.post('/api/forms', adminOnly, async (req, res) => {
  const parsed = z.object({ type: z.enum(['membership', 'event', 'mentor']), title: z.string().max(120).optional() }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Choose a valid template.' })
  try { const draft = buildForm(parsed.data.type, parsed.data.title); const workbookKey = randomBytes(12).toString('hex'); await createWorkbook(workbookKey, draft); const form = await addForm({ ...draft, type: parsed.data.type, workbookKey }); res.status(201).json(form) }
  catch (error) { console.error(error); res.status(503).json({ error: 'Could not create the Excel response workbook.' }) }
})
app.patch('/api/forms/:id/status', adminOnly, async (req, res) => { const form = await setStatus(req.params.id, req.body.status === 'closed' ? 'closed' : 'open'); if (!form) return res.status(404).end(); res.json(form) })
app.get('/api/forms/:id/export', adminOnly, async (req, res) => { const form = (await listForms()).find(item => item.id === req.params.id); if (!form) return res.status(404).end(); res.type('application/vnd.ms-excel'); res.download(workbookPath(form.workbookKey), `${form.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'form'}-responses.xml`) })
app.get('/api/public/forms/:token', async (req, res) => { const form = await findForm(req.params.token); if (!form || form.status !== 'open') return res.status(404).json({ error: 'This form is unavailable.' }); res.json({ title: form.title, description: form.description, fields: form.fields }) })

const attempts = new Map()
function rateLimit(req, res, next) { const key = `${req.ip}:${req.params.token}`, now = Date.now(), recent = (attempts.get(key) || []).filter(time => now - time < 60_000); if (recent.length >= 8) return res.status(429).json({ error: 'Too many attempts. Please try again shortly.' }); recent.push(now); attempts.set(key, recent); next() }
app.post('/api/public/forms/:token/submit', rateLimit, async (req, res) => {
  const form = await findForm(req.params.token)
  if (!form || form.status !== 'open') return res.status(404).json({ error: 'This form is unavailable.' })
  if (req.body.website) return res.status(204).end() // honeypot: quietly drop bots
  const answers = req.body.answers
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return res.status(400).json({ error: 'Invalid submission.' })
  const permitted = new Set(form.fields.map(field => field.key))
  if (Object.keys(answers).some(key => !permitted.has(key))) return res.status(400).json({ error: 'Invalid fields.' })
  for (const field of form.fields) { const value = String(answers[field.key] || '').trim(); if (field.required && !value) return res.status(400).json({ error: `${field.label} is required.` }); if (value.length > 2000) return res.status(400).json({ error: 'One of the answers is too long.' }) }
  try { await appendSubmission(form.workbookKey, form, answers); res.status(201).json({ ok: true }) }
  catch (error) { console.error(error); res.status(503).json({ error: 'We could not save your response. Please try again.' }) }
})

// On Vercel this file runs as a serverless function (see api/index.js) — Vercel's
// edge layer serves dist/ as static files and there's no port to bind, so both the
// static fallback and app.listen are Docker/Caddy-only concerns.
if (!process.env.VERCEL && !process.env.VERCEL_ENV) {
  if (production) { app.use(express.static('dist', { index: false })); app.get('*', (_, res) => res.sendFile('index.html', { root: 'dist' })) }
  app.listen(port, () => console.log(`FormForge API listening on :${port}`))
}
export { app, templates }
