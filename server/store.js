import { randomBytes } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { resolveDataDir } from './data-dir.js'

const file = join(resolveDataDir(), 'forms.json')
const empty = { forms: [] }

async function read() { try { return JSON.parse(await readFile(file, 'utf8')) } catch (e) { if (e.code === 'ENOENT') return empty; throw e } }
async function save(data) { await mkdir(dirname(file), { recursive: true }); const temp = `${file}.${process.pid}.tmp`; await writeFile(temp, JSON.stringify(data, null, 2), { mode: 0o600 }); await rename(temp, file) }
export async function listForms() { return (await read()).forms }
export async function findForm(token) { return (await read()).forms.find(f => f.token === token) }
export async function addForm(form) { const data = await read(); const record = { ...form, token: randomBytes(18).toString('base64url'), id: randomBytes(10).toString('hex'), createdAt: new Date().toISOString(), status: 'open' }; data.forms.unshift(record); await save(data); return record }
export async function setStatus(id, status) { const data = await read(); const form = data.forms.find(f => f.id === id); if (!form) return; form.status = status; await save(data); return form }
