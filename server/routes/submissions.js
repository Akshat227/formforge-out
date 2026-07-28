import { Router } from 'express';
import db from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { generateExcel } from '../services/excel.js';
import { isSheetsConfigured, exportToSheet, appendRow } from '../services/sheets.js';

const router = Router();

/**
 * POST /api/forms/:id/submit
 * Public submission endpoint (rate-limited).
 */
router.post('/:id/submit', rateLimit(5, 60000), (req, res) => {
  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(req.params.id);

  if (!form) {
    return res.status(404).json({ error: 'Form not found' });
  }

  if (!form.is_active) {
    return res.status(410).json({ error: 'This form is no longer accepting responses' });
  }

  const { data } = req.body;
  if (!data || typeof data !== 'object') {
    return res.status(400).json({ error: 'Submission data is required' });
  }

  // Validate required fields
  const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? ORDER BY field_order').all(req.params.id);
  const errors = [];

  for (const field of fields) {
    if (field.is_required) {
      const value = data[field.field_name];
      if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
        errors.push(`${field.field_label} is required`);
      }
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', errors });
  }

  // Sanitize input — strip any HTML tags
  const sanitizedData = {};
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') {
      sanitizedData[key] = value.replace(/<[^>]*>/g, '').trim();
    } else if (Array.isArray(value)) {
      sanitizedData[key] = value.map(v => typeof v === 'string' ? v.replace(/<[^>]*>/g, '').trim() : v);
    } else {
      sanitizedData[key] = value;
    }
  }

  const ip = req.ip || req.connection.remoteAddress || 'unknown';

  // Insert submission
  db.prepare('INSERT INTO submissions (form_id, data, ip_address) VALUES (?, ?, ?)')
    .run(req.params.id, JSON.stringify(sanitizedData), ip);

  // Update submission count
  db.prepare('UPDATE forms SET submission_count = submission_count + 1, updated_at = datetime(?) WHERE id = ?')
    .run(new Date().toISOString(), req.params.id);

  // If Google Sheets is configured and form has a sheet, append row
  if (isSheetsConfigured() && form.google_sheet_id) {
    appendRow(form.google_sheet_id, fields, sanitizedData).catch(err => {
      console.error('[FormForge] Google Sheets append error:', err.message);
    });
  }

  res.status(201).json({ message: 'Submission received successfully' });
});

/**
 * GET /api/forms/:id/submissions
 * Get all submissions for a form (admin only).
 */
router.get('/:id/submissions', requireAuth, (req, res) => {
  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(req.params.id);
  if (!form) {
    return res.status(404).json({ error: 'Form not found' });
  }

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const offset = (page - 1) * limit;

  const submissions = db.prepare('SELECT * FROM submissions WHERE form_id = ? ORDER BY submitted_at DESC LIMIT ? OFFSET ?')
    .all(req.params.id, limit, offset);

  const total = db.prepare('SELECT COUNT(*) as count FROM submissions WHERE form_id = ?').get(req.params.id);

  // Parse JSON data for each submission
  const parsed = submissions.map(s => ({
    ...s,
    data: JSON.parse(s.data),
  }));

  res.json({
    submissions: parsed,
    pagination: {
      page,
      limit,
      total: total.count,
      totalPages: Math.ceil(total.count / limit),
    },
  });
});

/**
 * GET /api/forms/:id/export/excel
 * Download submissions as .xlsx (admin only).
 */
router.get('/:id/export/excel', requireAuth, (req, res) => {
  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(req.params.id);
  if (!form) {
    return res.status(404).json({ error: 'Form not found' });
  }

  const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? ORDER BY field_order').all(req.params.id);
  const submissions = db.prepare('SELECT * FROM submissions WHERE form_id = ? ORDER BY submitted_at ASC').all(req.params.id);

  if (submissions.length === 0) {
    return res.status(400).json({ error: 'No submissions to export' });
  }

  const buffer = generateExcel(form.name, fields, submissions);
  const filename = `${form.name.replace(/[^a-zA-Z0-9]/g, '_')}_submissions.xlsx`;

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(Buffer.from(buffer));
});

/**
 * POST /api/forms/:id/export/sheets
 * Export submissions to Google Sheets (admin only).
 */
router.post('/:id/export/sheets', requireAuth, async (req, res) => {
  if (!isSheetsConfigured()) {
    return res.status(400).json({
      error: 'Google Sheets is not configured. Place your service account JSON at server/credentials/google-service-account.json',
    });
  }

  try {
    const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(req.params.id);
    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }

    const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? ORDER BY field_order').all(req.params.id);
    const submissions = db.prepare('SELECT * FROM submissions WHERE form_id = ? ORDER BY submitted_at ASC').all(req.params.id);

    const sheetId = await exportToSheet(form.name, fields, submissions, form.google_sheet_id);

    // Save the sheet ID to the form
    db.prepare('UPDATE forms SET google_sheet_id = ? WHERE id = ?').run(sheetId, req.params.id);

    res.json({
      message: 'Exported to Google Sheets successfully',
      sheetUrl: `https://docs.google.com/spreadsheets/d/${sheetId}`,
    });
  } catch (err) {
    console.error('[FormForge] Google Sheets export error:', err);
    res.status(500).json({ error: 'Failed to export to Google Sheets: ' + err.message });
  }
});

/**
 * GET /api/forms/:id/export/sheets/status
 * Check if Google Sheets integration is available.
 */
router.get('/sheets-status', requireAuth, (req, res) => {
  res.json({ configured: isSheetsConfigured() });
});

export default router;
