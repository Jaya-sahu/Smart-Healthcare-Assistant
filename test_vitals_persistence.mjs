/**
 * Smart-Hospital Vitals Persistence & Patient Isolation Test Suite (Step 7)
 * 
 * Verifies:
 * 1. Unauthenticated Rejection (HTTP 401) on /api/vitals endpoints
 * 2. Payload Validation & Error Handling (HTTP 400):
 *    - Rejection when no vital measurements are provided
 *    - Rejection when blood pressure has systolic without diastolic (or vice-versa)
 *    - Rejection of invalid / non-numeric vital parameters
 *    - Rejection of invalid measuredAt date formatting
 * 3. Vital Measurement CRUD & Formatting (HTTP 201 Created):
 *    - Complete physiological measurement set
 *    - String-formatted blood pressure ("120/80") parsing
 *    - Single-parameter vital recording (e.g. heart rate only)
 * 4. Aggregation Engine (GET /api/vitals/latest):
 *    - Correct latest consolidated values per measurement type across multiple events
 *    - hasAny boolean flag accurately set
 *    - latestRecord and recentHistory array populated
 * 5. History Listing (GET /api/vitals):
 *    - Chronological sorting (newest first)
 *    - Limit query parameter respected
 * 6. Multi-Tenant Patient Isolation:
 *    - Patient B cannot view Patient A's vital records (isolated empty state for new user)
 *    - Patient B cannot access or aggregate Patient A's vitals
 *    - Patient B cannot delete Patient A's vital record (HTTP 404 / access denied)
 * 7. Deletion & Persistence Across Sessions:
 *    - Owner successfully deletes a vital measurement (HTTP 200)
 *    - Re-login / token renewal simulation confirms data persists in MongoDB
 * 8. Safe Cleanup of test patients and records from database
 */

import mongoose from './server/node_modules/mongoose/index.js';

const BASE_URL = 'http://localhost:5000';
let PROXY_URL = 'http://localhost:5173';

async function resolveProxyUrl() {
  for (const port of [5173, 5174]) {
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
  if (options.body) {
    config.body = JSON.stringify(options.body);
  }
  const res = await fetch(url, config);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, ok: res.ok, data };
}

async function registerTestPatient(prefix) {
  const ts = Date.now() + Math.floor(Math.random() * 10000);
  const patient = {
    name: `${prefix} Test Patient`,
    email: `${prefix}_${ts}@hospital.test`,
    password: 'PatientPassword123!'
  };
  const res = await request(BASE_URL, '/api/auth/register', {
    method: 'POST',
    body: patient
  });
  if (res.status !== 201) {
    throw new Error(`Failed to register test user ${patient.email}: ${JSON.stringify(res.data)}`);
  }
  return {
    user: res.data.user,
    token: res.data.token,
    credentials: patient
  };
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 Starting Step 7 Verification: Vitals Persistence & Isolation');
  console.log('================================================================\n');

  await resolveProxyUrl();
  console.log(`  Connecting through backend: ${BASE_URL} and Vite proxy: ${PROXY_URL}`);

  // -------------------------------------------------------------
  // 1. Unauthenticated Rejections (HTTP 401)
  // -------------------------------------------------------------
  console.log('\n--- 1. Unauthenticated Endpoint Rejections ---');
  const unauthGet = await request(BASE_URL, '/api/vitals');
  assert(unauthGet.status === 401, 'GET /api/vitals without JWT returns HTTP 401');

  const unauthGetLatest = await request(BASE_URL, '/api/vitals/latest');
  assert(unauthGetLatest.status === 401, 'GET /api/vitals/latest without JWT returns HTTP 401');

  const unauthPost = await request(BASE_URL, '/api/vitals', {
    method: 'POST',
    body: { heartRate: 72 }
  });
  assert(unauthPost.status === 401, 'POST /api/vitals without JWT returns HTTP 401');

  const fakeId = new mongoose.Types.ObjectId().toString();
  const unauthDelete = await request(BASE_URL, `/api/vitals/${fakeId}`, {
    method: 'DELETE'
  });
  assert(unauthDelete.status === 401, 'DELETE /api/vitals/:id without JWT returns HTTP 401');

  // Register primary Patient A
  console.log('\n--- Registering Primary Patient A ---');
  const patientA = await registerTestPatient('vital_patient_a');
  console.log(`  Registered Patient A: ${patientA.credentials.email} (ID: ${patientA.user.id})`);
  const headersA = { Authorization: `Bearer ${patientA.token}` };

  // -------------------------------------------------------------
  // 2. Initial Empty State
  // -------------------------------------------------------------
  console.log('\n--- 2. Initial Empty State Verification ---');
  const initLatest = await request(BASE_URL, '/api/vitals/latest', { headers: headersA });
  assert(initLatest.status === 200, 'GET /api/vitals/latest returns HTTP 200 for new patient');
  assert(initLatest.data?.hasAny === false, 'New patient hasAny is strictly false');
  assert(initLatest.data?.latest === null, 'New patient latest object is null');
  assert(Array.isArray(initLatest.data?.recentHistory) && initLatest.data.recentHistory.length === 0, 'New patient recentHistory is empty array');

  const initList = await request(BASE_URL, '/api/vitals', { headers: headersA });
  assert(initList.status === 200, 'GET /api/vitals returns HTTP 200');
  assert(initList.data?.count === 0, 'New patient count is 0');
  assert(Array.isArray(initList.data?.vitals) && initList.data.vitals.length === 0, 'New patient vitals array is empty');

  // -------------------------------------------------------------
  // 3. Payload Validation & Rejection (HTTP 400)
  // -------------------------------------------------------------
  console.log('\n--- 3. Payload Validation & Error Handling (HTTP 400) ---');
  // 3.1 Empty payload
  const emptyRes = await request(BASE_URL, '/api/vitals', {
    method: 'POST',
    headers: headersA,
    body: {}
  });
  assert(emptyRes.status === 400, 'Rejects payload with no vital measurements (HTTP 400)');
  assert(emptyRes.data?.message?.includes('At least one vital measurement'), 'Returns clear message requiring at least one measurement');

  // 3.2 BP systolic without diastolic
  const bpIncompleteRes1 = await request(BASE_URL, '/api/vitals', {
    method: 'POST',
    headers: headersA,
    body: { bloodPressure: { systolic: 120 } }
  });
  assert(bpIncompleteRes1.status === 400, 'Rejects blood pressure missing diastolic (HTTP 400)');
  assert(bpIncompleteRes1.data?.message?.includes('Both systolic and diastolic'), 'Clear error requiring both BP values');

  // 3.3 BP diastolic without systolic
  const bpIncompleteRes2 = await request(BASE_URL, '/api/vitals', {
    method: 'POST',
    headers: headersA,
    body: { bloodPressure: { diastolic: 80 } }
  });
  assert(bpIncompleteRes2.status === 400, 'Rejects blood pressure missing systolic (HTTP 400)');

  // 3.4 Invalid / NaN blood pressure
  const bpInvalidRes = await request(BASE_URL, '/api/vitals', {
    method: 'POST',
    headers: headersA,
    body: { bloodPressure: 'abc/xyz' }
  });
  assert(bpInvalidRes.status === 400, 'Rejects non-numeric blood pressure string (HTTP 400)');

  // 3.5 Invalid / NaN heart rate
  const hrInvalidRes = await request(BASE_URL, '/api/vitals', {
    method: 'POST',
    headers: headersA,
    body: { heartRate: 'invalid_hr' }
  });
  assert(hrInvalidRes.status === 400, 'Rejects non-numeric heart rate (HTTP 400)');

  // 3.6 Invalid / NaN SpO2
  const spo2InvalidRes = await request(BASE_URL, '/api/vitals', {
    method: 'POST',
    headers: headersA,
    body: { spO2: 'not_a_number' }
  });
  assert(spo2InvalidRes.status === 400, 'Rejects non-numeric SpO2 (HTTP 400)');

  // 3.7 Invalid / NaN body temperature
  const tempInvalidRes = await request(BASE_URL, '/api/vitals', {
    method: 'POST',
    headers: headersA,
    body: { bodyTemperature: 'warm' }
  });
  assert(tempInvalidRes.status === 400, 'Rejects non-numeric body temperature (HTTP 400)');

  // 3.8 Invalid measuredAt date
  const dateInvalidRes = await request(BASE_URL, '/api/vitals', {
    method: 'POST',
    headers: headersA,
    body: { heartRate: 75, measuredAt: 'invalid-date-string' }
  });
  assert(dateInvalidRes.status === 400, 'Rejects invalid measuredAt date format (HTTP 400)');

  // -------------------------------------------------------------
  // 4. Successful Vital Measurements Recording
  // -------------------------------------------------------------
  console.log('\n--- 4. Recording Valid Vital Measurements ---');
  // 4.1 First record: Full physiological baseline
  const vitalRecord1 = {
    bloodPressure: { systolic: 118, diastolic: 76 },
    heartRate: 72,
    spO2: 98,
    bodyTemperature: 98.4,
    bmi: 22.8,
    bloodGlucose: 94,
    notes: 'Morning resting baseline assessment',
    source: 'Patient Reported'
  };

  const createRes1 = await request(BASE_URL, '/api/vitals', {
    method: 'POST',
    headers: headersA,
    body: vitalRecord1
  });
  assert(createRes1.status === 201, 'POST /api/vitals returns HTTP 201 Created');
  assert(createRes1.data?.success === true, 'Response specifies success: true');
  assert(createRes1.data?.vital?.heartRate === 72, 'Heart rate persisted accurately (72)');
  assert(createRes1.data?.vital?.bloodPressure?.systolic === 118, 'Systolic persisted accurately (118)');
  assert(createRes1.data?.vital?.bloodPressure?.diastolic === 76, 'Diastolic persisted accurately (76)');
  assert(createRes1.data?.vital?.spO2 === 98, 'SpO2 persisted accurately (98)');
  const recordId1 = createRes1.data.vital._id;

  // 4.2 Second record: String BP ("124/82") and updated heart rate
  const createRes2 = await request(BASE_URL, '/api/vitals', {
    method: 'POST',
    headers: headersA,
    body: {
      bloodPressure: '124/82',
      heartRate: 80,
      notes: 'Post-afternoon walk'
    }
  });
  assert(createRes2.status === 201, 'Parsed string BP "124/82" successfully returns HTTP 201');
  assert(createRes2.data?.vital?.bloodPressure?.systolic === 124, 'String BP parsed systolic 124');
  assert(createRes2.data?.vital?.bloodPressure?.diastolic === 82, 'String BP parsed diastolic 82');
  assert(createRes2.data?.vital?.heartRate === 80, 'Updated heart rate persisted (80)');
  const recordId2 = createRes2.data.vital._id;

  // 4.3 Third record: Single parameter (bloodGlucose only) via Vite Proxy
  const createRes3 = await request(PROXY_URL, '/api/vitals', {
    method: 'POST',
    headers: headersA,
    body: {
      bloodGlucose: 105,
      notes: 'Postprandial glucose check'
    }
  });
  assert(createRes3.status === 201, 'Single vital parameter via Vite Proxy returns HTTP 201');
  assert(createRes3.data?.vital?.bloodGlucose === 105, 'Blood glucose recorded accurately (105)');
  const recordId3 = createRes3.data.vital._id;

  // -------------------------------------------------------------
  // 5. Aggregation Engine (GET /api/vitals/latest)
  // -------------------------------------------------------------
  console.log('\n--- 5. Aggregation Engine (GET /api/vitals/latest) ---');
  const latestRes = await request(BASE_URL, '/api/vitals/latest', { headers: headersA });
  assert(latestRes.status === 200, 'GET /api/vitals/latest returns HTTP 200');
  assert(latestRes.data?.hasAny === true, 'hasAny is true after logging measurements');

  const latestData = latestRes.data.latest;
  // Blood pressure should be from Record 2 (124/82)
  assert(latestData.bloodPressure?.value === '124/82', 'Latest BP consolidated to most recent reading (124/82)');
  assert(latestData.bloodPressure?.systolic === 124, 'Latest systolic is 124');
  assert(latestData.bloodPressure?.diastolic === 82, 'Latest diastolic is 82');

  // Heart rate should be from Record 2 (80 bpm)
  assert(latestData.heartRate?.value === 80, 'Latest heart rate consolidated to 80 bpm');

  // Blood glucose should be from Record 3 (105 mg/dL)
  assert(latestData.bloodGlucose?.value === 105, 'Latest glucose consolidated to 105 mg/dL');

  // SpO2, Temperature, and BMI should still be present from Record 1
  assert(latestData.spO2?.value === 98, 'Latest SpO2 gracefully consolidated from Record 1 (98%)');
  assert(latestData.bodyTemperature?.value === 98.4, 'Latest temperature consolidated from Record 1 (98.4°F)');
  assert(latestData.bmi?.value === 22.8, 'Latest BMI consolidated from Record 1 (22.8)');

  // Verify recentHistory
  assert(Array.isArray(latestRes.data.recentHistory) && latestRes.data.recentHistory.length === 3, 'recentHistory contains 3 entries');

  // -------------------------------------------------------------
  // 6. Chronological History & Pagination (GET /api/vitals)
  // -------------------------------------------------------------
  console.log('\n--- 6. History Listing & Limit ---');
  const historyRes = await request(BASE_URL, '/api/vitals', { headers: headersA });
  assert(historyRes.status === 200, 'GET /api/vitals returns HTTP 200');
  assert(historyRes.data?.count === 3, 'Total records count is 3');
  assert(historyRes.data?.vitals[0]._id === recordId3, 'Newest record (Record 3) is listed first');

  const limitRes = await request(BASE_URL, '/api/vitals?limit=2', { headers: headersA });
  assert(limitRes.status === 200, 'GET /api/vitals?limit=2 returns HTTP 200');
  assert(limitRes.data?.vitals?.length === 2, 'Limit parameter accurately caps result length to 2');

  // -------------------------------------------------------------
  // 7. Multi-Tenant Patient Isolation
  // -------------------------------------------------------------
  console.log('\n--- 7. Multi-Tenant Patient Isolation ---');
  const patientB = await registerTestPatient('vital_patient_b');
  console.log(`  Registered Patient B: ${patientB.credentials.email} (ID: ${patientB.user.id})`);
  const headersB = { Authorization: `Bearer ${patientB.token}` };

  // Patient B checks /api/vitals/latest
  const patientBLatest = await request(BASE_URL, '/api/vitals/latest', { headers: headersB });
  assert(patientBLatest.status === 200, 'Patient B requests latest vitals successfully');
  assert(patientBLatest.data?.hasAny === false, 'Patient B sees hasAny: false (cannot see Patient A vitals)');
  assert(patientBLatest.data?.latest === null, 'Patient B latest object is null');
  assert(patientBLatest.data?.recentHistory?.length === 0, 'Patient B history is empty');

  // Patient B checks /api/vitals
  const patientBList = await request(BASE_URL, '/api/vitals', { headers: headersB });
  assert(patientBList.data?.count === 0, 'Patient B history count is strictly 0');
  assert(patientBList.data?.vitals?.length === 0, 'Patient B vitals list is empty');

  // Patient B attempts to delete Patient A's vital record
  const unauthorizedDelete = await request(BASE_URL, `/api/vitals/${recordId1}`, {
    method: 'DELETE',
    headers: headersB
  });
  assert(unauthorizedDelete.status === 404, 'Patient B cannot delete Patient A vital record (returns HTTP 404 Not Found)');

  // Patient A deletes own record
  const authorizedDelete = await request(BASE_URL, `/api/vitals/${recordId3}`, {
    method: 'DELETE',
    headers: headersA
  });
  assert(authorizedDelete.status === 200, 'Patient A successfully deletes own vital record (HTTP 200)');
  assert(authorizedDelete.data?.success === true, 'Delete response specifies success: true');

  // Verify deletion reflected in history
  const historyAfterDelete = await request(BASE_URL, '/api/vitals', { headers: headersA });
  assert(historyAfterDelete.data?.count === 2, 'Patient A count decremented to 2');

  // -------------------------------------------------------------
  // 8. Persistence Across Page Refresh / Re-Login Simulation
  // -------------------------------------------------------------
  console.log('\n--- 8. Persistence Across Re-Login Simulation ---');
  const loginRes = await request(BASE_URL, '/api/auth/login', {
    method: 'POST',
    body: {
      email: patientA.credentials.email,
      password: patientA.credentials.password
    }
  });
  assert(loginRes.status === 200, 'Patient A re-login returns HTTP 200 with new JWT token');
  const freshToken = loginRes.data.token;
  const freshHeaders = { Authorization: `Bearer ${freshToken}` };

  const refreshVitals = await request(PROXY_URL, '/api/vitals/latest', { headers: freshHeaders });
  assert(refreshVitals.status === 200, 'GET /api/vitals/latest with fresh token returns HTTP 200');
  assert(refreshVitals.data?.hasAny === true, 'Vitals remain persisted and available after session renewal');
  assert(refreshVitals.data?.latest?.bloodPressure?.value === '124/82', 'Persisted BP is intact (124/82)');
  assert(refreshVitals.data?.latest?.heartRate?.value === 80, 'Persisted HR is intact (80 bpm)');

  // -------------------------------------------------------------
  // 9. Database Cleanup
  // -------------------------------------------------------------
  console.log('\n--- 9. Safe Cleanup of Test Patients & Records ---');
  const mongoUri = 'mongodb://127.0.0.1:27017/smart_hospital';
  await mongoose.connect(mongoUri);

  const vitalsCleanup = await mongoose.connection.collection('vitals').deleteMany({
    userId: {
      $in: [new mongoose.Types.ObjectId(patientA.user.id), new mongoose.Types.ObjectId(patientB.user.id)]
    }
  });
  console.log(`  Removed ${vitalsCleanup.deletedCount} temporary vital test documents`);

  const usersCleanup = await mongoose.connection.collection('users').deleteMany({
    _id: {
      $in: [new mongoose.Types.ObjectId(patientA.user.id), new mongoose.Types.ObjectId(patientB.user.id)]
    }
  });
  console.log(`  Removed ${usersCleanup.deletedCount} temporary test patient accounts`);
  assert(usersCleanup.deletedCount === 2, 'Successfully cleaned up both test patients from MongoDB');

  await mongoose.disconnect();

  // --- Final Summary ---
  console.log('\n================================================================');
  console.log(`🎉 Vitals Persistence Verification Complete: ${passed}/${total} assertions passed!`);
  console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test suite failed with error:', err.message);
  process.exit(1);
});
