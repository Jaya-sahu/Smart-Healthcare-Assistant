import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

// Ensure test environment JWT secret
process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit_test_jwt_secret_d12a';

import { getMyDonationHistory } from '../src/controllers/bloodDonationRecord.controller.js';
import BloodDonationRecord from '../src/models/BloodDonationRecord.model.js';
import BloodDonorProfile from '../src/models/BloodDonorProfile.model.js';
import { requireRole } from '../src/middleware/role.middleware.js';

describe('Phase D.12A — Donor History & Admin Appointments Unit Tests', () => {
  const createMockReqRes = (options = {}) => {
    const req = {
      body: options.body || {},
      params: options.params || {},
      query: options.query || {},
      headers: options.headers || {},
      user: options.user !== undefined ? options.user : {
        id: new mongoose.Types.ObjectId().toString(),
        role: 'patient',
        account: {
          fullName: 'Test Patient Donor'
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

  // =========================================================================
  // Part A: Donor Completed Donation History Tests
  // =========================================================================
  describe('Part A: getMyDonationHistory API', () => {
    it('should reject unauthenticated request when req.user is missing with 401', async () => {
      const { req, res, next } = createMockReqRes({ user: null });
      await getMyDonationHistory(req, res, next);

      assert.equal(res.statusCode, 401);
      assert.equal(res.jsonData.error, 'Unauthorized');
      assert.match(res.jsonData.message, /Authentication required/i);
    });

    it('should return 200 with empty array when authenticated patient has not registered as a donor', async () => {
      const origFindProfile = BloodDonorProfile.findOne;
      BloodDonorProfile.findOne = async () => null;

      try {
        const { req, res, next } = createMockReqRes();
        await getMyDonationHistory(req, res, next);

        assert.equal(res.statusCode, 200);
        assert.equal(res.jsonData.success, true);
        assert.equal(res.jsonData.count, 0);
        assert.deepEqual(res.jsonData.records, []);
      } finally {
        BloodDonorProfile.findOne = origFindProfile;
      }
    });

    it('should query strictly by the authenticated patient donorId and return formatted completed records', async () => {
      const patientUserId = new mongoose.Types.ObjectId();
      const donorProfileId = new mongoose.Types.ObjectId();
      const centerId = new mongoose.Types.ObjectId();
      const recordId = new mongoose.Types.ObjectId();

      const origFindProfile = BloodDonorProfile.findOne;
      const origFindRecords = BloodDonationRecord.find;

      let capturedProfileQuery = null;
      BloodDonorProfile.findOne = (query) => {
        capturedProfileQuery = query;
        return Promise.resolve({
          _id: donorProfileId,
          userId: patientUserId,
          fullName: 'Alice Donor'
        });
      };

      let capturedRecordQuery = null;
      let capturedSort = null;
      BloodDonationRecord.find = (query) => {
        capturedRecordQuery = query;
        return {
          populate: () => ({
            sort: (sortObj) => {
              capturedSort = sortObj;
              return Promise.resolve([
                {
                  _id: recordId,
                  appointmentId: new mongoose.Types.ObjectId(),
                  donorId: donorProfileId,
                  donorName: 'Alice Donor',
                  bloodGroup: 'O+',
                  donationDate: '2026-11-25',
                  unitsDonated: '1 Unit (450 mL)',
                  centerId: {
                    _id: centerId,
                    centerName: 'Metro Regional Center',
                    centerCode: 'MRC-01',
                    city: 'Metro City'
                  },
                  city: 'Metro City',
                  status: 'Completed',
                  recordedBy: 'Dr. Evelyn Reed (LIC-MED-2024-8891)',
                  notes: 'No adverse reactions noted',
                  createdAt: new Date('2026-11-25T10:00:00Z')
                }
              ]);
            }
          })
        };
      };

      try {
        const { req, res, next } = createMockReqRes({
          user: { id: patientUserId.toString(), role: 'patient' },
          query: { donorId: 'malicious-injected-donor-id' } // Attempt to spoof donor ID in query
        });

        await getMyDonationHistory(req, res, next);

        // 1. Must scope profile query strictly to req.user.id
        assert.equal(capturedProfileQuery.userId.toString(), patientUserId.toString());

        // 2. Must scope records query strictly to donorProfile._id and Completed status
        assert.equal(capturedRecordQuery.donorId.toString(), donorProfileId.toString());
        assert.equal(capturedRecordQuery.status, 'Completed');

        // 3. Must sort newest first
        assert.deepEqual(capturedSort, { donationDate: -1, createdAt: -1 });

        // 4. Response assertion
        assert.equal(res.statusCode, 200);
        assert.equal(res.jsonData.success, true);
        assert.equal(res.jsonData.count, 1);
        assert.equal(res.jsonData.records.length, 1);

        const rec = res.jsonData.records[0];
        assert.equal(rec.id, recordId.toString());
        assert.equal(rec.donorId, donorProfileId.toString());
        assert.equal(rec.donorName, 'Alice Donor');
        assert.equal(rec.centerName, 'Metro Regional Center');
        assert.equal(rec.unitsDonated, '1 Unit (450 mL)');
        assert.equal(rec.status, 'Completed');
        assert.equal(rec.notes, 'No adverse reactions noted');
      } finally {
        BloodDonorProfile.findOne = origFindProfile;
        BloodDonationRecord.find = origFindRecords;
      }
    });

    it('should reject Doctor or Admin tokens from /my-history patient endpoint with 403 Forbidden', () => {
      const patientGuard = requireRole('patient');

      // Attempt by Doctor
      const { req: docReq, res: docRes, next: docNext } = createMockReqRes({
        user: { id: 'doc-id', role: 'doctor' }
      });
      patientGuard(docReq, docRes, docNext);
      assert.equal(docRes.statusCode, 403);
      assert.equal(docRes.jsonData.error, 'Forbidden');
      assert.match(docRes.jsonData.message, /Access denied/i);

      // Attempt by Admin
      const { req: admReq, res: admRes, next: admNext } = createMockReqRes({
        user: { id: 'adm-id', role: 'admin' }
      });
      patientGuard(admReq, admRes, admNext);
      assert.equal(admRes.statusCode, 403);
      assert.equal(admRes.jsonData.error, 'Forbidden');
      assert.match(admRes.jsonData.message, /Access denied/i);
    });
  });

  // =========================================================================
  // Part B: Staff Appointment Authorization & Admin Access Tests
  // =========================================================================
  describe('Part B: Staff Appointment Authorization for Admin', () => {
    it('should permit Admin role on staff appointments guard', () => {
      const staffGuard = requireRole('doctor', 'admin');
      let nextCalled = false;
      const { req, res, next } = createMockReqRes({
        user: { id: 'admin-id', role: 'admin' }
      });

      staffGuard(req, res, () => {
        nextCalled = true;
      });

      assert.equal(nextCalled, true, 'Admin role must be accepted by staff authorization chain');
      assert.equal(res.statusCode, 200);
    });

    it('should reject Patient role on staff appointments guard with 403 Forbidden', () => {
      const staffGuard = requireRole('doctor', 'admin');
      const { req, res, next } = createMockReqRes({
        user: { id: 'patient-id', role: 'patient' }
      });

      staffGuard(req, res, next);

      assert.equal(res.statusCode, 403);
      assert.equal(res.jsonData.error, 'Forbidden');
      assert.match(res.jsonData.message, /Access denied/i);
    });
  });
});
