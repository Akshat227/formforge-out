import { Router } from 'express';

const router = Router();

/**
 * Predefined form templates with their field configurations.
 * Each template defines a form type with its fields and validation rules.
 */
const TEMPLATES = [
  {
    id: 'contact',
    name: 'Contact Form',
    description: 'General contact and inquiry form',
    icon: '✉️',
    fields: [
      { field_name: 'full_name', field_label: 'Full Name', field_type: 'text', is_required: 1, placeholder: 'Enter your full name', field_order: 0 },
      { field_name: 'email', field_label: 'Email Address', field_type: 'email', is_required: 1, placeholder: 'your@email.com', field_order: 1 },
      { field_name: 'phone', field_label: 'Phone Number', field_type: 'tel', is_required: 0, placeholder: '+91 XXXXX XXXXX', field_order: 2 },
      { field_name: 'subject', field_label: 'Subject', field_type: 'text', is_required: 1, placeholder: 'What is this about?', field_order: 3 },
      { field_name: 'message', field_label: 'Message', field_type: 'textarea', is_required: 1, placeholder: 'Write your message here...', field_order: 4 },
    ],
  },
  {
    id: 'event_registration',
    name: 'Event Registration',
    description: 'Register participants for events',
    icon: '🎪',
    fields: [
      { field_name: 'full_name', field_label: 'Full Name', field_type: 'text', is_required: 1, placeholder: 'Enter your full name', field_order: 0 },
      { field_name: 'email', field_label: 'Email Address', field_type: 'email', is_required: 1, placeholder: 'your@email.com', field_order: 1 },
      { field_name: 'phone', field_label: 'Phone Number', field_type: 'tel', is_required: 1, placeholder: '+91 XXXXX XXXXX', field_order: 2 },
      { field_name: 'organization', field_label: 'College / Organization', field_type: 'text', is_required: 1, placeholder: 'Your college or organization name', field_order: 3 },
      { field_name: 'year', field_label: 'Year of Study', field_type: 'select', is_required: 1, field_options: JSON.stringify(['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Faculty', 'Other']), field_order: 4 },
      { field_name: 'event', field_label: 'Event Selection', field_type: 'select', is_required: 1, field_options: JSON.stringify(['Hackathon', 'Workshop', 'Seminar', 'Competition', 'Networking Event']), field_order: 5 },
      { field_name: 'team_members', field_label: 'Team Members', field_type: 'textarea', is_required: 0, placeholder: 'List team members (one per line)', field_order: 6 },
    ],
  },
  {
    id: 'feedback',
    name: 'Feedback Form',
    description: 'Collect feedback and ratings',
    icon: '⭐',
    fields: [
      { field_name: 'name', field_label: 'Your Name', field_type: 'text', is_required: 0, placeholder: 'Enter your name (optional)', field_order: 0 },
      { field_name: 'email', field_label: 'Email Address', field_type: 'email', is_required: 0, placeholder: 'your@email.com (optional)', field_order: 1 },
      { field_name: 'rating', field_label: 'Overall Rating', field_type: 'rating', is_required: 1, field_options: JSON.stringify(['1', '2', '3', '4', '5']), field_order: 2 },
      { field_name: 'category', field_label: 'Feedback Category', field_type: 'select', is_required: 1, field_options: JSON.stringify(['Event Quality', 'Organization', 'Venue', 'Speakers', 'Food & Refreshments', 'Overall Experience', 'Other']), field_order: 3 },
      { field_name: 'comments', field_label: 'Comments & Suggestions', field_type: 'textarea', is_required: 1, placeholder: 'Share your detailed feedback...', field_order: 4 },
    ],
  },
  {
    id: 'volunteer',
    name: 'Volunteer Application',
    description: 'Recruit and manage volunteer applications',
    icon: '🤝',
    fields: [
      { field_name: 'full_name', field_label: 'Full Name', field_type: 'text', is_required: 1, placeholder: 'Enter your full name', field_order: 0 },
      { field_name: 'email', field_label: 'Email Address', field_type: 'email', is_required: 1, placeholder: 'your@email.com', field_order: 1 },
      { field_name: 'phone', field_label: 'Phone Number', field_type: 'tel', is_required: 1, placeholder: '+91 XXXXX XXXXX', field_order: 2 },
      { field_name: 'skills', field_label: 'Skills', field_type: 'multiselect', is_required: 1, field_options: JSON.stringify(['Event Management', 'Graphic Design', 'Content Writing', 'Social Media', 'Photography', 'Video Editing', 'Web Development', 'Public Speaking', 'Logistics']), field_order: 3 },
      { field_name: 'availability', field_label: 'Availability', field_type: 'select', is_required: 1, field_options: JSON.stringify(['Weekdays Only', 'Weekends Only', 'Both Weekdays & Weekends', 'Flexible']), field_order: 4 },
      { field_name: 'motivation', field_label: 'Why do you want to volunteer?', field_type: 'textarea', is_required: 1, placeholder: 'Tell us why you want to join...', field_order: 5 },
    ],
  },
  {
    id: 'workshop',
    name: 'Workshop Registration',
    description: 'Register attendees for workshops and training',
    icon: '🛠️',
    fields: [
      { field_name: 'full_name', field_label: 'Full Name', field_type: 'text', is_required: 1, placeholder: 'Enter your full name', field_order: 0 },
      { field_name: 'email', field_label: 'Email Address', field_type: 'email', is_required: 1, placeholder: 'your@email.com', field_order: 1 },
      { field_name: 'phone', field_label: 'Phone Number', field_type: 'tel', is_required: 1, placeholder: '+91 XXXXX XXXXX', field_order: 2 },
      { field_name: 'workshop', field_label: 'Workshop', field_type: 'select', is_required: 1, field_options: JSON.stringify(['Web Development', 'Mobile App Dev', 'Machine Learning', 'UI/UX Design', 'Cloud Computing', 'Cybersecurity', 'Data Analytics']), field_order: 3 },
      { field_name: 'experience_level', field_label: 'Experience Level', field_type: 'select', is_required: 1, field_options: JSON.stringify(['Beginner', 'Intermediate', 'Advanced']), field_order: 4 },
      { field_name: 'dietary', field_label: 'Dietary Restrictions', field_type: 'select', is_required: 0, field_options: JSON.stringify(['None', 'Vegetarian', 'Vegan', 'Gluten-Free', 'Other']), field_order: 5 },
    ],
  },
];

/**
 * GET /api/templates
 * List all predefined form templates.
 */
router.get('/', (req, res) => {
  // Return templates without full field details for the list view
  const summary = TEMPLATES.map(t => ({
    id: t.id,
    name: t.name,
    description: t.description,
    icon: t.icon,
    fieldCount: t.fields.length,
  }));
  res.json(summary);
});

/**
 * GET /api/templates/:id
 * Get a specific template with all field definitions.
 */
router.get('/:id', (req, res) => {
  const template = TEMPLATES.find(t => t.id === req.params.id);
  if (!template) {
    return res.status(404).json({ error: 'Template not found' });
  }
  res.json(template);
});

export { TEMPLATES };
export default router;
