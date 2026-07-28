# FormForge — E-Cell internal forms

A Vue + Express internal tool for generating public E-Cell forms. An administrator chooses a vetted template, receives an unguessable public link, and every form gets its own Excel response workbook. Public users can only retrieve and submit the specific public form; all administration APIs require a signed, HTTP-only session.

## Setup

1. Install Node.js 20+ and run `npm install`.
2. Copy `.env.example` to `.env` and fill in the values.
3. Generate the administrator password hash with `node server/password-hash.js "your-long-password"`, then use that output for `ADMIN_PASSWORD_HASH`.
4. Run `npm run dev`, then visit `http://localhost:5173`. The public links use `/f/<token>`.

For production, run `npm run build`, set `NODE_ENV=production`, `APP_ORIGIN` to the deployed HTTPS origin, then run `npm start`. Put the service behind an HTTPS reverse proxy. The process must have persistent write access to `data/` for form metadata.

## Security choices

- Admin endpoints are checked on the server, never just hidden in the UI.
- Sessions are HMAC-signed, HTTP-only, `SameSite=Strict`, and secure when deployed.
- Password comparison uses scrypt and constant-time comparison.
- Public form tokens are 144 bits of randomness; public schemas exclude workbook paths and admin data.
- Submission payloads are allow-listed, size-limited, validated, rate-limited, and protected by a honeypot.
- Each form has a close/reopen control. A closed form is unavailable to public readers and submitters.
- Workbooks use the Excel-compatible SpreadsheetML format, avoiding a third-party parser for untrusted responses. Downloaded `.xml` files open directly in Microsoft Excel.

## Checks

Run `npm test` for template-schema checks and `npm run build` for the Vue production build.

## Template changes

Edit `server/forms.js` to change the vetted field sets. Form definitions are copied into storage at creation time, so existing response columns never change unexpectedly. Workbooks are stored under `data/sheets/`; download them only through the authenticated admin dashboard.
