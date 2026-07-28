import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildForm } from './forms.js'

test('Excel-compatible response workbook escapes content and appends answers', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'formforge-test-'))
  process.env.FORMFORGE_DATA_DIR = directory
  const { appendSubmission, createWorkbook, workbookPath } = await import(`./excel.js?test=${Date.now()}`)
  const form = buildForm('event')
  try {
    await createWorkbook('responses', form)
    await appendSubmission('responses', form, { fullName: 'A < B', email: 'a@example.com', phone: '123', college: 'E-Cell & Co.' })
    const xml = await readFile(workbookPath('responses'), 'utf8')
    assert.match(xml, /A &lt; B/)
    assert.match(xml, /E-Cell &amp; Co\./)
    assert.equal((xml.match(/<Row/g) || []).length, 2)
  } finally { delete process.env.FORMFORGE_DATA_DIR; await rm(directory, { recursive: true, force: true }) }
})
