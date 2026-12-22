/**
 * Verification Script: Phase 2 - Step 2.3
 * Tests Blood Donor Authentication Controllers, Middleware, and Routes
 */
import fs from 'fs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

// Ensure JWT_SECRET is set for testing
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_key_super_secure_2026';
}

import BloodDonorDoctor from './src/models/BloodDonorDoctor.model.js';
import Admin from './src/models/Admin.model.js';
import {
  doctorLogin,
  adminLogin,
  getBloodAuthSession,
  formatDoctorResponse,
  formatAdminResponse
} from './src/controllers/bloodAuth.controller.js';
import { requireBloodDonorAuth } from './src/middleware/bloodDonorAuth.middleware.js';
import bloodAuthRoutes from './src/routes/bloodAuth.routes.js';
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
  console.log('🧪 STARTING PHASE 2 - STEP 2.3 BLOOD AUTH VERIFICATION');
  console.log('================================================================\n');

  // --- PART 1: Doctor Login Controller Tests ---
  console.log('--- PART 1: Doctor Login Controller Tests ---');

  // 1. Missing fields
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({ body: {} });
    await doctorLogin(req, res, next);
    assert(getStatusCode() === 400, 'doctorLogin returns 400 when body is empty');
    assert(getJsonResponse()?.error === 'Validation Error', 'Error is Validation Error');
  }

  // Helper to create doctor in memory with hashed password
  const createTestDoctor = async (status = 'Verified') => {
    const doc = new BloodDonorDoctor({
      fullName: 'Dr. Sarah Hematologist',
      email: 'dr.sarah@hospital.edu',
      password: 'DoctorPassword123!',
      licenseNumber: `MD-${Date.now()}`,
      specialization: 'Transfusion Medicine',
      verificationStatus: status
    });
    // Run pre-save hooks to hash password
    const docHooks = doc.schema.s.hooks._pres.get('save') || [];
    for (const h of docHooks) {
      await h.fn.call(doc);
    }
    return doc;
  };

  const verifiedDoctor = await createTestDoctor('Verified');
  const pendingDoctor = await createTestDoctor('Pending');
  const rejectedDoctor = await createTestDoctor('Rejected');

  // Save original findOne
  const originalDoctorFindOne = BloodDonorDoctor.findOne;

  // 2. Doctor not found (401)
  {
    BloodDonorDoctor.findOne = () => ({
      select: async () => null
    });
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      body: { email: 'unknown@hospital.edu', password: 'Password123!' }
    });
    await doctorLogin(req, res, next);
    assert(getStatusCode() === 401, 'doctorLogin returns 401 for non-existent doctor email');
    assert(getJsonResponse()?.error === 'Unauthorized', 'Returns Unauthorized error message');
  }

  // 3. Invalid password (401)
  {
    BloodDonorDoctor.findOne = () => ({
      select: async () => verifiedDoctor
    });
    const { req, res, next, getStatusCode } = mockExpress({
      body: { email: 'dr.sarah@hospital.edu', password: 'WrongPassword999!' }
    });
    await doctorLogin(req, res, next);
    assert(getStatusCode() === 401, 'doctorLogin returns 401 when password is incorrect');
  }

  // 4. Doctor Pending Verification (403)
  {
    BloodDonorDoctor.findOne = () => ({
      select: async () => pendingDoctor
    });
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      body: { email: 'dr.sarah@hospital.edu', password: 'DoctorPassword123!' }
    });
    await doctorLogin(req, res, next);
    assert(getStatusCode() === 403, 'doctorLogin returns 403 when verificationStatus is Pending');
    assert(getJsonResponse()?.message.includes('pending'), 'Message clearly states doctor is pending verification');
  }

  // 5. Doctor Rejected (403)
  {
    BloodDonorDoctor.findOne = () => ({
      select: async () => rejectedDoctor
    });
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      body: { email: 'dr.sarah@hospital.edu', password: 'DoctorPassword123!' }
    });
    await doctorLogin(req, res, next);
    assert(getStatusCode() === 403, 'doctorLogin returns 403 when verificationStatus is Rejected');
    assert(getJsonResponse()?.message.includes('declined'), 'Message clearly states doctor application was declined');
  }

  // 6. Successful Doctor Login (200)
  let doctorAuthToken = '';
  {
    BloodDonorDoctor.findOne = () => ({
      select: async () => verifiedDoctor
    });
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      body: { email: 'dr.sarah@hospital.edu', password: 'DoctorPassword123!' }
    });
    await doctorLogin(req, res, next);
    assert(getStatusCode() === 200, 'doctorLogin returns 200 for verified doctor with correct credentials');
    
    const response = getJsonResponse();
    doctorAuthToken = response?.token;
    assert(typeof doctorAuthToken === 'string' && doctorAuthToken.length > 20, 'Returns valid JWT token');
    assert(response?.user?.email === 'dr.sarah@hospital.edu', 'Returns doctor profile');
    assert(response?.user?.role === 'doctor', 'Doctor response has role: "doctor"');
    assert(response?.user?.password === undefined, 'Password hash is strictly excluded from response');

    // Decode token
    const decoded = jwt.verify(doctorAuthToken, process.env.JWT_SECRET);
    assert(decoded.id === verifiedDoctor._id.toString(), 'JWT contains doctor ID');
    assert(decoded.role === 'doctor', 'JWT explicitly specifies role: "doctor"');
  }

  // --- PART 2: Admin Login Controller Tests ---
  console.log('\n--- PART 2: Admin Login Controller Tests ---');

  // Helper to create admin in memory with hashed password
  const createTestAdmin = async (active = true) => {
    const admin = new Admin({
      name: 'Dr. Administrator',
      email: 'admin.safety@smarthospital.edu',
      password: 'AdminPassword2026!',
      department: 'Clinical Governance',
      isActive: active
    });
    const adminHooks = admin.schema.s.hooks._pres.get('save') || [];
    for (const h of adminHooks) {
      await h.fn.call(admin);
    }
    return admin;
  };

  const activeAdmin = await createTestAdmin(true);
  const inactiveAdmin = await createTestAdmin(false);

  const originalAdminFindOne = Admin.findOne;

  // 1. Missing fields (400)
  {
    const { req, res, next, getStatusCode } = mockExpress({ body: { email: 'admin@hospital.edu' } });
    await adminLogin(req, res, next);
    assert(getStatusCode() === 400, 'adminLogin returns 400 when password is missing');
  }

  // 2. Admin not found (401)
  {
    Admin.findOne = () => ({
      select: async () => null
    });
    const { req, res, next, getStatusCode } = mockExpress({
      body: { email: 'ghost.admin@hospital.edu', password: 'AdminPassword2026!' }
    });
    await adminLogin(req, res, next);
    assert(getStatusCode() === 401, 'adminLogin returns 401 for non-existent admin email');
  }

  // 3. Incorrect password (401)
  {
    Admin.findOne = () => ({
      select: async () => activeAdmin
    });
    const { req, res, next, getStatusCode } = mockExpress({
      body: { email: 'admin.safety@smarthospital.edu', password: 'WrongAdminPassword!' }
    });
    await adminLogin(req, res, next);
    assert(getStatusCode() === 401, 'adminLogin returns 401 for incorrect password');
  }

  // 4. Inactive Admin Account (403)
  {
    Admin.findOne = () => ({
      select: async () => inactiveAdmin
    });
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      body: { email: 'admin.safety@smarthospital.edu', password: 'AdminPassword2026!' }
    });
    await adminLogin(req, res, next);
    assert(getStatusCode() === 403, 'adminLogin returns 403 for deactivated admin account');
    assert(getJsonResponse()?.message.includes('deactivated'), 'Message indicates account is deactivated');
  }

  // 5. Successful Admin Login (200)
  let adminAuthToken = '';
  {
    Admin.findOne = () => ({
      select: async () => activeAdmin
    });
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      body: { email: 'admin.safety@smarthospital.edu', password: 'AdminPassword2026!' }
    });
    await adminLogin(req, res, next);
    assert(getStatusCode() === 200, 'adminLogin returns 200 for active admin with valid credentials');

    const response = getJsonResponse();
    adminAuthToken = response?.token;
    assert(typeof adminAuthToken === 'string' && adminAuthToken.length > 20, 'Returns valid JWT token');
    assert(response?.user?.name === 'Dr. Administrator', 'Returns admin profile');
    assert(response?.user?.role === 'admin', 'Admin response has role: "admin"');
    assert(response?.user?.password === undefined, 'Admin password hash is strictly excluded');

    const decoded = jwt.verify(adminAuthToken, process.env.JWT_SECRET);
    assert(decoded.id === activeAdmin._id.toString(), 'JWT contains admin ID');
    assert(decoded.role === 'admin', 'JWT explicitly specifies role: "admin"');
  }

  // --- PART 3: Dedicated Blood Donor Auth Middleware Tests ---
  console.log('\n--- PART 3: Dedicated bloodDonorAuth.middleware.js Tests ---');

  const originalDoctorFindById = BloodDonorDoctor.findById;
  const originalAdminFindById = Admin.findById;

  // 1. Missing Bearer token (401)
  {
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({ headers: {} });
    await requireBloodDonorAuth(req, res, next);
    assert(getStatusCode() === 401, 'requireBloodDonorAuth returns 401 when no auth header provided');
    assert(isNextCalled() === false, 'next() is NOT called without token');
  }

  // 2. Patient Token Rejection (403)
  {
    // A patient token signed with role: 'patient' or no role
    const patientToken = jwt.sign({ id: 'patient_mongo_id_999', role: 'patient' }, process.env.JWT_SECRET);
    const { req, res, next, getStatusCode, getJsonResponse, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${patientToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(getStatusCode() === 403, 'requireBloodDonorAuth rejects patient tokens with 403');
    assert(getJsonResponse()?.error === 'Forbidden', 'Error indicates Forbidden');
    assert(isNextCalled() === false, 'next() is NOT called for patient token');
  }

  // 3. Legacy patient token without role (403)
  {
    const legacyToken = jwt.sign({ id: 'legacy_patient_id' }, process.env.JWT_SECRET);
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${legacyToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(getStatusCode() === 403, 'requireBloodDonorAuth rejects legacy token lacking role with 403');
    assert(isNextCalled() === false, 'next() is NOT called');
  }

  // 4. Valid Doctor Token with Verified Doctor DB record
  {
    BloodDonorDoctor.findById = async (id) => (id === verifiedDoctor._id.toString() ? verifiedDoctor : null);
    const { req, res, next, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${doctorAuthToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(isNextCalled() === true, 'requireBloodDonorAuth accepts valid verified doctor token');
    assert(req.user?.id === verifiedDoctor._id.toString(), 'req.user.id populated with doctor ID');
    assert(req.user?.role === 'doctor', 'req.user.role verified as "doctor"');
    assert(req.user?.account !== undefined, 'req.user.account attaches doctor record');
  }

  // 5. Valid Admin Token with Active Admin DB record
  {
    Admin.findById = async (id) => (id === activeAdmin._id.toString() ? activeAdmin : null);
    const { req, res, next, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${adminAuthToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(isNextCalled() === true, 'requireBloodDonorAuth accepts valid active admin token');
    assert(req.user?.id === activeAdmin._id.toString(), 'req.user.id populated with admin ID');
    assert(req.user?.role === 'admin', 'req.user.role verified as "admin"');
  }

  // 6. Doctor account deleted after token issuance (404)
  {
    BloodDonorDoctor.findById = async () => null;
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${doctorAuthToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(getStatusCode() === 404, 'requireBloodDonorAuth returns 404 if doctor record was deleted');
    assert(isNextCalled() === false, 'next() is NOT called when account is gone');
  }

  // 7. Doctor status changed to Pending/Rejected after token issuance (403)
  {
    BloodDonorDoctor.findById = async () => pendingDoctor;
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${doctorAuthToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(getStatusCode() === 403, 'requireBloodDonorAuth returns 403 if doctor status is no longer verified');
    assert(isNextCalled() === false, 'next() is NOT called for unverified doctor');
  }

  // --- PART 4: Authenticated Session Endpoint (GET /api/blood-donor/auth/me) ---
  console.log('\n--- PART 4: Session Verification Endpoint Tests ---');
  {
    BloodDonorDoctor.findById = async () => verifiedDoctor;
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: verifiedDoctor._id.toString(), role: 'doctor' }
    });
    await getBloodAuthSession(req, res, next);
    assert(getStatusCode() === 200, 'getBloodAuthSession returns 200 for active doctor session');
    assert(getJsonResponse()?.role === 'doctor', 'Response indicates doctor role');
    assert(getJsonResponse()?.user?.fullName === verifiedDoctor.fullName, 'Returns doctor details');
  }

  {
    Admin.findById = async () => activeAdmin;
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: activeAdmin._id.toString(), role: 'admin' }
    });
    await getBloodAuthSession(req, res, next);
    assert(getStatusCode() === 200, 'getBloodAuthSession returns 200 for active admin session');
    assert(getJsonResponse()?.role === 'admin', 'Response indicates admin role');
    assert(getJsonResponse()?.user?.name === activeAdmin.name, 'Returns admin details');
  }

  // --- PART 5: Route Mounting & Safety Checks ---
  console.log('\n--- PART 5: Route Mounting in app.js & Safety Checks ---');
  const appFile = fs.readFileSync('src/app.js', 'utf-8');
  assert(appFile.includes("app.use('/api/blood-donor/auth', bloodAuthRoutes)"), 'bloodAuthRoutes is mounted in app.js at /api/blood-donor/auth');

  // Restore mocks
  BloodDonorDoctor.findOne = originalDoctorFindOne;
  BloodDonorDoctor.findById = originalDoctorFindById;
  Admin.findOne = originalAdminFindOne;
  Admin.findById = originalAdminFindById;

  // Untouched safety invariant checks
  const userModel = fs.readFileSync('src/models/user.model.js', 'utf-8');
  assert(!userModel.includes('bloodAuth'), 'user.model.js remains untouched');

  const authController = fs.readFileSync('src/controllers/auth.controller.js', 'utf-8');
  assert(!authController.includes('bloodAuth'), 'auth.controller.js remains untouched');

  const authMiddleware = fs.readFileSync('src/middleware/auth.middleware.js', 'utf-8');
  assert(!authMiddleware.includes('bloodAuth'), 'auth.middleware.js remains untouched');

  const authRoutes = fs.readFileSync('src/routes/auth.routes.js', 'utf-8');
  assert(!authRoutes.includes('bloodAuth'), 'auth.routes.js remains untouched');

  console.log('\n================================================================');
  console.log(`📊 BLOOD AUTH VERIFICATION: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
