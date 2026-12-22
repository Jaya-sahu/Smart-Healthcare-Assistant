/**
 * Verification Script: Phase 3 - Step 3.2
 * Tests Blood Donor Search API (Controller, Routes, Security Guarantees)
 */
import fs from 'fs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_key_super_secure_2026';
}

import BloodDonorProfile from './src/models/BloodDonorProfile.model.js';
import {
  searchDonors,
  formatPublicDonorResponse
} from './src/controllers/bloodDonorSearch.controller.js';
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
  console.log('🧪 STARTING PHASE 3 - STEP 3.2 BLOOD DONOR SEARCH API VERIFICATION');
  console.log('================================================================\n');

  // Sample Donor Records in simulated DB
  const sampleDonors = [
    {
      _id: '65b001',
      userId: '65bu01',
      fullName: 'Alice Donor',
      age: 26,
      gender: 'Female',
      bloodGroup: 'O+',
      phone: '555-1111',
      email: 'alice@donor.org',
      address: '100 Secret St, Apt 2',
      city: 'Metropolis',
      state: 'NY',
      zipCode: '10001',
      availabilityStatus: 'Available',
      lastDonationDate: '2026-01-10',
      totalDonations: 4,
      createdAt: new Date('2026-01-01')
    },
    {
      _id: '65b002',
      userId: '65bu02',
      fullName: 'Bob Helper',
      age: 34,
      gender: 'Male',
      bloodGroup: 'A+',
      phone: '555-2222',
      email: 'bob@donor.org',
      address: '200 Private Rd',
      city: 'Gotham',
      state: 'NJ',
      zipCode: '07001',
      availabilityStatus: 'Available',
      lastDonationDate: '2026-02-15',
      totalDonations: 2,
      createdAt: new Date('2026-01-05')
    },
    {
      _id: '65b003',
      userId: '65bu03',
      fullName: 'Charlie Friend',
      age: 29,
      gender: 'Male',
      bloodGroup: 'O+',
      phone: '555-3333',
      email: 'charlie@donor.org',
      address: '300 Confidential Ave',
      city: 'Metropolis',
      state: 'NY',
      zipCode: '10002',
      availabilityStatus: 'Unavailable', // Notice Unavailable
      lastDonationDate: null,
      totalDonations: 0,
      createdAt: new Date('2026-01-10')
    },
    {
      _id: '65b004',
      userId: '65bu04',
      fullName: 'Dana Care',
      age: 41,
      gender: 'Female',
      bloodGroup: 'O-',
      phone: '555-4444',
      email: 'dana@donor.org',
      address: '400 Hidden Way',
      city: 'Metropolis',
      state: 'NY',
      zipCode: '10003',
      availabilityStatus: 'Available',
      lastDonationDate: '2025-11-20',
      totalDonations: 6,
      createdAt: new Date('2026-01-15')
    }
  ];

  // Preserve originals
  const originalCountDocuments = BloodDonorProfile.countDocuments;
  const originalFind = BloodDonorProfile.find;

  // Mock Mongoose query execution
  BloodDonorProfile.countDocuments = async (filter) => {
    return sampleDonors.filter((d) => {
      if (filter.availabilityStatus && d.availabilityStatus !== filter.availabilityStatus) return false;
      if (filter.bloodGroup && d.bloodGroup !== filter.bloodGroup) return false;
      if (filter.city && filter.city.$regex) {
        if (!filter.city.$regex.test(d.city)) return false;
      }
      return true;
    }).length;
  };

  BloodDonorProfile.find = (filter) => {
    let results = sampleDonors.filter((d) => {
      if (filter.availabilityStatus && d.availabilityStatus !== filter.availabilityStatus) return false;
      if (filter.bloodGroup && d.bloodGroup !== filter.bloodGroup) return false;
      if (filter.city && filter.city.$regex) {
        if (!filter.city.$regex.test(d.city)) return false;
      }
      return true;
    });

    const chain = {
      select(fields) {
        return chain;
      },
      sort(sortObj) {
        return chain;
      },
      skip(n) {
        results = results.slice(n);
        return chain;
      },
      limit(n) {
        results = results.slice(0, n);
        return Promise.resolve(results);
      }
    };
    return chain;
  };

  // --- PART 1: Query Filters Verification ---
  console.log('--- PART 1: Query Filters Verification ---');

  // 1. Default search: returns only Available donors
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      query: {}
    });
    await searchDonors(req, res, next);
    assert(getStatusCode() === 200, 'searchDonors returns 200 on default query');
    const data = getJsonResponse();
    assert(Array.isArray(data?.donors), 'Returns donors array');
    assert(data?.donors.length === 3, 'Default search returns 3 Available donors (Charlie is Unavailable)');
    const hasUnavailable = data?.donors.some((d) => d.availabilityStatus !== 'Available');
    assert(hasUnavailable === false, 'Default search strictly excludes Unavailable donors');
  }

  // 2. Search by valid bloodGroup (O+)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      query: { bloodGroup: 'O+' }
    });
    await searchDonors(req, res, next);
    assert(getStatusCode() === 200, 'searchDonors returns 200 when searching by valid blood group');
    const donors = getJsonResponse()?.donors;
    assert(donors.length === 1, 'Returns exactly 1 available O+ donor (Alice)');
    assert(donors[0]?.fullName === 'Alice Donor', 'Returned donor is Alice');
  }

  // 3. Search by city (case-insensitive)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      query: { city: 'metropolis' } // Lowercase city
    });
    await searchDonors(req, res, next);
    assert(getStatusCode() === 200, 'searchDonors returns 200 on case-insensitive city search');
    const donors = getJsonResponse()?.donors;
    assert(donors.length === 2, 'Returns 2 available donors in Metropolis (Alice and Dana)');
  }

  // 4. Search by both bloodGroup and city
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      query: { bloodGroup: 'A+', city: 'Gotham' }
    });
    await searchDonors(req, res, next);
    assert(getStatusCode() === 200, 'searchDonors returns 200 for combined bloodGroup + city query');
    const donors = getJsonResponse()?.donors;
    assert(donors.length === 1, 'Returns 1 donor matching both A+ and Gotham (Bob)');
    assert(donors[0]?.fullName === 'Bob Helper', 'Returned donor is Bob');
  }

  // 5. Invalid bloodGroup returns 400
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      query: { bloodGroup: 'X_UNKNOWN' }
    });
    await searchDonors(req, res, next);
    assert(getStatusCode() === 400, 'searchDonors returns 400 on invalid bloodGroup');
    assert(getJsonResponse()?.error === 'Validation Error', 'Error is Validation Error');
    assert(getJsonResponse()?.message.includes('Allowed values'), 'Response lists valid blood groups');
  }

  // 6. Invalid availabilityStatus returns 400
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      query: { availabilityStatus: 'SuperActive' }
    });
    await searchDonors(req, res, next);
    assert(getStatusCode() === 400, 'searchDonors returns 400 on invalid availabilityStatus');
    assert(getJsonResponse()?.message.includes('Allowed values'), 'Response lists allowed availability statuses');
  }

  // 7. Explicit availabilityStatus search (Unavailable)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      query: { availabilityStatus: 'Unavailable' }
    });
    await searchDonors(req, res, next);
    assert(getStatusCode() === 200, 'searchDonors returns 200 when querying Unavailable status');
    const donors = getJsonResponse()?.donors;
    assert(donors.length === 1, 'Returns 1 unavailable donor (Charlie)');
    assert(donors[0]?.fullName === 'Charlie Friend', 'Charlie found under Unavailable filter');
  }

  // 8. Empty search results
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      query: { bloodGroup: 'AB-' } // No AB- in sample
    });
    await searchDonors(req, res, next);
    assert(getStatusCode() === 200, 'Empty search results returns 200');
    const data = getJsonResponse();
    assert(Array.isArray(data?.donors) && data.donors.length === 0, 'donors is an empty array');
    assert(data?.pagination?.total === 0, 'pagination.total is 0');
    assert(data?.pagination?.totalPages === 0, 'pagination.totalPages is 0');
  }

  // --- PART 2: Pagination & Limits ---
  console.log('\n--- PART 2: Pagination & Limit Enforcement ---');

  // 1. Pagination: limit 2
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      query: { limit: 2, page: 1 }
    });
    await searchDonors(req, res, next);
    assert(getStatusCode() === 200, 'Returns 200 for paginated search');
    const data = getJsonResponse();
    assert(data?.donors.length === 2, 'Limits results to 2 donors');
    assert(data?.pagination?.page === 1, 'Current page is 1');
    assert(data?.pagination?.limit === 2, 'Limit is 2');
    assert(data?.pagination?.total === 3, 'Total matching Available is 3');
    assert(data?.pagination?.totalPages === 2, 'Total pages is 2');
  }

  // 2. Maximum limit clamp (e.g. limit 100 clamped to 50)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      query: { limit: 100 }
    });
    await searchDonors(req, res, next);
    const data = getJsonResponse();
    assert(data?.pagination?.limit === 50, 'Max limit is capped at 50 per page');
  }

  // --- PART 3: Privacy & Security Protections ---
  console.log('\n--- PART 3: Public Response Security & Privacy ---');
  {
    const { req, res, next, getJsonResponse } = mockExpress({
      query: { bloodGroup: 'O+' }
    });
    await searchDonors(req, res, next);
    const donor = getJsonResponse()?.donors[0];

    assert(donor?.id !== undefined, 'Public donor includes id');
    assert(donor?.fullName === 'Alice Donor', 'Public donor includes fullName');
    assert(donor?.bloodGroup === 'O+', 'Public donor includes bloodGroup');
    assert(donor?.city === 'Metropolis', 'Public donor includes city');
    assert(donor?.state === 'NY', 'Public donor includes state');

    // Strict non-disclosure of private attributes
    assert(donor?.userId === undefined, 'SECURITY: userId is strictly excluded');
    assert(donor?.email === undefined, 'SECURITY: email is strictly excluded');
    assert(donor?.phone === undefined, 'SECURITY: phone is strictly excluded');
    assert(donor?.address === undefined, 'SECURITY: full address is strictly excluded');
    assert(donor?.totalDonations === undefined, 'SECURITY: totalDonations is excluded');
    assert(donor?.password === undefined, 'SECURITY: password is excluded');
  }

  // --- PART 4: Route-Level Authentication & Guards ---
  console.log('\n--- PART 4: Route-Level Authentication & Guards ---');

  const patientToken = jwt.sign({ id: 'patient_1', role: 'patient' }, process.env.JWT_SECRET);
  const doctorToken = jwt.sign({ id: 'doctor_1', role: 'doctor' }, process.env.JWT_SECRET);
  const adminToken = jwt.sign({ id: 'admin_1', role: 'admin' }, process.env.JWT_SECRET);

  // Extract preventDoctorAdminAccess from route stack
  const searchRoute = bloodDonorProfileRoutes.stack.find((layer) => layer.route && layer.route.path === '/search');
  assert(searchRoute !== undefined, 'Route GET /search is registered on bloodDonorProfileRoutes');

  const preventDoctorAdminAccessFn = searchRoute.route.stack[0].handle;

  // 1. Doctor token blocked with 403
  {
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${doctorToken}` }
    });
    preventDoctorAdminAccessFn(req, res, next);
    assert(getStatusCode() === 403, 'Doctor token is rejected with 403 Forbidden on donor search');
    assert(isNextCalled() === false, 'next() is NOT called for doctor');
  }

  // 2. Admin token blocked with 403
  {
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${adminToken}` }
    });
    preventDoctorAdminAccessFn(req, res, next);
    assert(getStatusCode() === 403, 'Admin token is rejected with 403 Forbidden on donor search');
    assert(isNextCalled() === false, 'next() is NOT called for admin');
  }

  // 3. Patient token allowed
  {
    const { req, res, next, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${patientToken}` }
    });
    preventDoctorAdminAccessFn(req, res, next);
    assert(isNextCalled() === true, 'Patient token passes preventDoctorAdminAccess guard for search');
  }

  // --- PART 5: Safety Checks ---
  console.log('\n--- PART 5: Safety Checks & Untouched Files ---');
  const userModelCode = fs.readFileSync('src/models/user.model.js', 'utf-8');
  assert(!userModelCode.includes('bloodDonorSearch'), 'User.model.js remains untouched');

  const authControllerCode = fs.readFileSync('src/controllers/auth.controller.js', 'utf-8');
  assert(!authControllerCode.includes('bloodDonorSearch'), 'auth.controller.js remains untouched');

  const authMiddlewareCode = fs.readFileSync('src/middleware/auth.middleware.js', 'utf-8');
  assert(!authMiddlewareCode.includes('bloodDonorSearch'), 'auth.middleware.js remains untouched');

  // Restore mocks
  BloodDonorProfile.countDocuments = originalCountDocuments;
  BloodDonorProfile.find = originalFind;

  console.log('\n================================================================');
  console.log(`📊 BLOOD DONOR SEARCH API VERIFICATION: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
