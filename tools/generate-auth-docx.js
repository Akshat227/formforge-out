import { Document, Packer, Paragraph, TextRun } from 'docx'
import { writeFile } from 'node:fs/promises'

function heading(text) { return new Paragraph({ children: [new TextRun({ text, bold: true, size: 32 })], spacing: { after: 200 } }) }
function para(text) { return new Paragraph({ children: [new TextRun({ text, size: 24 })], spacing: { after: 120 } }) }

const children = []

children.push(heading('FormForge — Authentication Overview'))
children.push(para('This document describes where admin credentials are stored and how authentication works in this repository.'))

children.push(heading('Where credentials are configured'))
children.push(para('.env — contains ADMIN_EMAIL, ADMIN_PASSWORD_HASH, and SESSION_SECRET.'))
children.push(para('.env.example — example values and instructions for generating ADMIN_PASSWORD_HASH.'))
children.push(para('server/credentials.js — reads ADMIN_EMAIL and ADMIN_PASSWORD_HASH from environment (or from data/admin.json) and verifies passwords.'))
children.push(para('server/data/db.json — contains legacy/other user password hashes (bcrypt-style) for stored admins.'))

children.push(heading('Password hashing and generation'))
children.push(para('Passwords are stored as a salted scrypt hash in the format salt:hexhash.'))
children.push(para('Use node server/password-hash.js "your-password" to generate a new salt:hash string for ADMIN_PASSWORD_HASH.'))

children.push(heading('Login flow (cookie HMAC approach)'))
children.push(para('1. POST /api/auth/login with JSON { email, password }'))
children.push(para('2. server/credentials.js runs verifyCredentials(email, password) — it compares email to the configured admin email and verifies the password by scrypt(salt).'))
children.push(para('3. If valid, server/index.js sets a signed session cookie formforge_session containing a base64url admin email payload and an HMAC signature using SESSION_SECRET.'))
children.push(para('4. Protected routes in server/index.js use a timing-safe verify of the cookie signature and compare the payload to the admin email to allow access.'))

children.push(heading('Alternative JWT-based middleware (note)'))
children.push(para('There is also server/middleware/auth.js which implements a JWT requireAuth middleware using JWT_SECRET. Some route files (e.g., server/routes/forms.js) import requireAuth from this module. This means parts of the codebase use a JWT header-based auth, while others use the cookie HMAC approach.'))

children.push(heading('Admin credential update'))
children.push(para('PATCH /api/auth/credentials requires the current password and a new password. server/credentials.js verifies the current password, then generates a new salt and scrypt hash and writes the credentials to data/admin.json.'))

children.push(heading('Keys and secrets to review'))
children.push(para('- ADMIN_EMAIL and ADMIN_PASSWORD_HASH in .env or data/admin.json'))
children.push(para('- SESSION_SECRET used for cookie signing (server/index.js)'))
children.push(para('- JWT_SECRET used by JWT middleware (server/middleware/auth.js)'))

children.push(heading('Notes & recommendations'))
children.push(para('1. Avoid committing .env with real secrets. Use environment variables in deployment.'))
children.push(para('2. Consolidate to a single auth method (either cookie HMAC or JWT) to reduce confusion.'))
children.push(para('3. Ensure ADMIN_PASSWORD_HASH is generated with server/password-hash.js and kept secret.'))

const doc = new Document({ creator: 'FormForge Scanner', title: 'Authentication Overview', sections: [{ children }] })

const out = await Packer.toBuffer(doc)
await writeFile('AUTHENTICATION.docx', out)
console.log('Wrote AUTHENTICATION.docx')
