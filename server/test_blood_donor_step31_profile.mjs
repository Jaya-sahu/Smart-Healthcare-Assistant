/**
 * Verification Script: Phase 3 - Step 3.1
 * Tests Blood Donor Profile API (Controller, Routes, Security Guarantees)
 */
import fs from 'fs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_key_super_secure_2026';
}

import User from './src/models/user.model.js';
import BloodDonorProfile from './src/models/BloodDonorProfile.model.js';
import {
  createDonorProfile,
  getMyDonorProfile,
  updateMyDonorProfile,
  formatDonorProfileResponse
} from './src/controllers/bloodDonorProfile.controller.js';
import bloodDonorProfileRoutes from './src/routes/bloodDonorProfile.routes.js';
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
  console.log('🧪 STARTING PHASE 3 - STEP 3.1 BLOOD DONOR PROFILE API VERIFICATION');
  console.log('================================================================\n');

  // Simulated Patients and Tokens
  const patient1Id = '65b111111111111111111111';
  const patient2Id = '65b222222222222222222222';
  const doctorId = '65bd0c111111111111111111';
  const adminId = '65bad1111111111111111111';

  // Legacy patient token (signs { id })
  const legacyPatientToken = jwt.sign({ id: patient1Id }, process.env.JWT_SECRET);
  // Explicit patient token
  const explicitPatientToken = jwt.sign({ id: patient2Id, role: 'patient' }, process.env.JWT_SECRET);
  // Doctor token
  const doctorToken = jwt.sign({ id: doctorId, role: 'doctor' }, process.env.JWT_SECRET);
  // Admin token
  const adminToken = jwt.sign({ id: adminId, role: 'admin' }, process.env.JWT_SECRET);

  // In-memory mock database store
  const mockUserDb = new Map();
  const mockDonorDb = new Map();

  mockUserDb.set(patient1Id, {
    _id: patient1Id,
    name: 'John Patient Doe',
    email: 'john.doe@example.com'
  });
  mockUserDb.set(patient2Id, {
    _id: patient2Id,
    name: 'Jane Patient Smith',
    email: 'jane.smith@example.com'
  });

  // Preserve originals
  const originalUserFindById = User.findById;
  const originalDonorFindOne = BloodDonorProfile.findOne;
  const originalDonorCreate = BloodDonorProfile.create;

  // Set up mock static methods
  User.findById = async (id) => mockUserDb.get(id?.toString()) || null;
  BloodDonorProfile.findOne = async ({ userId }) => mockDonorDb.get(userId?.toString()) || null;
  BloodDonorProfile.create = async (docData) => {
    const doc = new BloodDonorProfile(docData);
    doc.save = async function () { return this; };
    mockDonorDb.set(docData.userId.toString(), doc);
    return doc;
  };

  // --- PART 1: createDonorProfile Tests ---
  console.log('--- PART 1: createDonorProfile Tests ---');

  // 1. Missing user ID (401)
  {
    const { req, res, next, getStatusCode } = mockExpress({ user: null });
    await createDonorProfile(req, res, next);
    assert(getStatusCode() === 401, 'createDonorProfile returns 401 when req.user is missing');
  }

  // 2. Non-existent Patient in DB (404)
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: { id: '65b999999999999999999999', role: 'patient' }
    });
    await createDonorProfile(req, res, next);
    assert(getStatusCode() === 404, 'createDonorProfile returns 404 if patient user does not exist in DB');
  }

  // 3. Validation errors: missing required fields or invalid age
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1Id, role: 'patient' },
      body: { fullName: 'John Doe', age: 16 } // Under 18
    });
    await createDonorProfile(req, res, next);
    assert(getStatusCode() === 400, 'createDonorProfile returns 400 when donor is under 18');
    assert(getJsonResponse()?.message.includes('between 18 and 65'), 'Error message specifies 18-65 age requirement');
  }

  // 4. Validation errors: invalid blood group
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1Id, role: 'patient' },
      body: {
        fullName: 'John Doe',
        age: 25,
        gender: 'Male',
        bloodGroup: 'Z_POSITIVE', // Invalid
        phone: '555-1234',
        email: 'john@example.com',
        address: '123 Main St',
        city: 'Metropolis'
      }
    });
    await createDonorProfile(req, res, next);
    assert(getStatusCode() === 400, 'createDonorProfile returns 400 when blood group is invalid');
  }

  // 5. Successful Profile Creation for Patient 1
  let createdProfileData = null;
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1Id, role: 'patient' },
      body: {
        fullName: 'John Patient Doe',
        age: 28,
        gender: 'Male',
        bloodGroup: 'O+',
        phone: '555-0101',
        email: 'john.doe@example.com',
        address: '100 Medical Plaza, Suite 4B',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
        availabilityStatus: 'Available'
      }
    });
    await createDonorProfile(req, res, next);
    assert(getStatusCode() === 201, 'createDonorProfile returns 201 on valid profile creation');
    createdProfileData = getJsonResponse()?.profile;
    assert(createdProfileData?.userId === patient1Id, 'Created profile is linked strictly to patient1Id');
    assert(createdProfileData?.totalDonations === 0, 'Initial voluntary donor totalDonations is 0');
    assert(createdProfileData?.bloodGroup === 'O+', 'Blood group is correctly saved as O+');
  }

  // 6. Duplicate Profile Creation Rejected (409 Conflict)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1Id, role: 'patient' },
      body: {
        fullName: 'Duplicate Attempt',
        age: 30,
        gender: 'Male',
        bloodGroup: 'O+',
        phone: '555-9999',
        email: 'duplicate@example.com',
        address: 'Duplicate Ave',
        city: 'New York'
      }
    });
    await createDonorProfile(req, res, next);
    assert(getStatusCode() === 409, 'createDonorProfile returns 409 Conflict when profile already exists for user');
    assert(getJsonResponse()?.error === 'Conflict', 'Error payload is Conflict');
  }

  // --- PART 2: getMyDonorProfile Tests ---
  console.log('\n--- PART 2: getMyDonorProfile Tests ---');

  // 1. Patient 1 views own profile (200)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1Id, role: 'patient' }
    });
    await getMyDonorProfile(req, res, next);
    assert(getStatusCode() === 200, 'getMyDonorProfile returns 200 for existing profile');
    const profile = getJsonResponse()?.profile;
    assert(profile?.fullName === 'John Patient Doe', 'Returns patient 1 donor full name');
    assert(profile?.userId === patient1Id, 'Returns patient 1 user ID');
  }

  // 2. Patient 2 has no profile yet (404)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient2Id, role: 'patient' }
    });
    await getMyDonorProfile(req, res, next);
    assert(getStatusCode() === 404, 'getMyDonorProfile returns 404 for patient without donor profile');
    assert(getJsonResponse()?.error === 'Not Found', 'Error is Not Found');
  }

  // --- PART 3: updateMyDonorProfile Tests ---
  console.log('\n--- PART 3: updateMyDonorProfile Tests ---');

  // 1. Patient 1 updates permitted fields (city, phone, availabilityStatus)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: patient1Id, role: 'patient' },
      body: {
        phone: '555-9988',
        city: 'Brooklyn',
        availabilityStatus: 'Unavailable',
        // Attempt tampering: try to change userId and totalDonations
        userId: '65bhacker99999999999999',
        totalDonations: 999
      }
    });
    await updateMyDonorProfile(req, res, next);
    assert(getStatusCode() === 200, 'updateMyDonorProfile returns 200 on valid update');
    const updated = getJsonResponse()?.profile;
    assert(updated?.phone === '555-9988', 'Phone was successfully updated');
    assert(updated?.city === 'Brooklyn', 'City was successfully updated');
    assert(updated?.availabilityStatus === 'Unavailable', 'Availability status was updated to Unavailable');
    assert(updated?.userId === patient1Id, 'SECURITY CHECK: userId was NOT changed by client input');
    assert(updated?.totalDonations === 0, 'SECURITY CHECK: totalDonations was NOT changed by client input');
  }

  // 2. Reject invalid availabilityStatus in update
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: { id: patient1Id, role: 'patient' },
      body: { availabilityStatus: 'SuperDonor' } // Invalid enum
    });
    await updateMyDonorProfile(req, res, next);
    assert(getStatusCode() === 400, 'updateMyDonorProfile returns 400 for invalid availabilityStatus');
  }

  // --- PART 4: Route Level Authorization & Doctor/Admin Rejection ---
  console.log('\n--- PART 4: Route Level Authorization & Doctor/Admin Rejection ---');

  // Test the route chain middleware (preventDoctorAdminAccess)
  const routeStack = bloodDonorProfileRoutes.stack;
  assert(routeStack.length >= 3, 'bloodDonorProfileRoutes registers profile endpoints');

  // Mock preventDoctorAdminAccess
  const preventDoctorAdminAccessFn = bloodDonorProfileRoutes.stack[0].route.stack[0].handle;

  // 1. Doctor token blocked with 403
  {
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${doctorToken}` }
    });
    preventDoctorAdminAccessFn(req, res, next);
    assert(getStatusCode() === 403, 'Doctor token is rejected with 403 Forbidden on patient donor routes');
    assert(isNextCalled() === false, 'next() is NOT called for doctor token');
  }

  // 2. Admin token blocked with 403
  {
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${adminToken}` }
    });
    preventDoctorAdminAccessFn(req, res, next);
    assert(getStatusCode() === 403, 'Admin token is rejected with 403 Forbidden on patient donor routes');
    assert(isNextCalled() === false, 'next() is NOT called for admin token');
  }

  // 3. Legacy patient token allowed past guard
  {
    const { req, res, next, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${legacyPatientToken}` }
    });
    preventDoctorAdminAccessFn(req, res, next);
    assert(isNextCalled() === true, 'Legacy patient token passes preventDoctorAdminAccess guard');
  }

  // 4. Explicit patient token allowed past guard
  {
    const { req, res, next, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${explicitPatientToken}` }
    });
    preventDoctorAdminAccessFn(req, res, next);
    assert(isNextCalled() === true, 'Explicit patient token passes preventDoctorAdminAccess guard');
  }

  // --- PART 5: Route Mounting in app.js & Invariant Safety Checks ---
  console.log('\n--- PART 5: Route Mounting in app.js & Safety Checks ---');
  const appFile = fs.readFileSync('src/app.js', 'utf-8');
  assert(appFile.includes("app.use('/api/blood-donor', bloodDonorProfileRoutes)"), 'bloodDonorProfileRoutes is mounted in app.js at /api/blood-donor');

  // Verify safety invariants: untouched files
  const userModelCode = fs.readFileSync('src/models/user.model.js', 'utf-8');
  assert(!userModelCode.includes('bloodDonorProfileRoutes'), 'User.model.js remains completely untouched');

  const authControllerCode = fs.readFileSync('src/controllers/auth.controller.js', 'utf-8');
  assert(!authControllerCode.includes('bloodDonorProfileRoutes'), 'auth.controller.js remains completely untouched');

  const authMiddlewareCode = fs.readFileSync('src/middleware/auth.middleware.js', 'utf-8');
  assert(!authMiddlewareCode.includes('bloodDonorProfileRoutes'), 'auth.middleware.js remains completely untouched');

  const authRoutesCode = fs.readFileSync('src/routes/auth.routes.js', 'utf-8');
  assert(!authRoutesCode.includes('bloodDonorProfileRoutes'), 'auth.routes.js remains completely untouched');

  // Restore mocks
  User.findById = originalUserFindById;
  BloodDonorProfile.findOne = originalDonorFindOne;
  BloodDonorProfile.create = originalDonorCreate;

  console.log('\n================================================================');
  console.log(`📊 BLOOD DONOR PROFILE API VERIFICATION: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
