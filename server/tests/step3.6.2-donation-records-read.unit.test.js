import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit_test_jwt_secret_step362';

import {
  getAllDonationRecords,
  getDonationRecordById
} from '../src/controllers/bloodDonationRecord.controller.js';
import BloodDonationRecord from '../src/models/BloodDonationRecord.model.js';
import BloodDonorDoctor from '../src/models/BloodDonorDoctor.model.js';
import Admin from '../src/models/Admin.model.js';
import { requireBloodDonorAuth } from '../src/middleware/bloodDonorAuth.middleware.js';
import jwt from 'jsonwebtoken';

describe('Step 3.6.2 – Blood Donation Records List & Details (Unit & Mock Tests)', () => {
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
          fullName: 'Dr. Evelyn Reed',
          licenseNumber: 'LIC-MED-2024-8891'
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
  it('should reject unauthenticated list request when Bearer token is missing', async () => {
    const { req, res, next } = createMockReqRes({ headers: {} });
    await requireBloodDonorAuth(req, res, next);
    assert.equal(res.statusCode, 401);
    assert.equal(res.jsonData.error, 'Unauthorized');
  });

  // 2. Unverified Doctor
  it('should reject unverified doctor accessing donation records list with 403 Forbidden', async () => {
    const originalFindById = BloodDonorDoctor.findById;
    const doctorId = new mongoose.Types.ObjectId().toString();
    BloodDonorDoctor.findById = () => ({
      _id: doctorId,
      verificationStatus: 'Pending'
    });

    const token = jwt.sign({ id: doctorId, role: 'doctor' }, process.env.JWT_SECRET);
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
  it('should reject deactivated admin accessing donation records with 403 Forbidden', async () => {
    const originalFindById = Admin.findById;
    const adminId = new mongoose.Types.ObjectId().toString();
    Admin.findById = () => ({
      _id: adminId,
      isActive: false
    });

    const token = jwt.sign({ id: adminId, role: 'admin' }, process.env.JWT_SECRET);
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

  // 4. Invalid pagination parameters
  it('should reject non-numeric or invalid page query parameter with 400 Validation Error', async () => {
    const { req, res, next } = createMockReqRes({ query: { page: 'invalid_page' } });
    await getAllDonationRecords(req, res, next);
    assert.equal(res.statusCode, 400);
    assert.equal(res.jsonData.error, 'Validation Error');
    assert.match(res.jsonData.message, /positive integer/i);
  });

  it('should reject non-numeric or out-of-range limit query parameter with 400 Validation Error', async () => {
    const { req, res, next } = createMockReqRes({ query: { limit: '250' } });
    await getAllDonationRecords(req, res, next);
    assert.equal(res.statusCode, 400);
    assert.equal(res.jsonData.error, 'Validation Error');
    assert.match(res.jsonData.message, /between 1 and 100/i);
  });

  // 5. Successful paginated list
  it('should return 200 with formatted records and correct pagination metadata', async () => {
    const origCount = BloodDonationRecord.countDocuments;
    const origFind = BloodDonationRecord.find;

    const mockRecords = [
      {
        _id: new mongoose.Types.ObjectId(),
        appointmentId: new mongoose.Types.ObjectId(),
        donorId: new mongoose.Types.ObjectId(),
        donorName: 'Clark Kent',
        bloodGroup: 'O-',
        donationDate: '2026-11-20',
        unitsDonated: '1 Unit (450 mL)',
        centerId: new mongoose.Types.ObjectId(),
        city: 'Metropolis',
        status: 'Completed',
        recordedBy: 'Dr. Evelyn Reed',
        notes: 'Routine donation',
        createdAt: new Date()
      }
    ];

    BloodDonationRecord.countDocuments = async () => 25;
    BloodDonationRecord.find = () => ({
      sort: () => ({
        skip: () => ({
          limit: () => ({
            lean: async () => mockRecords
          })
        })
      })
    });

    try {
      const { req, res, next } = createMockReqRes({ query: { page: '2', limit: '10' } });
      await getAllDonationRecords(req, res, next);

      assert.equal(res.statusCode, 200);
      assert.equal(res.jsonData.totalRecords, 25);
      assert.equal(res.jsonData.currentPage, 2);
      assert.equal(res.jsonData.totalPages, 3);
      assert.equal(res.jsonData.pageSize, 10);
      assert.equal(res.jsonData.records.length, 1);
      assert.equal(res.jsonData.records[0].donorName, 'Clark Kent');
      assert.equal(res.jsonData.records[0].bloodGroup, 'O-');
    } finally {
      BloodDonationRecord.countDocuments = origCount;
      BloodDonationRecord.find = origFind;
    }
  });

  // 6. Empty records result
  it('should return 200 with totalPages: 0 and empty array when no records match', async () => {
    const origCount = BloodDonationRecord.countDocuments;
    const origFind = BloodDonationRecord.find;

    BloodDonationRecord.countDocuments = async () => 0;
    BloodDonationRecord.find = () => ({
      sort: () => ({
        skip: () => ({
          limit: () => ({
            lean: async () => []
          })
        })
      })
    });

    try {
      const { req, res, next } = createMockReqRes({ query: { bloodGroup: 'AB-' } });
      await getAllDonationRecords(req, res, next);

      assert.equal(res.statusCode, 200);
      assert.equal(res.jsonData.totalRecords, 0);
      assert.equal(res.jsonData.totalPages, 0);
      assert.deepEqual(res.jsonData.records, []);
    } finally {
      BloodDonationRecord.countDocuments = origCount;
      BloodDonationRecord.find = origFind;
    }
  });

  // 7. Blood group filter
  it('should reject invalid blood group filter with 400 Validation Error', async () => {
    const { req, res, next } = createMockReqRes({ query: { bloodGroup: 'C+' } });
    await getAllDonationRecords(req, res, next);
    assert.equal(res.statusCode, 400);
    assert.match(res.jsonData.message, /Invalid blood group filter/i);
  });

  // 8. Date range filter
  it('should reject date range where startDate is after endDate with 400 Validation Error', async () => {
    const { req, res, next } = createMockReqRes({
      query: { startDate: '2026-12-01', endDate: '2026-11-01' }
    });
    await getAllDonationRecords(req, res, next);
    assert.equal(res.statusCode, 400);
    assert.match(res.jsonData.message, /Start date cannot be later than end date/i);
  });

  // 9. Donation center filter
  it('should reject malformed centerId filter with 400 Validation Error', async () => {
    const { req, res, next } = createMockReqRes({ query: { centerId: 'not-a-valid-oid' } });
    await getAllDonationRecords(req, res, next);
    assert.equal(res.statusCode, 400);
    assert.match(res.jsonData.message, /Invalid center ID filter format/i);
  });

  // 10. Doctor / recordedBy filter
  it('should accept valid doctor/recordedBy filter and apply regex', async () => {
    const origCount = BloodDonationRecord.countDocuments;
    const origFind = BloodDonationRecord.find;

    let capturedFilter = null;
    BloodDonationRecord.countDocuments = async (filter) => {
      capturedFilter = filter;
      return 1;
    };
    BloodDonationRecord.find = (filter) => ({
      sort: () => ({
        skip: () => ({
          limit: () => ({
            lean: async () => []
          })
        })
      })
    });

    try {
      const { req, res, next } = createMockReqRes({ query: { doctor: 'Reed' } });
      await getAllDonationRecords(req, res, next);

      assert.equal(res.statusCode, 200);
      assert.ok(capturedFilter.recordedBy);
      assert.match('Dr. Evelyn Reed', capturedFilter.recordedBy.$regex);
    } finally {
      BloodDonationRecord.countDocuments = origCount;
      BloodDonationRecord.find = origFind;
    }
  });

  // 11. Invalid record ID for details API
  it('should return 400 when record ID is malformed in detail retrieval', async () => {
    const { req, res, next } = createMockReqRes({ params: { id: 'invalid-record-id' } });
    await getDonationRecordById(req, res, next);
    assert.equal(res.statusCode, 400);
    assert.match(res.jsonData.message, /Invalid donation record ID format/i);
  });

  // 12. Record not found
  it('should return 404 when donation record does not exist in detail retrieval', async () => {
    const origFindById = BloodDonationRecord.findById;
    BloodDonationRecord.findById = () => ({
      populate: () => ({
        populate: async () => null
      })
    });

    try {
      const { req, res, next } = createMockReqRes({
        params: { id: new mongoose.Types.ObjectId().toString() }
      });
      await getDonationRecordById(req, res, next);
      assert.equal(res.statusCode, 404);
      assert.equal(res.jsonData.error, 'Not Found');
    } finally {
      BloodDonationRecord.findById = origFindById;
    }
  });

  // 13. Successful record details retrieval
  it('should return 200 with populated details for a valid record ID', async () => {
    const origFindById = BloodDonationRecord.findById;
    const recordId = new mongoose.Types.ObjectId();
    const mockRecord = {
      _id: recordId,
      appointmentId: new mongoose.Types.ObjectId(),
      donorId: {
        _id: new mongoose.Types.ObjectId(),
        fullName: 'Diana Prince',
        bloodGroup: 'AB+',
        age: 29,
        gender: 'Female',
        city: 'Themyscira',
        totalDonations: 5,
        availabilityStatus: 'Available'
      },
      donorName: 'Diana Prince',
      bloodGroup: 'AB+',
      donationDate: '2026-11-20',
      unitsDonated: '1 Unit (450 mL)',
      centerId: {
        _id: new mongoose.Types.ObjectId(),
        centerName: 'Central Transfusion Center',
        centerCode: 'CTC-01',
        address: '100 Main St',
        city: 'Themyscira',
        state: 'Island',
        contactNumber: '+1 555-8888',
        operatingHours: '08:00 AM - 05:00 PM'
      },
      city: 'Themyscira',
      status: 'Completed',
      recordedBy: 'Dr. Evelyn Reed (LIC-MED-2024-8891)',
      notes: 'Excellent donor recovery',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    BloodDonationRecord.findById = () => ({
      populate: () => ({
        populate: async () => mockRecord
      })
    });

    try {
      const { req, res, next } = createMockReqRes({ params: { id: recordId.toString() } });
      await getDonationRecordById(req, res, next);

      assert.equal(res.statusCode, 200);
      assert.equal(res.jsonData.record.donorName, 'Diana Prince');
      assert.equal(res.jsonData.record.center.centerName, 'Central Transfusion Center');
      assert.equal(res.jsonData.record.donor.totalDonations, 5);
      assert.equal(res.jsonData.record.donor.gender, 'Female');
    } finally {
      BloodDonationRecord.findById = origFindById;
    }
  });

  // 14. Sensitive field exclusion
  it('should exclude passwords, tokens, and sensitive internal fields from detail response', async () => {
    const origFindById = BloodDonationRecord.findById;
    const recordId = new mongoose.Types.ObjectId();
    const mockRecordWithSecrets = {
      _id: recordId,
      appointmentId: new mongoose.Types.ObjectId(),
      donorId: {
        _id: new mongoose.Types.ObjectId(),
        fullName: 'Barry Allen',
        bloodGroup: 'B+',
        age: 28,
        gender: 'Male',
        city: 'Central City',
        totalDonations: 1,
        availabilityStatus: 'Available',
        password: '$2a$12$hashed_secret_password',
        email: 'private_email@example.com',
        phone: '+1 555-1234',
        address: '123 Private Street'
      },
      donorName: 'Barry Allen',
      bloodGroup: 'B+',
      donationDate: '2026-11-20',
      unitsDonated: '1 Unit (450 mL)',
      centerId: {
        _id: new mongoose.Types.ObjectId(),
        centerName: 'Central City Hospital',
        centerCode: 'CCH-01',
        address: '500 Speedster Way',
        city: 'Central City',
        contactNumber: '+1 555-9999'
      },
      city: 'Central City',
      status: 'Completed',
      recordedBy: 'Dr. Evelyn Reed',
      notes: 'No reaction'
    };

    BloodDonationRecord.findById = () => ({
      populate: () => ({
        populate: async () => mockRecordWithSecrets
      })
    });

    try {
      const { req, res, next } = createMockReqRes({ params: { id: recordId.toString() } });
      await getDonationRecordById(req, res, next);

      assert.equal(res.statusCode, 200);
      const donor = res.jsonData.record.donor;
      assert.equal(donor.password, undefined);
      assert.equal(donor.email, undefined);
      assert.equal(donor.phone, undefined);
      assert.equal(donor.address, undefined);
    } finally {
      BloodDonationRecord.findById = origFindById;
    }
  });
});
