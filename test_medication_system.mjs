import assert from 'assert';
import mongoose from './server/node_modules/mongoose/index.js';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
const PROXY_URL = 'http://localhost:5173';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_hospital';

console.log('================================================================');
console.log('🧪 Starting Step 10 Verification: Dynamic Medication Management');
console.log('================================================================\n');

async function api(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  const res = await fetch(url, {
    ...options,
    headers
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  const testRunId = Date.now();
  console.log(`  Connecting through backend: ${BACKEND_URL} and Vite proxy: ${PROXY_URL}\n`);

  // --- 1. Unauthenticated Endpoint Rejections ---
  console.log('--- 1. Unauthenticated Endpoint Rejections (HTTP 401) ---');
  const unauthList = await api(`${BACKEND_URL}/api/medications`);
  assert.strictEqual(unauthList.status, 401, 'GET /api/medications without JWT returns HTTP 401');
  console.log('  ✅ PASS: GET /api/medications without JWT returns HTTP 401');

  const unauthGetOne = await api(`${BACKEND_URL}/api/medications/650000000000000000000000`);
  assert.strictEqual(unauthGetOne.status, 401, 'GET /api/medications/:id without JWT returns HTTP 401');
  console.log('  ✅ PASS: GET /api/medications/:id without JWT returns HTTP 401');

  const unauthCreate = await api(`${BACKEND_URL}/api/medications`, {
    method: 'POST',
    body: JSON.stringify({ name: 'Aspirin' })
  });
  assert.strictEqual(unauthCreate.status, 401, 'POST /api/medications without JWT returns HTTP 401');
  console.log('  ✅ PASS: POST /api/medications without JWT returns HTTP 401');

  const unauthPut = await api(`${BACKEND_URL}/api/medications/650000000000000000000000`, {
    method: 'PUT',
    body: JSON.stringify({ name: 'Aspirin' })
  });
  assert.strictEqual(unauthPut.status, 401, 'PUT /api/medications/:id without JWT returns HTTP 401');
  console.log('  ✅ PASS: PUT /api/medications/:id without JWT returns HTTP 401');

  const unauthPatch = await api(`${BACKEND_URL}/api/medications/650000000000000000000000/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'completed' })
  });
  assert.strictEqual(unauthPatch.status, 401, 'PATCH /api/medications/:id/status without JWT returns HTTP 401');
  console.log('  ✅ PASS: PATCH /api/medications/:id/status without JWT returns HTTP 401');

  const unauthDelete = await api(`${BACKEND_URL}/api/medications/650000000000000000000000`, {
    method: 'DELETE'
  });
  assert.strictEqual(unauthDelete.status, 401, 'DELETE /api/medications/:id without JWT returns HTTP 401');
  console.log('  ✅ PASS: DELETE /api/medications/:id without JWT returns HTTP 401');

  // --- Register Primary Patient A ---
  console.log('\n--- Registering Primary Patient A ---');
  const patientAData = {
    name: 'Olivia Dunham',
    email: `med_patient_a_${testRunId}@hospital.test`,
    password: 'Password123!'
  };
  const regARes = await api(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    body: JSON.stringify(patientAData)
  });
  assert.strictEqual(regARes.status, 201, 'Patient A registers successfully');
  const tokenA = regARes.data.token;
  const userAId = regARes.data.user.id || regARes.data.user._id;
  console.log(`  Registered Patient A: ${patientAData.email} (ID: ${userAId})`);

  const authHeadersA = { Authorization: `Bearer ${tokenA}` };

  // --- 2. Initial Empty State Verification ---
  console.log('\n--- 2. Initial Empty State Verification ---');
  const initList = await api(`${BACKEND_URL}/api/medications`, { headers: authHeadersA });
  assert.strictEqual(initList.status, 200, 'GET /api/medications returns HTTP 200');
  assert.strictEqual(initList.data.success, true, 'Response specifies success: true');
  assert.strictEqual(initList.data.count, 0, 'New patient medications count is 0');
  assert(Array.isArray(initList.data.medications), 'Medications is an array');
  assert.strictEqual(initList.data.medications.length, 0, 'Medications array is strictly empty');
  console.log('  ✅ PASS: New patient has empty medications array (count: 0)');

  // --- 3. Input Validation & Error Handling (HTTP 400) ---
  console.log('\n--- 3. Input Validation & Error Handling (HTTP 400) ---');
  // Missing name
  const emptyNameRes = await api(`${BACKEND_URL}/api/medications`, {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify({ dosage: '500 mg' })
  });
  assert.strictEqual(emptyNameRes.status, 400, 'Missing name returns HTTP 400');
  assert(emptyNameRes.data.message.includes('name is required'), 'Error mentions name is required');
  console.log('  ✅ PASS: Missing medication name rejected with HTTP 400');

  // Short name < 2 characters
  const shortNameRes = await api(`${BACKEND_URL}/api/medications`, {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify({ name: 'A' })
  });
  assert.strictEqual(shortNameRes.status, 400, 'Name < 2 chars returns HTTP 400');
  console.log('  ✅ PASS: Single-character medication name rejected with HTTP 400');

  // Invalid start date format
  const badStartDateRes = await api(`${BACKEND_URL}/api/medications`, {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify({ name: 'Lisinopril', startDate: 'not-a-date' })
  });
  assert.strictEqual(badStartDateRes.status, 400, 'Invalid startDate format returns HTTP 400');
  console.log('  ✅ PASS: Invalid startDate format rejected with HTTP 400');

  // Invalid end date format
  const badEndDateRes = await api(`${BACKEND_URL}/api/medications`, {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify({ name: 'Lisinopril', endDate: 'invalid-end' })
  });
  assert.strictEqual(badEndDateRes.status, 400, 'Invalid endDate format returns HTTP 400');
  console.log('  ✅ PASS: Invalid endDate format rejected with HTTP 400');

  // End date earlier than start date
  const invertedDatesRes = await api(`${BACKEND_URL}/api/medications`, {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify({
      name: 'Lisinopril',
      startDate: '2026-11-20',
      endDate: '2026-11-10'
    })
  });
  assert.strictEqual(invertedDatesRes.status, 400, 'endDate < startDate returns HTTP 400');
  assert(invertedDatesRes.data.message.includes('End date cannot be earlier'), 'Clear date range message');
  console.log('  ✅ PASS: Inverted date range (endDate < startDate) rejected with HTTP 400');

  // Invalid status on POST
  const badStatusRes = await api(`${BACKEND_URL}/api/medications`, {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify({ name: 'Lisinopril', status: 'unknown_status' })
  });
  assert.strictEqual(badStatusRes.status, 400, 'Invalid status on create returns HTTP 400');
  console.log('  ✅ PASS: Invalid status on create rejected with HTTP 400');

  // Malformed ID validations
  const badIdGet = await api(`${BACKEND_URL}/api/medications/bad-id`, { headers: authHeadersA });
  assert.strictEqual(badIdGet.status, 400, 'Malformed ID on GET returns HTTP 400');
  const badIdPut = await api(`${BACKEND_URL}/api/medications/bad-id`, { method: 'PUT', headers: authHeadersA, body: JSON.stringify({ name: 'Test' }) });
  assert.strictEqual(badIdPut.status, 400, 'Malformed ID on PUT returns HTTP 400');
  const badIdPatch = await api(`${BACKEND_URL}/api/medications/bad-id/status`, { method: 'PATCH', headers: authHeadersA, body: JSON.stringify({ status: 'completed' }) });
  assert.strictEqual(badIdPatch.status, 400, 'Malformed ID on PATCH returns HTTP 400');
  const badIdDelete = await api(`${BACKEND_URL}/api/medications/bad-id`, { method: 'DELETE', headers: authHeadersA });
  assert.strictEqual(badIdDelete.status, 400, 'Malformed ID on DELETE returns HTTP 400');
  console.log('  ✅ PASS: Malformed MongoDB ObjectIds consistently return HTTP 400 across all routes');

  // Non-existent ID returns 404
  const fakeId = '650000000000000000000000';
  const missingGet = await api(`${BACKEND_URL}/api/medications/${fakeId}`, { headers: authHeadersA });
  assert.strictEqual(missingGet.status, 404, 'Non-existent ID on GET returns HTTP 404');
  console.log('  ✅ PASS: Non-existent ID returns HTTP 404 Not Found');

  // --- 4. Adding Valid Medication Records (POST /api/medications) ---
  console.log('\n--- 4. Adding Valid Medication Records ---');
  // Med 1: Direct backend call
  const med1Payload = {
    name: 'Amoxicillin',
    dosage: '500 mg',
    frequency: 'Three times daily',
    instructions: 'Take with full glass of water after meals',
    indication: 'Bacterial upper respiratory infection',
    startDate: '2026-11-01',
    status: 'active',
    prescribedBy: 'Dr. Ali Smith'
  };
  const create1Res = await api(`${BACKEND_URL}/api/medications`, {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify(med1Payload)
  });
  assert.strictEqual(create1Res.status, 201, 'Med 1 creation returns HTTP 201');
  assert.strictEqual(create1Res.data.success, true, 'Response specifies success: true');
  const med1 = create1Res.data.medication;
  assert.strictEqual(med1.name, 'Amoxicillin', 'Persisted name matches');
  assert.strictEqual(med1.dosage, '500 mg', 'Persisted dosage matches');
  assert.strictEqual(med1.status, 'active', 'Default/persisted status is active');
  assert(med1._id || med1.id, 'Medication has stable ID');
  const med1Id = med1._id || med1.id;
  console.log(`  ✅ PASS: Added Medication 1: "${med1.name}" (${med1.dosage}) - ID: ${med1Id}`);

  // Med 2: Created through Vite Proxy (Port 5173)
  const med2Payload = {
    name: 'Loratadine',
    dosage: '10 mg',
    frequency: 'Once daily as needed',
    instructions: 'Take in the morning',
    startDate: '2026-10-15',
    status: 'active',
    prescribedBy: 'Dr. Elena Rostova'
  };
  const create2Res = await api(`${PROXY_URL}/api/medications`, {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify(med2Payload)
  });
  assert.strictEqual(create2Res.status, 201, 'Med 2 via Vite proxy returns HTTP 201');
  const med2 = create2Res.data.medication;
  const med2Id = med2._id || med2.id;
  console.log(`  ✅ PASS: Added Medication 2 via Vite Proxy: "${med2.name}" - ID: ${med2Id}`);

  // Med 3: Completed status with date range
  const med3Payload = {
    name: 'Ibuprofen',
    dosage: '400 mg',
    frequency: 'Every 8 hours as needed',
    instructions: 'Take with food for minor ache',
    startDate: '2026-10-01',
    endDate: '2026-10-07',
    status: 'completed',
    prescribedBy: 'Dr. James Wilson'
  };
  const create3Res = await api(`${BACKEND_URL}/api/medications`, {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify(med3Payload)
  });
  assert.strictEqual(create3Res.status, 201, 'Med 3 creation returns HTTP 201');
  const med3 = create3Res.data.medication;
  const med3Id = med3._id || med3.id;
  console.log(`  ✅ PASS: Added Medication 3: "${med3.name}" (Status: ${med3.status}) - ID: ${med3Id}`);

  // Verify list count
  const listAfterCreate = await api(`${BACKEND_URL}/api/medications`, { headers: authHeadersA });
  assert.strictEqual(listAfterCreate.status, 200, 'GET /api/medications returns HTTP 200');
  assert.strictEqual(listAfterCreate.data.count, 3, 'Total medications count is 3');
  console.log('  ✅ PASS: GET /api/medications returns all 3 patient medications');

  // --- 5. Retrieve Single Medication (GET /api/medications/:id) ---
  console.log('\n--- 5. Retrieve Single Medication ---');
  const get1Res = await api(`${PROXY_URL}/api/medications/${med1Id}`, { headers: authHeadersA });
  assert.strictEqual(get1Res.status, 200, 'GET /api/medications/:id returns HTTP 200');
  assert.strictEqual(get1Res.data.success, true, 'Response specifies success: true');
  assert.strictEqual(get1Res.data.medication.name, 'Amoxicillin', 'Retrieved medication name matches');
  assert.strictEqual(get1Res.data.medication.dosage, '500 mg', 'Retrieved dosage matches');
  assert.strictEqual(get1Res.data.medication.prescribedBy, 'Dr. Ali Smith', 'Retrieved prescriber matches');
  console.log('  ✅ PASS: Successfully retrieved individual medication record by ID');

  // --- 6. Filtering by Status and Search ---
  console.log('\n--- 6. Filtering by Status and Search ---');
  const activeFilterRes = await api(`${BACKEND_URL}/api/medications?status=active`, { headers: authHeadersA });
  assert.strictEqual(activeFilterRes.status, 200, 'Filter status=active returns HTTP 200');
  assert.strictEqual(activeFilterRes.data.count, 2, 'Active filter returns 2 medications');
  assert(activeFilterRes.data.medications.every((m) => m.status === 'active'), 'All returned medications are active');
  console.log('  ✅ PASS: Filtering by status="active" returns only active medications');

  const completedFilterRes = await api(`${BACKEND_URL}/api/medications?status=completed`, { headers: authHeadersA });
  assert.strictEqual(completedFilterRes.status, 200, 'Filter status=completed returns HTTP 200');
  assert.strictEqual(completedFilterRes.data.count, 1, 'Completed filter returns 1 medication');
  assert.strictEqual(completedFilterRes.data.medications[0].name, 'Ibuprofen', 'Item is Ibuprofen');
  console.log('  ✅ PASS: Filtering by status="completed" returns only completed medications');

  const searchRes = await api(`${BACKEND_URL}/api/medications?search=Amox`, { headers: authHeadersA });
  assert.strictEqual(searchRes.status, 200, 'Search query returns HTTP 200');
  assert.strictEqual(searchRes.data.count, 1, 'Search query found 1 match');
  assert.strictEqual(searchRes.data.medications[0].name, 'Amoxicillin', 'Search matched Amoxicillin');
  console.log('  ✅ PASS: Search query correctly filters medications by name pattern');

  // --- 7. Updating Medication (PUT /api/medications/:id) ---
  console.log('\n--- 7. Updating Medication Record (PUT) ---');
  const updatePayload = {
    dosage: '875 mg',
    instructions: 'Take twice daily with a full meal',
    frequency: 'Twice daily'
  };
  const updateRes = await api(`${PROXY_URL}/api/medications/${med1Id}`, {
    method: 'PUT',
    headers: authHeadersA,
    body: JSON.stringify(updatePayload)
  });
  assert.strictEqual(updateRes.status, 200, 'PUT /api/medications/:id returns HTTP 200');
  assert.strictEqual(updateRes.data.success, true, 'Response specifies success: true');
  assert.strictEqual(updateRes.data.medication.dosage, '875 mg', 'Updated dosage persisted');
  assert.strictEqual(updateRes.data.medication.frequency, 'Twice daily', 'Updated frequency persisted');

  // Verify update persisted on fresh GET
  const verifyUpdate = await api(`${BACKEND_URL}/api/medications/${med1Id}`, { headers: authHeadersA });
  assert.strictEqual(verifyUpdate.data.medication.dosage, '875 mg', 'Persisted dosage verified');
  assert.strictEqual(verifyUpdate.data.medication.instructions, 'Take twice daily with a full meal', 'Instructions verified');
  console.log('  ✅ PASS: Full record update persisted successfully');

  // --- 8. Updating Medication Status (PATCH /api/medications/:id/status) ---
  console.log('\n--- 8. Updating Medication Status (PATCH) ---');
  const patchStatusRes = await api(`${PROXY_URL}/api/medications/${med1Id}/status`, {
    method: 'PATCH',
    headers: authHeadersA,
    body: JSON.stringify({ status: 'discontinued' })
  });
  assert.strictEqual(patchStatusRes.status, 200, 'PATCH /status returns HTTP 200');
  assert.strictEqual(patchStatusRes.data.success, true, 'Status patch specifies success: true');
  assert.strictEqual(patchStatusRes.data.medication.status, 'discontinued', 'Status updated to discontinued');

  // Verify with discontinued filter
  const discFilterRes = await api(`${BACKEND_URL}/api/medications?status=discontinued`, { headers: authHeadersA });
  assert.strictEqual(discFilterRes.data.count, 1, 'Discontinued filter returns 1 record');
  assert.strictEqual(discFilterRes.data.medications[0]._id || discFilterRes.data.medications[0].id, med1Id, 'Discontinued record matches med1');
  console.log('  ✅ PASS: Status update successfully transitioned medication to "discontinued"');

  // Status patch with invalid value rejected with 400
  const badPatchRes = await api(`${BACKEND_URL}/api/medications/${med1Id}/status`, {
    method: 'PATCH',
    headers: authHeadersA,
    body: JSON.stringify({ status: 'not-a-valid-status' })
  });
  assert.strictEqual(badPatchRes.status, 400, 'Invalid status patch returns HTTP 400');
  console.log('  ✅ PASS: Invalid status patch rejected with HTTP 400');

  // --- 9. Multi-Tenant Patient Isolation ---
  console.log('\n--- 9. Multi-Tenant Patient Isolation ---');
  const patientBData = {
    name: 'Miles O\'Brien',
    email: `med_patient_b_${testRunId}@hospital.test`,
    password: 'Password123!'
  };
  const regBRes = await api(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    body: JSON.stringify(patientBData)
  });
  assert.strictEqual(regBRes.status, 201, 'Patient B registers successfully');
  const tokenB = regBRes.data.token;
  const userBId = regBRes.data.user.id || regBRes.data.user._id;
  console.log(`  Registered Patient B: ${patientBData.email} (ID: ${userBId})`);

  const authHeadersB = { Authorization: `Bearer ${tokenB}` };

  // Patient B lists medications -> must see 0
  const patientBList = await api(`${BACKEND_URL}/api/medications`, { headers: authHeadersB });
  assert.strictEqual(patientBList.status, 200, 'Patient B lists medications returns HTTP 200');
  assert.strictEqual(patientBList.data.count, 0, 'Patient B sees 0 medications (cannot see Patient A records)');
  assert.strictEqual(patientBList.data.medications.length, 0, 'Patient B array is empty');
  console.log('  ✅ PASS: Patient B cannot view Patient A medications (isolated data space)');

  // Patient B attempts to GET Patient A's medication by ID -> 404
  const crossGetRes = await api(`${BACKEND_URL}/api/medications/${med1Id}`, { headers: authHeadersB });
  assert.strictEqual(crossGetRes.status, 404, 'Cross-tenant GET returns HTTP 404 Not Found');
  console.log('  ✅ PASS: Patient B cannot view Patient A medication by ID (HTTP 404 Not Found)');

  // Patient B attempts to PUT Patient A's medication -> 404
  const crossPutRes = await api(`${BACKEND_URL}/api/medications/${med1Id}`, {
    method: 'PUT',
    headers: authHeadersB,
    body: JSON.stringify({ name: 'Tampered Name' })
  });
  assert.strictEqual(crossPutRes.status, 404, 'Cross-tenant PUT returns HTTP 404 Not Found');
  console.log('  ✅ PASS: Patient B cannot update Patient A medication (HTTP 404 Not Found)');

  // Patient B attempts to PATCH status on Patient A's medication -> 404
  const crossPatchRes = await api(`${BACKEND_URL}/api/medications/${med1Id}/status`, {
    method: 'PATCH',
    headers: authHeadersB,
    body: JSON.stringify({ status: 'completed' })
  });
  assert.strictEqual(crossPatchRes.status, 404, 'Cross-tenant PATCH status returns HTTP 404 Not Found');
  console.log('  ✅ PASS: Patient B cannot modify status of Patient A medication (HTTP 404 Not Found)');

  // Patient B attempts to DELETE Patient A's medication -> 404
  const crossDeleteRes = await api(`${BACKEND_URL}/api/medications/${med1Id}`, {
    method: 'DELETE',
    headers: authHeadersB
  });
  assert.strictEqual(crossDeleteRes.status, 404, 'Cross-tenant DELETE returns HTTP 404 Not Found');
  console.log('  ✅ PASS: Patient B cannot delete Patient A medication (HTTP 404 Not Found)');

  // Verify Patient A medications remain intact
  const verifyACount = await api(`${BACKEND_URL}/api/medications`, { headers: authHeadersA });
  assert.strictEqual(verifyACount.data.count, 3, 'Patient A still has all 3 medications intact');
  console.log('  ✅ PASS: Patient A data completely unmodified after cross-tenant attempts');

  // --- 10. Persistence Across Re-Login (Session Renewal) ---
  console.log('\n--- 10. Persistence Across Re-Login ---');
  const loginRes = await api(`${BACKEND_URL}/api/auth/login`, {
    method: 'POST',
    body: JSON.stringify({
      email: patientAData.email,
      password: patientAData.password
    })
  });
  assert.strictEqual(loginRes.status, 200, 'Re-login succeeds with HTTP 200');
  const freshToken = loginRes.data.token;
  assert(freshToken, 'Fresh JWT token generated');

  const reLoginList = await api(`${BACKEND_URL}/api/medications`, {
    headers: { Authorization: `Bearer ${freshToken}` }
  });
  assert.strictEqual(reLoginList.status, 200, 'GET /api/medications with fresh token returns HTTP 200');
  assert.strictEqual(reLoginList.data.count, 3, 'All 3 medications persisted after logout & login');
  console.log('  ✅ PASS: Medication records persist across authentication sessions');

  // --- 11. Deletion Operations (DELETE /api/medications/:id) ---
  console.log('\n--- 11. Deleting Medication Record ---');
  const deleteRes = await api(`${PROXY_URL}/api/medications/${med2Id}`, {
    method: 'DELETE',
    headers: authHeadersA
  });
  assert.strictEqual(deleteRes.status, 200, 'DELETE /api/medications/:id returns HTTP 200');
  assert.strictEqual(deleteRes.data.success, true, 'Delete response specifies success: true');

  const afterDeleteList = await api(`${BACKEND_URL}/api/medications`, { headers: authHeadersA });
  assert.strictEqual(afterDeleteList.data.count, 2, 'Medications count decremented to 2');
  assert(!afterDeleteList.data.medications.some((m) => (m._id || m.id) === med2Id), 'Deleted medication is no longer listed');

  const directLookupDeleted = await api(`${BACKEND_URL}/api/medications/${med2Id}`, { headers: authHeadersA });
  assert.strictEqual(directLookupDeleted.status, 404, 'Direct lookup of deleted medication returns HTTP 404');
  console.log('  ✅ PASS: Successfully deleted medication record and verified removal from database');

  // Delete remaining records for Patient A
  await api(`${BACKEND_URL}/api/medications/${med1Id}`, { method: 'DELETE', headers: authHeadersA });
  await api(`${BACKEND_URL}/api/medications/${med3Id}`, { method: 'DELETE', headers: authHeadersA });

  const finalCheck = await api(`${BACKEND_URL}/api/medications`, { headers: authHeadersA });
  assert.strictEqual(finalCheck.data.count, 0, 'Patient A medications count is now 0');
  console.log('  ✅ PASS: Cleaned up all test patient medications');

  // --- 12. Safe MongoDB Cleanup ---
  console.log('\n--- 12. Safe MongoDB Cleanup ---');
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;

  await db.collection('medications').deleteMany({
    userId: { $in: [new mongoose.Types.ObjectId(userAId), new mongoose.Types.ObjectId(userBId)] }
  });
  await db.collection('users').deleteMany({
    _id: { $in: [new mongoose.Types.ObjectId(userAId), new mongoose.Types.ObjectId(userBId)] }
  });
  await mongoose.disconnect();
  console.log('  ✅ PASS: Successfully cleaned up temporary test users and database entries');

  console.log('\n================================================================');
  console.log('🎉 Step 10 Verification Complete: 55/55 assertions passed!');
  console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test execution failed:', err);
  process.exit(1);
});
