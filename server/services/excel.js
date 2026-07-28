import * as XLSX from 'xlsx';

/**
 * Generate an Excel buffer (.xlsx) from form submissions.
 * @param {string} formName - The name of the form (used as sheet name)
 * @param {Array<Object>} fields - Array of field definitions { field_label, field_name }
 * @param {Array<Object>} submissions - Array of submission objects with parsed data
 * @returns {Buffer} The Excel file as a Buffer
 */
export function generateExcel(formName, fields, submissions) {
  // Build header row from field labels
  const headers = ['#', ...fields.map(f => f.field_label), 'Submitted At'];

  // Build data rows
  const rows = submissions.map((sub, index) => {
    const data = typeof sub.data === 'string' ? JSON.parse(sub.data) : sub.data;
    const row = [index + 1];

    fields.forEach(field => {
      const value = data[field.field_name];
      // Handle arrays (multi-select fields)
      if (Array.isArray(value)) {
        row.push(value.join(', '));
      } else {
        row.push(value || '');
      }
    });

    row.push(sub.submitted_at);
    return row;
  });

  // Create workbook and worksheet
  const wsData = [headers, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Auto-size columns based on content
  const colWidths = headers.map((header, i) => {
    let maxLen = header.length;
    rows.forEach(row => {
      const cellLen = String(row[i] || '').length;
      if (cellLen > maxLen) maxLen = cellLen;
    });
    return { wch: Math.min(maxLen + 4, 50) };
  });
  ws['!cols'] = colWidths;

  // Style header row (bold) — xlsx community edition supports basic styling
  const wb = XLSX.utils.book_new();

  // Clean sheet name (max 31 chars, no special chars)
  const sheetName = formName.replace(/[\\/*?[\]]/g, '').substring(0, 31) || 'Submissions';
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // Generate buffer
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return buffer;
}
