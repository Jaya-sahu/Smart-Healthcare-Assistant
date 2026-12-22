/**
 * Patient Registration & CORS Verification Test Suite
 * 
 * Verifies:
 * 1. CORS Preflight (OPTIONS) from http://localhost:5174 returns 204 with correct Access-Control-Allow-Origin
 * 2. Registration POST from origin http://localhost:5174 succeeds with HTTP 201 Created
 * 3. Registration POST from origin http://localhost:5173 succeeds with HTTP 201 Created
 * 4. Disallowed external origin (e.g. http://malicious-site.com) returns HTTP 403 Forbidden
 * 5. Input validation rules:
 *    - Missing required fields (name, email, password) -> 400 Bad Request
 *    - Name < 2 characters -> 400 Bad Request
 *    - Malformed email -> 400 Bad Request
 *    - Password < 8 characters -> 400 Bad Request
 *    - Duplicate email -> 409 Conflict
 * 6. JWT token generation and authentication verification for newly registered patient
 * 7. Safe MongoDB cleanup of created test accounts
 */

import mongoose from './server/node_modules/mongoose/index.js';

const BACKEND_URL = 'http://localhost:5000';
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

async function request(endpoint, options = {}) {
  const url = `${BACKEND_URL}${endpoint}`;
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
  console.log('================================================================');
  console.log('🧪 Starting Patient Registration & CORS Verification Tests');
  console.log('================================================================\n');

  const createdUserIds = [];

  // --- Step 1: CORS Preflight & Origin 5174 Support ---
  console.log('--- 1. CORS Preflight & Origin 5174 Support ---');
  const preflightRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:5174',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Content-Type'
    }
  });
  assert(preflightRes.status === 204, 'CORS Preflight from http://localhost:5174 returns HTTP 204 No Content');
  assert(
    preflightRes.headers.get('access-control-allow-origin') === 'http://localhost:5174',
    'Preflight returns Access-Control-Allow-Origin: http://localhost:5174'
  );
  assert(
    preflightRes.headers.get('access-control-allow-credentials') === 'true',
    'Preflight enables credentials support'
  );

  // --- Step 2: Live Registration from Origin 5174 ---
  console.log('\n--- 2. Live Registration from Origin http://localhost:5174 ---');
  const ts = Date.now();
  const testUser5174 = {
    name: 'Emily Watson',
    email: `emily_5174_${ts}@hospital.test`,
    password: 'PatientPass123!',
    phone: '+1 (555) 492-5174',
    dateOfBirth: '1996-03-22'
  };

  const regRes5174 = await request('/api/auth/register', {
    method: 'POST',
    headers: { Origin: 'http://localhost:5174' },
    body: testUser5174
  });
  assert(regRes5174.status === 201, 'Registration from origin 5174 returns HTTP 201 Created');
  assert(
    regRes5174.headers.get('access-control-allow-origin') === 'http://localhost:5174',
    'Response headers include Access-Control-Allow-Origin: http://localhost:5174'
  );
  assert(regRes5174.data?.token && typeof regRes5174.data.token === 'string', 'Registration generates valid JWT token');
  assert(regRes5174.data?.user?.name === testUser5174.name, 'Registered user name is correct');
  assert(regRes5174.data?.user?.email === testUser5174.email, 'Registered user email is normalized');
  assert(regRes5174.data?.user?.phone === testUser5174.phone, 'Registered user phone is saved');
  assert(regRes5174.data?.user?.dateOfBirth === testUser5174.dateOfBirth, 'Registered user dateOfBirth is saved');
  createdUserIds.push(regRes5174.data.user.id);

  // --- Step 3: Registration from Origin 5173 ---
  console.log('\n--- 3. Registration from Origin http://localhost:5173 ---');
  const testUser5173 = {
    name: 'David Miller',
    email: `david_5173_${ts}@hospital.test`,
    password: 'PatientPass123!',
    phone: '+1 (555) 492-5173',
    dateOfBirth: '1991-08-11'
  };

  const regRes5173 = await request('/api/auth/register', {
    method: 'POST',
    headers: { Origin: 'http://localhost:5173' },
    body: testUser5173
  });
  assert(regRes5173.status === 201, 'Registration from origin 5173 returns HTTP 201 Created');
  assert(
    regRes5173.headers.get('access-control-allow-origin') === 'http://localhost:5173',
    'Response headers include Access-Control-Allow-Origin: http://localhost:5173'
  );
  createdUserIds.push(regRes5173.data.user.id);

  // --- Step 4: Disallowed Origin Blocking ---
  console.log('\n--- 4. Disallowed External Origin Security Rejection ---');
  const maliciousRes = await request('/api/auth/register', {
    method: 'POST',
    headers: { Origin: 'http://malicious-external-site.com' },
    body: { name: 'Attacker', email: 'attacker@evil.com', password: 'Password123!' }
  });
  assert(maliciousRes.status === 403, 'Disallowed origin is rejected with HTTP 403 Forbidden');
  assert(maliciousRes.data?.error === 'Forbidden', 'Error indicates Forbidden access');
  assert(
    maliciousRes.data?.message?.includes('CORS policy blocked access'),
    'CORS error message is returned cleanly'
  );

  // --- Step 5: Input Validation & Edge Cases ---
  console.log('\n--- 5. Input Validation & Edge Cases ---');
  const missingFields = await request('/api/auth/register', {
    method: 'POST',
    headers: { Origin: 'http://localhost:5174' },
    body: { name: '', email: '', password: '' }
  });
  assert(missingFields.status === 400, 'Empty required fields return HTTP 400 Bad Request');

  const shortName = await request('/api/auth/register', {
    method: 'POST',
    headers: { Origin: 'http://localhost:5174' },
    body: { name: 'A', email: `test_${ts}@hospital.test`, password: 'Password123!' }
  });
  assert(shortName.status === 400, 'Name < 2 characters returns HTTP 400 Bad Request');

  const invalidEmail = await request('/api/auth/register', {
    method: 'POST',
    headers: { Origin: 'http://localhost:5174' },
    body: { name: 'Valid Name', email: 'not-an-email', password: 'Password123!' }
  });
  assert(invalidEmail.status === 400, 'Invalid email format returns HTTP 400 Bad Request');

  const shortPassword = await request('/api/auth/register', {
    method: 'POST',
    headers: { Origin: 'http://localhost:5174' },
    body: { name: 'Valid Name', email: `valid_${ts}@hospital.test`, password: 'short' }
  });
  assert(shortPassword.status === 400, 'Password < 8 characters returns HTTP 400 Bad Request');

  const duplicateUser = await request('/api/auth/register', {
    method: 'POST',
    headers: { Origin: 'http://localhost:5174' },
    body: testUser5174
  });
  assert(duplicateUser.status === 409, 'Duplicate email registration returns HTTP 409 Conflict');

  // --- Step 6: Authenticated Session with New Registration Token ---
  console.log('\n--- 6. Authenticated Session with New Registration Token ---');
  const token = regRes5174.data.token;
  const meRes = await request('/api/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
      Origin: 'http://localhost:5174'
    }
  });
  assert(meRes.status === 200, 'GET /api/auth/me succeeds with newly issued registration token');
  assert(meRes.data?.user?.email === testUser5174.email, 'Profile user email matches newly registered patient');
  assert(meRes.data?.user?.phone === testUser5174.phone, 'Profile user phone matches registration data');

  // Login verification
  const loginRes = await request('/api/auth/login', {
    method: 'POST',
    headers: { Origin: 'http://localhost:5174' },
    body: { email: testUser5174.email, password: testUser5174.password }
  });
  assert(loginRes.status === 200, 'Newly registered patient can sign in immediately via POST /api/auth/login');
  assert(loginRes.data?.token && typeof loginRes.data.token === 'string', 'Login returns valid token');

  // --- Step 7: Safe Database Cleanup ---
  console.log('\n--- 7. Database Cleanup of Test Users ---');
  const mongoUri = 'mongodb://127.0.0.1:27017/smart_hospital';
  await mongoose.connect(mongoUri);
  for (const id of createdUserIds) {
    await mongoose.connection.collection('users').deleteOne({ _id: new mongoose.Types.ObjectId(id) });
  }
  await mongoose.disconnect();
  console.log(`  ✅ PASS: Cleaned up ${createdUserIds.length} temporary test user(s) from MongoDB`);
  passed++;
  total++;

  console.log('\n================================================================');
  console.log(`🎉 Patient Registration & CORS Tests Complete: ${passed}/${total} assertions passed!`);
  console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test suite failed:', err);
  process.exit(1);
});
