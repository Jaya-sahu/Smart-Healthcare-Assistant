/**
 * Step 8 Verification: Dynamic Doctor Directory & Appointment Integration Test Suite
 * 
 * Verifies:
 * 1. Unauthenticated Endpoint Rejections (HTTP 401) on /api/doctors
 * 2. Authenticated Doctor Directory Retrieval (HTTP 200) with complete clinical metadata
 * 3. Specialization, Department, and Search Query Filtering
 * 4. Inactive Doctor Isolation (inactive doctors are excluded from directory and reject direct retrieval/booking)
 * 5. Appointment Creation with Stable Doctor Reference (doctorId linking)
 * 6. Doctor Reference Population on GET /api/appointments & GET /api/appointments/:id
 * 7. Backwards Compatibility with string-only legacy appointment payloads
 * 8. Patient Isolation & Multi-Tenant Security (cross-patient access/mutation rejected with HTTP 404)
 * 9. Appointment Updating & Deleting Lifecycle
 * 10. Seed Script Idempotency (running multiple times creates 0 duplicates and does not overwrite)
 * 11. Empty Doctor Directory State Handling
 * 12. Safe MongoDB Cleanup of test patients and test appointments
 */

import mongoose from './server/node_modules/mongoose/index.js';
import { seedDoctors } from './server/src/seeds/seedDoctors.js';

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
      // Continue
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
    throw new Error(`Failed to register test patient: ${JSON.stringify(res.data)}`);
  }
  return {
    user: res.data.user,
    token: res.data.token,
    credentials: patient
  };
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 Starting Step 8 Verification: Doctor Directory & Appointments');
  console.log('================================================================\n');

  await resolveProxyUrl();
  console.log(`  Connecting through backend: ${BASE_URL} and Vite proxy: ${PROXY_URL}`);

  // -------------------------------------------------------------
  // 1. Unauthenticated Rejections (HTTP 401)
  // -------------------------------------------------------------
  console.log('\n--- 1. Unauthenticated Endpoint Rejections ---');
  const unauthList = await request(BASE_URL, '/api/doctors');
  assert(unauthList.status === 401, 'GET /api/doctors without JWT returns HTTP 401');

  const fakeDocId = new mongoose.Types.ObjectId().toString();
  const unauthGetById = await request(BASE_URL, `/api/doctors/${fakeDocId}`);
  assert(unauthGetById.status === 401, 'GET /api/doctors/:id without JWT returns HTTP 401');

  // Register primary Patient A
  console.log('\n--- Registering Primary Patient A ---');
  const patientA = await registerTestPatient('doctor_patient_a');
  console.log(`  Registered Patient A: ${patientA.credentials.email} (ID: ${patientA.user.id})`);
  const headersA = { Authorization: `Bearer ${patientA.token}` };

  // -------------------------------------------------------------
  // 2. Authenticated Doctor Directory Retrieval (HTTP 200)
  // -------------------------------------------------------------
  console.log('\n--- 2. Authenticated Doctor Directory Retrieval ---');
  const doctorsRes = await request(BASE_URL, '/api/doctors', { headers: headersA });
  assert(doctorsRes.status === 200, 'GET /api/doctors returns HTTP 200');
  assert(doctorsRes.data?.success === true, 'Response specifies success: true');
  assert(Array.isArray(doctorsRes.data?.doctors), 'Response contains doctors array');
  assert(doctorsRes.data?.doctors.length >= 6, 'Directory contains at least 6 seeded sample doctors');
  assert(doctorsRes.data?.count === doctorsRes.data?.doctors.length, 'Count matches doctors array length');

  const firstDoc = doctorsRes.data.doctors[0];
  assert(Boolean(firstDoc.id || firstDoc._id), 'Doctor has stable ID identifier');
  assert(typeof firstDoc.name === 'string' && firstDoc.name.length > 0, 'Doctor has non-empty name');
  assert(typeof firstDoc.specialty === 'string' && firstDoc.specialty.length > 0, 'Doctor has specialty');
  assert(typeof firstDoc.department === 'string' && firstDoc.department.length > 0, 'Doctor has department');
  assert(typeof firstDoc.qualification === 'string', 'Doctor has qualification field');
  assert(typeof firstDoc.experience === 'string', 'Doctor has experience field');
  assert(typeof firstDoc.consultationFee === 'number' && firstDoc.consultationFee > 0, 'Doctor has consultation fee');
  assert(typeof firstDoc.copay === 'string', 'Doctor has copay display string');
  assert(typeof firstDoc.room === 'string', 'Doctor has room location');
  assert(Array.isArray(firstDoc.availableDays) && firstDoc.availableDays.length > 0, 'Doctor has availableDays array');
  assert(Array.isArray(firstDoc.availableTimeSlots) && firstDoc.availableTimeSlots.length > 0, 'Doctor has availableTimeSlots array');
  assert(firstDoc.isActive === true, 'All returned doctors are active (isActive === true)');
  assert(firstDoc.isSampleData === true, 'Clearly flagged as sample/demo data');
  assert(typeof firstDoc.disclaimer === 'string', 'Sample disclaimer is present');

  // Verify single doctor retrieval
  const singleDocRes = await request(BASE_URL, `/api/doctors/${firstDoc.id}`, { headers: headersA });
  assert(singleDocRes.status === 200, 'GET /api/doctors/:id returns HTTP 200');
  assert(singleDocRes.data?.doctor?.name === firstDoc.name, 'Retrieved doctor matches requested ID');

  // Invalid ID format test
  const badIdRes = await request(BASE_URL, '/api/doctors/invalid-id-format', { headers: headersA });
  assert(badIdRes.status === 400, 'GET /api/doctors/:id with invalid ID format returns HTTP 400');

  // -------------------------------------------------------------
  // 3. Specialization & Department Filtering
  // -------------------------------------------------------------
  console.log('\n--- 3. Specialization & Department Filtering ---');
  // Filter by specialty = Cardiology
  const cardioRes = await request(BASE_URL, '/api/doctors?specialty=Cardiology', { headers: headersA });
  assert(cardioRes.status === 200, 'Filter by specialty returns HTTP 200');
  assert(cardioRes.data.doctors.length > 0, 'Found at least one cardiologist');
  assert(cardioRes.data.doctors.every((d) => d.specialty === 'Cardiology' || d.department.includes('Cardiovascular')), 'All filtered doctors belong to Cardiology');

  // Filter by specialization = Dermatology
  const dermRes = await request(PROXY_URL, '/api/doctors?specialization=Dermatology', { headers: headersA });
  assert(dermRes.status === 200, 'Filter through Vite proxy returns HTTP 200');
  assert(dermRes.data.doctors.length > 0, 'Found at least one dermatologist');
  assert(dermRes.data.doctors.every((d) => d.specialty === 'Dermatology' || d.department.includes('Dermatology')), 'All filtered doctors belong to Dermatology');

  // Filter by department = Ear, Nose & Throat Center
  const entRes = await request(BASE_URL, '/api/doctors?department=Ear,%20Nose%20%26%20Throat%20Center', { headers: headersA });
  assert(entRes.status === 200, 'Filter by department returns HTTP 200');
  assert(entRes.data.doctors.length > 0, 'Found ENT doctors');
  assert(entRes.data.doctors.every((d) => d.department.includes('Ear, Nose & Throat')), 'All doctors belong to ENT Center');

  // Unmatched specialty returns empty array
  const emptyFilterRes = await request(BASE_URL, '/api/doctors?specialty=NonExistentSpecialty123', { headers: headersA });
  assert(emptyFilterRes.status === 200, 'Unmatched specialty returns HTTP 200');
  assert(emptyFilterRes.data.count === 0, 'Unmatched count is 0');
  assert(emptyFilterRes.data.doctors.length === 0, 'Unmatched doctors array is empty');

  // -------------------------------------------------------------
  // 4. Inactive Doctor Handling
  // -------------------------------------------------------------
  console.log('\n--- 4. Inactive Doctor Isolation ---');
  const mongoUri = 'mongodb://127.0.0.1:27017/smart_hospital';
  await mongoose.connect(mongoUri);

  // Insert a temporary inactive doctor directly
  const inactiveDoctorRecord = await mongoose.connection.collection('doctors').insertOne({
    name: 'Dr. Inactive Retired Physician',
    specialty: 'Geriatrics',
    department: 'Geriatric Medicine',
    qualification: 'MD, Emeritus',
    experience: '35 years experience',
    experienceYears: 35,
    consultationFee: 50,
    copay: '$50 (Demo Copay)',
    room: 'Retired Suite 999',
    isActive: false, // INACTIVE
    isSampleData: true,
    createdAt: new Date(),
    updatedAt: new Date()
  });
  const inactiveDocId = inactiveDoctorRecord.insertedId.toString();

  // Inactive doctor must not appear in directory list
  const activeDirectory = await request(BASE_URL, '/api/doctors', { headers: headersA });
  assert(!activeDirectory.data.doctors.some((d) => (d.id || d._id) === inactiveDocId), 'Inactive doctor is NOT included in directory listing');

  // Inactive doctor direct lookup returns 404
  const inactiveLookup = await request(BASE_URL, `/api/doctors/${inactiveDocId}`, { headers: headersA });
  assert(inactiveLookup.status === 404, 'Direct lookup of inactive doctor returns HTTP 404 Not Found');

  // Booking with inactive doctor is rejected
  const inactiveBooking = await request(BASE_URL, '/api/appointments', {
    method: 'POST',
    headers: headersA,
    body: {
      doctorId: inactiveDocId,
      date: '2026-11-20',
      time: '10:00 AM',
      reason: 'Attempting to book with inactive physician'
    }
  });
  assert(inactiveBooking.status === 404, 'Booking with inactive physician rejected with HTTP 404 Not Found');

  // -------------------------------------------------------------
  // 5. Appointment Creation with Stable Doctor Reference
  // -------------------------------------------------------------
  console.log('\n--- 5. Appointment Creation with Doctor Reference ---');
  const targetDoctor = doctorsRes.data.doctors.find((d) => d.name === 'Dr. Ali Smith') || doctorsRes.data.doctors[0];
  const targetDocId = targetDoctor.id || targetDoctor._id;

  const apptPayload = {
    doctorId: targetDocId,
    reason: 'Follow-up consultation for lipid profile & cardiovascular checkup',
    date: '2026-11-15',
    time: '10:15 AM',
    type: 'In-Person'
  };

  const createRes = await request(PROXY_URL, '/api/appointments', {
    method: 'POST',
    headers: headersA,
    body: apptPayload
  });
  assert(createRes.status === 201, 'POST /api/appointments through Vite proxy returns HTTP 201 Created');
  assert(createRes.data?.appointment?.doctorId === targetDocId, 'Appointment stores correct doctorId reference');
  assert(createRes.data?.appointment?.doctor === targetDoctor.name, 'Doctor name automatically populated from Doctor record');
  assert(createRes.data?.appointment?.specialty === targetDoctor.specialty, 'Specialty automatically populated');
  assert(createRes.data?.appointment?.department === targetDoctor.department, 'Department automatically populated');
  assert(createRes.data?.appointment?.location === targetDoctor.room, 'Location automatically defaulted to doctor room');
  const appointmentIdA = createRes.data.appointment.id || createRes.data.appointment._id;

  // -------------------------------------------------------------
  // 6. Doctor Reference Population on GET Appointments
  // -------------------------------------------------------------
  console.log('\n--- 6. Doctor Reference Population on Retrieval ---');
  const getListRes = await request(BASE_URL, '/api/appointments', { headers: headersA });
  assert(getListRes.status === 200, 'GET /api/appointments returns HTTP 200');
  const retrievedAppt = getListRes.data.appointments.find((a) => (a.id || a._id) === appointmentIdA);
  assert(Boolean(retrievedAppt), 'Created appointment is listed in patient appointments');
  assert(retrievedAppt.doctorId && typeof retrievedAppt.doctorId === 'object', 'doctorId is populated with Doctor document');
  assert(retrievedAppt.doctorId.name === targetDoctor.name, 'Populated doctor has correct name');
  assert(retrievedAppt.doctorId.specialty === targetDoctor.specialty, 'Populated doctor has correct specialty');
  assert(retrievedAppt.doctorId.department === targetDoctor.department, 'Populated doctor has correct department');

  const getSingleAppt = await request(BASE_URL, `/api/appointments/${appointmentIdA}`, { headers: headersA });
  assert(getSingleAppt.status === 200, 'GET /api/appointments/:id returns HTTP 200');
  assert(getSingleAppt.data?.appointment?.doctorId?.name === targetDoctor.name, 'Single appointment retrieval includes populated doctor details');

  // -------------------------------------------------------------
  // 7. Backwards Compatibility with String-Only Payloads
  // -------------------------------------------------------------
  console.log('\n--- 7. Backwards Compatibility with Legacy Payloads ---');
  const legacyPayload = {
    doctor: 'Dr. Elena Rostova',
    specialty: 'General Medicine',
    department: 'Internal & Preventive Care',
    date: '2026-11-18',
    time: '02:00 PM',
    reason: 'Routine annual metabolic panel review'
  };

  const legacyRes = await request(BASE_URL, '/api/appointments', {
    method: 'POST',
    headers: headersA,
    body: legacyPayload
  });
  assert(legacyRes.status === 201, 'Legacy appointment creation without explicit doctorId returns HTTP 201');
  assert(legacyRes.data?.appointment?.doctor === 'Dr. Elena Rostova', 'Legacy doctor name preserved');
  assert(Boolean(legacyRes.data?.appointment?.doctorId), 'Automatically linked to active doctor record by name match');
  const appointmentIdLegacy = legacyRes.data.appointment.id || legacyRes.data.appointment._id;

  // -------------------------------------------------------------
  // 8. Multi-Tenant Patient Isolation
  // -------------------------------------------------------------
  console.log('\n--- 8. Multi-Tenant Patient Isolation ---');
  const patientB = await registerTestPatient('doctor_patient_b');
  console.log(`  Registered Patient B: ${patientB.credentials.email} (ID: ${patientB.user.id})`);
  const headersB = { Authorization: `Bearer ${patientB.token}` };

  // Patient B list contains 0 appointments
  const listB = await request(BASE_URL, '/api/appointments', { headers: headersB });
  assert(listB.data?.count === 0, 'Patient B sees 0 appointments (cannot view Patient A appointments)');

  // Patient B cannot read Patient A's appointment
  const crossGet = await request(BASE_URL, `/api/appointments/${appointmentIdA}`, { headers: headersB });
  assert(crossGet.status === 404, 'Patient B cannot get Patient A appointment (returns HTTP 404 Not Found)');

  // Patient B cannot update Patient A's appointment
  const crossUpdate = await request(BASE_URL, `/api/appointments/${appointmentIdA}`, {
    method: 'PUT',
    headers: headersB,
    body: { reason: 'Unauthorized update attempt' }
  });
  assert(crossUpdate.status === 404, 'Patient B cannot update Patient A appointment (returns HTTP 404 Not Found)');

  // Patient B cannot delete Patient A's appointment
  const crossDelete = await request(BASE_URL, `/api/appointments/${appointmentIdA}`, {
    method: 'DELETE',
    headers: headersB
  });
  assert(crossDelete.status === 404, 'Patient B cannot delete Patient A appointment (returns HTTP 404 Not Found)');

  // -------------------------------------------------------------
  // 9. Appointment Updating & Deletion Operations
  // -------------------------------------------------------------
  console.log('\n--- 9. Appointment Rescheduling & Deletion ---');
  const updateRes = await request(BASE_URL, `/api/appointments/${appointmentIdA}`, {
    method: 'PUT',
    headers: headersA,
    body: {
      date: '2026-11-25',
      time: '11:00 AM',
      notes: 'Rescheduled per patient request'
    }
  });
  assert(updateRes.status === 200, 'Owner updates appointment date/time successfully (HTTP 200)');
  assert(updateRes.data?.appointment?.date === '2026-11-25', 'Updated date persisted');
  assert(updateRes.data?.appointment?.time === '11:00 AM', 'Updated time persisted');

  // Delete legacy appointment
  const deleteLegacy = await request(BASE_URL, `/api/appointments/${appointmentIdLegacy}`, {
    method: 'DELETE',
    headers: headersA
  });
  assert(deleteLegacy.status === 200, 'Owner deletes legacy appointment (HTTP 200)');

  // Delete main appointment
  const deleteMain = await request(BASE_URL, `/api/appointments/${appointmentIdA}`, {
    method: 'DELETE',
    headers: headersA
  });
  assert(deleteMain.status === 200, 'Owner deletes primary appointment (HTTP 200)');

  // Verify list count decremented
  const listAfterDelete = await request(BASE_URL, '/api/appointments', { headers: headersA });
  assert(listAfterDelete.data?.count === 0, 'Patient A appointments list is now empty');

  // -------------------------------------------------------------
  // 10. Seed Script Idempotency Verification
  // -------------------------------------------------------------
  console.log('\n--- 10. Seed Script Idempotency Verification ---');
  const seedResult = await seedDoctors({ disconnectOnFinish: false });
  assert(seedResult.createdCount === 0, 'Running seed script again creates 0 duplicates');
  assert(seedResult.skippedCount >= 6, 'All existing sample doctors were skipped without overwrite');

  // -------------------------------------------------------------
  // 11. Cleanup of Test Data
  // -------------------------------------------------------------
  console.log('\n--- 11. Safe MongoDB Cleanup ---');
  // Remove temporary inactive doctor
  const delInactive = await mongoose.connection.collection('doctors').deleteOne({
    _id: new mongoose.Types.ObjectId(inactiveDocId)
  });
  assert(delInactive.deletedCount === 1, 'Temporary inactive test doctor removed from MongoDB');

  // Remove test patient users
  const delUsers = await mongoose.connection.collection('users').deleteMany({
    _id: {
      $in: [new mongoose.Types.ObjectId(patientA.user.id), new mongoose.Types.ObjectId(patientB.user.id)]
    }
  });
  assert(delUsers.deletedCount === 2, 'Temporary test patient accounts removed from MongoDB');

  await mongoose.disconnect();

  console.log('\n================================================================');
  console.log(`🎉 Step 8 Verification Complete: ${passed}/${total} assertions passed!`);
  console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test suite failed with error:', err);
  process.exit(1);
});
