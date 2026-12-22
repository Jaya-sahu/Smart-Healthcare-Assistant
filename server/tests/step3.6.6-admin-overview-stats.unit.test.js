import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

// Ensure test environment JWT secret
process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit_test_jwt_secret_d14b';

import { getAdminOverviewStats } from '../src/controllers/bloodDonorManagement.controller.js';
import BloodDonorDoctor from '../src/models/BloodDonorDoctor.model.js';
import BloodDonorProfile from '../src/models/BloodDonorProfile.model.js';
import BloodDonorAppointment from '../src/models/BloodDonorAppointment.model.js';
import BloodDonationCenter from '../src/models/BloodDonationCenter.model.js';
import BloodDonationRecord from '../src/models/BloodDonationRecord.model.js';
import { requireRole } from '../src/middleware/role.middleware.js';

describe('Phase D.14B — Admin Overview Statistics & Backend Unit Tests', () => {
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
  // Part 1: Authorization & Security Guard (Admin-Only)
  // =========================================================================
  describe('Part 1: Authorization & Role Guards', () => {
    const adminGuard = requireRole('admin');

    it('should permit Admin role on /manage/overview-stats', () => {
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
  // Part 2: getAdminOverviewStats Returns Authentic Aggregate Counts
  // =========================================================================
  describe('Part 2: Authentic Aggregate Statistics Calculations', () => {
    it('should query models using countDocuments and return authentic aggregate numbers', async () => {
      const origDocCount = BloodDonorDoctor.countDocuments;
      const origProfileCount = BloodDonorProfile.countDocuments;
      const origApptCount = BloodDonorAppointment.countDocuments;
      const origCenterCount = BloodDonationCenter.countDocuments;
      const origRecordCount = BloodDonationRecord.countDocuments;

      try {
        BloodDonorDoctor.countDocuments = async (filter) => {
          if (filter?.verificationStatus === 'Verified') return 7;
          if (filter?.verificationStatus === 'Pending') return 3;
          if (filter?.verificationStatus === 'Rejected') return 2;
          return 12; // total
        };

        BloodDonationCenter.countDocuments = async (filter) => {
          if (filter?.status === 'Pending') return 1;
          if (filter?.$or) return 5; // verified count
          return 6; // total centers
        };

        BloodDonorProfile.countDocuments = async () => 24; // total donors
        BloodDonorAppointment.countDocuments = async (filter) => {
          if (filter?.status?.$in) return 4; // pending/under review
          return 18; // total appointments
        };
        BloodDonationRecord.countDocuments = async (filter) => {
          if (filter?.status === 'Completed') return 14;
          return 14;
        };

        const { req, res, next } = createMockReqRes();
        await getAdminOverviewStats(req, res, next);

        assert.equal(res.statusCode, 200);
        assert.equal(res.jsonData.success, true);
        assert.deepEqual(res.jsonData.stats, {
          totalDoctors: 12,
          verifiedDoctors: 7,
          pendingDoctors: 3,
          rejectedDoctors: 2,
          totalCenters: 6,
          verifiedCentersCount: 5,
          pendingCenters: 1,
          totalDonors: 24,
          totalAppointments: 18,
          pendingAppointments: 4,
          completedDonations: 14
        });
      } finally {
        BloodDonorDoctor.countDocuments = origDocCount;
        BloodDonorProfile.countDocuments = origProfileCount;
        BloodDonorAppointment.countDocuments = origApptCount;
        BloodDonationCenter.countDocuments = origCenterCount;
        BloodDonationRecord.countDocuments = origRecordCount;
      }
    });

    it('should return 0 for all metrics when collections are empty without fabricating fallback counts', async () => {
      const origDocCount = BloodDonorDoctor.countDocuments;
      const origProfileCount = BloodDonorProfile.countDocuments;
      const origApptCount = BloodDonorAppointment.countDocuments;
      const origCenterCount = BloodDonationCenter.countDocuments;
      const origRecordCount = BloodDonationRecord.countDocuments;

      try {
        BloodDonorDoctor.countDocuments = async () => 0;
        BloodDonationCenter.countDocuments = async () => 0;
        BloodDonorProfile.countDocuments = async () => 0;
        BloodDonorAppointment.countDocuments = async () => 0;
        BloodDonationRecord.countDocuments = async () => 0;

        const { req, res, next } = createMockReqRes();
        await getAdminOverviewStats(req, res, next);

        assert.equal(res.statusCode, 200);
        assert.equal(res.jsonData.success, true);
        assert.deepEqual(res.jsonData.stats, {
          totalDoctors: 0,
          verifiedDoctors: 0,
          pendingDoctors: 0,
          rejectedDoctors: 0,
          totalCenters: 0,
          verifiedCentersCount: 0,
          pendingCenters: 0,
          totalDonors: 0,
          totalAppointments: 0,
          pendingAppointments: 0,
          completedDonations: 0
        });
      } finally {
        BloodDonorDoctor.countDocuments = origDocCount;
        BloodDonorProfile.countDocuments = origProfileCount;
        BloodDonorAppointment.countDocuments = origApptCount;
        BloodDonationCenter.countDocuments = origCenterCount;
        BloodDonationRecord.countDocuments = origRecordCount;
      }
    });

    it('should handle database exceptions by passing error to next() without crashing', async () => {
      const origDocCount = BloodDonorDoctor.countDocuments;
      try {
        BloodDonorDoctor.countDocuments = async () => {
          throw new Error('Database connection interrupted');
        };

        const { req, res, next, getNextError } = createMockReqRes();
        await getAdminOverviewStats(req, res, next);

        const error = getNextError();
        assert.ok(error instanceof Error);
        assert.equal(error.message, 'Database connection interrupted');
      } finally {
        BloodDonorDoctor.countDocuments = origDocCount;
      }
    });
  });

  // =========================================================================
  // Part 3: No Personal Information Exposure
  // =========================================================================
  describe('Part 3: Privacy & Data Minimization', () => {
    it('should only return numerical count stats and no donor or doctor PII', async () => {
      const origDocCount = BloodDonorDoctor.countDocuments;
      const origProfileCount = BloodDonorProfile.countDocuments;
      const origApptCount = BloodDonorAppointment.countDocuments;
      const origCenterCount = BloodDonationCenter.countDocuments;
      const origRecordCount = BloodDonationRecord.countDocuments;

      try {
        BloodDonorDoctor.countDocuments = async () => 5;
        BloodDonationCenter.countDocuments = async () => 2;
        BloodDonorProfile.countDocuments = async () => 10;
        BloodDonorAppointment.countDocuments = async () => 4;
        BloodDonationRecord.countDocuments = async () => 3;

        const { req, res, next } = createMockReqRes();
        await getAdminOverviewStats(req, res, next);

        assert.equal(res.statusCode, 200);
        const stats = res.jsonData.stats;
        assert.ok(stats);

        // Verify all keys are strictly numbers
        for (const [key, val] of Object.entries(stats)) {
          assert.equal(typeof val, 'number', `Stats key ${key} must be a number`);
        }

        // Verify no names, emails, passwords, tokens, or arrays
        assert.equal(res.jsonData.doctors, undefined);
        assert.equal(res.jsonData.donors, undefined);
        assert.equal(res.jsonData.password, undefined);
        assert.equal(res.jsonData.email, undefined);
      } finally {
        BloodDonorDoctor.countDocuments = origDocCount;
        BloodDonorProfile.countDocuments = origProfileCount;
        BloodDonorAppointment.countDocuments = origApptCount;
        BloodDonationCenter.countDocuments = origCenterCount;
        BloodDonationRecord.countDocuments = origRecordCount;
      }
    });
  });
});
