import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { resolveDataDir } from './data-dir.js'

const sheetsDir = join(resolveDataDir(), 'sheets')
const filenameFor = key => join(sheetsDir, `${key}.xml`)
const escapeXml = value => String(value ?? '').replace(/[<>&'\"]/g, character => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[character])
const cell = value => `<Cell><Data ss:Type="String">${escapeXml(value)}</Data></Cell>`
const row = values => `<Row>${values.map(cell).join('')}</Row>`
const ending = '</Table></Worksheet></Workbook>'

export async function createWorkbook(key, form) {
  await mkdir(sheetsDir, { recursive: true })
  const headers = ['Submitted at', ...form.fields.map(field => field.label)]
  const xml = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#E01E2B" ss:Pattern="Solid"/></Style></Styles><Worksheet ss:Name="Responses"><Table><Row ss:StyleID="Header">${headers.map(cell).join('')}</Row>${ending}`
  await writeFile(filenameFor(key), xml, { encoding: 'utf8', mode: 0o600 })
  return key
}

export async function appendSubmission(key, form, answers) {
  const path = filenameFor(key)
  const existing = await readFile(path, 'utf8')
  if (!existing.endsWith(ending)) throw new Error('Response workbook is invalid.')
  const response = row([new Date().toISOString(), ...form.fields.map(field => String(answers[field.key] || '').trim())])
  await writeFile(path, `${existing.slice(0, -ending.length)}${response}${ending}`, { encoding: 'utf8', mode: 0o600 })
}

export const workbookPath = filenameFor
