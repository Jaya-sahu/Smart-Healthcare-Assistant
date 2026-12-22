/**
 * Verification Script: Phase 3 - Step 3.4 Security Refinements
 * Tests Blood Donor Doctor/Admin Appointment Management APIs & Security Fixes
 */
import fs from 'fs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_key_super_secure_2026';
}

import BloodDonorAppointment from './src/models/BloodDonorAppointment.model.js';
import BloodDonationCenter from './src/models/BloodDonationCenter.model.js';
import BloodDonorDoctor from './src/models/BloodDonorDoctor.model.js';
import Admin from './src/models/Admin.model.js';
import {
  getAllAppointments,
  getAppointmentDetails,
  markUnderReview,
  approveAppointment,
  rejectAppointment,
  recommendDonationCenter,
  confirmAppointment,
  formatManagedAppointmentResponse
} from './src/controllers/bloodDonorManagement.controller.js';
import bloodDonorManagementRoutes from './src/routes/bloodDonorManagement.routes.js';
import { requireBloodDonorAuth } from './src/middleware/bloodDonorAuth.middleware.js';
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
  console.log('🧪 STARTING PHASE 3 - STEP 3.4 SECURITY REFINEMENT VERIFICATION');
  console.log('================================================================\n');

  // Simulated identities
  const verifiedDoctorId = new mongoose.Types.ObjectId();
  const unverifiedDoctorId = new mongoose.Types.ObjectId();
  const activeAdminId = new mongoose.Types.ObjectId();
  const patientId = new mongoose.Types.ObjectId();

  const centerVerifiedId = new mongoose.Types.ObjectId();
  const centerPendingId = new mongoose.Types.ObjectId();

  const apt1Id = new mongoose.Types.ObjectId();
  const apt2Id = new mongoose.Types.ObjectId();
  const aptCompletedId = new mongoose.Types.ObjectId();

  // In-memory data
  const mockAppointments = new Map();
  const mockCenters = new Map();
  const mockDoctors = new Map();
  const mockAdmins = new Map();

  mockDoctors.set(verifiedDoctorId.toString(), {
    _id: verifiedDoctorId,
    fullName: 'Dr. Jane Hemato',
    verificationStatus: 'Verified'
  });
  mockDoctors.set(unverifiedDoctorId.toString(), {
    _id: unverifiedDoctorId,
    fullName: 'Dr. Unverified',
    verificationStatus: 'Pending'
  });

  mockAdmins.set(activeAdminId.toString(), {
    _id: activeAdminId,
    name: 'Hospital Admin',
    isActive: true
  });

  mockCenters.set(centerVerifiedId.toString(), {
    _id: centerVerifiedId,
    centerName: 'Metro Central Blood Bank',
    centerCode: 'MCBB-01',
    address: '500 Central Ave',
    city: 'Metropolis',
    state: 'NY',
    contactNumber: '555-0500',
    operatingHours: '08:00 AM - 06:00 PM',
    verificationStatus: 'Verified'
  });
  mockCenters.set(centerPendingId.toString(), {
    _id: centerPendingId,
    centerName: 'Unverified Center Hub',
    centerCode: 'UCH-99',
    verificationStatus: 'Pending'
  });

  // Mock appointments
  const apt1 = new BloodDonorAppointment({
    _id: apt1Id,
    donorId: new mongoose.Types.ObjectId(),
    donorName: 'John Patient',
    donorAge: 29,
    bloodGroup: 'O+',
    appointmentDate: '2026-12-10',
    appointmentTime: '09:30 AM',
    city: 'Metropolis',
    contactNumber: '555-1111',
    status: 'Pending'
  });
  mockAppointments.set(apt1Id.toString(), apt1);

  const apt2 = new BloodDonorAppointment({
    _id: apt2Id,
    donorId: new mongoose.Types.ObjectId(),
    donorName: 'Sarah Donor',
    donorAge: 32,
    bloodGroup: 'A+',
    appointmentDate: '2026-12-12',
    appointmentTime: '11:00 AM',
    city: 'Gotham',
    contactNumber: '555-2222',
    status: 'Pending'
  });
  mockAppointments.set(apt2Id.toString(), apt2);

  const aptCompleted = new BloodDonorAppointment({
    _id: aptCompletedId,
    donorId: new mongoose.Types.ObjectId(),
    donorName: 'Completed Patient',
    donorAge: 40,
    bloodGroup: 'B+',
    appointmentDate: '2026-11-01',
    appointmentTime: '08:00 AM',
    city: 'Metropolis',
    contactNumber: '555-3333',
    status: 'Completed'
  });
  mockAppointments.set(aptCompletedId.toString(), aptCompleted);

  // Preserve originals
  const originalAptFind = BloodDonorAppointment.find;
  const originalAptFindById = BloodDonorAppointment.findById;
  const originalAptFindOneAndUpdate = BloodDonorAppointment.findOneAndUpdate;
  const originalAptCount = BloodDonorAppointment.countDocuments;
  const originalCenterFindById = BloodDonationCenter.findById;
  const originalDoctorFindById = BloodDonorDoctor.findById;
  const originalAdminFindById = Admin.findById;

  // Set up mock static methods
  BloodDonorAppointment.countDocuments = async (filter) => {
    let count = 0;
    for (const a of mockAppointments.values()) {
      if (filter.status && a.status !== filter.status) continue;
      if (filter.bloodGroup && a.bloodGroup !== filter.bloodGroup) continue;
      if (filter.city && filter.city.$regex && !filter.city.$regex.test(a.city)) continue;
      count++;
    }
    return count;
  };

  BloodDonorAppointment.find = (filter) => {
    let results = [];
    for (const a of mockAppointments.values()) {
      if (filter.status && a.status !== filter.status) continue;
      if (filter.bloodGroup && a.bloodGroup !== filter.bloodGroup) continue;
      if (filter.city && filter.city.$regex && !filter.city.$regex.test(a.city)) continue;
      results.push(a);
    }
    results.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const chain = {
      populate() { return chain; },
      sort() { return chain; },
      skip(n) { results = results.slice(n); return chain; },
      limit(n) { results = results.slice(0, n); return Promise.resolve(results); }
    };
    return chain;
  };

  BloodDonorAppointment.findById = (id) => {
    const doc = mockAppointments.get(id?.toString()) || null;
    if (!doc) {
      return {
        populate() {
          return {
            populate() { return Promise.resolve(null); }
          };
        },
        then(resolve) { resolve(null); }
      };
    }
    const chain = {
      populate() { return chain; },
      then(resolve) { resolve(doc); }
    };
    return chain;
  };

  BloodDonorAppointment.findOneAndUpdate = async (filter, update, options) => {
    const id = filter._id?.toString();
    const doc = mockAppointments.get(id);
    if (!doc) return null;

    // Check status match
    if (filter.status) {
      if (typeof filter.status === 'string' && doc.status !== filter.status) {
        return null;
      }
      if (filter.status.$in && !filter.status.$in.includes(doc.status)) {
        return null;
      }
    }

    // Apply update ($set)
    if (update.$set) {
      Object.assign(doc, update.$set);
    }
    return doc;
  };

  BloodDonationCenter.findById = async (id) => mockCenters.get(id?.toString()) || null;
  BloodDonorDoctor.findById = async (id) => mockDoctors.get(id?.toString()) || null;
  Admin.findById = async (id) => mockAdmins.get(id?.toString()) || null;

  // Staff User contexts
  const doctorContext = { id: verifiedDoctorId.toString(), role: 'doctor' };
  const adminContext = { id: activeAdminId.toString(), role: 'admin' };

  // --- PART 1: Preceding Status Allowlist & Transition Checks ---
  console.log('--- PART 1: Preceding Status Allowlist & Transition Checks ---');

  // 1. markUnderReview allowed from Pending (200)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: apt1Id.toString() }
    });
    await markUnderReview(req, res, next);
    assert(getStatusCode() === 200, 'markUnderReview returns 200 from Pending');
    assert(getJsonResponse()?.appointment?.status === 'Under Review', 'Appointment status is now Under Review');
  }

  // 2. markUnderReview fails when already Under Review (400)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: apt1Id.toString() }
    });
    await markUnderReview(req, res, next);
    assert(getStatusCode() === 400, 'markUnderReview returns 400 when not in Pending status');
    assert(getJsonResponse()?.message.includes('Only \'Pending\' appointments'), 'Error specifies only Pending allowed');
  }

  // 3. approveAppointment allowed from Under Review (200)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: apt1Id.toString() }
    });
    await approveAppointment(req, res, next);
    assert(getStatusCode() === 200, 'approveAppointment returns 200 from Under Review');
    assert(getJsonResponse()?.appointment?.status === 'Approved', 'Appointment status is now Approved');
  }

  // 4. approveAppointment fails from Confirmed or Completed (400)
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: doctorContext,
      params: { id: aptCompletedId.toString() }
    });
    await approveAppointment(req, res, next);
    assert(getStatusCode() === 400, 'approveAppointment returns 400 when appointment is Completed');
  }

  // 5. recommendDonationCenter requires valid verified center & allowed status
  // 5a. Fails with non-verified center (400)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: apt1Id.toString() },
      body: { centerId: centerPendingId.toString() }
    });
    await recommendDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'recommendDonationCenter returns 400 for unverified center');
    assert(getJsonResponse()?.message.includes('Only Verified donation centers'), 'Error requires verified center');
  }

  // 5b. Succeeds with verified center from Approved status (200)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: apt1Id.toString() },
      body: { centerId: centerVerifiedId.toString(), doctorNotes: 'Carry donor card' }
    });
    await recommendDonationCenter(req, res, next);
    assert(getStatusCode() === 200, 'recommendDonationCenter returns 200 on valid verified recommendation');
    const apt = getJsonResponse()?.appointment;
    assert(apt?.status === 'Center Recommended', 'Status transitioned to Center Recommended');
    assert(apt?.recommendedCenter?.id === centerVerifiedId.toString(), 'Verified center linked');
  }

  // 5c. Cannot recommend center for Completed appointment (400)
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: doctorContext,
      params: { id: aptCompletedId.toString() },
      body: { centerId: centerVerifiedId.toString() }
    });
    await recommendDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'recommendDonationCenter returns 400 for Completed appointment');
  }

  // --- PART 2: confirmAppointment Center Validation & Status Guard ---
  console.log('\n--- PART 2: confirmAppointment Center Validation & Status Guard ---');

  // 1. Cannot confirm Pending appointment directly without Center Recommended (400)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: apt2Id.toString() } // apt2 is still Pending
    });
    await confirmAppointment(req, res, next);
    assert(getStatusCode() === 400, 'confirmAppointment returns 400 for Pending appointment');
    assert(getJsonResponse()?.message.includes('Center Recommended'), 'Error specifies only Center Recommended may be confirmed');
  }

  // 2. Cannot confirm without recommendedCenter (400)
  {
    const aptNoCenter = new BloodDonorAppointment({
      _id: new mongoose.Types.ObjectId(),
      donorId: new mongoose.Types.ObjectId(),
      donorName: 'Test No Center',
      bloodGroup: 'A+',
      appointmentDate: '2026-12-30',
      appointmentTime: '10:00 AM',
      city: 'Metropolis',
      contactNumber: '555-0000',
      status: 'Center Recommended',
      recommendedCenter: null // Missing!
    });
    mockAppointments.set(aptNoCenter._id.toString(), aptNoCenter);

    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: aptNoCenter._id.toString() }
    });
    await confirmAppointment(req, res, next);
    assert(getStatusCode() === 400, 'confirmAppointment returns 400 if appointment lacks recommendedCenter');
    assert(getJsonResponse()?.message.includes('verified donation center must be associated'), 'Error explains center must be associated');
  }

  // 3. Cannot confirm with unverified center (400)
  {
    const aptUnverifiedCenter = new BloodDonorAppointment({
      _id: new mongoose.Types.ObjectId(),
      donorId: new mongoose.Types.ObjectId(),
      donorName: 'Test Unverified Center',
      bloodGroup: 'A+',
      appointmentDate: '2026-12-30',
      appointmentTime: '10:00 AM',
      city: 'Metropolis',
      contactNumber: '555-0000',
      status: 'Center Recommended',
      recommendedCenter: centerPendingId // Pending center!
    });
    mockAppointments.set(aptUnverifiedCenter._id.toString(), aptUnverifiedCenter);

    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: aptUnverifiedCenter._id.toString() }
    });
    await confirmAppointment(req, res, next);
    assert(getStatusCode() === 400, 'confirmAppointment returns 400 if associated center is unverified');
    assert(getJsonResponse()?.message.includes('not verified'), 'Error states center is not verified');
  }

  // 4. Can confirm with verified center and Center Recommended status (200)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: apt1Id.toString() } // apt1 is Center Recommended and has centerVerifiedId!
    });
    await confirmAppointment(req, res, next);
    assert(getStatusCode() === 200, 'confirmAppointment returns 200 for Center Recommended with verified center');
    assert(getJsonResponse()?.appointment?.status === 'Confirmed', 'Status transitioned to Confirmed');
  }

  // 5. Cannot mark Confirmed appointment Under Review (400)
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: doctorContext,
      params: { id: apt1Id.toString() } // Now Confirmed!
    });
    await markUnderReview(req, res, next);
    assert(getStatusCode() === 400, 'Cannot mark Confirmed appointment Under Review');
  }

  // 6. Cannot approve Confirmed appointment (400)
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: doctorContext,
      params: { id: apt1Id.toString() } // Confirmed!
    });
    await approveAppointment(req, res, next);
    assert(getStatusCode() === 400, 'Cannot approve Confirmed appointment');
  }

  // --- PART 3: Rejection Security & Non-Overwriting ---
  console.log('\n--- PART 3: Rejection Security & Non-Overwriting ---');

  // 1. Valid rejection of apt2 (Pending -> Rejected)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: apt2Id.toString() },
      body: { rejectionReason: 'Initial medical contraindication' }
    });
    await rejectAppointment(req, res, next);
    assert(getStatusCode() === 200, 'rejectAppointment returns 200 on initial rejection');
    assert(getJsonResponse()?.appointment?.status === 'Rejected', 'Status is Rejected');
    assert(getJsonResponse()?.appointment?.rejectionReason === 'Initial medical contraindication', 'Rejection reason saved');
  }

  // 2. Cannot reject already Rejected appointment (400)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: apt2Id.toString() },
      body: { rejectionReason: 'Malicious second overwrite reason' }
    });
    await rejectAppointment(req, res, next);
    assert(getStatusCode() === 400, 'rejectAppointment returns 400 on repeated rejection attempt');
    assert(getJsonResponse()?.message.includes('already been rejected'), 'Error states already rejected');
    // Ensure rejectionReason was NOT overwritten
    const aptInDb = mockAppointments.get(apt2Id.toString());
    assert(aptInDb.rejectionReason === 'Initial medical contraindication', 'SECURITY: rejectionReason was NOT overwritten');
  }

  // --- PART 4: Atomic Concurrency Protection ---
  console.log('\n--- PART 4: Atomic Concurrency Protection (409 Conflict) ---');
  {
    // Simulate atomic update collision: findOneAndUpdate returns null (concurrent write changed status)
    const originalFindOneAndUpdate = BloodDonorAppointment.findOneAndUpdate;
    BloodDonorAppointment.findOneAndUpdate = async () => null;

    const aptConcurrent = new BloodDonorAppointment({
      _id: new mongoose.Types.ObjectId(),
      donorId: new mongoose.Types.ObjectId(),
      donorName: 'Concurrent Tester',
      bloodGroup: 'O-',
      appointmentDate: '2026-12-28',
      appointmentTime: '09:00 AM',
      city: 'Metropolis',
      contactNumber: '555-9090',
      status: 'Pending'
    });
    mockAppointments.set(aptConcurrent._id.toString(), aptConcurrent);

    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: doctorContext,
      params: { id: aptConcurrent._id.toString() }
    });
    await markUnderReview(req, res, next);
    assert(getStatusCode() === 409, 'Atomic update collision returns 409 Conflict');
    assert(getJsonResponse()?.error === 'Conflict', 'Error payload is Conflict');
    assert(getJsonResponse()?.message.includes('modified by another concurrent request'), 'Message explains concurrent conflict');

    // Restore
    BloodDonorAppointment.findOneAndUpdate = originalFindOneAndUpdate;
  }

  // --- PART 5: Role Authorization & Route Checks ---
  console.log('\n--- PART 5: Role Authorization & Route Checks ---');

  const patientToken = jwt.sign({ id: patientId.toString(), role: 'patient' }, process.env.JWT_SECRET);
  const doctorToken = jwt.sign({ id: verifiedDoctorId.toString(), role: 'doctor' }, process.env.JWT_SECRET);
  const adminToken = jwt.sign({ id: activeAdminId.toString(), role: 'admin' }, process.env.JWT_SECRET);
  const unverifiedDoctorToken = jwt.sign({ id: unverifiedDoctorId.toString(), role: 'doctor' }, process.env.JWT_SECRET);

  // 1. Patient token rejected with 403
  {
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${patientToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(getStatusCode() === 403, 'Patient token is rejected by requireBloodDonorAuth with 403');
    assert(isNextCalled() === false, 'next() is NOT called for patient');
  }

  // 2. Unverified doctor token rejected with 403
  {
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${unverifiedDoctorToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(getStatusCode() === 403, 'Unverified doctor token is rejected with 403');
    assert(isNextCalled() === false, 'next() is NOT called for unverified doctor');
  }

  // 3. Verified doctor token accepted
  {
    const { req, res, next, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${doctorToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(isNextCalled() === true, 'Verified doctor token accepted by requireBloodDonorAuth');
    assert(req.user?.role === 'doctor', 'req.user role is doctor');
  }

  // 4. Active admin token accepted
  {
    const { req, res, next, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${adminToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(isNextCalled() === true, 'Active admin token accepted by requireBloodDonorAuth');
    assert(req.user?.role === 'admin', 'req.user role is admin');
  }

  // --- PART 6: Safety Checks & Untouched Files ---
  console.log('\n--- PART 6: Safety Checks & Untouched Files ---');
  const appFile = fs.readFileSync('src/app.js', 'utf-8');
  assert(appFile.includes("app.use('/api/blood-donor/manage', bloodDonorManagementRoutes)"), 'bloodDonorManagementRoutes is mounted in app.js at /api/blood-donor/manage');

  const userModelCode = fs.readFileSync('src/models/user.model.js', 'utf-8');
  assert(!userModelCode.includes('bloodDonorManagement'), 'User.model.js remains untouched');

  const aptModelCode = fs.readFileSync('src/models/BloodDonorAppointment.model.js', 'utf-8');
  assert(!aptModelCode.includes('bloodDonorManagement'), 'BloodDonorAppointment.model.js remains untouched');

  const centerModelCode = fs.readFileSync('src/models/BloodDonationCenter.model.js', 'utf-8');
  assert(!centerModelCode.includes('bloodDonorManagement'), 'BloodDonationCenter.model.js remains untouched');

  // Restore mocks
  BloodDonorAppointment.countDocuments = originalAptCount;
  BloodDonorAppointment.find = originalAptFind;
  BloodDonorAppointment.findById = originalAptFindById;
  BloodDonorAppointment.findOneAndUpdate = originalAptFindOneAndUpdate;
  BloodDonationCenter.findById = originalCenterFindById;
  BloodDonorDoctor.findById = originalDoctorFindById;
  Admin.findById = originalAdminFindById;

  console.log('\n================================================================');
  console.log(`📊 SECURITY REFINEMENT VERIFICATION: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
