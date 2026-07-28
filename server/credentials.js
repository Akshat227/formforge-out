import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { resolveDataDir } from './data-dir.js'

const dataDir = resolveDataDir()
const file = join(dataDir, 'admin.json')
let current = { email: process.env.ADMIN_EMAIL || '', passwordHash: process.env.ADMIN_PASSWORD_HASH || '' }

try { current = JSON.parse(await readFile(file, 'utf8')) } catch (error) { if (error.code !== 'ENOENT') throw error }

function matches(password, hash) {
  const [salt, expected] = hash.split(':')
  if (!salt || !expected) return false
  const actual = scryptSync(password, salt, 64).toString('hex')
  return actual.length === expected.length && timingSafeEqual(Buffer.from(actual), Buffer.from(expected))
}

export function verifyCredentials(email, password) { return email === current.email && matches(password, current.passwordHash) }
export function adminEmail() { return current.email }
export async function updateCredentials({ email, currentPassword, newPassword }) {
  if (!verifyCredentials(current.email, currentPassword)) return false
  const salt = randomBytes(16).toString('hex')
  const passwordHash = `${salt}:${scryptSync(newPassword, salt, 64).toString('hex')}`
  current = { email, passwordHash }
  await mkdir(dataDir, { recursive: true })
  const temporary = `${file}.${process.pid}.tmp`
  await writeFile(temporary, JSON.stringify(current), { encoding: 'utf8', mode: 0o600 })
  await rename(temporary, file)
  return true
}
