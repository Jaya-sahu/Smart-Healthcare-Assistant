/**
 * Verification Script: Phase 3 - Step 3.3
 * Tests Blood Donor Appointment APIs (Controller, Routes, Status Rules, Security Guarantees)
 */
import fs from 'fs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_key_super_secure_2026';
}

import BloodDonorProfile from './src/models/BloodDonorProfile.model.js';
import BloodDonorAppointment from './src/models/BloodDonorAppointment.model.js';
import BloodDonationCenter from './src/models/BloodDonationCenter.model.js';
import {
  createAppointment,
  getMyAppointments,
  getAppointmentById,
  cancelAppointment,
  formatAppointmentResponse
} from './src/controllers/bloodDonorAppointment.controller.js';
import bloodDonorAppointmentRoutes from './src/routes/bloodDonorAppointment.routes.js';
import app from './src/app.js';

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

// Mock helper to simulate Express req, res, next lifecycle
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
  console.log('🧪 STARTING PHASE 3 - STEP 3.3 BLOOD DONOR APPOINTMENTS VERIFICATION');
  console.log('================================================================\n');

  // Simulated IDs
  const patient1UserId = '65b111111111111111111111';
  const patient2UserId = '65b222222222222222222222';
  const patientNoProfileUserId = '65b333333333333333333333';
  const doctorUserId = '65bd0c111111111111111111';
  const adminUserId = '65bad1111111111111111111';

  const donorProfile1Id = new mongoose.Types.ObjectId();
  const donorProfile2Id = new mongoose.Types.ObjectId();
  const center1Id = new mongoose.Types.ObjectId();

  // Tokens
  const patient1Token = jwt.sign({ id: patient1UserId, role: 'patient' }, process.env.JWT_SECRET);
  const patient2Token = jwt.sign({ id: patient2UserId, role: 'patient' }, process.env.JWT_SECRET);
  const doctorToken = jwt.sign({ id: doctorUserId, role: 'doctor' }, process.env.JWT_SECRET);
  const adminToken = jwt.sign({ id: adminUserId, role: 'admin' }, process.env.JWT_SECRET);

  // In-memory mock database
  const mockProfiles = new Map();
  const mockAppointments = new Map();
  const mockCenters = new Map();

  mockProfiles.set(patient1UserId, {
    _id: donorProfile1Id,
    userId: patient1UserId,
    fullName: 'David Donor',
    age: 30,
    gender: 'Male',
    bloodGroup: 'B+',
    phone: '555-7777',
    city: 'Metropolis',
    availabilityStatus: 'Available'
  });

  mockProfiles.set(patient2UserId, {
    _id: donorProfile2Id,
    userId: patient2UserId,
    fullName: 'Eve Helper',
    age: 27,
    gender: 'Female',
    bloodGroup: 'AB+',
    phone: '555-8888',
    city: 'Gotham',
    availabilityStatus: 'Available'
  });

  mockCenters.set(center1Id.toString(), {
    _id: center1Id,
    centerName: 'Metro Regional Blood Bank',
    verificationStatus: 'Verified'
  });

  // Preserve originals
  const originalProfileFindOne = BloodDonorProfile.findOne;
  const originalAptCreate = BloodDonorAppointment.create;
  const originalAptFind = BloodDonorAppointment.find;
  const originalAptFindById = BloodDonorAppointment.findById;
  const originalAptCount = BloodDonorAppointment.countDocuments;
  const originalCenterFindById = BloodDonationCenter.findById;

  // Set up mocks
  BloodDonorProfile.findOne = async ({ userId }) => mockProfiles.get(userId?.toString()) || null;

  BloodDonorAppointment.create = async (docData) => {
    const doc = new BloodDonorAppointment(docData);
    doc.save = async function () { return this; };
    mockAppointments.set(doc._id.toString(), doc);
    return doc;
  };

  BloodDonorAppointment.findById = async (id) => mockAppointments.get(id?.toString()) || null;

  BloodDonorAppointment.countDocuments = async (filter) => {
    let count = 0;
    for (const apt of mockAppointments.values()) {
      if (filter.donorId && apt.donorId.toString() !== filter.donorId.toString()) continue;
      count++;
    }
    return count;
  };

  BloodDonorAppointment.find = (filter) => {
    let results = [];
    for (const apt of mockAppointments.values()) {
      if (filter.donorId && apt.donorId.toString() !== filter.donorId.toString()) continue;
      results.push(apt);
    }
    results.sort((a, b) => b.createdAt - a.createdAt);

    const chain = {
      sort() { return chain; },
      skip(n) { results = results.slice(n); return chain; },
      limit(n) { results = results.slice(0, n); return Promise.resolve(results); }
    };
    return chain;
  };

  BloodDonationCenter.findById = async (id) => mockCenters.get(id?.toString()) || null;

  // --- PART 1: createAppointment Tests ---
  console.log('--- PART 1: createAppointment Tests ---');

  // 1. Unauthenticated request (401)
  {
    const { req, res, next, getStatusCode } = mockExpress({ user: null });
    await createAppointment(req, res, next);
    assert(getStatusCode() === 401, 'createAppointment returns 401 when req.user is missing');
  }

  // 2. Patient without donor profile receives 404
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patientNoProfileUserId, role: 'patient' },
      body: { appointmentDate: '2026-12-01', appointmentTime: '10:00 AM' }
    });
    await createAppointment(req, res, next);
    assert(getStatusCode() === 404, 'createAppointment returns 404 for patient without donor profile');
    assert(getJsonResponse()?.message.includes('donor registration'), 'Error message instructs donor registration');
  }

  // 3. Missing required fields (appointmentDate missing)
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      body: { appointmentTime: '10:00 AM' }
    });
    await createAppointment(req, res, next);
    assert(getStatusCode() === 400, 'createAppointment returns 400 when appointmentDate is missing');
  }

  // 4. Invalid appointment date (past date rejected)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      body: {
        appointmentDate: '2020-01-01', // Past date
        appointmentTime: '10:00 AM'
      }
    });
    await createAppointment(req, res, next);
    assert(getStatusCode() === 400, 'createAppointment returns 400 for past date');
    assert(getJsonResponse()?.message.includes('valid future date'), 'Error indicates valid future date required');
  }

  // 5. Invalid center ID format (400)
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      body: {
        appointmentDate: '2026-12-15',
        appointmentTime: '10:00 AM',
        recommendedCenter: 'not-an-object-id'
      }
    });
    await createAppointment(req, res, next);
    assert(getStatusCode() === 400, 'createAppointment returns 400 for malformed center ID');
  }

  // 6. Non-existent center ID (400)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      body: {
        appointmentDate: '2026-12-15',
        appointmentTime: '10:00 AM',
        recommendedCenter: new mongoose.Types.ObjectId().toString()
      }
    });
    await createAppointment(req, res, next);
    assert(getStatusCode() === 400, 'createAppointment returns 400 for non-existent center');
    assert(getJsonResponse()?.message.includes('center does not exist'), 'Error states center does not exist');
  }

  // 7. Successful appointment creation & client injection resistance
  let patient1AptId = null;
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      body: {
        appointmentDate: '2026-12-20',
        appointmentTime: '11:30 AM',
        area: 'Downtown Center',
        additionalInformation: 'First time donor at this center',
        recommendedCenter: center1Id.toString(),
        // Client tampering attempt: inject other donorId and fake Approved status
        donorId: '65bhacker00000000000000',
        status: 'Approved'
      }
    });
    await createAppointment(req, res, next);
    assert(getStatusCode() === 201, 'createAppointment returns 201 on valid booking');
    const apt = getJsonResponse()?.appointment;
    patient1AptId = apt?.id;
    assert(apt?.donorId === donorProfile1Id.toString(), 'SECURITY: donorId is bound strictly to authenticated profile');
    assert(apt?.status === 'Pending', 'SECURITY: initial status is enforced as "Pending" (client tampering ignored)');
    assert(apt?.bloodGroup === 'B+', 'Inherited blood group B+ from donor profile');
    assert(apt?.donorName === 'David Donor', 'Inherited donor name from donor profile');
  }

  // Create an appointment for Patient 2 as well
  let patient2AptId = null;
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient2UserId, role: 'patient' },
      body: {
        appointmentDate: '2026-12-25',
        appointmentTime: '02:00 PM'
      }
    });
    await createAppointment(req, res, next);
    assert(getStatusCode() === 201, 'Patient 2 books appointment successfully');
    patient2AptId = getJsonResponse()?.appointment?.id;
  }

  // --- PART 2: getMyAppointments Tests ---
  console.log('\n--- PART 2: getMyAppointments Tests ---');

  // 1. Patient 1 views only their appointments
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      query: { page: 1, limit: 10 }
    });
    await getMyAppointments(req, res, next);
    assert(getStatusCode() === 200, 'getMyAppointments returns 200');
    const data = getJsonResponse();
    assert(Array.isArray(data?.appointments), 'Returns appointments array');
    assert(data?.appointments.length === 1, 'Patient 1 sees exactly 1 appointment');
    assert(data?.appointments[0]?.id === patient1AptId, 'Appointment matches Patient 1 appointment');
    const containsPatient2 = data?.appointments.some((a) => a.id === patient2AptId);
    assert(containsPatient2 === false, 'Patient 1 cannot see Patient 2 appointment');
  }

  // --- PART 3: getAppointmentById & IDOR Protections ---
  console.log('\n--- PART 3: getAppointmentById & IDOR Protections ---');

  // 1. Patient 1 views own appointment by ID (200)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      params: { id: patient1AptId }
    });
    await getAppointmentById(req, res, next);
    assert(getStatusCode() === 200, 'Patient 1 successfully views own appointment');
    assert(getJsonResponse()?.appointment?.id === patient1AptId, 'Returned appointment ID matches');
  }

  // 2. Patient 1 attempts to access Patient 2's appointment (Anti-IDOR: 404)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      params: { id: patient2AptId } // Belongs to Patient 2!
    });
    await getAppointmentById(req, res, next);
    assert(getStatusCode() === 404, 'SECURITY (Anti-IDOR): Patient 1 receives 404 when querying Patient 2 appointment');
    assert(getJsonResponse()?.error === 'Not Found', 'Error is Not Found (does not expose appointment existence)');
  }

  // 3. Invalid ID format (400)
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      params: { id: 'invalid-id' }
    });
    await getAppointmentById(req, res, next);
    assert(getStatusCode() === 400, 'Returns 400 for malformed appointment ID');
  }

  // --- PART 4: cancelAppointment & Status Transition Rules ---
  console.log('\n--- PART 4: cancelAppointment & Status Transition Rules ---');

  // 1. Patient 1 cancels eligible Pending appointment (200)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      params: { id: patient1AptId },
      body: { cancellationReason: 'Personal schedule conflict' }
    });
    await cancelAppointment(req, res, next);
    assert(getStatusCode() === 200, 'cancelAppointment returns 200 on cancelling Pending appointment');
    const apt = getJsonResponse()?.appointment;
    assert(apt?.status === 'Cancelled', 'Appointment status transitioned to Cancelled');
    assert(apt?.cancellationReason === 'Personal schedule conflict', 'Cancellation reason was recorded');
  }

  // 2. Already cancelled appointment cannot be cancelled again (400)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      params: { id: patient1AptId },
      body: { cancellationReason: 'Try again' }
    });
    await cancelAppointment(req, res, next);
    assert(getStatusCode() === 400, 'cancelAppointment returns 400 when appointment is already cancelled');
    assert(getJsonResponse()?.message.includes('already been cancelled'), 'Error states appointment already cancelled');
  }

  // 3. Completed appointment cannot be cancelled (400)
  {
    const completedAptDoc = new BloodDonorAppointment({
      donorId: donorProfile1Id,
      donorName: 'David Donor',
      bloodGroup: 'B+',
      appointmentDate: '2026-11-01',
      appointmentTime: '10:00 AM',
      city: 'Metropolis',
      contactNumber: '555-7777',
      status: 'Completed'
    });
    completedAptDoc.save = async function () { return this; };
    mockAppointments.set(completedAptDoc._id.toString(), completedAptDoc);

    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      params: { id: completedAptDoc._id.toString() },
      body: { cancellationReason: 'I want to cancel' }
    });
    await cancelAppointment(req, res, next);
    assert(getStatusCode() === 400, 'cancelAppointment returns 400 when appointment is Completed');
    assert(getJsonResponse()?.message.includes('Completed appointments cannot be cancelled'), 'Error explains completed cannot be cancelled');
  }

  // 4. Patient 1 cannot cancel Patient 2's appointment (Anti-IDOR: 404)
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: { id: patient1UserId, role: 'patient' },
      params: { id: patient2AptId },
      body: { cancellationReason: 'Malicious cancellation' }
    });
    await cancelAppointment(req, res, next);
    assert(getStatusCode() === 404, 'SECURITY (Anti-IDOR): Patient 1 cannot cancel Patient 2 appointment');
  }

  // --- PART 5: Route Authorization & Doctor/Admin Rejection ---
  console.log('\n--- PART 5: Route Authorization & Doctor/Admin Rejection ---');

  const aptRouteStack = bloodDonorAppointmentRoutes.stack;
  assert(aptRouteStack.length >= 4, 'bloodDonorAppointmentRoutes registers all appointment endpoints');

  const preventDoctorAdminAccessFn = aptRouteStack[0].route.stack[0].handle;

  // 1. Doctor token blocked with 403
  {
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${doctorToken}` }
    });
    preventDoctorAdminAccessFn(req, res, next);
    assert(getStatusCode() === 403, 'Doctor token is rejected with 403 Forbidden on patient appointments');
    assert(isNextCalled() === false, 'next() is NOT called for doctor');
  }

  // 2. Admin token blocked with 403
  {
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${adminToken}` }
    });
    preventDoctorAdminAccessFn(req, res, next);
    assert(getStatusCode() === 403, 'Admin token is rejected with 403 Forbidden on patient appointments');
    assert(isNextCalled() === false, 'next() is NOT called for admin');
  }

  // 3. Patient token allowed past guard
  {
    const { req, res, next, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${patient1Token}` }
    });
    preventDoctorAdminAccessFn(req, res, next);
    assert(isNextCalled() === true, 'Patient token passes preventDoctorAdminAccess guard');
  }

  // --- PART 6: Route Mounting in app.js & Safety Checks ---
  console.log('\n--- PART 6: Route Mounting in app.js & Safety Checks ---');
  const appFile = fs.readFileSync('src/app.js', 'utf-8');
  assert(appFile.includes("app.use('/api/blood-donor', bloodDonorAppointmentRoutes)"), 'bloodDonorAppointmentRoutes is mounted in app.js at /api/blood-donor');

  const userModelCode = fs.readFileSync('src/models/user.model.js', 'utf-8');
  assert(!userModelCode.includes('bloodDonorAppointment'), 'User.model.js remains untouched');

  const authControllerCode = fs.readFileSync('src/controllers/auth.controller.js', 'utf-8');
  assert(!authControllerCode.includes('bloodDonorAppointment'), 'auth.controller.js remains untouched');

  const authMiddlewareCode = fs.readFileSync('src/middleware/auth.middleware.js', 'utf-8');
  assert(!authMiddlewareCode.includes('bloodDonorAppointment'), 'auth.middleware.js remains untouched');

  // Restore mocks
  BloodDonorProfile.findOne = originalProfileFindOne;
  BloodDonorAppointment.create = originalAptCreate;
  BloodDonorAppointment.find = originalAptFind;
  BloodDonorAppointment.findById = originalAptFindById;
  BloodDonorAppointment.countDocuments = originalAptCount;
  BloodDonationCenter.findById = originalCenterFindById;

  console.log('\n================================================================');
  console.log(`📊 BLOOD DONOR APPOINTMENT API VERIFICATION: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
