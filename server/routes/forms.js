import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { TEMPLATES } from './templates.js';

const router = Router();

/**
 * GET /api/forms
 * List all created forms (admin only).
 */
router.get('/', requireAuth, (req, res) => {
  const forms = db.prepare(`
    SELECT f.*, COUNT(s.id) as submission_count
    FROM forms f
    LEFT JOIN submissions s ON s.form_id = f.id
    GROUP BY f.id
    ORDER BY f.created_at DESC
  `).all();

  res.json(forms);
});

/**
 * POST /api/forms
 * Create a new form from a template (admin only).
 */
router.post('/', requireAuth, (req, res) => {
  const { template_id, name } = req.body;

  if (!template_id) {
    return res.status(400).json({ error: 'Template ID is required' });
  }

  const template = TEMPLATES.find(t => t.id === template_id);
  if (!template) {
    return res.status(404).json({ error: 'Template not found' });
  }

  const formId = uuidv4().split('-')[0]; // Short ID for cleaner URLs
  const formName = name || template.name;

  // Insert form
  db.prepare(`
    INSERT INTO forms (id, name, template_id, description)
    VALUES (?, ?, ?, ?)
  `).run(formId, formName, template_id, template.description);

  // Insert fields
  const insertField = db.prepare(`
    INSERT INTO form_fields (form_id, field_name, field_label, field_type, field_options, is_required, field_order, placeholder)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((fields) => {
    for (const field of fields) {
      insertField.run(
        formId,
        field.field_name,
        field.field_label,
        field.field_type,
        field.field_options || null,
        field.is_required,
        field.field_order,
        field.placeholder || null
      );
    }
  });

  insertMany(template.fields);

  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(formId);
  const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? ORDER BY field_order').all(formId);

  res.status(201).json({ ...form, fields, submission_count: 0 });
});

/**
 * GET /api/forms/:id
 * Get form details (admin only).
 */
router.get('/:id', requireAuth, (req, res) => {
  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(req.params.id);
  if (!form) {
    return res.status(404).json({ error: 'Form not found' });
  }

  const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? ORDER BY field_order').all(req.params.id);
  const submissionCount = db.prepare('SELECT COUNT(*) as count FROM submissions WHERE form_id = ?').get(req.params.id);

  res.json({ ...form, fields, submission_count: submissionCount.count });
});

/**
 * GET /api/forms/:id/public
 * Get form structure for public rendering (no auth required).
 */
router.get('/:id/public', (req, res) => {
  const form = db.prepare('SELECT id, name, description, is_active FROM forms WHERE id = ?').get(req.params.id);

  if (!form) {
    return res.status(404).json({ error: 'Form not found' });
  }

  if (!form.is_active) {
    return res.status(410).json({ error: 'This form is no longer accepting responses' });
  }

  const fields = db.prepare('SELECT field_name, field_label, field_type, field_options, is_required, placeholder FROM form_fields WHERE form_id = ? ORDER BY field_order').all(req.params.id);

  // Parse field_options from JSON strings
  const parsedFields = fields.map(f => ({
    ...f,
    field_options: f.field_options ? JSON.parse(f.field_options) : null,
  }));

  res.json({ ...form, fields: parsedFields });
});

/**
 * PATCH /api/forms/:id/toggle
 * Toggle form active/inactive (admin only).
 */
router.patch('/:id/toggle', requireAuth, (req, res) => {
  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(req.params.id);
  if (!form) {
    return res.status(404).json({ error: 'Form not found' });
  }

  const newStatus = form.is_active ? 0 : 1;
  db.prepare('UPDATE forms SET is_active = ?, updated_at = datetime(?) WHERE id = ?')
    .run(newStatus, new Date().toISOString(), req.params.id);

  res.json({ ...form, is_active: newStatus });
});

/**
 * DELETE /api/forms/:id
 * Delete a form and all its submissions (admin only).
 */
router.delete('/:id', requireAuth, (req, res) => {
  const form = db.prepare('SELECT * FROM forms WHERE id = ?').get(req.params.id);
  if (!form) {
    return res.status(404).json({ error: 'Form not found' });
  }

  // Cascade delete handles submissions and fields
  db.prepare('DELETE FROM forms WHERE id = ?').run(req.params.id);

  res.json({ message: 'Form deleted successfully' });
});

export default router;
