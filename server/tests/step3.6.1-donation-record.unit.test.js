import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

// Ensure test environment JWT secret
process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit_test_jwt_secret_step361';

import { createDonationRecord } from '../src/controllers/bloodDonationRecord.controller.js';
import BloodDonationRecord from '../src/models/BloodDonationRecord.model.js';
import BloodDonorAppointment from '../src/models/BloodDonorAppointment.model.js';
import BloodDonorProfile from '../src/models/BloodDonorProfile.model.js';
import BloodDonationCenter from '../src/models/BloodDonationCenter.model.js';
import BloodDonorEligibilityAssessment from '../src/models/BloodDonorEligibilityAssessment.model.js';
import { requireBloodDonorAuth } from '../src/middleware/bloodDonorAuth.middleware.js';
import BloodDonorDoctor from '../src/models/BloodDonorDoctor.model.js';
import Admin from '../src/models/Admin.model.js';
import jwt from 'jsonwebtoken';

describe('Step 3.6.1 – Blood Donation Record Creation API (Unit & Mock Tests)', () => {
  // Helper to construct mock Express req, res, next
  const createMockReqRes = (options = {}) => {
    const req = {
      body: options.body || {},
      params: options.params || {},
      query: options.query || {},
      headers: options.headers || {},
      user: options.user || {
        id: new mongoose.Types.ObjectId().toString(),
        role: 'doctor',
        account: {
          fullName: 'Dr. Sarah Connor',
          licenseNumber: 'LIC-DOC-7721'
        }
      }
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

    let nextCalledWith = null;
    const next = (err) => {
      nextCalledWith = err;
    };

    return { req, res, next, getNextError: () => nextCalledWith };
  };

  // 1. Unauthenticated Request
  it('should reject unauthenticated request when token is missing', async () => {
    const { req, res, next } = createMockReqRes({ headers: {} });
    await requireBloodDonorAuth(req, res, next);
    assert.equal(res.statusCode, 401);
    assert.equal(res.jsonData.error, 'Unauthorized');
  });

  // 2. Unverified Doctor
  it('should reject unverified doctor account with 403 Forbidden', async () => {
    const originalFindById = BloodDonorDoctor.findById;
    const doctorId = new mongoose.Types.ObjectId().toString();
    BloodDonorDoctor.findById = () => ({
      _id: doctorId,
      verificationStatus: 'Pending'
    });

    const secret = process.env.JWT_SECRET || 'test_secret_key';
    const token = jwt.sign({ id: doctorId, role: 'doctor' }, secret);
    const { req, res, next } = createMockReqRes({
      headers: { authorization: `Bearer ${token}` }
    });

    try {
      await requireBloodDonorAuth(req, res, next);
      assert.equal(res.statusCode, 403);
      assert.match(res.jsonData.message, /not verified/i);
    } finally {
      BloodDonorDoctor.findById = originalFindById;
    }
  });

  // 3. Inactive Admin
  it('should reject deactivated admin account with 403 Forbidden', async () => {
    const originalFindById = Admin.findById;
    const adminId = new mongoose.Types.ObjectId().toString();
    Admin.findById = () => ({
      _id: adminId,
      isActive: false
    });

    const secret = process.env.JWT_SECRET || 'test_secret_key';
    const token = jwt.sign({ id: adminId, role: 'admin' }, secret);
    const { req, res, next } = createMockReqRes({
      headers: { authorization: `Bearer ${token}` }
    });

    try {
      await requireBloodDonorAuth(req, res, next);
      assert.equal(res.statusCode, 403);
      assert.match(res.jsonData.message, /deactivated/i);
    } finally {
      Admin.findById = originalFindById;
    }
  });

  // 4. Invalid appointment ID
  it('should return 400 when appointment ID is missing', async () => {
    const { req, res, next } = createMockReqRes({ body: {} });
    await createDonationRecord(req, res, next);
    assert.equal(res.statusCode, 400);
    assert.equal(res.jsonData.error, 'Validation Error');
    assert.match(res.jsonData.message, /Appointment ID is required/i);
  });

  it('should return 400 when appointment ID is malformed', async () => {
    const { req, res, next } = createMockReqRes({ body: { appointmentId: 'not-a-valid-id' } });
    await createDonationRecord(req, res, next);
    assert.equal(res.statusCode, 400);
    assert.equal(res.jsonData.error, 'Validation Error');
    assert.match(res.jsonData.message, /Invalid appointment ID format/i);
  });

  // 5. Appointment not found
  it('should return 404 when appointment does not exist', async () => {
    const appointmentId = new mongoose.Types.ObjectId().toString();
    const origStartSession = mongoose.startSession;
    const origFindAppt = BloodDonorAppointment.findById;

    let aborted = false;
    mongoose.startSession = async () => ({
      startTransaction() {},
      async commitTransaction() {},
      async abortTransaction() { aborted = true; },
      endSession() {}
    });

    BloodDonorAppointment.findById = () => ({
      session() { return null; }
    });

    try {
      const { req, res, next } = createMockReqRes({ body: { appointmentId } });
      await createDonationRecord(req, res, next);
      assert.equal(res.statusCode, 404);
      assert.equal(res.jsonData.error, 'Not Found');
      assert.equal(aborted, true);
    } finally {
      mongoose.startSession = origStartSession;
      BloodDonorAppointment.findById = origFindAppt;
    }
  });

  // 6. Appointment not in Confirmed status
  it('should return 400 when appointment is in Pending or Under Review status', async () => {
    const appointmentId = new mongoose.Types.ObjectId().toString();
    const origStartSession = mongoose.startSession;
    const origFindAppt = BloodDonorAppointment.findById;

    let aborted = false;
    mongoose.startSession = async () => ({
      startTransaction() {},
      async commitTransaction() {},
      async abortTransaction() { aborted = true; },
      endSession() {}
    });

    BloodDonorAppointment.findById = () => ({
      session() {
        return {
          _id: appointmentId,
          status: 'Under Review'
        };
      }
    });

    try {
      const { req, res, next } = createMockReqRes({ body: { appointmentId } });
      await createDonationRecord(req, res, next);
      assert.equal(res.statusCode, 400);
      assert.equal(res.jsonData.error, 'Bad Request');
      assert.match(res.jsonData.message, /Only appointments in 'Confirmed' status can be processed/i);
      assert.equal(aborted, true);
    } finally {
      mongoose.startSession = origStartSession;
      BloodDonorAppointment.findById = origFindAppt;
    }
  });

  // 7. Duplicate record prevention
  it('should return 409 Conflict when a donation record already exists for the appointment', async () => {
    const appointmentId = new mongoose.Types.ObjectId();
    const origStartSession = mongoose.startSession;
    const origFindAppt = BloodDonorAppointment.findById;
    const origFindRecord = BloodDonationRecord.findOne;

    let aborted = false;
    mongoose.startSession = async () => ({
      startTransaction() {},
      async commitTransaction() {},
      async abortTransaction() { aborted = true; },
      endSession() {}
    });

    BloodDonorAppointment.findById = () => ({
      session() {
        return {
          _id: appointmentId,
          status: 'Confirmed'
        };
      }
    });

    BloodDonationRecord.findOne = () => ({
      session() {
        return {
          _id: new mongoose.Types.ObjectId(),
          appointmentId
        };
      }
    });

    try {
      const { req, res, next } = createMockReqRes({ body: { appointmentId: appointmentId.toString() } });
      await createDonationRecord(req, res, next);
      assert.equal(res.statusCode, 409);
      assert.equal(res.jsonData.error, 'Conflict');
      assert.match(res.jsonData.message, /already been created/i);
      assert.equal(aborted, true);
    } finally {
      mongoose.startSession = origStartSession;
      BloodDonorAppointment.findById = origFindAppt;
      BloodDonationRecord.findOne = origFindRecord;
    }
  });

  // 8. Unverified donation center
  it('should return 400 Bad Request when the associated center is unverified', async () => {
    const appointmentId = new mongoose.Types.ObjectId();
    const centerId = new mongoose.Types.ObjectId();
    const origStartSession = mongoose.startSession;
    const origFindAppt = BloodDonorAppointment.findById;
    const origFindRecord = BloodDonationRecord.findOne;
    const origFindCenter = BloodDonationCenter.findById;

    let aborted = false;
    mongoose.startSession = async () => ({
      startTransaction() {},
      async commitTransaction() {},
      async abortTransaction() { aborted = true; },
      endSession() {}
    });

    BloodDonorAppointment.findById = () => ({
      session() {
        return {
          _id: appointmentId,
          status: 'Confirmed',
          recommendedCenter: centerId
        };
      }
    });

    BloodDonationRecord.findOne = () => ({
      session() { return null; }
    });

    BloodDonationCenter.findById = () => ({
      session() {
        return {
          _id: centerId,
          verificationStatus: 'Pending'
        };
      }
    });

    try {
      const { req, res, next } = createMockReqRes({ body: { appointmentId: appointmentId.toString() } });
      await createDonationRecord(req, res, next);
      assert.equal(res.statusCode, 400);
      assert.equal(res.jsonData.error, 'Bad Request');
      assert.match(res.jsonData.message, /Associated donation center is not verified/i);
      assert.equal(aborted, true);
    } finally {
      mongoose.startSession = origStartSession;
      BloodDonorAppointment.findById = origFindAppt;
      BloodDonationRecord.findOne = origFindRecord;
      BloodDonationCenter.findById = origFindCenter;
    }
  });

  // 9. Concurrent duplicate creation attempts
  it('should return 409 Conflict when concurrent request modifies appointment status', async () => {
    const appointmentId = new mongoose.Types.ObjectId();
    const centerId = new mongoose.Types.ObjectId();
    const donorId = new mongoose.Types.ObjectId();
    const origStartSession = mongoose.startSession;
    const origFindAppt = BloodDonorAppointment.findById;
    const origFindRecord = BloodDonationRecord.findOne;
    const origFindCenter = BloodDonationCenter.findById;
    const origFindDonor = BloodDonorProfile.findById;
    const origFindAssessment = BloodDonorEligibilityAssessment.findOne;
    const origFindOneAndUpdate = BloodDonorAppointment.findOneAndUpdate;

    let aborted = false;
    mongoose.startSession = async () => ({
      startTransaction() {},
      async commitTransaction() {},
      async abortTransaction() { aborted = true; },
      endSession() {}
    });

    BloodDonorAppointment.findById = () => ({
      session() {
        return {
          _id: appointmentId,
          status: 'Confirmed',
          recommendedCenter: centerId,
          donorId
        };
      }
    });

    BloodDonationRecord.findOne = () => ({ session() { return null; } });
    BloodDonationCenter.findById = () => ({ session() { return { _id: centerId, verificationStatus: 'Verified', city: 'Metropolis' }; } });
    BloodDonorProfile.findById = () => ({ session() { return { _id: donorId, fullName: 'John Doe', bloodGroup: 'O+', totalDonations: 2 }; } });

    // Mock mandatory clinical eligibility assessment query
    BloodDonorEligibilityAssessment.findOne = () => ({
      sort() { return this; },
      session() { return this; },
      then(resolve, reject) {
        return Promise.resolve({
          _id: new mongoose.Types.ObjectId(),
          donorId,
          appointmentId,
          eligibilityStatus: 'Eligible',
          finalizedAt: new Date()
        }).then(resolve, reject);
      }
    });

    // Simulate concurrent modification where findOneAndUpdate returns null
    BloodDonorAppointment.findOneAndUpdate = () => null;

    try {
      const { req, res, next } = createMockReqRes({ body: { appointmentId: appointmentId.toString() } });
      await createDonationRecord(req, res, next);
      assert.equal(res.statusCode, 409);
      assert.equal(res.jsonData.error, 'Conflict');
      assert.match(res.jsonData.message, /concurrently modified/i);
      assert.equal(aborted, true);
    } finally {
      mongoose.startSession = origStartSession;
      BloodDonorAppointment.findById = origFindAppt;
      BloodDonationRecord.findOne = origFindRecord;
      BloodDonationCenter.findById = origFindCenter;
      BloodDonorProfile.findById = origFindDonor;
      BloodDonorEligibilityAssessment.findOne = origFindAssessment;
      BloodDonorAppointment.findOneAndUpdate = origFindOneAndUpdate;
    }
  });

  // 10. Transaction rollback when database operation fails
  it('should abort transaction and pass error to next when record creation throws an exception', async () => {
    const appointmentId = new mongoose.Types.ObjectId();
    const centerId = new mongoose.Types.ObjectId();
    const donorId = new mongoose.Types.ObjectId();
    const origStartSession = mongoose.startSession;
    const origFindAppt = BloodDonorAppointment.findById;
    const origFindRecord = BloodDonationRecord.findOne;
    const origFindCenter = BloodDonationCenter.findById;
    const origFindDonor = BloodDonorProfile.findById;
    const origFindAssessment = BloodDonorEligibilityAssessment.findOne;
    const origFindOneAndUpdate = BloodDonorAppointment.findOneAndUpdate;
    const origDonorUpdate = BloodDonorProfile.findByIdAndUpdate;
    const origCreateRecord = BloodDonationRecord.create;

    let aborted = false;
    let committed = false;
    mongoose.startSession = async () => ({
      startTransaction() {},
      async commitTransaction() { committed = true; },
      async abortTransaction() { aborted = true; },
      endSession() {}
    });

    BloodDonorAppointment.findById = () => ({
      session() {
        return {
          _id: appointmentId,
          status: 'Confirmed',
          recommendedCenter: centerId,
          donorId,
          donorName: 'Jane Smith',
          bloodGroup: 'A+',
          city: 'Metropolis'
        };
      }
    });

    BloodDonationRecord.findOne = () => ({ session() { return null; } });
    BloodDonationCenter.findById = () => ({ session() { return { _id: centerId, verificationStatus: 'Verified', city: 'Metropolis' }; } });
    BloodDonorProfile.findById = () => ({ session() { return { _id: donorId, fullName: 'Jane Smith', bloodGroup: 'A+', totalDonations: 1 }; } });

    // Mock mandatory clinical eligibility assessment query
    BloodDonorEligibilityAssessment.findOne = () => ({
      sort() { return this; },
      session() { return this; },
      then(resolve, reject) {
        return Promise.resolve({
          _id: new mongoose.Types.ObjectId(),
          donorId,
          appointmentId,
          eligibilityStatus: 'Eligible',
          finalizedAt: new Date()
        }).then(resolve, reject);
      }
    });

    BloodDonorAppointment.findOneAndUpdate = () => ({ _id: appointmentId, status: 'Completed' });
    BloodDonorProfile.findByIdAndUpdate = () => ({ _id: donorId, totalDonations: 2, lastDonationDate: '2026-11-20' });

    // Simulate failure during Record.create
    BloodDonationRecord.create = async () => {
      throw new Error('Database write error: Disk full or replica failure');
    };

    try {
      const { req, res, next, getNextError } = createMockReqRes({ body: { appointmentId: appointmentId.toString() } });
      await createDonationRecord(req, res, next);
      assert.equal(aborted, true);
      assert.equal(committed, false);
      const error = getNextError();
      assert.ok(error);
      assert.match(error.message, /Database write error/i);
    } finally {
      mongoose.startSession = origStartSession;
      BloodDonorAppointment.findById = origFindAppt;
      BloodDonationRecord.findOne = origFindRecord;
      BloodDonationCenter.findById = origFindCenter;
      BloodDonorProfile.findById = origFindDonor;
      BloodDonorEligibilityAssessment.findOne = origFindAssessment;
      BloodDonorAppointment.findOneAndUpdate = origFindOneAndUpdate;
      BloodDonorProfile.findByIdAndUpdate = origDonorUpdate;
      BloodDonationRecord.create = origCreateRecord;
    }
  });

  // 11. Successful Record Creation with atomic stats & status update
  it('should successfully commit transaction, create record, update appointment to Completed, and increment donor donations', async () => {
    const appointmentId = new mongoose.Types.ObjectId();
    const centerId = new mongoose.Types.ObjectId();
    const donorId = new mongoose.Types.ObjectId();
    const recordId = new mongoose.Types.ObjectId();
    const origStartSession = mongoose.startSession;
    const origFindAppt = BloodDonorAppointment.findById;
    const origFindRecord = BloodDonationRecord.findOne;
    const origFindCenter = BloodDonationCenter.findById;
    const origFindDonor = BloodDonorProfile.findById;
    const origFindAssessment = BloodDonorEligibilityAssessment.findOne;
    const origFindOneAndUpdate = BloodDonorAppointment.findOneAndUpdate;
    const origDonorUpdate = BloodDonorProfile.findByIdAndUpdate;
    const origCreateRecord = BloodDonationRecord.create;

    let committed = false;
    let aborted = false;
    mongoose.startSession = async () => ({
      startTransaction() {},
      async commitTransaction() { committed = true; },
      async abortTransaction() { aborted = true; },
      endSession() {}
    });

    BloodDonorAppointment.findById = () => ({
      session() {
        return {
          _id: appointmentId,
          status: 'Confirmed',
          recommendedCenter: centerId,
          donorId,
          donorName: 'Jane Smith',
          bloodGroup: 'A+',
          city: 'Metropolis'
        };
      }
    });

    BloodDonationRecord.findOne = () => ({ session() { return null; } });
    BloodDonationCenter.findById = () => ({ session() { return { _id: centerId, verificationStatus: 'Verified', city: 'Metropolis' }; } });
    BloodDonorProfile.findById = () => ({ session() { return { _id: donorId, fullName: 'Jane Smith', bloodGroup: 'A+', totalDonations: 1 }; } });

    // Mock mandatory clinical eligibility assessment query
    BloodDonorEligibilityAssessment.findOne = () => ({
      sort() { return this; },
      session() { return this; },
      then(resolve, reject) {
        return Promise.resolve({
          _id: new mongoose.Types.ObjectId(),
          donorId,
          appointmentId,
          eligibilityStatus: 'Eligible',
          finalizedAt: new Date()
        }).then(resolve, reject);
      }
    });

    let appointmentUpdated = false;
    BloodDonorAppointment.findOneAndUpdate = (query, update) => {
      if (query._id.toString() === appointmentId.toString() && update.$set.status === 'Completed') {
        appointmentUpdated = true;
      }
      return { _id: appointmentId, status: 'Completed' };
    };

    let donorStatsUpdated = false;
    BloodDonorProfile.findByIdAndUpdate = (id, update) => {
      if (id.toString() === donorId.toString() && update.$inc.totalDonations === 1) {
        donorStatsUpdated = true;
      }
      return { _id: donorId, totalDonations: 2, lastDonationDate: '2026-11-20' };
    };

    let createdRecordParams = null;
    BloodDonationRecord.create = async (docs) => {
      createdRecordParams = docs[0];
      return [
        {
          _id: recordId,
          appointmentId,
          donorId,
          donorName: docs[0].donorName,
          bloodGroup: docs[0].bloodGroup,
          donationDate: docs[0].donationDate,
          unitsDonated: docs[0].unitsDonated,
          centerId,
          city: docs[0].city,
          status: 'Completed',
          recordedBy: docs[0].recordedBy,
          notes: docs[0].notes,
          createdAt: new Date().toISOString()
        }
      ];
    };

    try {
      const { req, res, next } = createMockReqRes({
        body: {
          appointmentId: appointmentId.toString(),
          unitsDonated: '1 Unit (450 mL)',
          donationDate: '2026-11-20',
          notes: 'Successful blood collection'
        },
        user: {
          id: new mongoose.Types.ObjectId().toString(),
          role: 'doctor',
          account: {
            fullName: 'Dr. Evelyn Reed',
            licenseNumber: 'LIC-MED-2024-8891'
          }
        }
      });

      await createDonationRecord(req, res, next);

      assert.equal(res.statusCode, 201);
      assert.equal(committed, true);
      assert.equal(aborted, false);
      assert.equal(appointmentUpdated, true);
      assert.equal(donorStatsUpdated, true);
      assert.equal(res.jsonData.record.status, 'Completed');
      assert.equal(res.jsonData.appointment.status, 'Completed');
      assert.equal(res.jsonData.donorStats.totalDonations, 2);
      assert.equal(res.jsonData.donorStats.lastDonationDate, '2026-11-20');
      assert.match(res.jsonData.record.recordedBy, /Dr\. Evelyn Reed/);
      assert.equal(createdRecordParams.notes, 'Successful blood collection');
    } finally {
      mongoose.startSession = origStartSession;
      BloodDonorAppointment.findById = origFindAppt;
      BloodDonationRecord.findOne = origFindRecord;
      BloodDonationCenter.findById = origFindCenter;
      BloodDonorProfile.findById = origFindDonor;
      BloodDonorEligibilityAssessment.findOne = origFindAssessment;
      BloodDonorAppointment.findOneAndUpdate = origFindOneAndUpdate;
      BloodDonorProfile.findByIdAndUpdate = origDonorUpdate;
      BloodDonationRecord.create = origCreateRecord;
    }
  });
});
