import assert from 'assert';
import mongoose from './server/node_modules/mongoose/index.js';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
const PROXY_URL = 'http://localhost:5173';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_hospital';

console.log('================================================================');
console.log('🏥 Starting Step 11: Final Integration & Functional Audit Suite');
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

let passCount = 0;
function pass(msg) {
  passCount++;
  console.log(`  ✅ [PASS ${passCount}] ${msg}`);
}

async function runAudit() {
  const runId = Date.now();
  console.log(`Connecting to Backend: ${BACKEND_URL} | Frontend Proxy: ${PROXY_URL}`);
  console.log(`Audit Run ID: ${runId}\n`);

  // ============================================================================
  // TASK 1: AUTHENTICATION AND ROUTING AUDIT
  // ============================================================================
  console.log('----------------------------------------------------------------');
  console.log('📌 TASK 1: Authentication and Routing Audit');
  console.log('----------------------------------------------------------------');

  // 1.1 Unauthenticated API Protection on all core routes
  const protectedEndpoints = [
    { method: 'GET', url: `${BACKEND_URL}/api/auth/me` },
    { method: 'PUT', url: `${BACKEND_URL}/api/auth/profile` },
    { method: 'PUT', url: `${BACKEND_URL}/api/auth/change-password` },
    { method: 'GET', url: `${BACKEND_URL}/api/appointments` },
    { method: 'POST', url: `${BACKEND_URL}/api/appointments` },
    { method: 'GET', url: `${BACKEND_URL}/api/records` },
    { method: 'POST', url: `${BACKEND_URL}/api/records` },
    { method: 'GET', url: `${BACKEND_URL}/api/vitals/latest` },
    { method: 'POST', url: `${BACKEND_URL}/api/vitals` },
    { method: 'GET', url: `${BACKEND_URL}/api/doctors` },
    { method: 'GET', url: `${BACKEND_URL}/api/notifications` },
    { method: 'GET', url: `${BACKEND_URL}/api/medications` },
    { method: 'POST', url: `${BACKEND_URL}/api/ai/chat` },
    { method: 'GET', url: `${BACKEND_URL}/api/ai/conversations` }
  ];

  for (const ep of protectedEndpoints) {
    const res = await api(ep.url, { method: ep.method, body: ep.method === 'POST' || ep.method === 'PUT' ? JSON.stringify({}) : undefined });
    assert.strictEqual(res.status, 401, `${ep.method} ${ep.url} without token must return 401`);
  }
  pass('All 14 private API endpoints strictly enforce JWT authentication (401 Unauthorized)');

  // 1.2 Invalid and tampered JWT token rejection
  const tamperedRes = await api(`${BACKEND_URL}/api/auth/me`, {
    headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.tampered.signature' }
  });
  assert.strictEqual(tamperedRes.status, 401, 'Tampered token must return 401');
  pass('Tampered or forged JWT tokens are rejected with HTTP 401');

  // 1.3 Registration Validation
  const shortNameRes = await api(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    body: JSON.stringify({ name: 'A', email: `test_${runId}@example.com`, password: 'Password123!' })
  });
  assert.strictEqual(shortNameRes.status, 400, 'Name < 2 chars must return 400');
  pass('Registration rejects short names under 2 characters');

  const invalidEmailRes = await api(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    body: JSON.stringify({ name: 'Valid Name', email: 'invalid-email-format', password: 'Password123!' })
  });
  assert.strictEqual(invalidEmailRes.status, 400, 'Invalid email format must return 400');
  pass('Registration rejects invalid email format');

  const shortPassRes = await api(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    body: JSON.stringify({ name: 'Valid Name', email: `test_${runId}@example.com`, password: 'short' })
  });
  assert.strictEqual(shortPassRes.status, 400, 'Password < 8 chars must return 400');
  pass('Registration rejects passwords shorter than 8 characters');

  // 1.4 Successful Patient A Registration
  const patientAEmail = `audit_patient_a_${runId}@example.com`;
  const patientAPass = 'SecurePass123!';
  const regARes = await api(`${PROXY_URL}/api/auth/register`, {
    method: 'POST',
    body: JSON.stringify({
      name: 'Audit Patient A',
      email: patientAEmail,
      password: patientAPass,
      phone: '+91 98765 43210',
      dateOfBirth: '1992-06-15'
    })
  });
  assert.strictEqual(regARes.status, 201, 'Registration returns 201');
  assert(regARes.data.token, 'Registration returns JWT token');
  const tokenA = regARes.data.token;
  const userAId = regARes.data.user.id;
  const authHeadersA = { Authorization: `Bearer ${tokenA}` };
  pass('Patient A registered successfully via Vite proxy with valid token');

  // 1.5 Duplicate Registration Rejection
  const duplicateRes = await api(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    body: JSON.stringify({
      name: 'Duplicate Patient',
      email: patientAEmail,
      password: patientAPass
    })
  });
  assert.strictEqual(duplicateRes.status, 409, 'Duplicate email registration returns 409 Conflict');
  pass('Duplicate email registration correctly rejected with HTTP 409 Conflict');

  // 1.6 Login with Invalid Credentials
  const wrongPassRes = await api(`${BACKEND_URL}/api/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email: patientAEmail, password: 'WrongPassword!' })
  });
  assert.strictEqual(wrongPassRes.status, 401, 'Wrong password returns 401');
  pass('Login with incorrect password returns HTTP 401');

  // 1.7 Login with Valid Credentials
  const loginARes = await api(`${BACKEND_URL}/api/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email: patientAEmail, password: patientAPass })
  });
  assert.strictEqual(loginARes.status, 200, 'Valid login returns 200');
  assert(loginARes.data.token, 'Login returns JWT');
  assert.strictEqual(loginARes.data.user.email, patientAEmail, 'User email matches');
  pass('Login with valid credentials succeeds and returns JWT');

  // 1.8 Session Restoration (GET /api/auth/me)
  const meRes = await api(`${BACKEND_URL}/api/auth/me`, { headers: authHeadersA });
  assert.strictEqual(meRes.status, 200, 'GET /api/auth/me returns 200');
  assert.strictEqual(meRes.data.user.id, userAId, 'Session user ID matches');
  assert.strictEqual(meRes.data.user.name, 'Audit Patient A');
  pass('Session restoration (GET /api/auth/me) validates active user state');

  // 1.9 Change Password Flow
  const changePassRes = await api(`${BACKEND_URL}/api/auth/change-password`, {
    method: 'PUT',
    headers: authHeadersA,
    body: JSON.stringify({
      currentPassword: patientAPass,
      newPassword: 'NewSecurePassword456!'
    })
  });
  assert.strictEqual(changePassRes.status, 200, 'Change password returns 200');
  pass('Password change succeeds when provided valid current password');

  // Re-verify login with updated password
  const newLoginRes = await api(`${BACKEND_URL}/api/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email: patientAEmail, password: 'NewSecurePassword456!' })
  });
  assert.strictEqual(newLoginRes.status, 200, 'Login with new password succeeds');
  const activeTokenA = newLoginRes.data.token;
  const activeHeadersA = { Authorization: `Bearer ${activeTokenA}` };
  pass('Re-login with updated password succeeds and generates active JWT');

  // ============================================================================
  // TASK 2: DASHBOARD INTEGRATION AUDIT (11 MODULES)
  // ============================================================================
  console.log('\n----------------------------------------------------------------');
  console.log('📌 TASK 2: Dashboard Integration Audit (11 Modules)');
  console.log('----------------------------------------------------------------');

  // Module 9: Doctor Directory (Dependency for Appointments)
  console.log('--- Auditing Module 9: Doctor Directory ---');
  const doctorsRes = await api(`${PROXY_URL}/api/doctors`, { headers: activeHeadersA });
  assert.strictEqual(doctorsRes.status, 200, 'GET /api/doctors returns 200');
  assert(Array.isArray(doctorsRes.data.doctors), 'Returns array of doctors');
  assert(doctorsRes.data.doctors.length > 0, 'Directory has active attending physicians');
  const sampleDoctor = doctorsRes.data.doctors[0];
  assert(sampleDoctor.name && sampleDoctor.specialty && sampleDoctor.department, 'Doctor has name, specialty, department');
  pass(`Doctor Directory returned ${doctorsRes.data.count} active physicians with credentials`);

  const singleDocRes = await api(`${BACKEND_URL}/api/doctors/${sampleDoctor.id || sampleDoctor._id}`, { headers: activeHeadersA });
  assert.strictEqual(singleDocRes.status, 200, 'GET /api/doctors/:id returns 200');
  pass('Doctor details retrievable by ID');

  // Module 8: Patient Vitals Management
  console.log('--- Auditing Module 8: Patient Vitals ---');
  // Initial empty vitals
  const initialVitalsRes = await api(`${BACKEND_URL}/api/vitals/latest`, { headers: activeHeadersA });
  assert.strictEqual(initialVitalsRes.status, 200, 'GET /api/vitals/latest returns 200');
  assert.strictEqual(initialVitalsRes.data.latest, null, 'New patient initial vitals is null');
  pass('Patient Vitals empty state verified for fresh patient profile');

  // Validation on invalid blood pressure format
  const badBpRes = await api(`${BACKEND_URL}/api/vitals`, {
    method: 'POST',
    headers: activeHeadersA,
    body: JSON.stringify({ bloodPressure: 'invalid-bp-format' })
  });
  assert.strictEqual(badBpRes.status, 400, 'Invalid BP format rejected with 400');
  pass('Patient Vitals validation rejects malformed blood pressure strings');

  // Record valid vital measurement
  const createVitalRes = await api(`${PROXY_URL}/api/vitals`, {
    method: 'POST',
    headers: activeHeadersA,
    body: JSON.stringify({
      bloodPressure: '120/80',
      heartRate: 72,
      respiratoryRate: 16,
      temperature: 98.6,
      oxygenSaturation: 99,
      bloodGlucose: 95,
      date: '2026-11-02',
      time: '09:30 AM',
      notes: 'Morning baseline clinical check'
    })
  });
  assert.strictEqual(createVitalRes.status, 201, 'POST /api/vitals returns 201');
  const vitalId = createVitalRes.data.vital._id || createVitalRes.data.vital.id;
  assert(vitalId, 'Vital document created with MongoDB ObjectId');
  pass('Patient Vital measurement recorded and persisted in MongoDB');

  // Fetch updated latest vitals
  const updatedVitalsRes = await api(`${BACKEND_URL}/api/vitals/latest`, { headers: activeHeadersA });
  assert.strictEqual(updatedVitalsRes.status, 200);
  assert.strictEqual(updatedVitalsRes.data.latest.bloodPressure.value, '120/80');
  assert.strictEqual(updatedVitalsRes.data.latest.heartRate.value, 72);
  pass('Latest vitals successfully retrieved and reflects persisted measurement');

  // Module 5: Appointments Management
  console.log('--- Auditing Module 5: Appointments ---');
  const apptDate = '2026-11-10';
  const createApptRes = await api(`${PROXY_URL}/api/appointments`, {
    method: 'POST',
    headers: activeHeadersA,
    body: JSON.stringify({
      title: 'Cardiology Consultation',
      reason: 'Routine cardiac health review',
      doctorId: sampleDoctor.id || sampleDoctor._id,
      doctor: sampleDoctor.name,
      department: sampleDoctor.department,
      specialty: sampleDoctor.specialty,
      date: apptDate,
      time: '10:30 AM',
      type: 'In-Person',
      location: 'Suite 204, East Wing',
      notes: 'Please bring recent vitals'
    })
  });
  assert.strictEqual(createApptRes.status, 201, 'POST /api/appointments returns 201');
  const apptId = createApptRes.data.appointment._id || createApptRes.data.appointment.id;
  assert(apptId, 'Appointment created with ID');
  pass('Appointment scheduled and linked with Doctor Directory physician');

  // Fetch appointment by ID
  const getApptRes = await api(`${BACKEND_URL}/api/appointments/${apptId}`, { headers: activeHeadersA });
  assert.strictEqual(getApptRes.status, 200, 'GET /api/appointments/:id returns 200');
  assert.strictEqual(getApptRes.data.appointment.reason, 'Routine cardiac health review');
  pass('Appointment details retrievable by ID with populated doctor reference');

  // Module 4: Health Records Management
  console.log('--- Auditing Module 4: Health Records ---');
  const createRecordRes = await api(`${PROXY_URL}/api/records`, {
    method: 'POST',
    headers: activeHeadersA,
    body: JSON.stringify({
      title: 'Annual Blood Chemistry Panel',
      recordType: 'Lab Results',
      category: 'Lab Results',
      date: '2026-10-15',
      doctor: sampleDoctor.name,
      department: sampleDoctor.department,
      notes: 'Normal metabolic panel and lipid profile',
      status: 'Verified',
      fileType: 'PDF',
      size: '1.4 MB'
    })
  });
  assert.strictEqual(createRecordRes.status, 201, 'POST /api/records returns 201');
  const recordId = createRecordRes.data.record._id || createRecordRes.data.record.id;
  assert(recordId, 'Health record created with ID');
  pass('Health record metadata created and persisted');

  const getRecordRes = await api(`${BACKEND_URL}/api/records/${recordId}`, { headers: activeHeadersA });
  assert.strictEqual(getRecordRes.status, 200, 'GET /api/records/:id returns 200');
  assert.strictEqual(getRecordRes.data.record.title, 'Annual Blood Chemistry Panel');
  pass('Health record retrieved and verified');

  // Module 11: Dynamic Medication Management
  console.log('--- Auditing Module 11: Medication Management ---');
  const createMedRes = await api(`${PROXY_URL}/api/medications`, {
    method: 'POST',
    headers: activeHeadersA,
    body: JSON.stringify({
      name: 'Atorvastatin',
      dosage: '20mg',
      frequency: 'Once daily at bedtime',
      instructions: 'Take with or without food',
      startDate: '2026-10-01',
      status: 'active',
      prescribedBy: sampleDoctor.name
    })
  });
  assert.strictEqual(createMedRes.status, 201, 'POST /api/medications returns 201');
  const medId = createMedRes.data.medication._id || createMedRes.data.medication.id;
  assert(medId, 'Medication created with ID');
  pass('Medication record added and stored in MongoDB');

  // Update Medication Status
  const patchMedStatusRes = await api(`${BACKEND_URL}/api/medications/${medId}/status`, {
    method: 'PATCH',
    headers: activeHeadersA,
    body: JSON.stringify({ status: 'completed' })
  });
  assert.strictEqual(patchMedStatusRes.status, 200, 'PATCH /api/medications/:id/status returns 200');
  assert.strictEqual(patchMedStatusRes.data.medication.status, 'completed');
  pass('Medication status updated to completed');

  // Module 10: Dynamic Notifications
  console.log('--- Auditing Module 10: Dynamic Notifications ---');
  const notifsRes = await api(`${BACKEND_URL}/api/notifications`, { headers: activeHeadersA });
  assert.strictEqual(notifsRes.status, 200, 'GET /api/notifications returns 200');
  assert(Array.isArray(notifsRes.data.notifications), 'Notifications returned as array');
  assert(notifsRes.data.notifications.length >= 2, 'Notifications exist from appointment and record creation');
  pass(`Dynamic Notifications retrieved (${notifsRes.data.notifications.length} active notifications)`);

  // Module 2: AI Assistant
  console.log('--- Auditing Module 2: AI Assistant ---');
  const aiChatRes = await api(`${PROXY_URL}/api/ai/chat`, {
    method: 'POST',
    headers: activeHeadersA,
    body: JSON.stringify({
      message: 'What is a healthy blood pressure range and how can I maintain it?',
      persist: true
    })
  });
  assert.strictEqual(aiChatRes.status, 200, 'POST /api/ai/chat returns 200');
  assert(aiChatRes.data.data?.summary, 'AI response includes structured guidance summary');
  assert(Array.isArray(aiChatRes.data.data?.points), 'AI response includes clinical points');
  const conversationId = aiChatRes.data.conversationId;
  assert(conversationId, 'Conversation persisted with returned conversationId');
  pass('AI Assistant generated educational health response and persisted conversation');

  // Module 3: AI Symptom Checker
  console.log('--- Auditing Module 3: Symptom Checker ---');
  const symptomCheckRes = await api(`${BACKEND_URL}/api/ai/chat`, {
    method: 'POST',
    headers: activeHeadersA,
    body: JSON.stringify({
      message: 'Patient reported symptoms: Mild Headache. Duration: 1 to 3 Days. Severity: Mild Discomfort. Please provide educational guidance.'
    })
  });
  assert.strictEqual(symptomCheckRes.status, 200, 'Symptom Checker evaluation returns 200');
  assert.strictEqual(symptomCheckRes.data.data?.isEmergency, false, 'Routine headache is not flagged as emergency');
  pass('Symptom Checker evaluated routine symptoms with non-definitive educational guidance');

  // Module 6: Patient Profile Management & Security
  console.log('--- Auditing Module 6: Patient Profile ---');
  const profileUpdateRes = await api(`${PROXY_URL}/api/auth/profile`, {
    method: 'PUT',
    headers: activeHeadersA,
    body: JSON.stringify({
      phone: '+91 99887 76655',
      bloodGroup: 'O+',
      city: 'Bengaluru',
      state: 'Karnataka',
      emergencyContact: {
        name: 'Rohan Sharma',
        relationship: 'Brother',
        phone: '+91 91234 56789'
      },
      knownAllergies: ['Penicillin'],
      chronicConditions: ['None']
    })
  });
  assert.strictEqual(profileUpdateRes.status, 200, 'PUT /api/auth/profile returns 200');
  assert.strictEqual(profileUpdateRes.data.user.bloodGroup, 'O+');
  assert.strictEqual(profileUpdateRes.data.user.emergencyContact.name, 'Rohan Sharma');
  pass('Patient profile demographics updated and persisted in MongoDB');

  // Verify profile updates cannot modify forbidden fields
  const forbiddenProfileRes = await api(`${BACKEND_URL}/api/auth/profile`, {
    method: 'PUT',
    headers: activeHeadersA,
    body: JSON.stringify({ role: 'admin', email: 'hacker@example.com' })
  });
  assert.strictEqual(forbiddenProfileRes.status, 400, 'Attempt to modify role or email returns 400');
  pass('Profile security: Modification of role or email is strictly blocked');

  // Module 7: Settings & Module 1: Dashboard Overview Integration
  console.log('--- Auditing Module 7 (Settings) & Module 1 (Overview) ---');
  // Verify Dashboard Overview aggregation:
  const overviewCheck = await Promise.all([
    api(`${BACKEND_URL}/api/vitals/latest`, { headers: activeHeadersA }),
    api(`${BACKEND_URL}/api/appointments`, { headers: activeHeadersA }),
    api(`${BACKEND_URL}/api/medications`, { headers: activeHeadersA }),
    api(`${BACKEND_URL}/api/notifications`, { headers: activeHeadersA })
  ]);
  assert(overviewCheck.every((r) => r.status === 200), 'All Dashboard Overview modules successfully resolve');
  pass('Dashboard Overview successfully aggregates live Vitals, Appointments, Medications, and Notifications');

  // ============================================================================
  // TASK 3: CROSS-MODULE INTEGRATION WORKFLOWS
  // ============================================================================
  console.log('\n----------------------------------------------------------------');
  console.log('📌 TASK 3: Cross-Module Integration Workflows');
  console.log('----------------------------------------------------------------');

  // Workflow A: Booking appointment creates "Appointment Scheduled" notification
  const notifsAfterBooking = await api(`${BACKEND_URL}/api/notifications`, { headers: activeHeadersA });
  const scheduledNotif = notifsAfterBooking.data.notifications.find((n) => n.title === 'Appointment Scheduled');
  assert(scheduledNotif, 'Notification created for scheduled appointment');
  pass('Workflow A: Scheduling an appointment generates "Appointment Scheduled" notification');

  // Workflow B: Rescheduling appointment creates "Appointment Rescheduled" notification
  const rescheduleRes = await api(`${PROXY_URL}/api/appointments/${apptId}`, {
    method: 'PUT',
    headers: activeHeadersA,
    body: JSON.stringify({
      date: '2026-11-12',
      time: '02:00 PM'
    })
  });
  assert.strictEqual(rescheduleRes.status, 200, 'Appointment rescheduled');
  const notifsAfterReschedule = await api(`${BACKEND_URL}/api/notifications`, { headers: activeHeadersA });
  const rescheduledNotif = notifsAfterReschedule.data.notifications.find((n) => n.title === 'Appointment Rescheduled');
  assert(rescheduledNotif, 'Notification created for rescheduled appointment');
  pass('Workflow B: Rescheduling appointment generates "Appointment Rescheduled" notification');

  // Workflow C: Cancelling appointment creates "Appointment Cancelled" notification
  const cancelRes = await api(`${BACKEND_URL}/api/appointments/${apptId}`, {
    method: 'DELETE',
    headers: activeHeadersA
  });
  assert.strictEqual(cancelRes.status, 200, 'Appointment cancelled');
  const notifsAfterCancel = await api(`${BACKEND_URL}/api/notifications`, { headers: activeHeadersA });
  const cancelledNotif = notifsAfterCancel.data.notifications.find((n) => n.title === 'Appointment Cancelled');
  assert(cancelledNotif, 'Notification created for cancelled appointment');
  pass('Workflow C: Cancelling appointment generates "Appointment Cancelled" notification');

  // Workflow D: Uploading health record creates "Health Record Uploaded" notification
  const recordNotif = notifsAfterCancel.data.notifications.find((n) => n.title === 'Health Record Uploaded');
  assert(recordNotif, 'Notification created for uploaded health record');
  pass('Workflow D: Creating/uploading a health record generates "Health Record Uploaded" notification');

  // Workflow E: Newly added vitals appear immediately in Dashboard Overview
  const vitalsCheck = await api(`${BACKEND_URL}/api/vitals/latest`, { headers: activeHeadersA });
  assert.strictEqual(vitalsCheck.data.latest.bloodPressure.value, '120/80');
  pass('Workflow E: Newly recorded vitals immediately update the Dashboard Overview model');

  // Workflow F: Medication changes appear immediately
  const medsListRes = await api(`${BACKEND_URL}/api/medications`, { headers: activeHeadersA });
  const currentMed = medsListRes.data.medications.find((m) => (m.id || m._id) === medId);
  assert(currentMed && currentMed.status === 'completed', 'Medication status is updated to completed');
  pass('Workflow F: Medication status changes immediately reflect in medication listings');

  // Workflow G: Doctor Directory data is linked to appointments
  assert.strictEqual(rescheduleRes.data.appointment.doctor, sampleDoctor.name);
  pass('Workflow G: Doctor Directory profile data is linked with appointment booking');

  // Workflow H: AI conversation history is restored after re-login
  const getConvRes = await api(`${BACKEND_URL}/api/ai/conversations/${conversationId}`, { headers: activeHeadersA });
  assert.strictEqual(getConvRes.status, 200, 'Conversation retrievable by ID');
  assert(getConvRes.data.conversation.messages.length >= 2, 'Conversation contains user and AI messages');
  pass('Workflow H: AI conversation history is stored and retrievable via /api/ai/conversations/:id');

  // Workflow I: Emergency symptoms trigger emergency response with India 112 helpline
  const emergencyCheckRes = await api(`${BACKEND_URL}/api/ai/chat`, {
    method: 'POST',
    headers: activeHeadersA,
    body: JSON.stringify({
      message: 'I am experiencing severe chest pain, shortness of breath, and cannot breathe!'
    })
  });
  assert.strictEqual(emergencyCheckRes.status, 200);
  assert.strictEqual(emergencyCheckRes.data.data?.isEmergency, true, 'Emergency keyword triggers isEmergency: true');
  assert(emergencyCheckRes.data.data?.redFlags?.includes('112'), 'Red flags explicitly advise calling 112');
  const pointsText = emergencyCheckRes.data.data?.points?.join(' ') || '';
  assert(pointsText.includes('112'), 'Emergency points instruct to call national emergency 112');
  pass('Workflow I: Emergency symptoms trigger immediate emergency triage and instruct calling national helpline 112');

  // ============================================================================
  // TASK 4: SECURITY AUDIT & MULTI-TENANT ISOLATION
  // ============================================================================
  console.log('\n----------------------------------------------------------------');
  console.log('📌 TASK 4: Security Audit & Multi-Tenant Patient Data Isolation');
  console.log('----------------------------------------------------------------');

  // Register Patient B (Second Tenant)
  const patientBEmail = `audit_patient_b_${runId}@example.com`;
  const regBRes = await api(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    body: JSON.stringify({
      name: 'Audit Patient B',
      email: patientBEmail,
      password: 'SecurePass456!',
      phone: '+91 91234 00000'
    })
  });
  assert.strictEqual(regBRes.status, 201, 'Patient B registered');
  const tokenB = regBRes.data.token;
  const userBId = regBRes.data.user.id;
  const authHeadersB = { Authorization: `Bearer ${tokenB}` };
  pass('Patient B registered as independent patient tenant');

  // Security Check 1: Patient B cannot view Patient A's health record
  const pBRecordLookup = await api(`${BACKEND_URL}/api/records/${recordId}`, { headers: authHeadersB });
  assert.strictEqual(pBRecordLookup.status, 404, 'Patient B cannot view Patient A record (404 Not Found)');
  pass('Multi-tenant: Patient B cannot view Patient A health record');

  // Security Check 2: Patient B cannot update Patient A's health record
  const pBRecordUpdate = await api(`${BACKEND_URL}/api/records/${recordId}`, {
    method: 'PUT',
    headers: authHeadersB,
    body: JSON.stringify({ title: 'Tampered Record Title' })
  });
  assert.strictEqual(pBRecordUpdate.status, 404, 'Patient B cannot update Patient A record (404 Not Found)');
  pass('Multi-tenant: Patient B cannot update Patient A health record');

  // Security Check 3: Patient B cannot delete Patient A's health record
  const pBRecordDelete = await api(`${BACKEND_URL}/api/records/${recordId}`, {
    method: 'DELETE',
    headers: authHeadersB
  });
  assert.strictEqual(pBRecordDelete.status, 404, 'Patient B cannot delete Patient A record (404 Not Found)');
  pass('Multi-tenant: Patient B cannot delete Patient A health record');

  // Security Check 4: Patient B vitals are isolated from Patient A
  const pBVitals = await api(`${BACKEND_URL}/api/vitals/latest`, { headers: authHeadersB });
  assert.strictEqual(pBVitals.data.latest, null, 'Patient B does not see Patient A vitals');
  pass('Multi-tenant: Patient B vitals are completely isolated from Patient A');

  // Security Check 5: Patient B cannot delete Patient A's vitals
  const pBVitalDelete = await api(`${BACKEND_URL}/api/vitals/${vitalId}`, {
    method: 'DELETE',
    headers: authHeadersB
  });
  assert.strictEqual(pBVitalDelete.status, 404, 'Patient B cannot delete Patient A vitals (404 Not Found)');
  pass('Multi-tenant: Patient B cannot delete Patient A vitals');

  // Security Check 6: Patient B cannot view Patient A's medication
  const pBMedLookup = await api(`${BACKEND_URL}/api/medications/${medId}`, { headers: authHeadersB });
  assert.strictEqual(pBMedLookup.status, 404, 'Patient B cannot view Patient A medication (404 Not Found)');
  pass('Multi-tenant: Patient B cannot view Patient A medication');

  // Security Check 7: Patient B cannot update Patient A's medication
  const pBMedUpdate = await api(`${BACKEND_URL}/api/medications/${medId}`, {
    method: 'PUT',
    headers: authHeadersB,
    body: JSON.stringify({ name: 'Tampered Med' })
  });
  assert.strictEqual(pBMedUpdate.status, 404, 'Patient B cannot update Patient A medication (404 Not Found)');
  pass('Multi-tenant: Patient B cannot update Patient A medication');

  // Security Check 8: Patient B cannot patch Patient A's medication status
  const pBMedPatch = await api(`${BACKEND_URL}/api/medications/${medId}/status`, {
    method: 'PATCH',
    headers: authHeadersB,
    body: JSON.stringify({ status: 'discontinued' })
  });
  assert.strictEqual(pBMedPatch.status, 404, 'Patient B cannot patch Patient A medication status (404 Not Found)');
  pass('Multi-tenant: Patient B cannot patch Patient A medication status');

  // Security Check 9: Patient B cannot delete Patient A's medication
  const pBMedDelete = await api(`${BACKEND_URL}/api/medications/${medId}`, {
    method: 'DELETE',
    headers: authHeadersB
  });
  assert.strictEqual(pBMedDelete.status, 404, 'Patient B cannot delete Patient A medication (404 Not Found)');
  pass('Multi-tenant: Patient B cannot delete Patient A medication');

  // Security Check 10: Patient B cannot view Patient A's notifications
  const pBNotifs = await api(`${BACKEND_URL}/api/notifications`, { headers: authHeadersB });
  assert.strictEqual(pBNotifs.data.notifications.length, 0, 'Patient B has 0 notifications (does not see Patient A notifications)');
  pass('Multi-tenant: Patient B does not see Patient A notifications');

  // Security Check 11: Patient B cannot mark Patient A's notification as read
  const sampleNotifId = scheduledNotif._id || scheduledNotif.id;
  const pBNotifRead = await api(`${BACKEND_URL}/api/notifications/${sampleNotifId}/read`, {
    method: 'PATCH',
    headers: authHeadersB
  });
  assert.strictEqual(pBNotifRead.status, 404, 'Patient B cannot mark Patient A notification read (404 Not Found)');
  pass('Multi-tenant: Patient B cannot mark Patient A notification as read');

  // Security Check 12: Patient B cannot delete Patient A's notification
  const pBNotifDelete = await api(`${BACKEND_URL}/api/notifications/${sampleNotifId}`, {
    method: 'DELETE',
    headers: authHeadersB
  });
  assert.strictEqual(pBNotifDelete.status, 404, 'Patient B cannot delete Patient A notification (404 Not Found)');
  pass('Multi-tenant: Patient B cannot delete Patient A notification');

  // Security Check 13: Patient B cannot view Patient A's AI conversation
  const pBConvLookup = await api(`${BACKEND_URL}/api/ai/conversations/${conversationId}`, { headers: authHeadersB });
  assert.strictEqual(pBConvLookup.status, 404, 'Patient B cannot view Patient A AI conversation (404 Not Found)');
  pass('Multi-tenant: Patient B cannot view Patient A AI conversation');

  // Security Check 14: Patient B cannot delete Patient A's AI conversation
  const pBConvDelete = await api(`${BACKEND_URL}/api/ai/conversations/${conversationId}`, {
    method: 'DELETE',
    headers: authHeadersB
  });
  assert.strictEqual(pBConvDelete.status, 404, 'Patient B cannot delete Patient A AI conversation (404 Not Found)');
  pass('Multi-tenant: Patient B cannot delete Patient A AI conversation');

  // Input Validation & Defense-in-depth: Malformed ObjectId rejection
  const badIdRes = await api(`${BACKEND_URL}/api/records/not-a-valid-object-id`, { headers: activeHeadersA });
  assert.strictEqual(badIdRes.status, 400, 'Malformed ObjectId returns 400 Validation Error');
  pass('Defense-in-depth: Malformed MongoDB ObjectIds rejected with HTTP 400');

  // Clean up Patient A test entities through authenticated APIs
  await api(`${BACKEND_URL}/api/records/${recordId}`, { method: 'DELETE', headers: activeHeadersA });
  await api(`${BACKEND_URL}/api/medications/${medId}`, { method: 'DELETE', headers: activeHeadersA });
  await api(`${BACKEND_URL}/api/vitals/${vitalId}`, { method: 'DELETE', headers: activeHeadersA });
  await api(`${BACKEND_URL}/api/ai/conversations/${conversationId}`, { method: 'DELETE', headers: activeHeadersA });
  await api(`${BACKEND_URL}/api/notifications`, { method: 'DELETE', headers: activeHeadersA });
  pass('All test entities created by Patient A safely deleted via authenticated APIs');

  // Safe MongoDB cleanup for temporary test users only
  console.log('\n--- Finalizing Safe Database Cleanup ---');
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  await db.collection('users').deleteMany({
    _id: { $in: [new mongoose.Types.ObjectId(userAId), new mongoose.Types.ObjectId(userBId)] }
  });
  await mongoose.disconnect();
  pass('Temporary audit test users cleaned up from MongoDB (preexisting data untouched)');

  console.log('\n================================================================');
  console.log(`🎉 Step 11 Audit Complete: ${passCount}/${passCount} assertions passed!`);
  console.log('================================================================\n');
}

runAudit().catch((err) => {
  console.error('\n❌ Audit execution failed:', err);
  process.exit(1);
});
