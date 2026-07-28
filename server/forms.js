export const templates = {
  membership: {
    label: 'Membership application',
    description: 'Find the next builders for the E-Cell community.',
    fields: [
      ['fullName', 'Full name', 'text', true], ['email', 'Email address', 'email', true],
      ['phone', 'Phone number', 'tel', true], ['year', 'Year of study', 'select', true, ['First year', 'Second year', 'Third year', 'Fourth year']],
      ['idea', 'What do you want to build?', 'textarea', true]
    ]
  },
  event: {
    label: 'Event registration',
    description: 'A frictionless signup for an E-Cell event.',
    fields: [
      ['fullName', 'Full name', 'text', true], ['email', 'Email address', 'email', true],
      ['phone', 'Phone number', 'tel', true], ['college', 'College / organisation', 'text', true],
      ['dietary', 'Dietary requirements', 'text', false]
    ]
  },
  mentor: {
    label: 'Mentor application',
    description: 'Invite experienced operators into the builder network.',
    fields: [
      ['fullName', 'Full name', 'text', true], ['email', 'Work email', 'email', true],
      ['company', 'Company / role', 'text', true], ['expertise', 'Areas of expertise', 'textarea', true],
      ['linkedin', 'LinkedIn profile', 'url', false]
    ]
  }
}

export function buildForm(type, title) {
  const template = templates[type]
  if (!template) throw new Error('Unknown form template')
  return { title: title?.trim() || template.label, description: template.description, fields: template.fields.map(([key, label, type, required, options]) => ({ key, label, type, required, options })) }
}
