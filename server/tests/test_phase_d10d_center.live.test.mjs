import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

// Import actual application models
import BloodDonationCenter from '../src/models/BloodDonationCenter.model.js';
import BloodDonorProfile from '../src/models/BloodDonorProfile.model.js';
import BloodDonorAppointment from '../src/models/BloodDonorAppointment.model.js';
import BloodDonorEligibilityAssessment from '../src/models/BloodDonorEligibilityAssessment.model.js';
import BloodDonationRecord from '../src/models/BloodDonationRecord.model.js';

// Import actual application controllers
import {
  createDonationCenter,
  getAllDonationCenters,
  verifyDonationCenter,
  rejectDonationCenter
} from '../src/controllers/bloodDonationCenter.controller.js';
import {
  recommendDonationCenter,
  confirmAppointment
} from '../src/controllers/bloodDonorManagement.controller.js';
import { createDonationRecord } from '../src/controllers/bloodDonationRecord.controller.js';

// Import role authorization middleware
import { requireRole } from '../src/middleware/role.middleware.js';

// MANDATORY ISOLATED TEST DATABASE ONLY
const TEST_DB_URI = 'mongodb://127.0.0.1:27017/test_smart_hospital_center_d10d?replicaSet=rs0';

describe('Phase D.10D — Regional Blood Donation Center Live Integration Tests', () => {
  // Mock Actor Identities
  const mockAdminUser = {
    id: new mongoose.Types.ObjectId().toString(),
    role: 'admin',
    account: {
      name: 'Dr. Alexander Vance',
      department: 'Clinical Governance'
    }
  };

  const mockDoctorUser = {
    id: new mongoose.Types.ObjectId().toString(),
    role: 'doctor',
    account: {
      fullName: 'Dr. Evelyn Reed',
      licenseNumber: 'LIC-MED-2024-8891'
    }
  };

  const mockPatientUser = {
    id: new mongoose.Types.ObjectId().toString(),
    role: 'patient',
    account: {
      fullName: 'John Patient'
    }
  };

  // Helper to simulate Express request/response/next pipeline
  const createMockReqRes = ({ body = {}, query = {}, params = {}, user = mockAdminUser } = {}) => {
    const req = {
      body,
      query,
      params,
      user
    };
    const res = {
      statusCode: 200,
      jsonData: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.jsonData = data;
        return this;
      }
    };
    let nextErr = null;
    let nextCalled = false;
    const next = (err) => {
      nextCalled = true;
      nextErr = err;
      if (err) console.error('[Live Test Pipeline Error]:', err);
    };
    return {
      req,
      res,
      next,
      getNextError: () => nextErr,
      wasNextCalled: () => nextCalled
    };
  };

  // Shared test fixture variables
  let verifiedCenterId;
  let verifiedCenterCode;
  let pendingCenterId;
  let rejectedCenterId;
  let donorDoc;
  let appointmentDoc;

  before(async () => {
    // 1. Connect exclusively to the dedicated test database
    await mongoose.connect(TEST_DB_URI);

    // 2. MANDATORY SAFETY ASSERTIONS
    assert.equal(
      mongoose.connection.name,
      'test_smart_hospital_center_d10d',
      'Safety: connected to the wrong database'
    );

    assert.notEqual(
      mongoose.connection.name,
      'smart_hospital',
      'Safety: main application database must never be used'
    );

    // 3. Ensure collections and indexes exist prior to starting transactions
    await BloodDonationCenter.init();
    await BloodDonationCenter.createCollection();
    await BloodDonorProfile.init();
    await BloodDonorProfile.createCollection();
    await BloodDonorAppointment.init();
    await BloodDonorAppointment.createCollection();
    await BloodDonorEligibilityAssessment.init();
    await BloodDonorEligibilityAssessment.createCollection();
    await BloodDonationRecord.init();
    await BloodDonationRecord.createCollection();
  });

  after(async () => {
    // GUARDED CLEANUP: drop ONLY if connection is strictly the test database
    try {
      if (mongoose.connection.readyState === 1) {
        if (mongoose.connection.name === 'test_smart_hospital_center_d10d') {
          await mongoose.connection.dropDatabase();
          await mongoose.disconnect();
        } else {
          throw new Error('Safety: refusing to drop an unexpected database');
        }
      }
    } catch (err) {
      console.error('[Cleanup Guard Error]:', err);
      throw err;
    }
  });

  // =========================================================================
  // SECTION A: Center Lifecycle
  // =========================================================================
  describe('A. Center Lifecycle (Creation, Initial Status, and Verification)', () => {
    it('A1: Admin creates a donation center; initial status must be strictly Pending', async () => {
      verifiedCenterCode = `CEN-VER-${Date.now()}`.slice(0, 20);
      const { req, res, next } = createMockReqRes({
        user: mockAdminUser,
        body: {
          centerName: 'Metro Regional Transfusion Bay',
          centerCode: verifiedCenterCode,
          address: '400 Medical Plaza Blvd',
          city: 'Metro City',
          state: 'State Central',
          zipCode: '10001',
          contactNumber: '+1 555-880-2100',
          email: 'transfusion.metro@bloodbank.org',
          operatingHours: '08:00 AM - 05:00 PM (Mon-Sat)'
        }
      });

      await createDonationCenter(req, res, next);

      assert.equal(res.statusCode, 201);
      assert.ok(res.jsonData.center);
      assert.equal(res.jsonData.center.centerName, 'Metro Regional Transfusion Bay');
      assert.equal(res.jsonData.center.verificationStatus, 'Pending');
      assert.equal(res.jsonData.center.isVerified, false);
      assert.ok(res.jsonData.center.id);
      assert.ok(mongoose.Types.ObjectId.isValid(res.jsonData.center.id));

      verifiedCenterId = res.jsonData.center.id;

      // Verify in MongoDB directly
      const centerInDb = await BloodDonationCenter.findById(verifiedCenterId);
      assert.ok(centerInDb);
      assert.equal(centerInDb.verificationStatus, 'Pending');
      assert.equal(centerInDb.verifiedBy, '');
      assert.equal(centerInDb.verifiedAt, null);
    });

    it('A2: Verified-only center query must NOT return newly created Pending center', async () => {
      const { req, res, next } = createMockReqRes({
        user: mockDoctorUser,
        query: { verificationStatus: 'Verified' }
      });

      await getAllDonationCenters(req, res, next);

      assert.equal(res.statusCode, 200);
      assert.ok(Array.isArray(res.jsonData.centers));
      const found = res.jsonData.centers.find((c) => c.id === verifiedCenterId);
      assert.equal(found, undefined, 'Pending center must not be returned in Verified query');
    });

    it('A3: Admin verifies the center; status becomes Verified with audit metadata', async () => {
      const { req, res, next } = createMockReqRes({
        user: mockAdminUser,
        params: { id: verifiedCenterId }
      });

      await verifyDonationCenter(req, res, next);

      assert.equal(res.statusCode, 200);
      assert.equal(res.jsonData.center.verificationStatus, 'Verified');
      assert.equal(res.jsonData.center.isVerified, true);
      assert.match(res.jsonData.center.verifiedBy, /Dr\. Alexander Vance/);
      assert.ok(res.jsonData.center.verifiedAt);

      // Verify in MongoDB directly
      const updatedInDb = await BloodDonationCenter.findById(verifiedCenterId);
      assert.equal(updatedInDb.verificationStatus, 'Verified');
      assert.ok(updatedInDb.verifiedAt instanceof Date);
    });

    it('A4: Doctor retrieves verified centers; verified center is now returned', async () => {
      const { req, res, next } = createMockReqRes({
        user: mockDoctorUser,
        query: { verificationStatus: 'Verified' }
      });

      await getAllDonationCenters(req, res, next);

      assert.equal(res.statusCode, 200);
      assert.ok(res.jsonData.centers.length >= 1);
      const found = res.jsonData.centers.find((c) => c.id === verifiedCenterId);
      assert.ok(found, 'Verified center must be returned in Verified-only query');
      assert.equal(found.centerName, 'Metro Regional Transfusion Bay');
      assert.equal(found.isVerified, true);
    });

    it('A5: Doctor role is blocked from Admin-only center management actions', async () => {
      const adminOnlyGuard = requireRole('admin');

      // Attempt by Doctor
      const { req: docReq, res: docRes, next: docNext } = createMockReqRes({
        user: mockDoctorUser
      });
      adminOnlyGuard(docReq, docRes, docNext);
      assert.equal(docRes.statusCode, 403, 'Doctor must be rejected by adminOnly guard with 403');
      assert.equal(docRes.jsonData.error, 'Forbidden');
      assert.match(docRes.jsonData.message, /Access denied/i);

      // Attempt by Admin
      const { req: admReq, res: admRes, next: admNext, wasNextCalled } = createMockReqRes({
        user: mockAdminUser
      });
      adminOnlyGuard(admReq, admRes, admNext);
      assert.equal(wasNextCalled(), true, 'Admin must be permitted to continue');
    });
  });

  // =========================================================================
  // SECTION B: Recommendation Workflow & Center Validation
  // =========================================================================
  describe('B. Recommendation Workflow (Appointment Setup and Center Association)', () => {
    before(async () => {
      // 1. Create a Pending center fixture
      const pendingCenter = await BloodDonationCenter.create({
        centerName: 'Pending Rural Center',
        centerCode: `CEN-PND-${Date.now()}`.slice(0, 20),
        address: '12 Country Road',
        city: 'Greenwood',
        contactNumber: '+1 555-432-0001',
        verificationStatus: 'Pending'
      });
      pendingCenterId = pendingCenter._id.toString();

      // 2. Create and reject a center fixture
      const rejectedCenter = await BloodDonationCenter.create({
        centerName: 'Rejected Facility',
        centerCode: `CEN-REJ-${Date.now()}`.slice(0, 20),
        address: '99 Abandoned Way',
        city: 'Greenwood',
        contactNumber: '+1 555-432-0002',
        verificationStatus: 'Pending'
      });
      rejectedCenterId = rejectedCenter._id.toString();

      const { req: rejReq, res: rejRes, next: rejNext } = createMockReqRes({
        user: mockAdminUser,
        params: { id: rejectedCenterId },
        body: { rejectionReason: 'Failed clinical hygiene inspection' }
      });
      await rejectDonationCenter(rejReq, rejRes, rejNext);
      assert.equal(rejRes.statusCode, 200);

      // 3. Create synthetic Donor Profile
      donorDoc = await BloodDonorProfile.create({
        userId: new mongoose.Types.ObjectId(),
        fullName: 'Marcus Brody',
        age: 34,
        gender: 'Male',
        bloodGroup: 'B+',
        phone: '+1 555-778-9900',
        email: `marcus.donor.${Date.now()}@example.com`,
        address: '500 University Way',
        city: 'Metro City',
        totalDonations: 0,
        lastDonationDate: null,
        availabilityStatus: 'Available'
      });

      // 4. Create synthetic Appointment in 'Approved' status
      appointmentDoc = await BloodDonorAppointment.create({
        donorId: donorDoc._id,
        donorName: donorDoc.fullName,
        donorAge: donorDoc.age,
        bloodGroup: donorDoc.bloodGroup,
        appointmentDate: '2026-12-01',
        appointmentTime: '09:30 AM',
        city: donorDoc.city,
        contactNumber: donorDoc.phone,
        status: 'Approved'
      });
    });

    it('B1: Reject center recommendation when center is in Pending status', async () => {
      const { req, res, next } = createMockReqRes({
        user: mockDoctorUser,
        params: { id: appointmentDoc._id.toString() },
        body: {
          centerId: pendingCenterId,
          appointmentDate: '2026-12-01',
          appointmentTime: '09:30 AM',
          doctorNotes: 'Assign to pending facility'
        }
      });

      await recommendDonationCenter(req, res, next);

      assert.equal(res.statusCode, 400);
      assert.match(res.jsonData.message, /Only Verified donation centers can be recommended/i);
    });

    it('B2: Reject center recommendation when center is in Rejected status', async () => {
      const { req, res, next } = createMockReqRes({
        user: mockDoctorUser,
        params: { id: appointmentDoc._id.toString() },
        body: {
          centerId: rejectedCenterId,
          appointmentDate: '2026-12-01',
          appointmentTime: '09:30 AM',
          doctorNotes: 'Assign to rejected facility'
        }
      });

      await recommendDonationCenter(req, res, next);

      assert.equal(res.statusCode, 400);
      assert.match(res.jsonData.message, /Only Verified donation centers can be recommended/i);
    });

    it('B3: Reject center recommendation when centerId format is malformed or invalid', async () => {
      const { req, res, next } = createMockReqRes({
        user: mockDoctorUser,
        params: { id: appointmentDoc._id.toString() },
        body: {
          centerId: 'invalid-center-id-format',
          appointmentDate: '2026-12-01',
          appointmentTime: '09:30 AM'
        }
      });

      await recommendDonationCenter(req, res, next);

      assert.equal(res.statusCode, 400);
      assert.match(res.jsonData.message, /valid donation center ID is required/i);
    });

    it('B4: Doctor successfully recommends verified center; appointment references real ObjectId', async () => {
      const { req, res, next } = createMockReqRes({
        user: mockDoctorUser,
        params: { id: appointmentDoc._id.toString() },
        body: {
          centerId: verifiedCenterId,
          appointmentDate: '2026-12-05',
          appointmentTime: '11:00 AM',
          doctorNotes: 'Assigned to Metro Regional Transfusion Bay following clinical review.'
        }
      });

      await recommendDonationCenter(req, res, next);

      assert.equal(res.statusCode, 200);
      assert.ok(res.jsonData.appointment);
      assert.equal(res.jsonData.appointment.status, 'Center Recommended');
      assert.equal(res.jsonData.appointment.recommendedCenter.id, verifiedCenterId);

      // Verify directly in MongoDB
      const updatedAppt = await BloodDonorAppointment.findById(appointmentDoc._id);
      assert.equal(updatedAppt.status, 'Center Recommended');
      assert.equal(updatedAppt.recommendedCenter.toString(), verifiedCenterId);
      assert.equal(updatedAppt.doctorRecommendation.centerName, 'Metro Regional Transfusion Bay');
    });

    it('B5: Confirm appointment; verifies center readiness and moves status to Confirmed', async () => {
      const { req, res, next } = createMockReqRes({
        user: mockDoctorUser,
        params: { id: appointmentDoc._id.toString() }
      });

      await confirmAppointment(req, res, next);

      assert.equal(res.statusCode, 200);
      assert.equal(res.jsonData.appointment.status, 'Confirmed');

      const confirmedInDb = await BloodDonorAppointment.findById(appointmentDoc._id);
      assert.equal(confirmedInDb.status, 'Confirmed');
    });
  });

  // =========================================================================
  // SECTION C: Donation Completion & Transaction Integrity
  // =========================================================================
  describe('C. Donation Completion (ACID Transaction, Duplicate Prevention, and Rollback)', () => {
    before(async () => {
      // Create mandatory finalized Eligible clinical assessment fixture
      await BloodDonorEligibilityAssessment.create({
        donorId: donorDoc._id,
        appointmentId: appointmentDoc._id,
        doctorId: new mongoose.Types.ObjectId(mockDoctorUser.id),
        doctorName: mockDoctorUser.account.fullName,
        doctorLicenseNumber: mockDoctorUser.account.licenseNumber,
        eligibilityStatus: 'Eligible',
        decisionRationale: 'Clinical assessment cleared for whole blood donation.',
        assessmentDate: new Date(),
        finalizedAt: new Date()
      });
    });

    it('C1: Complete donation creates immutable record linked to appointment and verified center', async () => {
      const { req, res, next } = createMockReqRes({
        user: mockDoctorUser,
        body: {
          appointmentId: appointmentDoc._id.toString(),
          unitsDonated: '1 Unit (450 mL)',
          donationDate: '2026-12-05',
          notes: 'Standard successful phlebotomy procedure.'
        }
      });

      await createDonationRecord(req, res, next);

      assert.equal(res.statusCode, 201);
      assert.ok(res.jsonData.record);
      assert.equal(res.jsonData.record.status, 'Completed');
      assert.equal(res.jsonData.record.appointmentId, appointmentDoc._id.toString());
      assert.equal(res.jsonData.record.centerId, verifiedCenterId);
      assert.equal(res.jsonData.record.city, 'Metro City');
      assert.equal(res.jsonData.donorStats.totalDonations, 1);
      assert.equal(res.jsonData.donorStats.lastDonationDate, '2026-12-05');

      // Verify in MongoDB directly
      const savedRecord = await BloodDonationRecord.findOne({ appointmentId: appointmentDoc._id });
      assert.ok(savedRecord);
      assert.equal(savedRecord.centerId.toString(), verifiedCenterId);
      assert.equal(savedRecord.city, 'Metro City');

      const completedAppt = await BloodDonorAppointment.findById(appointmentDoc._id);
      assert.equal(completedAppt.status, 'Completed');

      const updatedDonor = await BloodDonorProfile.findById(donorDoc._id);
      assert.equal(updatedDonor.totalDonations, 1);
    });

    it('C2: Duplicate donation creation for the same appointment is rejected with 409 Conflict', async () => {
      const { req, res, next } = createMockReqRes({
        user: mockDoctorUser,
        body: {
          appointmentId: appointmentDoc._id.toString(),
          unitsDonated: '1 Unit (450 mL)',
          donationDate: '2026-12-05'
        }
      });

      await createDonationRecord(req, res, next);

      // Controller rejects with 400 Bad Request (status is already Completed) or 409 Conflict
      assert.ok(res.statusCode === 400 || res.statusCode === 409);
      assert.match(res.jsonData.message, /Completed|already|Confirmed/i);
    });

    it('C3: Simulated failure during transaction rolls back cleanly with zero partial records', async () => {
      // 1. Create a second appointment in Confirmed status with verified center
      const testAppt2 = await BloodDonorAppointment.create({
        donorId: donorDoc._id,
        donorName: donorDoc.fullName,
        donorAge: donorDoc.age,
        bloodGroup: donorDoc.bloodGroup,
        appointmentDate: '2026-12-10',
        appointmentTime: '02:00 PM',
        city: donorDoc.city,
        contactNumber: donorDoc.phone,
        status: 'Confirmed',
        recommendedCenter: new mongoose.Types.ObjectId(verifiedCenterId)
      });

      // 2. Create eligibility fixture for testAppt2
      await BloodDonorEligibilityAssessment.create({
        donorId: donorDoc._id,
        appointmentId: testAppt2._id,
        doctorId: new mongoose.Types.ObjectId(mockDoctorUser.id),
        doctorName: mockDoctorUser.account.fullName,
        doctorLicenseNumber: mockDoctorUser.account.licenseNumber,
        eligibilityStatus: 'Eligible',
        decisionRationale: 'Cleared for rollback test appointment.',
        assessmentDate: new Date(),
        finalizedAt: new Date()
      });

      // 3. Patch BloodDonationRecord.create to trigger transactional write error
      const originalCreate = BloodDonationRecord.create;
      BloodDonationRecord.create = async () => {
        throw new Error('Simulated database write failure during donation record insertion');
      };

      try {
        const { req, res, next, getNextError } = createMockReqRes({
          user: mockDoctorUser,
          body: {
            appointmentId: testAppt2._id.toString(),
            unitsDonated: '1 Unit (450 mL)',
            donationDate: '2026-12-10'
          }
        });

        await createDonationRecord(req, res, next);

        const error = getNextError();
        assert.ok(error, 'Transaction failure must trigger next(error)');
        assert.match(error.message, /Simulated database write failure/);

        // Verify transaction atomicity in database:
        // A. Appointment status remains Confirmed (not updated to Completed)
        const apptAfter = await BloodDonorAppointment.findById(testAppt2._id);
        assert.equal(apptAfter.status, 'Confirmed');

        // B. Donor total donations count is NOT incremented (remains 1 from C1)
        const donorAfter = await BloodDonorProfile.findById(donorDoc._id);
        assert.equal(donorAfter.totalDonations, 1);

        // C. No donation record exists for testAppt2
        const recordAfter = await BloodDonationRecord.findOne({ appointmentId: testAppt2._id });
        assert.equal(recordAfter, null);
      } finally {
        BloodDonationRecord.create = originalCreate;
      }
    });
  });

  // =========================================================================
  // SECTION D: Authorization & Staff Access Guard Verification
  // =========================================================================
  describe('D. Authorization & Staff Access Guards', () => {
    it('D1: Patient role is rejected by staff authorization guard with 403 Forbidden', () => {
      const staffGuard = requireRole('doctor', 'admin');
      const { req, res, next } = createMockReqRes({
        user: mockPatientUser
      });

      staffGuard(req, res, next);

      assert.equal(res.statusCode, 403);
      assert.equal(res.jsonData.error, 'Forbidden');
      assert.match(res.jsonData.message, /Access denied/i);
    });

    it('D2: Unauthenticated request (no user) is rejected with 401 Unauthorized', () => {
      const staffGuard = requireRole('doctor', 'admin');
      const { req, res, next } = createMockReqRes({
        user: null
      });

      staffGuard(req, res, next);

      assert.equal(res.statusCode, 401);
      assert.match(res.jsonData.message, /Authentication required/i);
    });
  });
});
