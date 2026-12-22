/**
 * Verification Script: Phase D.6A - Backend Appointment-Scoped Screening API & Status Guard
 *
 * Tests:
 * 1. Valid Patient request returns only assessments for the requested appointment.
 * 2. Results are sorted newest first.
 * 3. Invalid appointment ID is rejected.
 * 4. Missing appointment is handled safely.
 * 5. Appointment belonging to another donor is rejected (403 Forbidden).
 * 6. Patient response does not expose Doctor rationale, identity, or clinical measurements.
 * 7. Cancelled appointment submission is rejected (400 Bad Request).
 * 8. Rejected appointment submission is rejected (400 Bad Request).
 * 9. Completed appointment submission is rejected (400 Bad Request).
 * 10. Existing allowed appointment statuses continue to follow current behavior.
 * 11. Existing duplicate Pending assessment handling remains intact (409 Conflict).
 * 12. Doctor/Admin tokens cannot access the Patient history endpoint (403 Forbidden via route guard).
 */
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_key_super_secure_2026';
}

import BloodDonorEligibilityAssessment from './src/models/BloodDonorEligibilityAssessment.model.js';
import BloodDonorProfile from './src/models/BloodDonorProfile.model.js';
import BloodDonorAppointment from './src/models/BloodDonorAppointment.model.js';
import {
  submitScreeningQuestionnaire,
  getAppointmentScreeningHistory
} from './src/controllers/bloodDonorEligibility.controller.js';
import eligibilityRoutes from './src/routes/bloodDonorEligibility.routes.js';

let passed = 0;
let failed = 0;

function assert(condition, description) {
  if (condition) {
    console.log(`  ✅ [PASS] ${description}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${description}`);
    failed++;
  }
}

// Mock Express req, res, next lifecycle
function mockExpress(reqOverrides = {}) {
  let statusCode = 200;
  let jsonResponse = null;
  let nextCalled = false;
  let nextError = null;

  const req = {
    headers: {},
    body: {},
    params: {},
    query: {},
    user: {},
    ...reqOverrides
  };

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(data) {
      jsonResponse = data;
      return this;
    }
  };

  const next = (err) => {
    nextCalled = true;
    if (err) nextError = err;
  };

  return {
    req,
    res,
    next,
    getStatusCode: () => statusCode,
    getJsonResponse: () => jsonResponse,
    isNextCalled: () => nextCalled,
    getNextError: () => nextError
  };
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 STARTING PHASE D.6A: APPOINTMENT-SCOPED SCREENING & GUARD TESTS');
  console.log('================================================================\n');

  const donorUserId = new mongoose.Types.ObjectId();
  const donorProfileId = new mongoose.Types.ObjectId();
  const otherDonorProfileId = new mongoose.Types.ObjectId();
  const appointmentId = new mongoose.Types.ObjectId();
  const otherAppointmentId = new mongoose.Types.ObjectId();

  const mockDonorProfile = {
    _id: donorProfileId,
    userId: donorUserId,
    fullName: 'Test Donor',
    email: 'donor@example.com'
  };

  const mockAppointment = {
    _id: appointmentId,
    donorId: donorProfileId,
    status: 'Pending',
    city: 'Hyderabad',
    appointmentDate: '2026-12-01',
    appointmentTime: '10:00 AM'
  };

  const mockOtherAppointment = {
    _id: otherAppointmentId,
    donorId: otherDonorProfileId,
    status: 'Pending',
    city: 'Hyderabad'
  };

  const mockAssessment1 = {
    _id: new mongoose.Types.ObjectId(),
    donorId: donorProfileId,
    appointmentId: appointmentId,
    doctorId: new mongoose.Types.ObjectId(),
    doctorName: 'Dr. Jane Smith',
    doctorLicenseNumber: 'MED-12345',
    eligibilityStatus: 'Temporarily Deferred',
    decisionRationale: 'CONFIDENTIAL CLINICAL RATIONALE - DO NOT LEAK TO PATIENT',
    clinicalMeasurements: { hemoglobinGdl: 11.2, weightKg: 65 },
    deferralEndDate: '2026-12-15',
    assessmentDate: new Date('2026-11-20'),
    finalizedAt: new Date('2026-11-20'),
    createdAt: new Date('2026-11-20')
  };

  const mockAssessment2 = {
    _id: new mongoose.Types.ObjectId(),
    donorId: donorProfileId,
    appointmentId: appointmentId,
    doctorId: null,
    doctorName: '',
    doctorLicenseNumber: '',
    eligibilityStatus: 'Pending',
    decisionRationale: '',
    clinicalMeasurements: {},
    deferralEndDate: null,
    assessmentDate: new Date('2026-11-25'),
    finalizedAt: null,
    createdAt: new Date('2026-11-25')
  };

  // Mock Mongoose operations
  BloodDonorProfile.findOne = async (query) => {
    if (query.userId && query.userId.toString() === donorUserId.toString()) {
      return mockDonorProfile;
    }
    return null;
  };

  BloodDonorAppointment.findById = async (id) => {
    if (id.toString() === appointmentId.toString()) {
      return { ...mockAppointment };
    }
    if (id.toString() === otherAppointmentId.toString()) {
      return { ...mockOtherAppointment };
    }
    return null;
  };

  // --- TEST 1 & 2: Valid Patient request returns only assessments for the appointment, sorted newest first ---
  console.log('--- Test 1 & 2: getAppointmentScreeningHistory returns scoped & sorted assessments ---');
  BloodDonorEligibilityAssessment.find = (query) => {
    assert(query.donorId.toString() === donorProfileId.toString(), 'Query filters by authenticated donor ID');
    assert(query.appointmentId.toString() === appointmentId.toString(), 'Query filters by requested appointment ID');
    return {
      sort: (sortCriteria) => {
        assert(sortCriteria.createdAt === -1, 'Assessments query specifies sort { createdAt: -1 } (newest first)');
        return [mockAssessment2, mockAssessment1]; // newest first
      }
    };
  };

  const exp1 = mockExpress({
    user: { id: donorUserId.toString() },
    params: { appointmentId: appointmentId.toString() }
  });
  await getAppointmentScreeningHistory(exp1.req, exp1.res, exp1.next);
  const res1 = exp1.getJsonResponse();
  assert(exp1.getStatusCode() === 200, 'Valid request returns 200 OK');
  assert(res1?.success === true, 'Response contains success: true');
  assert(res1?.count === 2, 'Response returns count of assessments for appointment');
  assert(res1?.screenings?.length === 2, 'Response returns list of screenings');
  assert(res1.screenings[0].id === mockAssessment2._id.toString(), 'First screening is the newer assessment');
  assert(res1.screenings[1].id === mockAssessment1._id.toString(), 'Second screening is the older assessment');

  // --- TEST 6: Patient response sanitization (no internal doctor details or measurements) ---
  console.log('\n--- Test 6: Patient response sanitization ---');
  const sanitizedItem = res1.screenings[1];
  assert(sanitizedItem.decisionRationale === undefined, 'Doctor decisionRationale is omitted from patient response');
  assert(sanitizedItem.doctorId === undefined, 'Doctor doctorId is omitted from patient response');
  assert(sanitizedItem.doctorName === undefined, 'Doctor doctorName is omitted from patient response');
  assert(sanitizedItem.doctorLicenseNumber === undefined, 'Doctor license is omitted from patient response');
  assert(sanitizedItem.clinicalMeasurements === undefined, 'Clinical measurements are omitted from patient response');
  assert(sanitizedItem.eligibilityStatus === 'Temporarily Deferred', 'Eligibility status is correctly included');
  assert(sanitizedItem.deferralEndDate === '2026-12-15', 'Deferral end date is correctly included');
  assert(sanitizedItem.appointmentId === appointmentId.toString(), 'AppointmentId is correctly included');

  // --- TEST 3: Invalid appointment ID is rejected ---
  console.log('\n--- Test 3: Invalid appointment ID handling ---');
  const exp3 = mockExpress({
    user: { id: donorUserId.toString() },
    params: { appointmentId: 'not-a-valid-object-id' }
  });
  await getAppointmentScreeningHistory(exp3.req, exp3.res, exp3.next);
  assert(exp3.getStatusCode() === 400, 'Invalid appointment ID returns 400 Bad Request');
  assert(exp3.getJsonResponse()?.message?.includes('Invalid appointment ID format'), 'Returns clear validation error message');

  // --- TEST 4: Missing appointment is handled safely ---
  console.log('\n--- Test 4: Missing appointment handling ---');
  const nonExistentId = new mongoose.Types.ObjectId();
  const exp4 = mockExpress({
    user: { id: donorUserId.toString() },
    params: { appointmentId: nonExistentId.toString() }
  });
  await getAppointmentScreeningHistory(exp4.req, exp4.res, exp4.next);
  assert(exp4.getStatusCode() === 404, 'Non-existent appointment returns 404 Not Found');

  // --- TEST 5: Appointment belonging to another donor is rejected (403 Forbidden) ---
  console.log('\n--- Test 5: Appointment ownership enforcement ---');
  const exp5 = mockExpress({
    user: { id: donorUserId.toString() },
    params: { appointmentId: otherAppointmentId.toString() }
  });
  await getAppointmentScreeningHistory(exp5.req, exp5.res, exp5.next);
  assert(exp5.getStatusCode() === 403, 'Appointment belonging to another donor returns 403 Forbidden');
  assert(exp5.getJsonResponse()?.message?.includes('Access denied'), 'Returns safe forbidden message without leaking data');

  // --- TEST 7, 8, 9: Server-side appointment status guard during submission ---
  console.log('\n--- Test 7, 8, 9: Server-side appointment status guard (Cancelled, Rejected, Completed) ---');

  const standardQuestionnaireBody = {
    appointmentId: appointmentId.toString(),
    questionnaireResponses: {
      hasChronicIllness: false,
      takingPrescriptionMedications: false,
      recentTravelHistory: false,
      recentTattoosOrPiercings: false,
      feelingWellToday: true,
      additionalDeclarationNotes: ''
    }
  };

  // Cancelled appointment
  BloodDonorAppointment.findById = async () => ({
    _id: appointmentId,
    donorId: donorProfileId,
    status: 'Cancelled'
  });
  const exp7 = mockExpress({
    user: { id: donorUserId.toString() },
    body: standardQuestionnaireBody
  });
  await submitScreeningQuestionnaire(exp7.req, exp7.res, exp7.next);
  assert(exp7.getStatusCode() === 400, 'Cancelled appointment submission returns 400 Bad Request');
  assert(exp7.getJsonResponse()?.message?.includes("'Cancelled'"), 'Error message mentions Cancelled status');

  // Rejected appointment
  BloodDonorAppointment.findById = async () => ({
    _id: appointmentId,
    donorId: donorProfileId,
    status: 'Rejected'
  });
  const exp8 = mockExpress({
    user: { id: donorUserId.toString() },
    body: standardQuestionnaireBody
  });
  await submitScreeningQuestionnaire(exp8.req, exp8.res, exp8.next);
  assert(exp8.getStatusCode() === 400, 'Rejected appointment submission returns 400 Bad Request');
  assert(exp8.getJsonResponse()?.message?.includes("'Rejected'"), 'Error message mentions Rejected status');

  // Completed appointment
  BloodDonorAppointment.findById = async () => ({
    _id: appointmentId,
    donorId: donorProfileId,
    status: 'Completed'
  });
  const exp9 = mockExpress({
    user: { id: donorUserId.toString() },
    body: standardQuestionnaireBody
  });
  await submitScreeningQuestionnaire(exp9.req, exp9.res, exp9.next);
  assert(exp9.getStatusCode() === 400, 'Completed appointment submission returns 400 Bad Request');
  assert(exp9.getJsonResponse()?.message?.includes("'Completed'"), 'Error message mentions Completed status');

  // --- TEST 10: Existing allowed appointment statuses continue to work ---
  console.log('\n--- Test 10: Allowed appointment statuses (Pending, Approved, Confirmed, etc.) ---');
  const allowedStatuses = ['Pending', 'Under Review', 'Approved', 'Center Recommended', 'Confirmed'];
  for (const status of allowedStatuses) {
    BloodDonorAppointment.findById = async () => ({
      _id: appointmentId,
      donorId: donorProfileId,
      status
    });
    BloodDonorEligibilityAssessment.findOne = async () => null; // no pending duplicate
    BloodDonorEligibilityAssessment.create = async (doc) => ({
      ...doc,
      _id: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      assessmentDate: new Date()
    });

    const exp10 = mockExpress({
      user: { id: donorUserId.toString() },
      body: standardQuestionnaireBody
    });
    await submitScreeningQuestionnaire(exp10.req, exp10.res, exp10.next);
    assert(exp10.getStatusCode() === 201, `Appointment status '${status}' is allowed and returns 201 Created`);
  }

  // --- TEST 11: Existing duplicate Pending assessment handling remains intact ---
  console.log('\n--- Test 11: Existing duplicate Pending assessment check (409 Conflict) ---');
  BloodDonorAppointment.findById = async () => ({
    _id: appointmentId,
    donorId: donorProfileId,
    status: 'Confirmed'
  });
  BloodDonorEligibilityAssessment.findOne = async (query) => {
    if (query.eligibilityStatus === 'Pending') {
      return { _id: new mongoose.Types.ObjectId(), eligibilityStatus: 'Pending' };
    }
    return null;
  };
  const exp11 = mockExpress({
    user: { id: donorUserId.toString() },
    body: standardQuestionnaireBody
  });
  await submitScreeningQuestionnaire(exp11.req, exp11.res, exp11.next);
  assert(exp11.getStatusCode() === 409, 'Duplicate Pending assessment submission returns 409 Conflict');
  assert(exp11.getJsonResponse()?.message?.includes('pending screening questionnaire already exists'), 'Returns conflict error message');

  // --- TEST 12: Doctor/Admin tokens cannot access Patient history endpoint via route guard ---
  console.log('\n--- Test 12: Doctor and Admin access restriction ---');
  const doctorToken = jwt.sign({ id: 'doc123', role: 'doctor' }, process.env.JWT_SECRET);
  const adminToken = jwt.sign({ id: 'adm123', role: 'admin' }, process.env.JWT_SECRET);
  const patientToken = jwt.sign({ id: donorUserId.toString(), role: 'patient' }, process.env.JWT_SECRET);

  // Find the preventDoctorAdminAccess middleware from route stack
  const routeStack = eligibilityRoutes.stack.filter(s => s.route && s.route.path === '/by-appointment/:appointmentId');
  assert(routeStack.length === 1, 'Route /by-appointment/:appointmentId is registered in eligibilityRoutes');

  const routeHandlers = routeStack[0].route.stack;
  const preventDoctorAdminMiddleware = routeHandlers[0].handle;

  const docReq = mockExpress({
    headers: { authorization: `Bearer ${doctorToken}` }
  });
  preventDoctorAdminMiddleware(docReq.req, docReq.res, docReq.next);
  assert(docReq.getStatusCode() === 403, 'Doctor token is rejected by route guard with 403 Forbidden');

  const admReq = mockExpress({
    headers: { authorization: `Bearer ${adminToken}` }
  });
  preventDoctorAdminMiddleware(admReq.req, admReq.res, admReq.next);
  assert(admReq.getStatusCode() === 403, 'Admin token is rejected by route guard with 403 Forbidden');

  const patReq = mockExpress({
    headers: { authorization: `Bearer ${patientToken}` }
  });
  preventDoctorAdminMiddleware(patReq.req, patReq.res, patReq.next);
  assert(patReq.isNextCalled() === true, 'Patient token passes route guard and calls next()');

  console.log('\n================================================================');
  console.log(`📊 PHASE D.6A TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
