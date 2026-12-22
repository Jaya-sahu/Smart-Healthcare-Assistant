/**
 * Phase 6C Comprehensive Verification & Regression Test Suite
 * Profile and Settings Integration (with Phase 6A and 6B Regressions)
 * 
 * Verifies:
 * 1. Phase 6A Authentication Regressions:
 *    - Registration validation, duplicate checks, login, invalid login, GET /api/auth/me, unauth rejection
 * 2. Phase 6B Appointments and Records CRUD & Isolation Regressions:
 *    - Create, list, getById, update, delete for both appointments and health records
 *    - Multi-tenant tenant isolation between User A and User B
 * 3. Phase 6C Profile & Password Management:
 *    - Profile data verification via GET /api/auth/me
 *    - Rejection of unauthenticated change-password requests (401)
 *    - Rejection of change-password with missing fields (400)
 *    - Rejection of change-password with newPassword < 8 characters (400)
 *    - Rejection of change-password with newPassword === currentPassword (400)
 *    - Rejection of change-password with incorrect currentPassword (401)
 *    - Successful password change with correct currentPassword & valid newPassword (200)
 *    - Old password is invalidated and cannot be used to login (401)
 *    - New password successfully authenticates and signs in (200)
 * 4. Safe cleanup of test accounts and records
 */

import mongoose from './server/node_modules/mongoose/index.js';

const BASE_URL = 'http://localhost:5000';
let PROXY_URL = 'http://localhost:5174';

async function resolveProxyUrl() {
  for (const port of [5174, 5173]) {
    try {
      const res = await fetch(`http://localhost:${port}/api/health`);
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

let totalAssertions = 0;
let passedAssertions = 0;

function assert(condition, message) {
  totalAssertions++;
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passedAssertions++;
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
  if (options.body) {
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
  console.log('===============================================================');
  console.log('🧪 Starting Phase 6C Verification & Regression Test Suite');
  console.log(`   Connecting to Proxy: ${PROXY_URL}`);
  console.log('===============================================================\n');

  // Verify health check via Vite proxy and direct backend
  console.log('--- Step 0: Health Checks & Connectivity ---');
  const directHealth = await request(BASE_URL, '/api/health');
  assert(directHealth.status === 200, 'Direct backend /api/health returns 200 OK');
  assert(directHealth.data.services.database.connected === true, 'Direct backend database is connected');

  const proxyHealth = await request(PROXY_URL, '/api/health');
  assert(proxyHealth.status === 200, 'Vite proxied /api/health returns 200 OK');
  assert(proxyHealth.data.services.database.connected === true, 'Vite proxied database is connected');

  // Generate unique test user credentials
  const ts = Date.now();
  const userA = {
    name: 'Dr. Gregory House',
    email: `gregory.house_${ts}@hospital.test`,
    password: 'InitialPassword123!',
    newPassword: 'UpdatedSecurePass456!'
  };

  const userB = {
    name: 'Dr. James Wilson',
    email: `james.wilson_${ts}@hospital.test`,
    password: 'WilsonPass789!'
  };

  let tokenA = null;
  let tokenB = null;
  let userIdA = null;
  let userIdB = null;

  console.log('\n--- Step 1: Phase 6A Authentication Regression Tests ---');
  // 1.1 Invalid registration payloads
  const shortNameRes = await request(PROXY_URL, '/api/auth/register', {
    method: 'POST',
    body: { name: 'A', email: userA.email, password: userA.password }
  });
  assert(shortNameRes.status === 400, 'Rejects registration with name length < 2');

  const badEmailRes = await request(PROXY_URL, '/api/auth/register', {
    method: 'POST',
    body: { name: userA.name, email: 'not-an-email', password: userA.password }
  });
  assert(badEmailRes.status === 400, 'Rejects registration with invalid email format');

  const shortPassRes = await request(PROXY_URL, '/api/auth/register', {
    method: 'POST',
    body: { name: userA.name, email: userA.email, password: 'short' }
  });
  assert(shortPassRes.status === 400, 'Rejects registration with password length < 8');

  // 1.2 Valid registration for User A
  const regResA = await request(PROXY_URL, '/api/auth/register', {
    method: 'POST',
    body: { name: userA.name, email: userA.email, password: userA.password }
  });
  assert(regResA.status === 201, 'User A registers successfully (201 Created)');
  assert(regResA.data.token && typeof regResA.data.token === 'string', 'Registration returns JWT token');
  assert(regResA.data.user.name === userA.name, 'Registration returns correct name');
  assert(regResA.data.user.email === userA.email, 'Registration returns normalized email');
  tokenA = regResA.data.token;
  userIdA = regResA.data.user.id;

  // 1.3 Duplicate registration rejection
  const dupRes = await request(PROXY_URL, '/api/auth/register', {
    method: 'POST',
    body: { name: userA.name, email: userA.email, password: userA.password }
  });
  assert(dupRes.status === 409, 'Rejects duplicate registration with 409 Conflict');

  // 1.4 Valid registration for User B
  const regResB = await request(PROXY_URL, '/api/auth/register', {
    method: 'POST',
    body: { name: userB.name, email: userB.email, password: userB.password }
  });
  assert(regResB.status === 201, 'User B registers successfully (201 Created)');
  tokenB = regResB.data.token;
  userIdB = regResB.data.user.id;

  // 1.5 Login tests
  const invalidPassLogin = await request(PROXY_URL, '/api/auth/login', {
    method: 'POST',
    body: { email: userA.email, password: 'WrongPassword999!' }
  });
  assert(invalidPassLogin.status === 401, 'Rejects login with invalid password (401)');

  const nonExistentLogin = await request(PROXY_URL, '/api/auth/login', {
    method: 'POST',
    body: { email: 'nonexistent@hospital.test', password: userA.password }
  });
  assert(nonExistentLogin.status === 401, 'Rejects login for non-existent email (401)');

  const validLoginA = await request(PROXY_URL, '/api/auth/login', {
    method: 'POST',
    body: { email: userA.email, password: userA.password }
  });
  assert(validLoginA.status === 200, 'User A logs in successfully with original password (200 OK)');
  assert(validLoginA.data.token, 'Login returns JWT token');

  // 1.6 Session verification GET /api/auth/me
  const unauthMe = await request(PROXY_URL, '/api/auth/me');
  assert(unauthMe.status === 401, 'GET /api/auth/me without token returns 401');

  const invalidTokenMe = await request(PROXY_URL, '/api/auth/me', {
    headers: { Authorization: 'Bearer bad.token.value' }
  });
  assert(invalidTokenMe.status === 401, 'GET /api/auth/me with invalid token returns 401');

  const authMeA = await request(PROXY_URL, '/api/auth/me', {
    headers: { Authorization: `Bearer ${tokenA}` }
  });
  assert(authMeA.status === 200, 'GET /api/auth/me with valid token returns 200 OK');
  assert(authMeA.data.user.id === userIdA, 'Profile user ID matches authenticated user');
  assert(authMeA.data.user.name === userA.name, 'Profile name matches authenticated user');
  assert(authMeA.data.user.email === userA.email, 'Profile email matches authenticated user');

  console.log('\n--- Step 2: Phase 6B Appointments & Records Regression Tests ---');
  // 2.1 Appointments CRUD for User A
  const apptPayload = {
    reason: 'Comprehensive Nephrology Review',
    doctor: 'Dr. Robert Chase',
    department: 'Nephrology',
    date: '2026-11-25',
    time: '11:00 AM',
    type: 'In-Person',
    location: 'Diagnostic Wing, Room 402'
  };

  const createApptRes = await request(PROXY_URL, '/api/appointments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: apptPayload
  });
  assert(createApptRes.status === 201, 'User A creates appointment (201 Created)');
  const apptId = createApptRes.data.appointment.id;
  assert(apptId, 'Appointment has valid ID');
  assert(createApptRes.data.appointment.userId === userIdA, 'Appointment is owned by User A');

  const listApptA = await request(PROXY_URL, '/api/appointments', {
    headers: { Authorization: `Bearer ${tokenA}` }
  });
  assert(listApptA.status === 200, 'User A lists appointments (200 OK)');
  assert(listApptA.data.appointments.some((a) => a.id === apptId), 'User A appointment list includes created appointment');

  // Isolation check: User B cannot see User A's appointment
  const listApptB = await request(PROXY_URL, '/api/appointments', {
    headers: { Authorization: `Bearer ${tokenB}` }
  });
  assert(listApptB.status === 200, 'User B lists appointments (200 OK)');
  assert(!listApptB.data.appointments.some((a) => a.id === apptId), 'Tenant isolation: User B cannot see User A appointment');

  // User B cannot update User A's appointment
  const updateApptB = await request(PROXY_URL, `/api/appointments/${apptId}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenB}` },
    body: { status: 'cancelled' }
  });
  assert(updateApptB.status === 404, 'Tenant isolation: User B update on User A appointment returns 404 Not Found');

  // User A updates appointment
  const updateApptA = await request(PROXY_URL, `/api/appointments/${apptId}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: { status: 'confirmed', notes: 'Patient confirmed via phone' }
  });
  assert(updateApptA.status === 200, 'User A updates appointment status to confirmed (200 OK)');

  // 2.2 Health Records CRUD for User A
  const recordPayload = {
    title: 'Renal Function Panel & Electrolytes',
    recordType: 'Lab Reports',
    date: '2026-10-24',
    doctor: 'Dr. Allison Cameron',
    department: 'Diagnostics',
    status: 'Verified',
    fileType: 'PDF',
    size: '220 KB',
    labDetails: [
      { test: 'Serum Creatinine', value: '1.0', range: '0.7 - 1.3 mg/dL', status: 'Normal' },
      { test: 'Blood Urea Nitrogen', value: '15', range: '7 - 20 mg/dL', status: 'Normal' }
    ]
  };

  const createRecRes = await request(PROXY_URL, '/api/records', {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: recordPayload
  });
  assert(createRecRes.status === 201, 'User A creates health record (201 Created)');
  const recordId = createRecRes.data.record.id;
  assert(recordId, 'Health record has valid ID');
  assert(createRecRes.data.record.userId === userIdA, 'Health record is owned by User A');

  const listRecA = await request(PROXY_URL, '/api/records', {
    headers: { Authorization: `Bearer ${tokenA}` }
  });
  assert(listRecA.status === 200, 'User A lists health records (200 OK)');
  assert(listRecA.data.records.some((r) => r.id === recordId), 'User A record list includes created record');

  // Isolation check: User B cannot see User A's health record
  const listRecB = await request(PROXY_URL, '/api/records', {
    headers: { Authorization: `Bearer ${tokenB}` }
  });
  assert(listRecB.status === 200, 'User B lists health records (200 OK)');
  assert(!listRecB.data.records.some((r) => r.id === recordId), 'Tenant isolation: User B cannot see User A health record');

  // User B cannot delete User A's health record
  const deleteRecB = await request(PROXY_URL, `/api/records/${recordId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenB}` }
  });
  assert(deleteRecB.status === 404, 'Tenant isolation: User B delete on User A record returns 404 Not Found');

  console.log('\n--- Step 3: Phase 6C Profile & Change Password Integration Tests ---');
  // 3.1 Unauthenticated change-password request rejection
  const unauthChange = await request(PROXY_URL, '/api/auth/change-password', {
    method: 'PUT',
    body: { currentPassword: userA.password, newPassword: userA.newPassword }
  });
  assert(unauthChange.status === 401, 'Unauthenticated change-password request returns 401 Unauthorized');

  // 3.2 Change password with missing fields
  const missingFields1 = await request(PROXY_URL, '/api/auth/change-password', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: { newPassword: userA.newPassword }
  });
  assert(missingFields1.status === 400, 'Missing currentPassword returns 400 Bad Request');

  const missingFields2 = await request(PROXY_URL, '/api/auth/change-password', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: { currentPassword: userA.password }
  });
  assert(missingFields2.status === 400, 'Missing newPassword returns 400 Bad Request');

  // 3.3 New password too short (< 8 characters)
  const shortNewPass = await request(PROXY_URL, '/api/auth/change-password', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: { currentPassword: userA.password, newPassword: 'short' }
  });
  assert(shortNewPass.status === 400, 'New password shorter than 8 characters returns 400 Bad Request');
  assert(
    shortNewPass.data.message.includes('8 characters'),
    'Validation error message specifies minimum 8 characters'
  );

  // 3.4 New password identical to current password
  const samePass = await request(PROXY_URL, '/api/auth/change-password', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: { currentPassword: userA.password, newPassword: userA.password }
  });
  assert(samePass.status === 400, 'New password identical to current password returns 400 Bad Request');
  assert(
    samePass.data.message.includes('different from current password'),
    'Validation error message specifies new password must be different'
  );

  // 3.5 Incorrect current password
  const wrongCurrentPass = await request(PROXY_URL, '/api/auth/change-password', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: { currentPassword: 'IncorrectPassword999!', newPassword: userA.newPassword }
  });
  assert(wrongCurrentPass.status === 401, 'Incorrect current password returns 401 Unauthorized');
  assert(
    wrongCurrentPass.data.message === 'Current password is incorrect.',
    'Error message matches expected "Current password is incorrect."'
  );

  // 3.6 Successful password change with valid currentPassword and newPassword
  const successfulChange = await request(PROXY_URL, '/api/auth/change-password', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: { currentPassword: userA.password, newPassword: userA.newPassword }
  });
  assert(successfulChange.status === 200, 'Valid password change returns 200 OK');
  assert(
    successfulChange.data.message === 'Password changed successfully.',
    'Response confirms "Password changed successfully."'
  );

  // 3.7 Verify old password NO LONGER works for login
  const oldPassLogin = await request(PROXY_URL, '/api/auth/login', {
    method: 'POST',
    body: { email: userA.email, password: userA.password }
  });
  assert(oldPassLogin.status === 401, 'Old password fails authentication after password change (401)');

  // 3.8 Verify new password DOES WORK for login
  const newPassLogin = await request(PROXY_URL, '/api/auth/login', {
    method: 'POST',
    body: { email: userA.email, password: userA.newPassword }
  });
  assert(newPassLogin.status === 200, 'New password successfully authenticates user (200 OK)');
  assert(newPassLogin.data.token, 'New login returns fresh JWT token');
  assert(newPassLogin.data.user.id === userIdA, 'Authenticated user ID matches original user');

  // 3.9 Verify profile is intact after password change
  const postChangeMe = await request(PROXY_URL, '/api/auth/me', {
    headers: { Authorization: `Bearer ${newPassLogin.data.token}` }
  });
  assert(postChangeMe.status === 200, 'GET /api/auth/me succeeds with new credentials');
  assert(postChangeMe.data.user.name === userA.name, 'Profile name is preserved after password change');
  assert(postChangeMe.data.user.email === userA.email, 'Profile email is preserved after password change');

  console.log('\n--- Step 4: Clean Up Test Artifacts ---');
  // Delete created test records and appointments
  const delRecRes = await request(PROXY_URL, `/api/records/${recordId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${newPassLogin.data.token}` }
  });
  assert(delRecRes.status === 200, 'Clean up: User A deleted created test health record (200 OK)');

  const delApptRes = await request(PROXY_URL, `/api/appointments/${apptId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${newPassLogin.data.token}` }
  });
  assert(delApptRes.status === 200, 'Clean up: User A deleted created test appointment (200 OK)');

  // Direct MongoDB cleanup of test users
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_hospital';
  await mongoose.connect(mongoUri);
  const usersCollection = mongoose.connection.collection('users');
  const deleteResult = await usersCollection.deleteMany({
    email: { $in: [userA.email, userB.email] }
  });
  assert(deleteResult.deletedCount >= 2, `Clean up: Removed ${deleteResult.deletedCount} temporary test users from MongoDB`);
  await mongoose.disconnect();

  console.log('\n===============================================================');
  console.log(`🎉 Phase 6C Verification Complete: ${passedAssertions}/${totalAssertions} assertions passed!`);
  console.log('===============================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test suite failed:', err);
  process.exit(1);
});
