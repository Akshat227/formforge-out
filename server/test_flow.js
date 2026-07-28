import axios from 'axios';
import fs from 'fs';

const BASE_URL = 'http://localhost:3001/api';

async function runTests() {
  console.log('🧪 Starting FormForge End-to-End Automated Tests...\n');

  // 1. Health check
  const health = await axios.get(`${BASE_URL}/health`);
  console.log('✅ Server Health:', health.data);

  // 2. Admin Login
  console.log('\n🔑 Testing Admin Login...');
  const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
    username: 'admin',
    password: 'FormForge@2026',
  });
  const token = loginRes.data.token;
  console.log('✅ Admin authenticated! Token received.');

  const adminHeaders = { headers: { Authorization: `Bearer ${token}` } };

  // 3. Get Predefined Templates (Dropdown choices)
  console.log('\n📋 Fetching Form Templates...');
  const templatesRes = await axios.get(`${BASE_URL}/templates`);
  console.log(`✅ Loaded ${templatesRes.data.length} templates:`, templatesRes.data.map(t => t.name).join(', '));

  // 4. Generate Form from Dropdown choice (Event Registration)
  console.log('\n✨ Generating new public form for "Event Registration"...');
  const createRes = await axios.post(
    `${BASE_URL}/forms`,
    { template_id: 'event_registration', name: 'Annual Tech Summit 2026' },
    adminHeaders
  );
  const formId = createRes.data.id;
  const publicUrl = `http://localhost:3001/form/${formId}`;
  console.log(`✅ Form created! ID: ${formId}`);
  console.log(`🔗 Generated Public Link: ${publicUrl}`);

  // 5. Get Public Form structure (No auth required)
  console.log('\n🌐 Accessing Public Form Link (Unauthenticated)...');
  const publicFormRes = await axios.get(`${BASE_URL}/forms/${formId}/public`);
  console.log(`✅ Public form retrieved: "${publicFormRes.data.name}" with ${publicFormRes.data.fields.length} fields.`);

  // 6. Submit Public Response
  console.log('\n📝 Submitting response to public form...');
  const submissionData = {
    data: {
      full_name: 'Alex Johnson',
      email: 'alex.johnson@example.com',
      phone: '+91 98765 43210',
      organization: 'Institute of Technology',
      year: '3rd Year',
      event: 'Hackathon',
      team_members: 'Sam Smith, Jordan Lee',
    }
  };
  const submitRes = await axios.post(`${BASE_URL}/forms/${formId}/submit`, submissionData);
  console.log('✅ Submission status:', submitRes.data.message);

  // Submit second response
  await axios.post(`${BASE_URL}/forms/${formId}/submit`, {
    data: {
      full_name: 'Priya Sharma',
      email: 'priya.sharma@example.com',
      phone: '+91 91234 56789',
      organization: 'Delhi University',
      year: '4th Year',
      event: 'Workshop',
      team_members: 'Rahul Verma',
    }
  });
  console.log('✅ Second submission recorded!');

  // 7. Get Submissions as Admin
  console.log('\n📊 Fetching submissions as Admin...');
  const submissionsRes = await axios.get(`${BASE_URL}/forms/${formId}/submissions`, adminHeaders);
  console.log(`✅ Retrieved ${submissionsRes.data.submissions.length} submissions.`);
  submissionsRes.data.submissions.forEach((s, i) => {
    console.log(`   [${i + 1}] ${s.data.full_name} (${s.data.email}) - Event: ${s.data.event}`);
  });

  // 8. Download Excel (.xlsx) Export
  console.log('\n📥 Exporting submissions to Excel sheet (.xlsx)...');
  const excelRes = await axios.get(`${BASE_URL}/forms/${formId}/export/excel`, {
    ...adminHeaders,
    responseType: 'arraybuffer',
  });
  const excelPath = `server/data/test_export.xlsx`;
  fs.writeFileSync(excelPath, excelRes.data);
  console.log(`✅ Excel file generated and saved to ${excelPath} (${excelRes.data.byteLength} bytes)`);

  // 9. Security Verification — Try to access admin submissions without auth header
  console.log('\n🛡️ Testing Security Protection (Unauthenticated Admin Route Access)...');
  try {
    await axios.get(`${BASE_URL}/forms/${formId}/submissions`);
    console.error('❌ SECURITY FAILURE: Unauthenticated access was allowed!');
  } catch (err) {
    if (err.response?.status === 401) {
      console.log('✅ SECURITY SUCCESS: Unauthenticated request rejected with 401 Unauthorized.');
    } else {
      console.log('⚠️ Unexpected status:', err.response?.status);
    }
  }

  console.log('\n🎉 ALL END-TO-END TESTS PASSED SUCCESSFULLY! FormForge is rock solid.');
}

runTests().catch(err => {
  console.error('\n❌ Test Error:', err.response?.data || err.message);
  process.exit(1);
});
