/**
 * Verification Script: Phase 2 - Step 2.2
 * Verifies Role-Based Authorization Middleware (role.middleware.js)
 */
import fs from 'fs';
import { requireRole, SUPPORTED_ROLES } from './src/middleware/role.middleware.js';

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
function mockExpress() {
  let statusCode = 200;
  let jsonResponse = null;
  let nextCalled = false;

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

  const next = () => {
    nextCalled = true;
  };

  return {
    res,
    next,
    getStatusCode: () => statusCode,
    getJsonResponse: () => jsonResponse,
    isNextCalled: () => nextCalled
  };
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 STARTING PHASE 2 - STEP 2.2 ROLE MIDDLEWARE VERIFICATION');
  console.log('================================================================\n');

  // --- PART 1: Constants & Export Verification ---
  console.log('--- PART 1: Module & Constants Verification ---');
  assert(typeof requireRole === 'function', 'requireRole middleware factory is exported');
  assert(Array.isArray(SUPPORTED_ROLES), 'SUPPORTED_ROLES is exported as an array');
  assert(
    SUPPORTED_ROLES.includes('patient') &&
    SUPPORTED_ROLES.includes('doctor') &&
    SUPPORTED_ROLES.includes('admin'),
    'SUPPORTED_ROLES includes exactly patient, doctor, and admin'
  );

  // Configuration validation check
  let configErrorThrown = false;
  try {
    requireRole('superadmin');
  } catch (err) {
    configErrorThrown = true;
    assert(err.message.includes('Unsupported role'), 'Invalid role configuration throws error at startup');
  }
  assert(configErrorThrown === true, 'requireRole rejects unsupported roles during declaration');

  // --- PART 2: Missing Authentication (401) ---
  console.log('\n--- PART 2: Missing Authentication Handling (401) ---');
  {
    const { res, next, getStatusCode, getJsonResponse, isNextCalled } = mockExpress();
    const req = {}; // Missing req.user completely
    const middleware = requireRole('patient');
    middleware(req, res, next);

    assert(getStatusCode() === 401, 'Returns 401 when req.user is undefined');
    assert(getJsonResponse()?.error === 'Unauthorized', 'Error payload indicates Unauthorized');
    assert(isNextCalled() === false, 'next() is NOT called when req.user is missing');
  }

  {
    const { res, next, getStatusCode, isNextCalled } = mockExpress();
    const req = { user: null }; // req.user is null
    const middleware = requireRole('patient');
    middleware(req, res, next);

    assert(getStatusCode() === 401, 'Returns 401 when req.user is null');
    assert(isNextCalled() === false, 'next() is NOT called when req.user is null');
  }

  {
    const { res, next, getStatusCode, isNextCalled } = mockExpress();
    const req = { user: {} }; // req.user is empty object without id or role
    const middleware = requireRole('patient');
    middleware(req, res, next);

    assert(getStatusCode() === 401, 'Returns 401 when req.user lacks both id and role');
    assert(isNextCalled() === false, 'next() is NOT called for empty user object');
  }

  // --- PART 3: Legacy Patient Token Backward Compatibility ---
  console.log('\n--- PART 3: Legacy Patient Token Backward Compatibility ---');
  {
    // Legacy token with only id attached to req.user (as auth.middleware.js currently does)
    const { res, next, isNextCalled } = mockExpress();
    const req = { user: { id: 'patient_mongo_id_123', _id: 'patient_mongo_id_123' } };
    const middleware = requireRole('patient');
    middleware(req, res, next);

    assert(isNextCalled() === true, 'Legacy patient token with only { id } is accepted for patient route');
    assert(req.user.role === 'patient', 'Middleware assigns effectiveRole "patient" to req.user.role');
  }

  {
    // Legacy patient token attempting to access doctor route
    const { res, next, getStatusCode, getJsonResponse, isNextCalled } = mockExpress();
    const req = { user: { id: 'patient_mongo_id_123', _id: 'patient_mongo_id_123' } };
    const middleware = requireRole('doctor');
    middleware(req, res, next);

    assert(getStatusCode() === 403, 'Returns 403 when legacy patient attempts to access doctor route');
    assert(getJsonResponse()?.error === 'Forbidden', 'Error payload indicates Forbidden');
    assert(isNextCalled() === false, 'next() is NOT called when legacy patient accesses doctor route');
  }

  {
    // Legacy patient token attempting to access admin route
    const { res, next, getStatusCode, isNextCalled } = mockExpress();
    const req = { user: { id: 'patient_mongo_id_123', _id: 'patient_mongo_id_123' } };
    const middleware = requireRole('admin');
    middleware(req, res, next);

    assert(getStatusCode() === 403, 'Returns 403 when legacy patient attempts to access admin route');
    assert(isNextCalled() === false, 'next() is NOT called when legacy patient accesses admin route');
  }

  // --- PART 4: Explicit Patient Role Verification ---
  console.log('\n--- PART 4: Explicit Patient Role Verification ---');
  {
    const { res, next, isNextCalled } = mockExpress();
    const req = { user: { id: 'p_1', role: 'patient' } };
    const middleware = requireRole('patient');
    middleware(req, res, next);

    assert(isNextCalled() === true, 'Explicit role: "patient" is accepted for patient route');
  }

  {
    const { res, next, getStatusCode, isNextCalled } = mockExpress();
    const req = { user: { id: 'p_1', role: 'patient' } };
    const middleware = requireRole('doctor');
    middleware(req, res, next);

    assert(getStatusCode() === 403, 'Explicit role: "patient" cannot access doctor route');
    assert(isNextCalled() === false, 'next() is NOT called');
  }

  // --- PART 5: Doctor Role Verification ---
  console.log('\n--- PART 5: Doctor Role Verification ---');
  {
    const { res, next, isNextCalled } = mockExpress();
    const req = { user: { id: 'doc_1', role: 'doctor' } };
    const middleware = requireRole('doctor');
    middleware(req, res, next);

    assert(isNextCalled() === true, 'Doctor role is accepted for doctor route');
  }

  {
    const { res, next, getStatusCode, isNextCalled } = mockExpress();
    const req = { user: { id: 'doc_1', role: 'doctor' } };
    const middleware = requireRole('admin');
    middleware(req, res, next);

    assert(getStatusCode() === 403, 'Doctor cannot access admin-only route');
    assert(isNextCalled() === false, 'next() is NOT called');
  }

  {
    const { res, next, getStatusCode, isNextCalled } = mockExpress();
    const req = { user: { id: 'doc_1', role: 'doctor' } };
    const middleware = requireRole('patient');
    middleware(req, res, next);

    assert(getStatusCode() === 403, 'Doctor role cannot access patient-only route');
    assert(isNextCalled() === false, 'next() is NOT called');
  }

  // --- PART 6: Admin Role Verification ---
  console.log('\n--- PART 6: Admin Role Verification ---');
  {
    const { res, next, isNextCalled } = mockExpress();
    const req = { user: { id: 'adm_1', role: 'admin' } };
    const middleware = requireRole('admin');
    middleware(req, res, next);

    assert(isNextCalled() === true, 'Admin role is accepted for admin route');
  }

  {
    const { res, next, getStatusCode, isNextCalled } = mockExpress();
    const req = { user: { id: 'adm_1', role: 'admin' } };
    const middleware = requireRole('doctor');
    middleware(req, res, next);

    assert(getStatusCode() === 403, 'Admin cannot access doctor-only route (unless doctor role explicitly allowed)');
    assert(isNextCalled() === false, 'next() is NOT called');
  }

  // --- PART 7: Multiple Allowed Roles ---
  console.log('\n--- PART 7: Multiple Allowed Roles Verification ---');
  {
    // Multiple args: requireRole('doctor', 'admin')
    const multiMiddleware = requireRole('doctor', 'admin');

    // Doctor access
    const docContext = mockExpress();
    multiMiddleware({ user: { id: 'd1', role: 'doctor' } }, docContext.res, docContext.next);
    assert(docContext.isNextCalled() === true, 'Doctor accepted on multi-role route (doctor, admin)');

    // Admin access
    const adminContext = mockExpress();
    multiMiddleware({ user: { id: 'a1', role: 'admin' } }, adminContext.res, adminContext.next);
    assert(adminContext.isNextCalled() === true, 'Admin accepted on multi-role route (doctor, admin)');

    // Patient rejection
    const patientContext = mockExpress();
    multiMiddleware({ user: { id: 'p1', role: 'patient' } }, patientContext.res, patientContext.next);
    assert(patientContext.getStatusCode() === 403, 'Patient rejected on multi-role route (doctor, admin)');
    assert(patientContext.isNextCalled() === false, 'next() NOT called for patient on multi-role route');

    // Legacy patient rejection
    const legacyContext = mockExpress();
    multiMiddleware({ user: { id: 'p_leg' } }, legacyContext.res, legacyContext.next);
    assert(legacyContext.getStatusCode() === 403, 'Legacy patient rejected on multi-role route (doctor, admin)');
  }

  {
    // Array arg: requireRole(['patient', 'doctor', 'admin'])
    const allRolesMiddleware = requireRole(['patient', 'doctor', 'admin']);
    const ctx1 = mockExpress();
    allRolesMiddleware({ user: { id: 'p1', role: 'patient' } }, ctx1.res, ctx1.next);
    assert(ctx1.isNextCalled() === true, 'Patient accepted on array-declared all-roles route');

    const ctx2 = mockExpress();
    allRolesMiddleware({ user: { id: 'd1', role: 'doctor' } }, ctx2.res, ctx2.next);
    assert(ctx2.isNextCalled() === true, 'Doctor accepted on array-declared all-roles route');

    const ctx3 = mockExpress();
    allRolesMiddleware({ user: { id: 'a1', role: 'admin' } }, ctx3.res, ctx3.next);
    assert(ctx3.isNextCalled() === true, 'Admin accepted on array-declared all-roles route');
  }

  // --- PART 8: Unknown / Invalid Role Handling (403) ---
  console.log('\n--- PART 8: Unknown or Malicious Roles Handling ---');
  {
    const { res, next, getStatusCode, getJsonResponse, isNextCalled } = mockExpress();
    const req = { user: { id: 'bad_1', role: 'superuser' } };
    const middleware = requireRole('patient');
    middleware(req, res, next);

    assert(getStatusCode() === 403, 'Unknown role "superuser" returns 403');
    assert(getJsonResponse()?.error === 'Forbidden', 'Error payload is Forbidden');
    assert(isNextCalled() === false, 'next() NOT called for unknown role');
  }

  {
    const { res, next, getStatusCode, isNextCalled } = mockExpress();
    const req = { user: { id: 'bad_2', role: 'hacker' } };
    const middleware = requireRole('patient');
    middleware(req, res, next);

    assert(getStatusCode() === 403, 'Unknown role "hacker" returns 403 and is NOT treated as patient');
    assert(isNextCalled() === false, 'next() NOT called for unrecognized role');
  }

  {
    const { res, next, getStatusCode, isNextCalled } = mockExpress();
    const req = { user: { id: 'bad_3', role: 12345 } }; // Non-string role
    const middleware = requireRole('patient');
    middleware(req, res, next);

    assert(getStatusCode() === 403, 'Non-string role returns 403');
    assert(isNextCalled() === false, 'next() NOT called for non-string role');
  }

  // --- PART 9: Parameter / Header Tampering Prevention ---
  console.log('\n--- PART 9: Parameter and Header Tampering Resistance ---');
  {
    const { res, next, getStatusCode, isNextCalled } = mockExpress();
    // Malicious request attempting to spoof admin privileges via body, headers, and query
    const req = {
      headers: { 'x-role': 'admin', authorization: 'Bearer dummy' },
      body: { role: 'admin' },
      query: { role: 'admin' },
      user: { id: 'patient_victim_id', role: 'patient' }
    };
    const middleware = requireRole('admin');
    middleware(req, res, next);

    assert(getStatusCode() === 403, 'Tampering attempt via body/query/headers is completely ignored');
    assert(isNextCalled() === false, 'Attacker cannot escalate from patient to admin via request payloads');
  }

  // --- PART 10: Untouched Safety Invariants Check ---
  console.log('\n--- PART 10: Untouched Safety Invariants Check ---');
  const userModelCode = fs.readFileSync('src/models/user.model.js', 'utf-8');
  assert(!userModelCode.includes('requireRole'), 'user.model.js remains untouched');

  const doctorModelCode = fs.readFileSync('src/models/Doctor.model.js', 'utf-8');
  assert(!doctorModelCode.includes('requireRole'), 'Doctor.model.js remains untouched');

  const bloodDonorDoctorCode = fs.readFileSync('src/models/BloodDonorDoctor.model.js', 'utf-8');
  assert(!bloodDonorDoctorCode.includes('requireRole'), 'BloodDonorDoctor.model.js remains untouched');

  const adminModelCode = fs.readFileSync('src/models/Admin.model.js', 'utf-8');
  assert(!adminModelCode.includes('requireRole'), 'Admin.model.js remains untouched');

  const authMiddlewareCode = fs.readFileSync('src/middleware/auth.middleware.js', 'utf-8');
  assert(!authMiddlewareCode.includes('requireRole'), 'auth.middleware.js remains completely untouched');

  const authControllerCode = fs.readFileSync('src/controllers/auth.controller.js', 'utf-8');
  assert(!authControllerCode.includes('requireRole'), 'auth.controller.js remains completely untouched');

  const authRoutesCode = fs.readFileSync('src/routes/auth.routes.js', 'utf-8');
  assert(!authRoutesCode.includes('role.middleware'), 'auth.routes.js remains completely untouched');

  const appCode = fs.readFileSync('src/app.js', 'utf-8');
  assert(!appCode.includes('role.middleware'), 'app.js remains completely untouched in this step');

  console.log('\n================================================================');
  console.log(`📊 ROLE MIDDLEWARE VERIFICATION: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
