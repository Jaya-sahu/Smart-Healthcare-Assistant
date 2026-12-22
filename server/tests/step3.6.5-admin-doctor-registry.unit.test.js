import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

// Ensure test environment JWT secret
process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit_test_jwt_secret_d13c1';

import {
  getAllDoctors,
  verifyDoctorCredentials,
  rejectDoctorCredentials,
  resetDoctorToPending,
  formatAdminDoctorResponse
} from '../src/controllers/bloodDonorManagement.controller.js';
import BloodDonorDoctor from '../src/models/BloodDonorDoctor.model.js';
import { requireRole } from '../src/middleware/role.middleware.js';

describe('Phase D.13C-1 — Admin Doctor Registry API & Security Unit Tests', () => {
  const createMockReqRes = (options = {}) => {
    const req = {
      body: options.body || {},
      params: options.params || {},
      query: options.query || {},
      headers: options.headers || {},
      user: options.user !== undefined ? options.user : {
        id: new mongoose.Types.ObjectId().toString(),
        role: 'admin',
        name: 'System Admin'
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
  // Part 1: Admin-Only Route Protection & Role Denial
  // =========================================================================
  describe('Part 1: Admin-Only Authorization Guard', () => {
    const adminGuard = requireRole('admin');

    it('should permit Admin role on doctor governance endpoints', () => {
      let nextCalled = false;
      const { req, res } = createMockReqRes({ user: { id: 'admin-1', role: 'admin' } });

      adminGuard(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, true, 'Admin role must be permitted');
      assert.equal(res.statusCode, 200);
    });

    it('should reject Doctor role with 403 Forbidden', () => {
      const { req, res, next } = createMockReqRes({ user: { id: 'doc-1', role: 'doctor' } });
      adminGuard(req, res, next);

      assert.equal(res.statusCode, 403);
      assert.equal(res.jsonData.error, 'Forbidden');
      assert.match(res.jsonData.message, /Access denied.*admin/i);
    });

    it('should reject Patient role with 403 Forbidden', () => {
      const { req, res, next } = createMockReqRes({ user: { id: 'pat-1', role: 'patient' } });
      adminGuard(req, res, next);

      assert.equal(res.statusCode, 403);
      assert.equal(res.jsonData.error, 'Forbidden');
      assert.match(res.jsonData.message, /Access denied.*admin/i);
    });
  });

  // =========================================================================
  // Part 2: GET /doctors - Filters, Search, Pagination & Regex Injection
  // =========================================================================
  describe('Part 2: GET /doctors Filtering, Search & Pagination', () => {
    it('should reject invalid verificationStatus filter with 400 Validation Error', async () => {
      const { req, res, next } = createMockReqRes({
        query: { verificationStatus: 'Suspended' }
      });
      await getAllDoctors(req, res, next);

      assert.equal(res.statusCode, 400);
      assert.equal(res.jsonData.error, 'Validation Error');
      assert.match(res.jsonData.message, /Invalid verificationStatus filter/i);
    });

    it('should reject empty or whitespace search with 400 Validation Error', async () => {
      const { req, res, next } = createMockReqRes({
        query: { search: '   ' }
      });
      await getAllDoctors(req, res, next);

      assert.equal(res.statusCode, 400);
      assert.equal(res.jsonData.error, 'Validation Error');
      assert.match(res.jsonData.message, /Search term must be a non-empty string/i);
    });

    it('should safely escape regex metacharacters in search text', async () => {
      const origCount = BloodDonorDoctor.countDocuments;
      const origFind = BloodDonorDoctor.find;

      let capturedFilter = null;
      BloodDonorDoctor.countDocuments = (filter) => {
        capturedFilter = filter;
        return Promise.resolve(0);
      };
      BloodDonorDoctor.find = () => ({
        select: () => ({
          sort: () => ({
            skip: () => ({
              limit: () => Promise.resolve([])
            })
          })
        })
      });

      try {
        const { req, res, next } = createMockReqRes({
          query: { search: 'Dr. Reed (LIC+MED)*' }
        });
        await getAllDoctors(req, res, next);

        assert.equal(res.statusCode, 200);
        assert.ok(capturedFilter.$or);
        assert.equal(capturedFilter.$or.length, 4);
        const nameSource = capturedFilter.$or[0].fullName.source;
        assert.ok(nameSource.includes('\\(LIC\\+MED\\)'), 'Metacharacters must be escaped');
      } finally {
        BloodDonorDoctor.countDocuments = origCount;
        BloodDonorDoctor.find = origFind;
      }
    });

    it('should enforce pagination bounds (minimum page 1, maximum limit 50)', async () => {
      const origCount = BloodDonorDoctor.countDocuments;
      const origFind = BloodDonorDoctor.find;

      let capturedSkip = null;
      let capturedLimit = null;

      BloodDonorDoctor.countDocuments = () => Promise.resolve(75);
      BloodDonorDoctor.find = () => ({
        select: () => ({
          sort: () => ({
            skip: (s) => {
              capturedSkip = s;
              return {
                limit: (l) => {
                  capturedLimit = l;
                  return Promise.resolve([]);
                }
              };
            }
          })
        })
      });

      try {
        const { req, res, next } = createMockReqRes({
          query: { page: '-3', limit: '200' }
        });
        await getAllDoctors(req, res, next);

        assert.equal(res.statusCode, 200);
        assert.equal(res.jsonData.pagination.page, 1);
        assert.equal(res.jsonData.pagination.limit, 50);
        assert.equal(capturedSkip, 0);
        assert.equal(capturedLimit, 50);
        assert.equal(res.jsonData.pagination.totalPages, 2);
      } finally {
        BloodDonorDoctor.countDocuments = origCount;
        BloodDonorDoctor.find = origFind;
      }
    });
  });

  // =========================================================================
  // Part 3: Response Formatting & Secret Exclusion
  // =========================================================================
  describe('Part 3: Safe Response Formatting & Credential Protection', () => {
    it('should format doctor response and strictly exclude password, password hash, and __v', () => {
      const mockDoc = {
        _id: new mongoose.Types.ObjectId(),
        fullName: 'Dr. Evelyn Reed',
        email: 'evelyn.reed@smarthospital.edu',
        phone: '+1 (555) 880-3400',
        specialization: 'Transfusion Medicine & Hematology',
        qualification: 'Senior Attending Physician',
        licenseNumber: 'LIC-MED-2024-8891',
        verificationStatus: 'Verified',
        verifiedBy: 'Dr. Alexander Vance',
        verifiedAt: new Date('2026-01-15T00:00:00Z'),
        rejectionReason: '',
        createdAt: new Date('2026-01-01T00:00:00Z'),
        updatedAt: new Date('2026-01-15T00:00:00Z'),
        password: '$2a$10$encryptedBcryptPasswordHashWillNeverLeakOut',
        __v: 0
      };

      const formatted = formatAdminDoctorResponse(mockDoc);

      assert.equal(formatted.id, mockDoc._id.toString());
      assert.equal(formatted.fullName, 'Dr. Evelyn Reed');
      assert.equal(formatted.licenseNumber, 'LIC-MED-2024-8891');
      assert.equal(formatted.verificationStatus, 'Verified');
      assert.equal(formatted.role, 'doctor');

      // Crucial security checks
      assert.equal(formatted.password, undefined, 'Password field must never be exposed');
      assert.equal(formatted.__v, undefined, 'Internal version __v must never be exposed');
    });
  });

  // =========================================================================
  // Part 4: PATCH /doctors/:id/verify Status Transitions
  // =========================================================================
  describe('Part 4: Doctor Verification Endpoint', () => {
    it('should return 400 for invalid MongoDB ObjectId format', async () => {
      const { req, res, next } = createMockReqRes({ params: { id: 'invalid-id' } });
      await verifyDoctorCredentials(req, res, next);

      assert.equal(res.statusCode, 400);
      assert.equal(res.jsonData.error, 'Validation Error');
      assert.match(res.jsonData.message, /Invalid doctor ID format/i);
    });

    it('should return 404 when doctor does not exist', async () => {
      const origFind = BloodDonorDoctor.findById;
      BloodDonorDoctor.findById = () => Promise.resolve(null);

      try {
        const { req, res, next } = createMockReqRes({
          params: { id: new mongoose.Types.ObjectId().toString() }
        });
        await verifyDoctorCredentials(req, res, next);

        assert.equal(res.statusCode, 404);
        assert.equal(res.jsonData.error, 'Not Found');
      } finally {
        BloodDonorDoctor.findById = origFind;
      }
    });

    it('should return 400 when attempting to re-verify an already Verified doctor', async () => {
      const origFind = BloodDonorDoctor.findById;
      BloodDonorDoctor.findById = () => Promise.resolve({
        _id: new mongoose.Types.ObjectId(),
        verificationStatus: 'Verified'
      });

      try {
        const { req, res, next } = createMockReqRes({
          params: { id: new mongoose.Types.ObjectId().toString() }
        });
        await verifyDoctorCredentials(req, res, next);

        assert.equal(res.statusCode, 400);
        assert.equal(res.jsonData.error, 'Bad Request');
        assert.match(res.jsonData.message, /already verified/i);
      } finally {
        BloodDonorDoctor.findById = origFind;
      }
    });

    it('should successfully transition from Pending to Verified and clear rejectionReason', async () => {
      const docId = new mongoose.Types.ObjectId();
      const origFind = BloodDonorDoctor.findById;
      const origUpdate = BloodDonorDoctor.findOneAndUpdate;

      let capturedUpdate = null;
      BloodDonorDoctor.findById = () => Promise.resolve({
        _id: docId,
        verificationStatus: 'Pending'
      });

      BloodDonorDoctor.findOneAndUpdate = (query, update) => {
        capturedUpdate = update;
        return Promise.resolve({
          _id: docId,
          fullName: 'Dr. Marcus Holloway',
          email: 'marcus.holloway@smarthospital.edu',
          licenseNumber: 'LIC-MED-2025-4421',
          verificationStatus: 'Verified',
          verifiedBy: 'System Admin',
          verifiedAt: new Date(),
          rejectionReason: ''
        });
      };

      try {
        const { req, res, next } = createMockReqRes({
          params: { id: docId.toString() },
          user: { id: 'admin-1', role: 'admin', name: 'Dr. Alexander Vance' }
        });
        await verifyDoctorCredentials(req, res, next);

        assert.equal(res.statusCode, 200);
        assert.equal(res.jsonData.doctor.verificationStatus, 'Verified');
        assert.equal(capturedUpdate.$set.verificationStatus, 'Verified');
        assert.equal(capturedUpdate.$set.rejectionReason, '');
        assert.ok(capturedUpdate.$set.verifiedAt);
        assert.equal(capturedUpdate.$set.verifiedBy, 'Dr. Alexander Vance');
      } finally {
        BloodDonorDoctor.findById = origFind;
        BloodDonorDoctor.findOneAndUpdate = origUpdate;
      }
    });
  });

  // =========================================================================
  // Part 5: PATCH /doctors/:id/reject Status Transitions & Validation
  // =========================================================================
  describe('Part 5: Doctor Rejection Endpoint', () => {
    it('should return 400 when rejectionReason is missing or empty', async () => {
      const { req, res, next } = createMockReqRes({
        params: { id: new mongoose.Types.ObjectId().toString() },
        body: { rejectionReason: '   ' }
      });
      await rejectDoctorCredentials(req, res, next);

      assert.equal(res.statusCode, 400);
      assert.equal(res.jsonData.error, 'Validation Error');
      assert.match(res.jsonData.message, /rejection reason is required/i);
    });

    it('should return 400 when rejectionReason exceeds 500 characters', async () => {
      const { req, res, next } = createMockReqRes({
        params: { id: new mongoose.Types.ObjectId().toString() },
        body: { rejectionReason: 'A'.repeat(501) }
      });
      await rejectDoctorCredentials(req, res, next);

      assert.equal(res.statusCode, 400);
      assert.equal(res.jsonData.error, 'Validation Error');
      assert.match(res.jsonData.message, /cannot exceed 500 characters/i);
    });

    it('should return 400 when attempting to re-reject an already Rejected doctor', async () => {
      const origFind = BloodDonorDoctor.findById;
      BloodDonorDoctor.findById = () => Promise.resolve({
        _id: new mongoose.Types.ObjectId(),
        verificationStatus: 'Rejected'
      });

      try {
        const { req, res, next } = createMockReqRes({
          params: { id: new mongoose.Types.ObjectId().toString() },
          body: { rejectionReason: 'Valid reason' }
        });
        await rejectDoctorCredentials(req, res, next);

        assert.equal(res.statusCode, 400);
        assert.equal(res.jsonData.error, 'Bad Request');
        assert.match(res.jsonData.message, /already rejected/i);
      } finally {
        BloodDonorDoctor.findById = origFind;
      }
    });

    it('should successfully transition from Verified or Pending to Rejected with stored reason', async () => {
      const docId = new mongoose.Types.ObjectId();
      const origFind = BloodDonorDoctor.findById;
      const origUpdate = BloodDonorDoctor.findOneAndUpdate;

      let capturedUpdate = null;
      BloodDonorDoctor.findById = () => Promise.resolve({
        _id: docId,
        verificationStatus: 'Verified'
      });

      BloodDonorDoctor.findOneAndUpdate = (query, update) => {
        capturedUpdate = update;
        return Promise.resolve({
          _id: docId,
          fullName: 'Dr. Robert Zhang',
          email: 'robert.zhang@smarthospital.edu',
          licenseNumber: 'LIC-MED-2026-0045',
          verificationStatus: 'Rejected',
          verifiedBy: 'System Admin',
          verifiedAt: new Date(),
          rejectionReason: 'Board specialty certification expired.'
        });
      };

      try {
        const { req, res, next } = createMockReqRes({
          params: { id: docId.toString() },
          body: { rejectionReason: '  Board specialty certification expired.  ' },
          user: { id: 'admin-1', role: 'admin', name: 'System Admin' }
        });
        await rejectDoctorCredentials(req, res, next);

        assert.equal(res.statusCode, 200);
        assert.equal(res.jsonData.doctor.verificationStatus, 'Rejected');
        assert.equal(capturedUpdate.$set.verificationStatus, 'Rejected');
        assert.equal(capturedUpdate.$set.rejectionReason, 'Board specialty certification expired.');
      } finally {
        BloodDonorDoctor.findById = origFind;
        BloodDonorDoctor.findOneAndUpdate = origUpdate;
      }
    });
  });

  // =========================================================================
  // Part 6: PATCH /doctors/:id/pending Reset Transitions
  // =========================================================================
  describe('Part 6: Reset to Pending Endpoint', () => {
    it('should return 400 when attempting to reset an already Pending doctor', async () => {
      const origFind = BloodDonorDoctor.findById;
      BloodDonorDoctor.findById = () => Promise.resolve({
        _id: new mongoose.Types.ObjectId(),
        verificationStatus: 'Pending'
      });

      try {
        const { req, res, next } = createMockReqRes({
          params: { id: new mongoose.Types.ObjectId().toString() }
        });
        await resetDoctorToPending(req, res, next);

        assert.equal(res.statusCode, 400);
        assert.equal(res.jsonData.error, 'Bad Request');
        assert.match(res.jsonData.message, /already in Pending status/i);
      } finally {
        BloodDonorDoctor.findById = origFind;
      }
    });

    it('should reset status to Pending and clear verifiedAt and rejectionReason', async () => {
      const docId = new mongoose.Types.ObjectId();
      const origFind = BloodDonorDoctor.findById;
      const origUpdate = BloodDonorDoctor.findOneAndUpdate;

      let capturedUpdate = null;
      BloodDonorDoctor.findById = () => Promise.resolve({
        _id: docId,
        verificationStatus: 'Rejected'
      });

      BloodDonorDoctor.findOneAndUpdate = (query, update) => {
        capturedUpdate = update;
        return Promise.resolve({
          _id: docId,
          fullName: 'Dr. Robert Zhang',
          email: 'robert.zhang@smarthospital.edu',
          licenseNumber: 'LIC-MED-2026-0045',
          verificationStatus: 'Pending',
          verifiedBy: '',
          verifiedAt: null,
          rejectionReason: ''
        });
      };

      try {
        const { req, res, next } = createMockReqRes({
          params: { id: docId.toString() }
        });
        await resetDoctorToPending(req, res, next);

        assert.equal(res.statusCode, 200);
        assert.equal(res.jsonData.doctor.verificationStatus, 'Pending');
        assert.equal(capturedUpdate.$set.verificationStatus, 'Pending');
        assert.equal(capturedUpdate.$set.verifiedAt, null);
        assert.equal(capturedUpdate.$set.rejectionReason, '');
        assert.equal(capturedUpdate.$set.verifiedBy, '');
      } finally {
        BloodDonorDoctor.findById = origFind;
        BloodDonorDoctor.findOneAndUpdate = origUpdate;
      }
    });
  });
});
