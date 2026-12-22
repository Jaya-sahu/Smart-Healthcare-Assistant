import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import BloodDonationRecord from '../src/models/BloodDonationRecord.model.js';
import BloodDonationCenter from '../src/models/BloodDonationCenter.model.js';
import BloodDonorProfile from '../src/models/BloodDonorProfile.model.js';
import {
  getAllDonationRecords,
  getDonationRecordById
} from '../src/controllers/bloodDonationRecord.controller.js';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/test_smart_hospital_records_step362?replicaSet=rs0';

describe('Step 3.6.2 – Blood Donation Records List & Details (Live MongoDB Integration Tests)', () => {
  let centerA;
  let centerB;
  let donor1;
  let donor2;
  let record1;
  let record2;
  let record3;

  const mockDoctorUser = {
    id: new mongoose.Types.ObjectId().toString(),
    role: 'doctor',
    account: {
      fullName: 'Dr. Evelyn Reed',
      licenseNumber: 'LIC-MED-2024-8891'
    }
  };

  const createMockReqRes = (query = {}, params = {}) => {
    const req = {
      query,
      params,
      user: mockDoctorUser
    };
    const res = {
      statusCode: null,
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
    const next = (err) => { nextErr = err; };
    return { req, res, next, getError: () => nextErr };
  };

  before(async () => {
    await mongoose.connect(TEST_DB_URI);

    // Initialize collections
    await BloodDonationRecord.init();
    await BloodDonationRecord.createCollection();
    await BloodDonationCenter.init();
    await BloodDonationCenter.createCollection();
    await BloodDonorProfile.init();
    await BloodDonorProfile.createCollection();

    // 1. Seed Centers
    centerA = await BloodDonationCenter.create({
      centerName: 'Metropolis Central Blood Bank',
      centerCode: `CEN-A-${Date.now()}`,
      address: '100 Lex Ave',
      city: 'Metropolis',
      contactNumber: '+1 555-1001',
      verificationStatus: 'Verified'
    });

    centerB = await BloodDonationCenter.create({
      centerName: 'Gotham Regional Transfusion Center',
      centerCode: `CEN-B-${Date.now()}`,
      address: '200 Wayne Blvd',
      city: 'Gotham',
      contactNumber: '+1 555-2002',
      verificationStatus: 'Verified'
    });

    // 2. Seed Donors
    donor1 = await BloodDonorProfile.create({
      userId: new mongoose.Types.ObjectId(),
      fullName: 'Arthur Dent',
      age: 38,
      gender: 'Male',
      bloodGroup: 'O+',
      phone: '+1 555-3001',
      email: `arthur.${Date.now()}@example.com`,
      address: 'Cottington Lane',
      city: 'Metropolis',
      totalDonations: 2,
      lastDonationDate: '2026-11-20',
      availabilityStatus: 'Available'
    });

    donor2 = await BloodDonorProfile.create({
      userId: new mongoose.Types.ObjectId(),
      fullName: 'Trillian Astra',
      age: 30,
      gender: 'Female',
      bloodGroup: 'A-',
      phone: '+1 555-3002',
      email: `trillian.${Date.now()}@example.com`,
      address: 'Islington Green',
      city: 'Gotham',
      totalDonations: 1,
      lastDonationDate: '2026-11-15',
      availabilityStatus: 'Available'
    });

    // 3. Seed 3 Donation Records
    record1 = await BloodDonationRecord.create({
      donorId: donor1._id,
      donorName: donor1.fullName,
      bloodGroup: donor1.bloodGroup,
      donationDate: '2026-11-10',
      unitsDonated: '1 Unit (450 mL)',
      centerId: centerA._id,
      city: centerA.city,
      status: 'Completed',
      recordedBy: 'Dr. Evelyn Reed (LIC-MED-2024-8891)',
      notes: 'First donation cycle'
    });

    record2 = await BloodDonationRecord.create({
      donorId: donor2._id,
      donorName: donor2.fullName,
      bloodGroup: donor2.bloodGroup,
      donationDate: '2026-11-15',
      unitsDonated: '1 Unit (450 mL)',
      centerId: centerB._id,
      city: centerB.city,
      status: 'Completed',
      recordedBy: 'Dr. Marcus Holloway (LIC-MED-2024-1144)',
      notes: 'Mid-month collection'
    });

    record3 = await BloodDonationRecord.create({
      donorId: donor1._id,
      donorName: donor1.fullName,
      bloodGroup: donor1.bloodGroup,
      donationDate: '2026-11-20',
      unitsDonated: '1 Unit (450 mL)',
      centerId: centerA._id,
      city: centerA.city,
      status: 'Completed',
      recordedBy: 'Dr. Evelyn Reed (LIC-MED-2024-8891)',
      notes: 'Second donation cycle'
    });
  });

  after(async () => {
    try {
      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
      }
    } catch (_) {}
  });

  it('LIVE 1: should return paginated records sorted newest first', async () => {
    const { req, res, next } = createMockReqRes({ page: '1', limit: '2' });
    await getAllDonationRecords(req, res, next);

    assert.equal(res.statusCode, 200);
    assert.equal(res.jsonData.totalRecords, 3);
    assert.equal(res.jsonData.currentPage, 1);
    assert.equal(res.jsonData.totalPages, 2);
    assert.equal(res.jsonData.pageSize, 2);
    assert.equal(res.jsonData.records.length, 2);
    // Newest record first (record3 from 2026-11-20)
    assert.equal(res.jsonData.records[0].donationDate, '2026-11-20');
    assert.equal(res.jsonData.records[1].donationDate, '2026-11-15');
  });

  it('LIVE 2: should filter records by blood group', async () => {
    const { req, res, next } = createMockReqRes({ bloodGroup: 'O+' });
    await getAllDonationRecords(req, res, next);

    assert.equal(res.statusCode, 200);
    assert.equal(res.jsonData.totalRecords, 2);
    assert.ok(res.jsonData.records.every((r) => r.bloodGroup === 'O+'));
  });

  it('LIVE 3: should filter records by date range', async () => {
    const { req, res, next } = createMockReqRes({
      startDate: '2026-11-12',
      endDate: '2026-11-18'
    });
    await getAllDonationRecords(req, res, next);

    assert.equal(res.statusCode, 200);
    assert.equal(res.jsonData.totalRecords, 1);
    assert.equal(res.jsonData.records[0].donationDate, '2026-11-15');
  });

  it('LIVE 4: should filter records by donation center ID', async () => {
    const { req, res, next } = createMockReqRes({ centerId: centerB._id.toString() });
    await getAllDonationRecords(req, res, next);

    assert.equal(res.statusCode, 200);
    assert.equal(res.jsonData.totalRecords, 1);
    assert.equal(res.jsonData.records[0].centerId, centerB._id.toString());
  });

  it('LIVE 5: should filter records by doctor / recordedBy name', async () => {
    const { req, res, next } = createMockReqRes({ doctor: 'Holloway' });
    await getAllDonationRecords(req, res, next);

    assert.equal(res.statusCode, 200);
    assert.equal(res.jsonData.totalRecords, 1);
    assert.match(res.jsonData.records[0].recordedBy, /Holloway/);
  });

  it('LIVE 6: should retrieve record details with populated center and donor', async () => {
    const { req, res, next } = createMockReqRes({}, { id: record1._id.toString() });
    await getDonationRecordById(req, res, next);

    assert.equal(res.statusCode, 200);
    assert.equal(res.jsonData.record.id, record1._id.toString());
    assert.equal(res.jsonData.record.donorName, 'Arthur Dent');
    assert.equal(res.jsonData.record.center.centerName, 'Metropolis Central Blood Bank');
    assert.equal(res.jsonData.record.donor.bloodGroup, 'O+');
    assert.equal(res.jsonData.record.donor.totalDonations, 2);
    assert.equal(res.jsonData.record.donor.password, undefined);
    assert.equal(res.jsonData.record.donor.email, undefined);
  });

  it('LIVE 7: should confirm read operations perform zero database mutations', async () => {
    const countAfter = await BloodDonationRecord.countDocuments({});
    assert.equal(countAfter, 3, 'Total records count in database must remain exactly 3');

    const donorAfter = await BloodDonorProfile.findById(donor1._id);
    assert.equal(donorAfter.totalDonations, 2, 'Donor total donations must not be altered by read operations');
  });
});
