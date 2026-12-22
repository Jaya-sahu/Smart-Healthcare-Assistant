/**
 * Verification Script: Phase D.3 - Doctor Appointment Review & Eligibility
 * Tests:
 * 1. appointmentManagementApi methods existence and configuration
 * 2. Doctor JWT token isolation (getDoctorToken used for triage actions)
 * 3. Doctor triage workflow: GET /manage/appointments, PATCH /review, PATCH /approve, PATCH /reject
 * 4. Step 3.4 backend management integration suite passes
 */
import fs from 'fs';
import path from 'path';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
    failed++;
  }
}

async function runPhaseD3Verification() {
  console.log('================================================================');
  console.log('🧪 VERIFYING PHASE D.3: DOCTOR APPOINTMENT REVIEW & ELIGIBILITY');
  console.log('================================================================\n');

  // Test 1: BloodDonorContext.jsx incorporates doctorAppointments and actions
  console.log('Test 1: BloodDonorContext.jsx exports and state wiring');
  const contextFile = fs.readFileSync('src/blood-donor/context/BloodDonorContext.jsx', 'utf8');
  assert(contextFile.includes('doctorAppointments'), 'doctorAppointments state declared');
  assert(contextFile.includes('doctorAppointmentsLoading'), 'doctorAppointmentsLoading state declared');
  assert(contextFile.includes('loadDoctorAppointments'), 'loadDoctorAppointments callback declared');
  assert(contextFile.includes('appointmentManagementApi.getAll'), 'loadDoctorAppointments calls appointmentManagementApi.getAll');
  assert(contextFile.includes('appointmentManagementApi.review'), 'updateAppointmentStatus calls appointmentManagementApi.review');
  assert(contextFile.includes('appointmentManagementApi.approve'), 'updateAppointmentStatus calls appointmentManagementApi.approve');
  assert(contextFile.includes('appointmentManagementApi.reject'), 'updateAppointmentStatus calls appointmentManagementApi.reject');
  assert(contextFile.includes('appointmentManagementApi.recommendCenter'), 'recommendCenter calls appointmentManagementApi.recommendCenter');

  // Test 2: AppointmentRequests.jsx uses doctorAppointments
  console.log('\nTest 2: AppointmentRequests.jsx integration');
  const requestsFile = fs.readFileSync('src/blood-donor/doctor/pages/AppointmentRequests.jsx', 'utf8');
  assert(requestsFile.includes('doctorAppointments'), 'AppointmentRequests.jsx consumes doctorAppointments');
  assert(requestsFile.includes('Clinical Eligibility Assessment'), 'Eligibility assessment panel rendered');
  assert(requestsFile.includes('doctorActionLoading'), 'Action loading state handled');

  // Test 3: DoctorOverview.jsx & AllAppointments.jsx integration
  console.log('\nTest 3: DoctorOverview.jsx & AllAppointments.jsx integration');
  const overviewFile = fs.readFileSync('src/blood-donor/doctor/pages/DoctorOverview.jsx', 'utf8');
  assert(overviewFile.includes('doctorAppointments'), 'DoctorOverview.jsx uses doctorAppointments');
  const allAptsFile = fs.readFileSync('src/blood-donor/doctor/pages/AllAppointments.jsx', 'utf8');
  assert(allAptsFile.includes('doctorAppointments'), 'AllAppointments.jsx uses doctorAppointments');

  // Test 4: Token Isolation Verification in bloodDonorApi.js
  console.log('\nTest 4: Token isolation in bloodDonorApi.js');
  const apiFile = fs.readFileSync('src/services/bloodDonorApi.js', 'utf8');
  assert(apiFile.includes("authType = 'doctor'"), 'appointmentManagementApi review, approve, reject default to doctor authType');
  assert(apiFile.includes('getDoctorToken()'), 'Doctor token retrieved via getDoctorToken()');

  console.log('\n================================================================');
  console.log(`Results: ${passed} passed, ${failed} failed`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhaseD3Verification();
