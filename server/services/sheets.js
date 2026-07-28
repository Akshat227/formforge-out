import { google } from 'googleapis';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const credentialsPath = path.join(__dirname, '..', 'credentials', 'google-service-account.json');

/**
 * Check if Google Sheets credentials are available.
 */
export function isSheetsConfigured() {
  return fs.existsSync(credentialsPath);
}

/**
 * Get authenticated Google Sheets client.
 */
function getAuthClient() {
  if (!isSheetsConfigured()) {
    throw new Error('Google Sheets credentials not found. Place your service account JSON at server/credentials/google-service-account.json');
  }

  const credentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf-8'));

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  return google.sheets({ version: 'v4', auth });
}

/**
 * Create a new Google Sheet for a form.
 * @param {string} formName - Name for the spreadsheet
 * @param {Array<Object>} fields - Array of field definitions
 * @returns {string} The spreadsheet ID
 */
export async function createSheet(formName, fields) {
  const sheets = getAuthClient();

  const headers = fields.map(f => f.field_label);
  headers.push('Submitted At');

  const response = await sheets.spreadsheets.create({
    resource: {
      properties: {
        title: `FormForge — ${formName}`,
      },
      sheets: [
        {
          properties: {
            title: 'Submissions',
            gridProperties: {
              frozenRowCount: 1,
            },
          },
          data: [
            {
              startRow: 0,
              startColumn: 0,
              rowData: [
                {
                  values: headers.map(h => ({
                    userEnteredValue: { stringValue: h },
                    userEnteredFormat: {
                      textFormat: { bold: true },
                      backgroundColor: { red: 0.86, green: 0.15, blue: 0.15 },
                    },
                  })),
                },
              ],
            },
          ],
        },
      ],
    },
  });

  return response.data.spreadsheetId;
}

/**
 * Append a submission row to an existing Google Sheet.
 * @param {string} spreadsheetId - The Google Sheet ID
 * @param {Array<Object>} fields - Field definitions
 * @param {Object} submissionData - The submission data object
 */
export async function appendRow(spreadsheetId, fields, submissionData) {
  const sheets = getAuthClient();

  const data = typeof submissionData === 'string' ? JSON.parse(submissionData) : submissionData;

  const row = fields.map(field => {
    const value = data[field.field_name];
    if (Array.isArray(value)) return value.join(', ');
    return value || '';
  });

  row.push(new Date().toISOString());

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: 'Submissions!A:Z',
    valueInputOption: 'USER_ENTERED',
    resource: {
      values: [row],
    },
  });
}

/**
 * Export all submissions to a Google Sheet (create new or update existing).
 * @param {string} formName
 * @param {Array<Object>} fields
 * @param {Array<Object>} submissions
 * @param {string|null} existingSheetId
 * @returns {string} The spreadsheet ID
 */
export async function exportToSheet(formName, fields, submissions, existingSheetId = null) {
  const sheets = getAuthClient();

  let spreadsheetId = existingSheetId;

  // Create new sheet if none exists
  if (!spreadsheetId) {
    spreadsheetId = await createSheet(formName, fields);
  } else {
    // Clear existing data (keep headers)
    try {
      await sheets.spreadsheets.values.clear({
        spreadsheetId,
        range: 'Submissions!A2:Z',
      });
    } catch {
      // Sheet might not exist, create a new one
      spreadsheetId = await createSheet(formName, fields);
    }
  }

  // Append all submissions
  if (submissions.length > 0) {
    const rows = submissions.map(sub => {
      const data = typeof sub.data === 'string' ? JSON.parse(sub.data) : sub.data;
      const row = fields.map(field => {
        const value = data[field.field_name];
        if (Array.isArray(value)) return value.join(', ');
        return value || '';
      });
      row.push(sub.submitted_at);
      return row;
    });

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: 'Submissions!A:Z',
      valueInputOption: 'USER_ENTERED',
      resource: { values: rows },
    });
  }

  return spreadsheetId;
}
