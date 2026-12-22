/**
 * Verification Script: Phase 3 - Step 3.5 Blood Donation Center Backend APIs
 * Tests Admin Center Management APIs, Role Controls, State Transitions & Security Guards
 */
import fs from 'fs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_key_super_secure_2026';
}

import BloodDonationCenter from './src/models/BloodDonationCenter.model.js';
import Admin from './src/models/Admin.model.js';
import BloodDonorDoctor from './src/models/BloodDonorDoctor.model.js';
import {
  createDonationCenter,
  getAllDonationCenters,
  getDonationCenterById,
  updateDonationCenter,
  verifyDonationCenter,
  rejectDonationCenter,
  formatCenterResponse
} from './src/controllers/bloodDonationCenter.controller.js';
import bloodDonorManagementRoutes from './src/routes/bloodDonorManagement.routes.js';
import { requireBloodDonorAuth } from './src/middleware/bloodDonorAuth.middleware.js';
import { requireRole } from './src/middleware/role.middleware.js';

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
  console.log('🧪 STARTING PHASE 3 - STEP 3.5 BLOOD DONATION CENTER VERIFICATION');
  console.log('================================================================\n');

  // Simulated identities
  const adminId = new mongoose.Types.ObjectId();
  const doctorId = new mongoose.Types.ObjectId();
  const patientId = new mongoose.Types.ObjectId();

  const adminAccount = {
    _id: adminId,
    id: adminId.toString(),
    name: 'Super Admin',
    email: 'admin@hospital.org',
    role: 'admin',
    isActive: true
  };

  const doctorAccount = {
    _id: doctorId,
    id: doctorId.toString(),
    fullName: 'Dr. John Doe',
    email: 'doctor@hospital.org',
    role: 'doctor',
    verificationStatus: 'Verified'
  };

  const adminContext = {
    id: adminId.toString(),
    role: 'admin',
    account: adminAccount
  };

  const doctorContext = {
    id: doctorId.toString(),
    role: 'doctor',
    account: doctorAccount
  };

  // In-memory center store for mocking static Mongoose methods
  const mockCenters = new Map();

  // Save original static methods
  const originalFind = BloodDonationCenter.find;
  const originalFindById = BloodDonationCenter.findById;
  const originalFindOne = BloodDonationCenter.findOne;
  const originalFindOneAndUpdate = BloodDonationCenter.findOneAndUpdate;
  const originalCountDocuments = BloodDonationCenter.countDocuments;
  const originalAdminFindById = Admin.findById;
  const originalDoctorFindById = BloodDonorDoctor.findById;

  // Mock static methods
  BloodDonationCenter.countDocuments = async (filter = {}) => {
    let count = 0;
    for (const c of mockCenters.values()) {
      if (filter.verificationStatus && c.verificationStatus !== filter.verificationStatus) continue;
      if (filter.city && filter.city.$regex && !filter.city.$regex.test(c.city)) continue;
      if (filter.$or) {
        const matches = filter.$or.some(
          (cond) =>
            (cond.centerName && cond.centerName.test(c.centerName)) ||
            (cond.centerCode && cond.centerCode.test(c.centerCode))
        );
        if (!matches) continue;
      }
      count++;
    }
    return count;
  };

  BloodDonationCenter.find = (filter = {}) => {
    let results = [];
    for (const c of mockCenters.values()) {
      if (filter.verificationStatus && c.verificationStatus !== filter.verificationStatus) continue;
      if (filter.city && filter.city.$regex && !filter.city.$regex.test(c.city)) continue;
      if (filter.$or) {
        const matches = filter.$or.some(
          (cond) =>
            (cond.centerName && cond.centerName.test(c.centerName)) ||
            (cond.centerCode && cond.centerCode.test(c.centerCode))
        );
        if (!matches) continue;
      }
      results.push(c);
    }
    results.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const chain = {
      sort() { return chain; },
      skip(n) { results = results.slice(n); return chain; },
      limit(n) { results = results.slice(0, n); return Promise.resolve(results); }
    };
    return chain;
  };

  BloodDonationCenter.findById = async (id) => mockCenters.get(id?.toString()) || null;

  BloodDonationCenter.findOne = async (filter) => {
    for (const c of mockCenters.values()) {
      if (filter._id && filter._id.$ne && c._id.toString() === filter._id.$ne.toString()) continue;
      if (filter.centerCode && c.centerCode.toUpperCase() === filter.centerCode.toUpperCase()) return c;
      if (filter.centerName && filter.centerName.$regex && filter.centerName.$regex.test(c.centerName)) return c;
    }
    return null;
  };

  BloodDonationCenter.findOneAndUpdate = async (filter, update, options) => {
    const id = filter._id?.toString();
    const doc = mockCenters.get(id);
    if (!doc) return null;

    if (filter.verificationStatus && doc.verificationStatus !== filter.verificationStatus) {
      return null;
    }

    if (update.$set) {
      Object.assign(doc, update.$set);
    }
    return doc;
  };

  Admin.findById = async (id) => (id?.toString() === adminId.toString() ? adminAccount : null);
  BloodDonorDoctor.findById = async (id) => (id?.toString() === doctorId.toString() ? doctorAccount : null);

  // --- PART 1: Role Authorization & Access Control ---
  console.log('--- PART 1: Role Authorization & Access Control ---');

  const adminToken = jwt.sign({ id: adminId.toString(), role: 'admin' }, process.env.JWT_SECRET);
  const doctorToken = jwt.sign({ id: doctorId.toString(), role: 'doctor' }, process.env.JWT_SECRET);
  const patientToken = jwt.sign({ id: patientId.toString(), role: 'patient' }, process.env.JWT_SECRET);

  // 1a. Patient rejected with 403 by requireBloodDonorAuth
  {
    const { req, res, next, getStatusCode, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${patientToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(getStatusCode() === 403, 'Patient token is rejected by requireBloodDonorAuth with 403');
    assert(isNextCalled() === false, 'next() is NOT called for patient');
  }

  // 1b. Doctor accepted by requireBloodDonorAuth but rejected by requireRole('admin') with 403
  {
    const { req, res, next, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${doctorToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(isNextCalled() === true, 'Doctor token passes requireBloodDonorAuth');
    assert(req.user?.role === 'doctor', 'req.user role is doctor');

    const adminGuard = requireRole('admin');
    const { req: gReq, res: gRes, next: gNext, getStatusCode: gStatus, isNextCalled: gCalled } = mockExpress({
      user: req.user
    });
    adminGuard(gReq, gRes, gNext);
    assert(gStatus() === 403, 'Doctor is rejected by requireRole(\'admin\') with 403 Forbidden');
    assert(gCalled() === false, 'next() is NOT called for doctor accessing admin route');
  }

  // 1c. Admin accepted by both requireBloodDonorAuth and requireRole('admin')
  {
    const { req, res, next, isNextCalled } = mockExpress({
      headers: { authorization: `Bearer ${adminToken}` }
    });
    await requireBloodDonorAuth(req, res, next);
    assert(isNextCalled() === true, 'Admin token passes requireBloodDonorAuth');
    assert(req.user?.role === 'admin', 'req.user role is admin');

    const adminGuard = requireRole('admin');
    const { req: gReq, res: gRes, next: gNext, isNextCalled: gCalled } = mockExpress({
      user: req.user
    });
    adminGuard(gReq, gRes, gNext);
    assert(gCalled() === true, 'Admin passes requireRole(\'admin\') successfully');
  }

  // --- PART 2: Center Creation Validation & Enforced Pending Status ---
  console.log('\n--- PART 2: Center Creation Validation & Enforced Pending Status ---');

  // 2a. Rejects missing required fields
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      body: {}
    });
    await createDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'createDonationCenter returns 400 on empty body');
    assert(getJsonResponse()?.message.includes('Center name is required'), 'Identifies missing center name');
  }

  // 2b. Rejects short center name
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: adminContext,
      body: { centerName: 'AB', centerCode: 'AB-01', address: '123 St', city: 'Metropolis', contactNumber: '555-1234' }
    });
    await createDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'createDonationCenter returns 400 when center name is under 3 chars');
  }

  // 2c. Rejects missing center code
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      body: { centerName: 'Valid Center', address: '123 St', city: 'Metropolis', contactNumber: '555-1234' }
    });
    await createDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'createDonationCenter returns 400 when center code is missing');
    assert(getJsonResponse()?.message.includes('Center code is required'), 'Identifies missing center code');
  }

  // 2d. Rejects invalid email format
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      body: {
        centerName: 'Metropolis Blood Center',
        centerCode: 'MBC-01',
        address: '100 Main St',
        city: 'Metropolis',
        contactNumber: '555-1234',
        email: 'invalid-email-format'
      }
    });
    await createDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'createDonationCenter returns 400 for invalid email');
    assert(getJsonResponse()?.message.includes('valid email address'), 'Requires valid email address');
  }

  // 2e. Successfully creates center and strictly enforces 'Pending' status (ignores body tampering)
  let center1Id = null;
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      body: {
        centerName: 'Metropolis Blood Bank',
        centerCode: 'mbc-01', // Lowercase test
        address: '100 Main Street',
        city: 'Metropolis',
        state: 'NY',
        zipCode: '10001',
        contactNumber: '555-0100',
        email: 'contact@metropolisblood.org',
        operatingHours: '08:00 AM - 06:00 PM (Mon-Sat)',
        // Malicious body tampering attempt
        verificationStatus: 'Verified',
        verifiedBy: 'Self Verified Admin',
        verifiedAt: new Date(),
        rejectionReason: 'None'
      }
    });

    // Mock save method
    const originalSave = BloodDonationCenter.prototype.save;
    BloodDonationCenter.prototype.save = async function () {
      mockCenters.set(this._id.toString(), this);
      return this;
    };

    await createDonationCenter(req, res, next);
    assert(getStatusCode() === 201, 'createDonationCenter returns 201 on valid submission');
    const created = getJsonResponse()?.center;
    center1Id = created?.id;
    assert(created?.centerCode === 'MBC-01', 'Center code is normalized to uppercase MBC-01');
    assert(created?.verificationStatus === 'Pending', 'SECURITY: verificationStatus is strictly enforced as Pending');
    assert(created?.isVerified === false, 'isVerified is false');
    assert(created?.verifiedBy === '', 'SECURITY: verifiedBy tampering was ignored and set to empty');
    assert(created?.verifiedAt === null, 'SECURITY: verifiedAt tampering was ignored and set to null');
    assert(created?.rejectionReason === '', 'rejectionReason is empty');

    // Restore save
    BloodDonationCenter.prototype.save = originalSave;
  }

  // 2f. Duplicate center code prevention
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      body: {
        centerName: 'Another Center Name',
        centerCode: 'MBC-01', // Duplicate code!
        address: '200 Elm St',
        city: 'Gotham',
        contactNumber: '555-0200'
      }
    });
    await createDonationCenter(req, res, next);
    assert(getStatusCode() === 409, 'createDonationCenter returns 409 Conflict for duplicate center code');
    assert(getJsonResponse()?.message.includes('MBC-01'), 'Error cites existing center code');
  }

  // 2g. Duplicate center name prevention
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      body: {
        centerName: 'metropolis blood bank', // Case-insensitive duplicate name!
        centerCode: 'MBC-02',
        address: '300 Pine St',
        city: 'Star City',
        contactNumber: '555-0300'
      }
    });
    await createDonationCenter(req, res, next);
    assert(getStatusCode() === 409, 'createDonationCenter returns 409 Conflict for duplicate center name');
    assert(getJsonResponse()?.message.includes('Metropolis Blood Bank'), 'Error cites existing center name');
  }

  // Create a second verified center for listing & filtering tests
  const center2Id = new mongoose.Types.ObjectId();
  const center2 = new BloodDonationCenter({
    _id: center2Id,
    centerName: 'Gotham Regional Blood Hub',
    centerCode: 'GRBH-01',
    address: '500 Arkham Way',
    city: 'Gotham',
    state: 'NJ',
    zipCode: '07001',
    contactNumber: '555-0500',
    email: 'info@gothamblood.org',
    operatingHours: '09:00 AM - 05:00 PM (Mon-Fri)',
    verificationStatus: 'Verified',
    verifiedBy: 'Hospital Admin',
    verifiedAt: new Date(),
    rejectionReason: ''
  });
  mockCenters.set(center2Id.toString(), center2);

  // --- PART 3: Listing, Pagination & Filters ---
  console.log('\n--- PART 3: Listing, Pagination & Filters ---');

  // 3a. Default list returns all centers with pagination metadata
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      query: {}
    });
    await getAllDonationCenters(req, res, next);
    assert(getStatusCode() === 200, 'getAllDonationCenters returns 200');
    assert(getJsonResponse()?.count === 2, 'Returns all 2 mock centers');
    assert(getJsonResponse()?.pagination?.total === 2, 'Total pagination matches 2');
    assert(getJsonResponse()?.pagination?.page === 1, 'Default page is 1');
    assert(getJsonResponse()?.pagination?.limit === 10, 'Default limit is 10');
  }

  // 3b. Filter by valid verificationStatus
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      query: { verificationStatus: 'Pending' }
    });
    await getAllDonationCenters(req, res, next);
    assert(getStatusCode() === 200, 'Filter by verificationStatus returns 200');
    assert(getJsonResponse()?.count === 1, 'Filters strictly to 1 Pending center');
    assert(getJsonResponse()?.centers[0]?.centerCode === 'MBC-01', 'Found Pending center MBC-01');
  }

  // 3c. Filter by invalid verificationStatus returns 400
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      query: { verificationStatus: 'Active' } // Invalid enum!
    });
    await getAllDonationCenters(req, res, next);
    assert(getStatusCode() === 400, 'Filter by invalid verificationStatus returns 400');
    assert(getJsonResponse()?.message.includes('Allowed values: Pending, Verified, Rejected'), 'Lists valid enum values');
  }

  // 3d. Filter by city (case-insensitive)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      query: { city: 'gotham' }
    });
    await getAllDonationCenters(req, res, next);
    assert(getStatusCode() === 200, 'Filter by city returns 200');
    assert(getJsonResponse()?.count === 1, 'Filters to 1 Gotham center');
    assert(getJsonResponse()?.centers[0]?.city === 'Gotham', 'Matched Gotham center');
  }

  // 3e. Pagination clamp (max limit 50)
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      query: { limit: '100' }
    });
    await getAllDonationCenters(req, res, next);
    assert(getStatusCode() === 200, 'High limit query returns 200');
    assert(getJsonResponse()?.pagination?.limit === 50, 'Limit is securely clamped to 50 max');
  }

  // --- PART 4: Single Center Details ---
  console.log('\n--- PART 4: Single Center Details ---');

  // 4a. Rejects invalid ObjectId format
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: 'invalid-id' }
    });
    await getDonationCenterById(req, res, next);
    assert(getStatusCode() === 400, 'getDonationCenterById returns 400 on malformed ID');
    assert(getJsonResponse()?.message.includes('Invalid donation center ID format'), 'Identifies invalid ID format');
  }

  // 4b. Returns 404 for non-existent center
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: adminContext,
      params: { id: new mongoose.Types.ObjectId().toString() }
    });
    await getDonationCenterById(req, res, next);
    assert(getStatusCode() === 404, 'getDonationCenterById returns 404 for non-existent center');
  }

  // 4c. Returns details for valid center
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: center1Id }
    });
    await getDonationCenterById(req, res, next);
    assert(getStatusCode() === 200, 'getDonationCenterById returns 200 for existing center');
    assert(getJsonResponse()?.center?.id === center1Id, 'Returned correct center ID');
    assert(getJsonResponse()?.center?.centerName === 'Metropolis Blood Bank', 'Returned center name');
  }

  // --- PART 5: Center Update Whitelist & Mass-Assignment Protection ---
  console.log('\n--- PART 5: Center Update Whitelist & Mass-Assignment Protection ---');

  // 5a. Updates whitelisted editable fields
  {
    const docToUpdate = mockCenters.get(center1Id);
    docToUpdate.save = async function () { return this; };

    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: center1Id },
      body: {
        address: '150 New Central Blvd',
        contactNumber: '555-9999',
        operatingHours: '07:30 AM - 07:00 PM',
        // Attempt mass-assignment of protected audit fields
        _id: new mongoose.Types.ObjectId().toString(),
        verificationStatus: 'Verified',
        verifiedBy: 'Hacked Verifier',
        verifiedAt: new Date(2020, 1, 1),
        rejectionReason: 'Malicious reason'
      }
    });
    await updateDonationCenter(req, res, next);
    assert(getStatusCode() === 200, 'updateDonationCenter returns 200 on valid update');
    const updated = getJsonResponse()?.center;
    assert(updated?.address === '150 New Central Blvd', 'Address was updated');
    assert(updated?.contactNumber === '555-9999', 'Contact number was updated');
    assert(updated?.operatingHours === '07:30 AM - 07:00 PM', 'Operating hours updated');
    assert(updated?.id === center1Id, 'SECURITY: _id was NOT modified');
    assert(updated?.verificationStatus === 'Pending', 'SECURITY: verificationStatus was NOT modified via PUT');
    assert(updated?.verifiedBy === '', 'SECURITY: verifiedBy was NOT modified via PUT');
  }

  // 5b. Prevents updating name to duplicate existing center
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: center1Id },
      body: {
        centerName: 'Gotham Regional Blood Hub' // Already exists on center2!
      }
    });
    await updateDonationCenter(req, res, next);
    assert(getStatusCode() === 409, 'updateDonationCenter returns 409 when changing name to existing center');
    assert(getJsonResponse()?.message.includes('already exists'), 'Error cites duplicate name');
  }

  // --- PART 6: Center Verification & State Transition Controls ---
  console.log('\n--- PART 6: Center Verification & State Transition Controls ---');

  // 6a. Verifying already Verified center fails with 400
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: center2Id.toString() } // center2 is Verified!
    });
    await verifyDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'verifyDonationCenter returns 400 for already verified center');
    assert(getJsonResponse()?.message.includes('already verified'), 'Error states already verified');
  }

  // 6b. Successfully verify Pending center
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: center1Id } // center1 is Pending!
    });
    await verifyDonationCenter(req, res, next);
    assert(getStatusCode() === 200, 'verifyDonationCenter returns 200 on verifying Pending center');
    const verified = getJsonResponse()?.center;
    assert(verified?.verificationStatus === 'Verified', 'verificationStatus transitioned to Verified');
    assert(verified?.isVerified === true, 'isVerified virtual is now true');
    assert(verified?.verifiedBy === 'Super Admin (Admin)', 'verifiedBy recorded from authenticated Admin');
    assert(verified?.verifiedAt !== null, 'verifiedAt timestamp recorded');
  }

  // 6c. Verifying newly verified center again fails with 400
  {
    const { req, res, next, getStatusCode } = mockExpress({
      user: adminContext,
      params: { id: center1Id }
    });
    await verifyDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'verifyDonationCenter returns 400 on second verification attempt');
  }

  // --- PART 7: Center Rejection & Validation ---
  console.log('\n--- PART 7: Center Rejection & Validation ---');

  // Create a third center in Pending status for rejection testing
  const center3Id = new mongoose.Types.ObjectId();
  const center3 = new BloodDonationCenter({
    _id: center3Id,
    centerName: 'Suburban Blood Collection Hub',
    centerCode: 'SBCH-01',
    address: '44 Hill Road',
    city: 'Smallville',
    contactNumber: '555-4444',
    verificationStatus: 'Pending'
  });
  mockCenters.set(center3Id.toString(), center3);

  // 7a. Rejection fails without reason
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: center3Id.toString() },
      body: {}
    });
    await rejectDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'rejectDonationCenter returns 400 when rejectionReason is missing');
    assert(getJsonResponse()?.message.includes('rejection reason is required'), 'Requires rejection reason');
  }

  // 7b. Rejection fails on verified center
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: center1Id }, // center1 is now Verified!
      body: { rejectionReason: 'Cannot reject certified center' }
    });
    await rejectDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'rejectDonationCenter returns 400 when attempting to reject Verified center');
    assert(getJsonResponse()?.message.includes('Cannot reject an already verified donation center'), 'Protects verified center');
  }

  // 7c. Successful rejection of Pending center
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: center3Id.toString() },
      body: { rejectionReason: 'Failed clinical hygiene inspection standards.' }
    });
    await rejectDonationCenter(req, res, next);
    assert(getStatusCode() === 200, 'rejectDonationCenter returns 200 on valid rejection');
    const rejected = getJsonResponse()?.center;
    assert(rejected?.verificationStatus === 'Rejected', 'verificationStatus transitioned to Rejected');
    assert(rejected?.isVerified === false, 'isVerified is false');
    assert(rejected?.rejectionReason === 'Failed clinical hygiene inspection standards.', 'Rejection reason saved');
    assert(rejected?.verifiedBy === 'Super Admin (Admin)', 'Admin verifier recorded');
  }

  // 7d. Repeated rejection fails with 400
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: center3Id.toString() },
      body: { rejectionReason: 'Repeated attempt' }
    });
    await rejectDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'rejectDonationCenter returns 400 on already rejected center');
    assert(getJsonResponse()?.message.includes('already been rejected'), 'Error states already rejected');
  }

  // 7e. Verifying a Rejected center fails with 400
  {
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: center3Id.toString() }
    });
    await verifyDonationCenter(req, res, next);
    assert(getStatusCode() === 400, 'verifyDonationCenter returns 400 on Rejected center');
    assert(getJsonResponse()?.message.includes('Cannot verify a rejected donation center'), 'Rejects transition from Rejected to Verified');
  }

  // --- PART 8: Atomic Concurrency Protection (409 Conflict) ---
  console.log('\n--- PART 8: Atomic Concurrency Protection (409 Conflict) ---');

  // 8a. Atomic collision during verify returns 409
  {
    const originalFindOneAndUpdateMock = BloodDonationCenter.findOneAndUpdate;
    BloodDonationCenter.findOneAndUpdate = async () => null; // Simulate concurrent modification

    const centerConcurrentId = new mongoose.Types.ObjectId();
    const centerConcurrent = new BloodDonationCenter({
      _id: centerConcurrentId,
      centerName: 'Concurrent Test Center',
      centerCode: 'CTC-01',
      address: '77 Race Way',
      city: 'Speed City',
      contactNumber: '555-7777',
      verificationStatus: 'Pending'
    });
    mockCenters.set(centerConcurrentId.toString(), centerConcurrent);

    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: centerConcurrentId.toString() }
    });
    await verifyDonationCenter(req, res, next);
    assert(getStatusCode() === 409, 'Atomic update collision on verify returns 409 Conflict');
    assert(getJsonResponse()?.error === 'Conflict', 'Error payload is Conflict');
    assert(getJsonResponse()?.message.includes('modified by another concurrent request'), 'Message explains concurrent conflict');

    // Restore
    BloodDonationCenter.findOneAndUpdate = originalFindOneAndUpdateMock;
  }

  // 8b. Atomic collision during reject returns 409
  {
    const originalFindOneAndUpdateMock = BloodDonationCenter.findOneAndUpdate;
    BloodDonationCenter.findOneAndUpdate = async () => null; // Simulate concurrent modification

    const centerConcurrentId2 = new mongoose.Types.ObjectId();
    const centerConcurrent2 = new BloodDonationCenter({
      _id: centerConcurrentId2,
      centerName: 'Concurrent Reject Center',
      centerCode: 'CRC-01',
      address: '88 Race Way',
      city: 'Speed City',
      contactNumber: '555-8888',
      verificationStatus: 'Pending'
    });
    mockCenters.set(centerConcurrentId2.toString(), centerConcurrent2);

    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: adminContext,
      params: { id: centerConcurrentId2.toString() },
      body: { rejectionReason: 'Test race condition' }
    });
    await rejectDonationCenter(req, res, next);
    assert(getStatusCode() === 409, 'Atomic update collision on reject returns 409 Conflict');
    assert(getJsonResponse()?.error === 'Conflict', 'Error payload is Conflict');

    // Restore
    BloodDonationCenter.findOneAndUpdate = originalFindOneAndUpdateMock;
  }

  // --- PART 9: Route Mounting in app.js & Safety Checks ---
  console.log('\n--- PART 9: Route Mounting in app.js & Safety Checks ---');

  const routesFile = fs.readFileSync('src/routes/bloodDonorManagement.routes.js', 'utf-8');
  assert(routesFile.includes("router.post('/centers'"), 'POST /centers route is registered');
  assert(routesFile.includes("router.get('/centers'"), 'GET /centers route is registered');
  assert(routesFile.includes("router.get('/centers/:id'"), 'GET /centers/:id route is registered');
  assert(routesFile.includes("router.put('/centers/:id'"), 'PUT /centers/:id route is registered');
  assert(routesFile.includes("router.patch('/centers/:id/verify'"), 'PATCH /centers/:id/verify route is registered');
  assert(routesFile.includes("router.patch('/centers/:id/reject'"), 'PATCH /centers/:id/reject route is registered');

  const appFile = fs.readFileSync('src/app.js', 'utf-8');
  assert(appFile.includes("app.use('/api/blood-donor/manage', bloodDonorManagementRoutes)"), 'bloodDonorManagementRoutes remains mounted in app.js at /api/blood-donor/manage');

  const userModel = fs.readFileSync('src/models/user.model.js', 'utf-8');
  assert(!userModel.includes('bloodDonationCenter'), 'User.model.js remains untouched');

  const centerModel = fs.readFileSync('src/models/BloodDonationCenter.model.js', 'utf-8');
  assert(!centerModel.includes('bloodDonationCenterController'), 'BloodDonationCenter.model.js schema remains untouched');

  // Restore mocks
  BloodDonationCenter.find = originalFind;
  BloodDonationCenter.findById = originalFindById;
  BloodDonationCenter.findOne = originalFindOne;
  BloodDonationCenter.findOneAndUpdate = originalFindOneAndUpdate;
  BloodDonationCenter.countDocuments = originalCountDocuments;
  Admin.findById = originalAdminFindById;
  BloodDonorDoctor.findById = originalDoctorFindById;

  console.log('\n================================================================');
  console.log(`📊 BLOOD DONATION CENTER VERIFICATION: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
