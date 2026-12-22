import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

import {
  createAppointment,
  doTimeSlotsOverlap,
  parseTimeSlotInterval,
  ACTIVE_APPOINTMENT_STATUSES
} from '../src/controllers/bloodDonorAppointment.controller.js';
import BloodDonorAppointment from '../src/models/BloodDonorAppointment.model.js';
import BloodDonorProfile from '../src/models/BloodDonorProfile.model.js';

describe('Phase D.18B — Prevent Duplicate Blood Donor Appointments Unit Tests', () => {
  const createMockReqRes = (options = {}) => {
    const req = {
      body: options.body || {},
      params: options.params || {},
      query: options.query || {},
      headers: options.headers || {},
      user: options.user !== undefined ? options.user : {
        id: new mongoose.Types.ObjectId().toString(),
        role: 'patient',
        email: 'donor@example.com'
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

  // =========================================================================
  // Part 1: Slot Parsing and Overlap Helper Tests
  // =========================================================================
  describe('Time Slot Overlap Detection Utility', () => {
    it('should correctly parse standard 12-hour AM/PM time slot intervals into minutes', () => {
      const interval = parseTimeSlotInterval('09:00 AM - 10:00 AM');
      assert.deepEqual(interval, { start: 540, end: 600 });

      const afternoonInterval = parseTimeSlotInterval('02:30 PM - 03:30 PM');
      assert.deepEqual(afternoonInterval, { start: 870, end: 930 });
    });

    it('should identify identical time slots as overlapping', () => {
      assert.equal(doTimeSlotsOverlap('09:00 AM - 10:00 AM', '09:00 AM - 10:00 AM'), true);
      assert.equal(doTimeSlotsOverlap('10:00 AM - 11:00 AM', '10:00 AM - 11:00 AM'), true);
    });

    it('should identify partially overlapping time slots as overlapping', () => {
      // Overlap: 09:30 is between 09:00 and 10:00
      assert.equal(doTimeSlotsOverlap('09:00 AM - 10:00 AM', '09:30 AM - 10:30 AM'), true);
      assert.equal(doTimeSlotsOverlap('09:30 AM - 10:30 AM', '09:00 AM - 10:00 AM'), true);
      // Subset: 09:15 to 09:45 inside 09:00 to 10:00
      assert.equal(doTimeSlotsOverlap('09:00 AM - 10:00 AM', '09:15 AM - 09:45 AM'), true);
    });

    it('should identify contiguous or completely disjoint time slots as non-overlapping', () => {
      // Contiguous boundaries: 10:00 is end of first and start of second
      assert.equal(doTimeSlotsOverlap('09:00 AM - 10:00 AM', '10:00 AM - 11:00 AM'), false);
      assert.equal(doTimeSlotsOverlap('10:00 AM - 11:00 AM', '09:00 AM - 10:00 AM'), false);
      // Completely disjoint
      assert.equal(doTimeSlotsOverlap('09:00 AM - 10:00 AM', '02:00 PM - 03:00 PM'), false);
    });
  });

  // =========================================================================
  // Part 2: Controller Duplicate Prevention Tests
  // =========================================================================
  describe('createAppointment Controller Duplicate Prevention', () => {
    let originalProfileFindOne;
    let originalAppointmentFind;
    let originalAppointmentCreate;

    const mockDonorUserId = new mongoose.Types.ObjectId();
    const mockDonorProfileId = new mongoose.Types.ObjectId();
    const mockOtherDonorProfileId = new mongoose.Types.ObjectId();

    const mockDonorProfile = {
      _id: mockDonorProfileId,
      userId: mockDonorUserId,
      fullName: 'Jaya Sahu',
      age: 20,
      bloodGroup: 'A+',
      city: 'Prayagraj',
      phone: '9026557234'
    };

    // Calculate future date for testing
    const futureDate = (() => {
      const d = new Date();
      d.setDate(d.getDate() + 5);
      return d.toISOString().split('T')[0];
    })();

    const differentFutureDate = (() => {
      const d = new Date();
      d.setDate(d.getDate() + 10);
      return d.toISOString().split('T')[0];
    })();

    beforeEach(() => {
      originalProfileFindOne = BloodDonorProfile.findOne;
      originalAppointmentFind = BloodDonorAppointment.find;
      originalAppointmentCreate = BloodDonorAppointment.create;

      BloodDonorProfile.findOne = async () => mockDonorProfile;
    });

    afterEach(() => {
      BloodDonorProfile.findOne = originalProfileFindOne;
      BloodDonorAppointment.find = originalAppointmentFind;
      BloodDonorAppointment.create = originalAppointmentCreate;
    });

    it('Case 1: Exact duplicate appointment - should reject with 409 Conflict when donor books same date and exact same slot', async () => {
      const existingApt = {
        _id: new mongoose.Types.ObjectId(),
        donorId: mockDonorProfileId,
        appointmentDate: futureDate,
        appointmentTime: '09:00 AM - 10:00 AM',
        status: 'Pending'
      };

      BloodDonorAppointment.find = async (query) => {
        assert.equal(query.donorId.toString(), mockDonorProfileId.toString());
        assert.equal(query.appointmentDate, futureDate);
        assert.deepEqual(query.status, { $in: ACTIVE_APPOINTMENT_STATUSES });
        return [existingApt];
      };

      const { req, res } = createMockReqRes({
        user: { id: mockDonorUserId.toString(), role: 'patient' },
        body: {
          appointmentDate: futureDate,
          appointmentTime: '09:00 AM - 10:00 AM',
          city: 'Prayagraj',
          contactNumber: '9026557234'
        }
      });

      await createAppointment(req, res, () => {});

      assert.equal(res.statusCode, 409);
      assert.equal(res.jsonData.error, 'Conflict');
      assert.ok(res.jsonData.message.includes('already have an active donation appointment'));
      assert.ok(res.jsonData.message.includes('Pending'));
      assert.equal(res.jsonData.conflictingAppointmentId, existingApt._id.toString());
    });

    it('Case 2: Overlapping time slot - should reject with 409 Conflict when time slot overlaps an existing active appointment', async () => {
      const existingApt = {
        _id: new mongoose.Types.ObjectId(),
        donorId: mockDonorProfileId,
        appointmentDate: futureDate,
        appointmentTime: '09:00 AM - 10:00 AM',
        status: 'Under Review'
      };

      BloodDonorAppointment.find = async () => [existingApt];

      const { req, res } = createMockReqRes({
        user: { id: mockDonorUserId.toString(), role: 'patient' },
        body: {
          appointmentDate: futureDate,
          appointmentTime: '09:30 AM - 10:30 AM', // overlaps with 09:00 - 10:00
          city: 'Prayagraj',
          contactNumber: '9026557234'
        }
      });

      await createAppointment(req, res, () => {});

      assert.equal(res.statusCode, 409);
      assert.equal(res.jsonData.error, 'Conflict');
      assert.ok(res.jsonData.message.includes('overlaps with your requested time slot'));
      assert.ok(res.jsonData.message.includes('Under Review'));
    });

    it('Case 3: Different time slot - should allow appointment when on the same date but non-overlapping time slot', async () => {
      const existingApt = {
        _id: new mongoose.Types.ObjectId(),
        donorId: mockDonorProfileId,
        appointmentDate: futureDate,
        appointmentTime: '09:00 AM - 10:00 AM',
        status: 'Approved'
      };

      BloodDonorAppointment.find = async () => [existingApt];

      let createdPayload = null;
      BloodDonorAppointment.create = async (doc) => {
        createdPayload = doc;
        return {
          _id: new mongoose.Types.ObjectId(),
          ...doc,
          createdAt: new Date(),
          updatedAt: new Date()
        };
      };

      const { req, res } = createMockReqRes({
        user: { id: mockDonorUserId.toString(), role: 'patient' },
        body: {
          appointmentDate: futureDate,
          appointmentTime: '02:00 PM - 03:00 PM', // Non-overlapping slot
          city: 'Prayagraj',
          contactNumber: '9026557234'
        }
      });

      await createAppointment(req, res, () => {});

      assert.equal(res.statusCode, 201);
      assert.ok(createdPayload);
      assert.equal(createdPayload.appointmentTime, '02:00 PM - 03:00 PM');
      assert.equal(createdPayload.status, 'Pending');
    });

    it('Case 4: Different date - should allow appointment on a different future date with same time slot', async () => {
      // Existing appointment on futureDate
      BloodDonorAppointment.find = async (query) => {
        // Query will be for differentFutureDate, so returns empty
        if (query.appointmentDate === differentFutureDate) {
          return [];
        }
        return [{
          _id: new mongoose.Types.ObjectId(),
          donorId: mockDonorProfileId,
          appointmentDate: futureDate,
          appointmentTime: '09:00 AM - 10:00 AM',
          status: 'Pending'
        }];
      };

      let createdPayload = null;
      BloodDonorAppointment.create = async (doc) => {
        createdPayload = doc;
        return {
          _id: new mongoose.Types.ObjectId(),
          ...doc,
          createdAt: new Date(),
          updatedAt: new Date()
        };
      };

      const { req, res } = createMockReqRes({
        user: { id: mockDonorUserId.toString(), role: 'patient' },
        body: {
          appointmentDate: differentFutureDate,
          appointmentTime: '09:00 AM - 10:00 AM',
          city: 'Prayagraj',
          contactNumber: '9026557234'
        }
      });

      await createAppointment(req, res, () => {});

      assert.equal(res.statusCode, 201);
      assert.ok(createdPayload);
      assert.equal(createdPayload.appointmentDate, differentFutureDate);
    });

    it('Case 5: Cancelled appointment - should NOT block new booking when prior appointment was Cancelled', async () => {
      // In DB, an appointment exists for same date and time but status is Cancelled
      // ACTIVE_APPOINTMENT_STATUSES does not include 'Cancelled', so MongoDB query returns empty
      BloodDonorAppointment.find = async (query) => {
        assert.ok(!query.status.$in.includes('Cancelled'));
        return []; // No active appointments found
      };

      let createdPayload = null;
      BloodDonorAppointment.create = async (doc) => {
        createdPayload = doc;
        return {
          _id: new mongoose.Types.ObjectId(),
          ...doc,
          createdAt: new Date(),
          updatedAt: new Date()
        };
      };

      const { req, res } = createMockReqRes({
        user: { id: mockDonorUserId.toString(), role: 'patient' },
        body: {
          appointmentDate: futureDate,
          appointmentTime: '09:00 AM - 10:00 AM',
          city: 'Prayagraj',
          contactNumber: '9026557234'
        }
      });

      await createAppointment(req, res, () => {});

      assert.equal(res.statusCode, 201);
      assert.ok(createdPayload);
      assert.equal(createdPayload.appointmentDate, futureDate);
      assert.equal(createdPayload.appointmentTime, '09:00 AM - 10:00 AM');
    });

    it('Case 6: Rejected appointment - should NOT block new booking when prior appointment was Rejected', async () => {
      // In DB, an appointment exists for same date and time but status is Rejected
      // ACTIVE_APPOINTMENT_STATUSES does not include 'Rejected', so MongoDB query returns empty
      BloodDonorAppointment.find = async (query) => {
        assert.ok(!query.status.$in.includes('Rejected'));
        return [];
      };

      let createdPayload = null;
      BloodDonorAppointment.create = async (doc) => {
        createdPayload = doc;
        return {
          _id: new mongoose.Types.ObjectId(),
          ...doc,
          createdAt: new Date(),
          updatedAt: new Date()
        };
      };

      const { req, res } = createMockReqRes({
        user: { id: mockDonorUserId.toString(), role: 'patient' },
        body: {
          appointmentDate: futureDate,
          appointmentTime: '09:00 AM - 10:00 AM',
          city: 'Prayagraj',
          contactNumber: '9026557234'
        }
      });

      await createAppointment(req, res, () => {});

      assert.equal(res.statusCode, 201);
      assert.ok(createdPayload);
      assert.equal(createdPayload.status, 'Pending');
    });

    it('Case 7: Different donor - should allow another donor to book the same date and time slot', async () => {
      // Appointment exists for donor 1, but donor 2 queries their own donorId
      BloodDonorAppointment.find = async (query) => {
        // Query is scoped to query.donorId
        if (query.donorId.toString() === mockOtherDonorProfileId.toString()) {
          return []; // Other donor has no appointments
        }
        return [{
          _id: new mongoose.Types.ObjectId(),
          donorId: mockDonorProfileId,
          appointmentDate: futureDate,
          appointmentTime: '09:00 AM - 10:00 AM',
          status: 'Pending'
        }];
      };

      // Mock donor profile returns different donor
      BloodDonorProfile.findOne = async () => ({
        _id: mockOtherDonorProfileId,
        userId: new mongoose.Types.ObjectId(),
        fullName: 'Reeta Sahu',
        age: 28,
        bloodGroup: 'O+',
        city: 'Prayagraj',
        phone: '9876543210'
      });

      let createdPayload = null;
      BloodDonorAppointment.create = async (doc) => {
        createdPayload = doc;
        return {
          _id: new mongoose.Types.ObjectId(),
          ...doc,
          createdAt: new Date(),
          updatedAt: new Date()
        };
      };

      const { req, res } = createMockReqRes({
        user: { id: 'other-user-id', role: 'patient' },
        body: {
          appointmentDate: futureDate,
          appointmentTime: '09:00 AM - 10:00 AM',
          city: 'Prayagraj',
          contactNumber: '9876543210'
        }
      });

      await createAppointment(req, res, () => {});

      assert.equal(res.statusCode, 201);
      assert.ok(createdPayload);
      assert.equal(createdPayload.donorId.toString(), mockOtherDonorProfileId.toString());
      assert.equal(createdPayload.donorName, 'Reeta Sahu');
    });
  });
});
