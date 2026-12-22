/**
 * Smart-Hospital Profile Data Persistence Verification Test Suite
 * 
 * Verifies:
 * 1. Unauthenticated rejection (HTTP 401) on PUT /api/auth/profile
 * 2. Strict rejection (HTTP 400) of attempts to modify security/auth fields (email, password, role, id)
 * 3. Validation and rejection of malformed field types (invalid phone, emergencyContact, knownAllergies)
 * 4. Full patient profile update with clinical baseline via PUT /api/auth/profile
 * 5. Persistence verification across GET /api/auth/me (page refresh simulation)
 * 6. Persistence verification across re-login via POST /api/auth/login with new JWT token
 * 7. Safe partial updates (updating selected fields does not wipe out existing fields)
 * 8. End-to-end communication through Vite proxy (http://localhost:5173)
 * 9. Non-regression of existing features (Appointments, Health Records, AI Assistant)
 * 10. Safe cleanup of test user from MongoDB
 */

import mongoose from './server/node_modules/mongoose/index.js';

const BACKEND_URL = 'http://localhost:5000';
let PROXY_URL = 'http://localhost:5174';

async function resolveProxyUrl() {
  for (const port of [5174, 5173]) {
    try {
      const res = await fetch(`http://localhost:${port}/api/health`, {
        signal: AbortSignal.timeout(1500)
      });
      if (res.ok) {
        PROXY_URL = `http://localhost:${port}`;
        return PROXY_URL;
      }
    } catch {
      // Continue search
    }
  }
  return PROXY_URL;
}

let total = 0;
let passed = 0;

function assert(condition, message) {
  total++;
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function request(baseUrl, endpoint, options = {}) {
  const url = `${baseUrl}${endpoint}`;
  const config = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  };
  if (options.body !== undefined) {
    config.body = JSON.stringify(options.body);
  }
  const res = await fetch(url, config);
  let data = null;
  try {
    data = await res.json();
  } catch {
    // Non-JSON
  }
  return { status: res.status, data, headers: res.headers };
}

async function runTests() {
  await resolveProxyUrl();
  console.log('================================================================');
  console.log('🧪 Starting Profile Data Persistence Verification Test Suite');
  console.log(`   Targeting Proxy URL: ${PROXY_URL}`);
  console.log('================================================================\n');

  // --- Step 1: Unauthenticated Requests ---
  console.log('--- 1. Unauthenticated Request Access Control ---');
  const unauthRes = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    body: { phone: '+1 (555) 123-4567' }
  });
  assert(unauthRes.status === 401, 'PUT /api/auth/profile without token returns HTTP 401 Unauthorized');
  assert(unauthRes.data?.error === 'Unauthorized', 'Error code specifies Unauthorized');

  // Register dedicated test patient
  const ts = Date.now();
  const testUser = {
    name: 'Profile Test Patient',
    email: `patient_profile_${ts}@hospital.test`,
    password: 'PatientPassword123!'
  };

  const regRes = await request(BACKEND_URL, '/api/auth/register', {
    method: 'POST',
    body: testUser
  });
  assert(regRes.status === 201, 'Test user registered successfully (201 Created)');
  const token = regRes.data.token;
  const userId = regRes.data.user.id;
  const authHeaders = { Authorization: `Bearer ${token}` };

  // --- Step 2: Security & Forbidden Fields Gating ---
  console.log('\n--- 2. Security Gating: Disallowed Fields Rejection ---');
  const emailAttempt = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: authHeaders,
    body: { email: 'hacked_email@hospital.test' }
  });
  assert(emailAttempt.status === 400, 'Attempt to modify email returns HTTP 400 Bad Request');
  assert(
    emailAttempt.data?.message?.includes('Modifying email'),
    'Error message explicitly rejects email modification'
  );

  const passwordAttempt = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: authHeaders,
    body: { password: 'HackedPassword123!' }
  });
  assert(passwordAttempt.status === 400, 'Attempt to modify password returns HTTP 400 Bad Request');

  const roleAttempt = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: authHeaders,
    body: { role: 'admin' }
  });
  assert(roleAttempt.status === 400, 'Attempt to modify role returns HTTP 400 Bad Request');

  const idAttempt = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: authHeaders,
    body: { id: '60c72b2f9b1d8b001c8e4d2a' }
  });
  assert(idAttempt.status === 400, 'Attempt to modify ID returns HTTP 400 Bad Request');

  // --- Step 3: Input Validation and Schema Constraints ---
  console.log('\n--- 3. Input Validation and Type Safety ---');
  const badPhone = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: authHeaders,
    body: { phone: 1234567890 }
  });
  assert(badPhone.status === 400, 'Non-string phone returns HTTP 400 Bad Request');

  const badContact = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: authHeaders,
    body: { emergencyContact: 'John Doe' }
  });
  assert(badContact.status === 400, 'Non-object emergencyContact returns HTTP 400 Bad Request');

  const badAllergies = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: authHeaders,
    body: { knownAllergies: 'Penicillin' }
  });
  assert(badAllergies.status === 400, 'Non-array knownAllergies returns HTTP 400 Bad Request');

  const badAllergiesItem = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: authHeaders,
    body: { knownAllergies: [123, 'Latex'] }
  });
  assert(badAllergiesItem.status === 400, 'Non-string items in knownAllergies returns HTTP 400 Bad Request');

  const badConditions = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: authHeaders,
    body: { chronicConditions: 999 }
  });
  assert(badConditions.status === 400, 'Non-array chronicConditions returns HTTP 400 Bad Request');

  // --- Step 4: Full Patient Profile Update ---
  console.log('\n--- 4. Full Patient Profile Update (PUT /api/auth/profile) ---');
  const fullProfilePayload = {
    phone: '+1 (555) 382-9104',
    dateOfBirth: '1994-06-14',
    gender: 'Female',
    bloodGroup: 'O+',
    address: '442 Evergreen Terrace',
    city: 'Springfield',
    state: 'IL',
    zipCode: '62704',
    emergencyContact: {
      name: 'Michael Johnson',
      relationship: 'Spouse',
      phone: '+1 (555) 382-9105'
    },
    primaryPhysician: 'Dr. Ali Smith (Cardiology)',
    knownAllergies: ['Penicillin (Mild skin rash)', 'Peanuts (Mild sensitivity)'],
    chronicConditions: ['Mild seasonal allergic rhinitis']
  };

  const updateRes = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: authHeaders,
    body: fullProfilePayload
  });
  assert(updateRes.status === 200, 'PUT /api/auth/profile returns HTTP 200 OK');
  assert(updateRes.data?.message === 'Profile updated successfully.', 'Returns success message');
  
  const savedUser = updateRes.data?.user;
  assert(savedUser.phone === fullProfilePayload.phone, 'Phone number updated correctly');
  assert(savedUser.dateOfBirth === fullProfilePayload.dateOfBirth, 'Date of birth updated correctly');
  assert(savedUser.gender === fullProfilePayload.gender, 'Gender updated correctly');
  assert(savedUser.bloodGroup === fullProfilePayload.bloodGroup, 'Blood group updated correctly');
  assert(savedUser.address === fullProfilePayload.address, 'Address updated correctly');
  assert(savedUser.city === fullProfilePayload.city, 'City updated correctly');
  assert(savedUser.state === fullProfilePayload.state, 'State updated correctly');
  assert(savedUser.zipCode === fullProfilePayload.zipCode, 'ZIP code updated correctly');
  assert(savedUser.emergencyContact?.name === fullProfilePayload.emergencyContact.name, 'Emergency contact name saved');
  assert(savedUser.emergencyContact?.phone === fullProfilePayload.emergencyContact.phone, 'Emergency contact phone saved');
  assert(savedUser.primaryPhysician === fullProfilePayload.primaryPhysician, 'Primary physician saved');
  assert(savedUser.knownAllergies?.length === 2, 'Known allergies count is 2');
  assert(savedUser.knownAllergies[0] === 'Penicillin (Mild skin rash)', 'Known allergy item preserved');
  assert(savedUser.chronicConditions[0] === 'Mild seasonal allergic rhinitis', 'Chronic condition preserved');
  assert(savedUser.email === testUser.email, 'User email preserved unmodified');

  // --- Step 5: Verification of Persistence Across GET /api/auth/me ---
  console.log('\n--- 5. Persistence Across GET /api/auth/me (Page Refresh Simulation) ---');
  const meRes = await request(BACKEND_URL, '/api/auth/me', {
    headers: authHeaders
  });
  assert(meRes.status === 200, 'GET /api/auth/me returns HTTP 200 OK');
  const meUser = meRes.data?.user;
  assert(meUser.phone === fullProfilePayload.phone, 'GET /api/auth/me retains saved phone');
  assert(meUser.address === fullProfilePayload.address, 'GET /api/auth/me retains saved address');
  assert(meUser.emergencyContact?.name === 'Michael Johnson', 'GET /api/auth/me retains emergency contact');
  assert(meUser.knownAllergies?.includes('Peanuts (Mild sensitivity)'), 'GET /api/auth/me retains allergies');

  // --- Step 6: Verification Across Re-Login (New JWT Session) ---
  console.log('\n--- 6. Persistence Across Re-Login (New Authentication Session) ---');
  const loginRes = await request(BACKEND_URL, '/api/auth/login', {
    method: 'POST',
    body: { email: testUser.email, password: testUser.password }
  });
  assert(loginRes.status === 200, 'Re-login with original credentials succeeds (200 OK)');
  const newLoginToken = loginRes.data.token;
  const loginUser = loginRes.data.user;
  assert(loginUser.phone === fullProfilePayload.phone, 'Login response user includes persisted phone');
  assert(loginUser.primaryPhysician === fullProfilePayload.primaryPhysician, 'Login response includes persisted physician');

  const meWithNewToken = await request(BACKEND_URL, '/api/auth/me', {
    headers: { Authorization: `Bearer ${newLoginToken}` }
  });
  assert(meWithNewToken.status === 200, 'GET /api/auth/me with new session token returns 200 OK');
  assert(meWithNewToken.data?.user?.city === 'Springfield', 'Persisted city matches Springfield');

  // --- Step 7: Safe Partial Updates ---
  console.log('\n--- 7. Safe Partial Updates (Selective Editing) ---');
  const partialRes = await request(BACKEND_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${newLoginToken}` },
    body: {
      phone: '+1 (555) 999-0000',
      knownAllergies: ['Latex (Severe anaphylaxis)']
    }
  });
  assert(partialRes.status === 200, 'Partial update succeeds with HTTP 200');
  const partialUser = partialRes.data?.user;
  assert(partialUser.phone === '+1 (555) 999-0000', 'Updated phone is applied');
  assert(partialUser.knownAllergies.length === 1, 'Updated allergies list is applied');
  assert(partialUser.address === '442 Evergreen Terrace', 'Existing address was not overwritten');
  assert(partialUser.emergencyContact?.name === 'Michael Johnson', 'Existing emergency contact was not overwritten');

  // --- Step 8: End-to-End via Vite Proxy ---
  console.log('\n--- 8. End-to-End Verification through Vite Proxy (Port 5173) ---');
  const proxyUpdate = await request(PROXY_URL, '/api/auth/profile', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${newLoginToken}` },
    body: { city: 'Capital City' }
  });
  assert(proxyUpdate.status === 200, 'Vite proxy forwards PUT /api/auth/profile returning 200 OK');
  assert(proxyUpdate.data?.user?.city === 'Capital City', 'City updated to Capital City through proxy');

  const proxyMe = await request(PROXY_URL, '/api/auth/me', {
    headers: { Authorization: `Bearer ${newLoginToken}` }
  });
  assert(proxyMe.status === 200, 'Vite proxy forwards GET /api/auth/me returning 200 OK');
  assert(proxyMe.data?.user?.city === 'Capital City', 'City verified through proxy');

  // --- Step 9: Regression Safety: Appointments, Records, AI Assistant ---
  console.log('\n--- 9. Regression Safety: Appointments, Records, AI Assistant ---');
  // 9.1 Create and fetch appointment
  const apptRes = await request(BACKEND_URL, '/api/appointments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${newLoginToken}` },
    body: {
      reason: 'Routine Cardiology Follow-up',
      doctor: 'Dr. Ali Smith',
      department: 'Cardiology',
      date: '2026-11-15',
      time: '10:00 AM',
      type: 'Checkup'
    }
  });
  assert(apptRes.status === 201, 'Appointment creation works for user with profile (201 Created)');
  const apptList = await request(BACKEND_URL, '/api/appointments', {
    headers: { Authorization: `Bearer ${newLoginToken}` }
  });
  assert(apptList.status === 200, 'Appointment list works (200 OK)');
  assert(apptList.data?.appointments?.length === 1, 'Appointments count is 1');

  // 9.2 Create and fetch health record
  const recRes = await request(BACKEND_URL, '/api/records', {
    method: 'POST',
    headers: { Authorization: `Bearer ${newLoginToken}` },
    body: {
      title: 'Baseline ECG Report',
      recordType: 'diagnostic',
      date: '2026-10-20',
      doctor: 'Dr. Ali Smith'
    }
  });
  assert(recRes.status === 201, 'Health record creation works (201 Created)');
  const recList = await request(BACKEND_URL, '/api/records', {
    headers: { Authorization: `Bearer ${newLoginToken}` }
  });
  assert(recList.status === 200, 'Health records list works (200 OK)');
  assert(recList.data?.records?.length === 1, 'Records count is 1');

  // 9.3 AI Assistant
  const aiRes = await request(BACKEND_URL, '/api/ai/chat', {
    method: 'POST',
    headers: { Authorization: `Bearer ${newLoginToken}` },
    body: { message: 'What is a healthy resting heart rate?' }
  });
  assert(aiRes.status === 200, 'AI Assistant chat works (200 OK)');
  assert(aiRes.data?.success === true, 'AI Assistant returns success: true');

  // --- Step 10: Safe Database Cleanup ---
  console.log('\n--- 10. Safe Database Cleanup of Test Data ---');
  const mongoUri = 'mongodb://127.0.0.1:27017/smart_hospital';
  await mongoose.connect(mongoUri);
  await mongoose.connection.collection('users').deleteOne({ _id: new mongoose.Types.ObjectId(userId) });
  await mongoose.connection.collection('appointments').deleteMany({ userId: new mongoose.Types.ObjectId(userId) });
  await mongoose.connection.collection('healthrecords').deleteMany({ userId: new mongoose.Types.ObjectId(userId) });
  console.log('  ✅ PASS: Cleaned up temporary test user, appointment, and health record');
  passed++;
  total++;
  await mongoose.disconnect();

  console.log('\n================================================================');
  console.log(`🎉 Profile Persistence Test Suite Complete: ${passed}/${total} assertions passed!`);
  console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test suite failed:', err);
  process.exit(1);
});
