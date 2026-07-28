import test from 'node:test'
import assert from 'node:assert/strict'
import { buildForm, templates } from './forms.js'

test('each configured form template builds a safe, independent schema', () => {
  for (const type of Object.keys(templates)) {
    const form = buildForm(type)
    assert.equal(form.title, templates[type].label)
    assert.ok(form.fields.length >= 4)
    assert.ok(form.fields.every(field => field.key && field.label && typeof field.required === 'boolean'))
  }
})
test('a custom title is trimmed and a missing template is rejected', () => {
  assert.equal(buildForm('event', '  Summit RSVP  ').title, 'Summit RSVP')
  assert.throws(() => buildForm('unknown'), /Unknown form template/)
})
