import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

// Ensure test environment JWT secret
process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit_test_jwt_secret_d13b';

import { getAllDonors, formatAdminDonorResponse } from '../src/controllers/bloodDonorManagement.controller.js';
import BloodDonorProfile from '../src/models/BloodDonorProfile.model.js';
import { requireRole } from '../src/middleware/role.middleware.js';

describe('Phase D.13B — Admin Donor Registry API & Security Unit Tests', () => {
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
  // Part 1: Authorization Chain Checks
  // =========================================================================
  describe('Authorization & Role Guard (adminAuth)', () => {
    const adminGuard = requireRole('admin');

    it('should permit Admin role on the donor management route', () => {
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
  // Part 2: Query Filtering & Safe Search
  // =========================================================================
  describe('getAllDonors Query Filtering & Search', () => {
    it('should reject invalid bloodGroup filter with 400 Validation Error', async () => {
      const { req, res, next } = createMockReqRes({
        query: { bloodGroup: 'Z_NEGATIVE' }
      });
      await getAllDonors(req, res, next);

      assert.equal(res.statusCode, 400);
      assert.equal(res.jsonData.error, 'Validation Error');
      assert.match(res.jsonData.message, /Invalid blood group filter/i);
    });

    it('should reject empty or invalid city filter with 400 Validation Error', async () => {
      const { req, res, next } = createMockReqRes({
        query: { city: '   ' }
      });
      await getAllDonors(req, res, next);

      assert.equal(res.statusCode, 400);
      assert.equal(res.jsonData.error, 'Validation Error');
      assert.match(res.jsonData.message, /City filter must be a non-empty string/i);
    });

    it('should reject invalid availabilityStatus filter with 400 Validation Error', async () => {
      const { req, res, next } = createMockReqRes({
        query: { availabilityStatus: 'InvalidStatus' }
      });
      await getAllDonors(req, res, next);

      assert.equal(res.statusCode, 400);
      assert.equal(res.jsonData.error, 'Validation Error');
      assert.match(res.jsonData.message, /Invalid availability status filter/i);
    });

    it('should safely build search query and escape regex characters', async () => {
      const origCount = BloodDonorProfile.countDocuments;
      const origFind = BloodDonorProfile.find;

      let capturedFilter = null;
      BloodDonorProfile.countDocuments = (filter) => {
        capturedFilter = filter;
        return Promise.resolve(0);
      };

      BloodDonorProfile.find = () => ({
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
          query: { search: 'Alice (Donor) [Test]*+' }
        });
        await getAllDonors(req, res, next);

        assert.equal(res.statusCode, 200);
        assert.ok(capturedFilter.$or, '$or search must be populated');
        assert.equal(capturedFilter.$or.length, 4);
        // Verify regex was properly escaped (no unescaped parens or brackets)
        const regexStr = capturedFilter.$or[0].fullName.source;
        assert.ok(regexStr.includes('\\(Donor\\)'), 'Special characters must be regex escaped');
      } finally {
        BloodDonorProfile.countDocuments = origCount;
        BloodDonorProfile.find = origFind;
      }
    });
  });

  // =========================================================================
  // Part 3: Pagination Bounds & Empty Handling
  // =========================================================================
  describe('Pagination & Bounds Handling', () => {
    it('should sanitize negative, NaN, or excessive pagination parameters', async () => {
      const origCount = BloodDonorProfile.countDocuments;
      const origFind = BloodDonorProfile.find;

      let capturedSkip = null;
      let capturedLimit = null;

      BloodDonorProfile.countDocuments = () => Promise.resolve(100);
      BloodDonorProfile.find = () => ({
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
          query: { page: '-5', limit: '9999' }
        });
        await getAllDonors(req, res, next);

        assert.equal(res.statusCode, 200);
        assert.equal(res.jsonData.pagination.page, 1, 'Page should normalize to 1');
        assert.equal(res.jsonData.pagination.limit, 50, 'Limit should cap at 50');
        assert.equal(capturedSkip, 0);
        assert.equal(capturedLimit, 50);
        assert.equal(res.jsonData.pagination.totalPages, 2);
      } finally {
        BloodDonorProfile.countDocuments = origCount;
        BloodDonorProfile.find = origFind;
      }
    });

    it('should return 200 with total: 0 and totalPages: 0 when no donors match', async () => {
      const origCount = BloodDonorProfile.countDocuments;
      const origFind = BloodDonorProfile.find;

      BloodDonorProfile.countDocuments = () => Promise.resolve(0);
      BloodDonorProfile.find = () => ({
        select: () => ({
          sort: () => ({
            skip: () => ({
              limit: () => Promise.resolve([])
            })
          })
        })
      });

      try {
        const { req, res, next } = createMockReqRes();
        await getAllDonors(req, res, next);

        assert.equal(res.statusCode, 200);
        assert.equal(res.jsonData.success, true);
        assert.deepEqual(res.jsonData.donors, []);
        assert.equal(res.jsonData.pagination.total, 0);
        assert.equal(res.jsonData.pagination.totalPages, 0);
      } finally {
        BloodDonorProfile.countDocuments = origCount;
        BloodDonorProfile.find = origFind;
      }
    });
  });

  // =========================================================================
  // Part 4: Safe Response Formatting & Exclusion of Internal Secrets
  // =========================================================================
  describe('Safe Response Formatting & Secret Exclusion', () => {
    it('should exclude userId, password, tokens, internal auth objects, and __v', () => {
      const mockRawDoc = {
        _id: new mongoose.Types.ObjectId(),
        userId: new mongoose.Types.ObjectId(),
        fullName: 'Jane Voluntary Donor',
        age: 29,
        gender: 'Female',
        bloodGroup: 'O+',
        phone: '+1 (555) 234-5678',
        email: 'jane.donor@example.com',
        address: '100 Medical Plaza, Suite 4',
        city: 'Metro City',
        state: 'CA',
        zipCode: '90001',
        lastDonationDate: '2026-10-15',
        totalDonations: 4,
        availabilityStatus: 'Available',
        createdAt: new Date('2026-01-10T00:00:00Z'),
        updatedAt: new Date('2026-10-15T12:00:00Z'),
        __v: 0,
        password: 'bcrypt_secret_hash',
        token: 'secret_jwt_token'
      };

      const formatted = formatAdminDonorResponse(mockRawDoc);

      assert.equal(formatted.id, mockRawDoc._id.toString());
      assert.equal(formatted.fullName, 'Jane Voluntary Donor');
      assert.equal(formatted.bloodGroup, 'O+');
      assert.equal(formatted.totalDonations, 4);
      assert.equal(formatted.availabilityStatus, 'Available');
      assert.equal(formatted.phone, '+1 (555) 234-5678');
      assert.equal(formatted.email, 'jane.donor@example.com');

      // Assert complete absence of internal auth secrets
      assert.equal(formatted.userId, undefined, 'userId must be excluded');
      assert.equal(formatted.password, undefined, 'password must be excluded');
      assert.equal(formatted.token, undefined, 'token must be excluded');
      assert.equal(formatted.__v, undefined, '__v must be excluded');
    });
  });
});
