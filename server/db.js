import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
const dbFilePath = path.join(dataDir, 'db.json');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initial state
const initialState = {
  admins: [],
  forms: [],
  form_fields: [],
  submissions: [],
  auto_ids: {
    admins: 1,
    form_fields: 1,
    submissions: 1,
  },
};

// Load or initialize DB state
let state = initialState;
if (fs.existsSync(dbFilePath)) {
  try {
    state = JSON.parse(fs.readFileSync(dbFilePath, 'utf-8'));
  } catch {
    state = initialState;
  }
} else {
  saveState();
}

function saveState() {
  fs.writeFileSync(dbFilePath, JSON.stringify(state, null, 2), 'utf-8');
}

/**
 * Pure JavaScript SQLite-compatible database wrapper exposing `prepare(...)` interface.
 */
const db = {
  prepare(sql) {
    const cleanSql = sql.trim().replace(/\s+/g, ' ');

    return {
      get(...args) {
        // SELECT * FROM admins LIMIT 1
        if (cleanSql.startsWith('SELECT id FROM admins LIMIT 1') || cleanSql.startsWith('SELECT * FROM admins LIMIT 1')) {
          return state.admins[0] || undefined;
        }

        // SELECT * FROM admins WHERE username = ?
        if (cleanSql.startsWith('SELECT * FROM admins WHERE username = ?')) {
          const username = args[0];
          return state.admins.find(a => a.username === username);
        }

        // SELECT * FROM forms WHERE id = ?
        if (cleanSql.startsWith('SELECT * FROM forms WHERE id = ?')) {
          const formId = args[0];
          const form = state.forms.find(f => f.id === formId);
          if (!form) return undefined;
          const count = state.submissions.filter(s => s.form_id === formId).length;
          return { ...form, submission_count: count };
        }

        // SELECT id, name, description, is_active FROM forms WHERE id = ?
        if (cleanSql.startsWith('SELECT id, name, description, is_active FROM forms WHERE id = ?')) {
          const formId = args[0];
          const form = state.forms.find(f => f.id === formId);
          if (!form) return undefined;
          return { id: form.id, name: form.name, description: form.description, is_active: form.is_active };
        }

        // SELECT COUNT(*) as count FROM submissions WHERE form_id = ?
        if (cleanSql.startsWith('SELECT COUNT(*) as count FROM submissions WHERE form_id = ?')) {
          const formId = args[0];
          const count = state.submissions.filter(s => s.form_id === formId).length;
          return { count };
        }

        return undefined;
      },

      all(...args) {
        // SELECT f.*, COUNT(s.id) as submission_count FROM forms f LEFT JOIN submissions s ON s.form_id = f.id GROUP BY f.id ORDER BY f.created_at DESC
        if (cleanSql.includes('FROM forms f') || cleanSql.includes('FROM forms')) {
          if (cleanSql.includes('WHERE id = ?')) {
            const formId = args[0];
            return state.forms.filter(f => f.id === formId);
          }
          return state.forms.map(f => {
            const count = state.submissions.filter(s => s.form_id === f.id).length;
            return { ...f, submission_count: count };
          }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        }

        // SELECT * FROM form_fields WHERE form_id = ? ORDER BY field_order
        if (cleanSql.includes('FROM form_fields WHERE form_id = ?')) {
          const formId = args[0];
          return state.form_fields
            .filter(ff => ff.form_id === formId)
            .sort((a, b) => a.field_order - b.field_order);
        }

        // SELECT field_name, field_label, field_type, field_options, is_required, placeholder FROM form_fields WHERE form_id = ? ORDER BY field_order
        if (cleanSql.includes('FROM form_fields')) {
          const formId = args[0];
          return state.form_fields
            .filter(ff => ff.form_id === formId)
            .sort((a, b) => a.field_order - b.field_order);
        }

        // SELECT * FROM submissions WHERE form_id = ? ORDER BY submitted_at DESC LIMIT ? OFFSET ?
        if (cleanSql.includes('FROM submissions WHERE form_id = ?')) {
          const formId = args[0];
          let filtered = state.submissions.filter(s => s.form_id === formId);
          if (cleanSql.includes('ORDER BY submitted_at ASC')) {
            filtered = filtered.sort((a, b) => new Date(a.submitted_at) - new Date(b.submitted_at));
          } else {
            filtered = filtered.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
          }

          if (args.length >= 3) {
            const limit = args[1];
            const offset = args[2];
            return filtered.slice(offset, offset + limit);
          }
          return filtered;
        }

        return [];
      },

      run(...args) {
        // INSERT INTO admins (username, password_hash) VALUES (?, ?)
        if (cleanSql.startsWith('INSERT INTO admins')) {
          const [username, password_hash] = args;
          const newAdmin = {
            id: state.auto_ids.admins++,
            username,
            password_hash,
            created_at: new Date().toISOString(),
          };
          state.admins.push(newAdmin);
          saveState();
          return { changes: 1, lastInsertRowid: newAdmin.id };
        }

        // UPDATE admins SET password_hash = ? WHERE id = ?
        if (cleanSql.startsWith('UPDATE admins SET password_hash = ?')) {
          const [hash, id] = args;
          const admin = state.admins.find(a => a.id === id);
          if (admin) {
            admin.password_hash = hash;
            saveState();
          }
          return { changes: 1 };
        }

        // INSERT INTO forms (id, name, template_id, description) VALUES (?, ?, ?, ?)
        if (cleanSql.startsWith('INSERT INTO forms')) {
          const [id, name, template_id, description] = args;
          const newForm = {
            id,
            name,
            template_id,
            description,
            is_active: 1,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            google_sheet_id: null,
            submission_count: 0,
          };
          state.forms.push(newForm);
          saveState();
          return { changes: 1 };
        }

        // INSERT INTO form_fields ...
        if (cleanSql.startsWith('INSERT INTO form_fields')) {
          const [form_id, field_name, field_label, field_type, field_options, is_required, field_order, placeholder] = args;
          const newField = {
            id: state.auto_ids.form_fields++,
            form_id,
            field_name,
            field_label,
            field_type,
            field_options,
            is_required,
            field_order,
            placeholder,
          };
          state.form_fields.push(newField);
          saveState();
          return { changes: 1, lastInsertRowid: newField.id };
        }

        // UPDATE forms SET is_active = ?, updated_at = datetime(?) WHERE id = ?
        if (cleanSql.startsWith('UPDATE forms SET is_active = ?')) {
          const [is_active, updated_at, id] = args;
          const form = state.forms.find(f => f.id === id);
          if (form) {
            form.is_active = is_active;
            form.updated_at = updated_at;
            saveState();
          }
          return { changes: 1 };
        }

        // UPDATE forms SET submission_count = submission_count + 1, updated_at = datetime(?) WHERE id = ?
        if (cleanSql.includes('UPDATE forms SET submission_count')) {
          const [updated_at, id] = args;
          const form = state.forms.find(f => f.id === id);
          if (form) {
            form.submission_count = (form.submission_count || 0) + 1;
            form.updated_at = updated_at;
            saveState();
          }
          return { changes: 1 };
        }

        // UPDATE forms SET google_sheet_id = ? WHERE id = ?
        if (cleanSql.startsWith('UPDATE forms SET google_sheet_id = ?')) {
          const [sheetId, id] = args;
          const form = state.forms.find(f => f.id === id);
          if (form) {
            form.google_sheet_id = sheetId;
            saveState();
          }
          return { changes: 1 };
        }

        // DELETE FROM forms WHERE id = ?
        if (cleanSql.startsWith('DELETE FROM forms WHERE id = ?')) {
          const id = args[0];
          state.forms = state.forms.filter(f => f.id !== id);
          state.form_fields = state.form_fields.filter(ff => ff.form_id !== id);
          state.submissions = state.submissions.filter(s => s.form_id !== id);
          saveState();
          return { changes: 1 };
        }

        // INSERT INTO submissions (form_id, data, ip_address) VALUES (?, ?, ?)
        if (cleanSql.startsWith('INSERT INTO submissions')) {
          const [form_id, data, ip_address] = args;
          const newSub = {
            id: state.auto_ids.submissions++,
            form_id,
            data,
            submitted_at: new Date().toISOString(),
            ip_address,
          };
          state.submissions.push(newSub);
          saveState();
          return { changes: 1, lastInsertRowid: newSub.id };
        }

        return { changes: 0 };
      },
    };
  },

  transaction(fn) {
    return (...args) => {
      const result = fn(...args);
      saveState();
      return result;
    };
  },
};

export default db;
