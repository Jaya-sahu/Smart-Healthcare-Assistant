import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import BloodDonationRecord from '../src/models/BloodDonationRecord.model.js';
import BloodDonorAppointment from '../src/models/BloodDonorAppointment.model.js';
import BloodDonorProfile from '../src/models/BloodDonorProfile.model.js';
import BloodDonationCenter from '../src/models/BloodDonationCenter.model.js';
import BloodDonorEligibilityAssessment from '../src/models/BloodDonorEligibilityAssessment.model.js';
import { createDonationRecord } from '../src/controllers/bloodDonationRecord.controller.js';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/test_smart_hospital_records_step361?replicaSet=rs0';

describe('Step 3.6.1 – Blood Donation Record Creation API (Live MongoDB Replica Set & Transaction Tests)', () => {
  let centerDoc;
  let donorDoc;
  let appointmentDoc;
  const mockDoctorUser = {
    id: new mongoose.Types.ObjectId().toString(),
    role: 'doctor',
    account: {
      fullName: 'Dr. Evelyn Reed',
      licenseNumber: 'LIC-MED-2024-8891'
    }
  };

  const createMockReqRes = (body, user = mockDoctorUser) => {
    const req = {
      body,
      user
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
    const next = (err) => {
      nextErr = err;
      if (err) console.error('LIVE TEST NEXT ERROR:', err);
    };
    return { req, res, next, getNextError: () => nextErr };
  };

  before(async () => {
    await mongoose.connect(TEST_DB_URI);

    // Initialize all collections and indexes before starting transactions
    await BloodDonationRecord.init();
    await BloodDonationRecord.createCollection();
    await BloodDonorAppointment.init();
    await BloodDonorAppointment.createCollection();
    await BloodDonorProfile.init();
    await BloodDonorProfile.createCollection();
    await BloodDonationCenter.init();
    await BloodDonationCenter.createCollection();
    await BloodDonorEligibilityAssessment.init();
    await BloodDonorEligibilityAssessment.createCollection();

    // Confirm that we are connected strictly to the dedicated test database
    assert.equal(
      mongoose.connection.name,
      'test_smart_hospital_records_step361',
      'Safety check: Must connect strictly to dedicated test database'
    );

    // 1. Seed Verified Donation Center
    centerDoc = await BloodDonationCenter.create({
      centerName: 'Central Regional Blood Transfusion Center',
      centerCode: `CEN-TEST-${Date.now()}`,
      address: '742 Evergreen Terrace, Sector 4',
      city: 'Springfield',
      contactNumber: '+1 555-0199',
      verificationStatus: 'Verified'
    });

    // 2. Seed Donor Profile
    donorDoc = await BloodDonorProfile.create({
      userId: new mongoose.Types.ObjectId(),
      fullName: 'Robert Paulson',
      age: 32,
      gender: 'Male',
      bloodGroup: 'O+',
      phone: '+1 555-0142',
      email: `robert.donor.${Date.now()}@example.com`,
      address: '42 Wallaby Way',
      city: 'Springfield',
      totalDonations: 0,
      lastDonationDate: null,
      availabilityStatus: 'Available'
    });

    // 3. Seed Confirmed Appointment
    appointmentDoc = await BloodDonorAppointment.create({
      donorId: donorDoc._id,
      donorName: donorDoc.fullName,
      donorAge: donorDoc.age,
      bloodGroup: donorDoc.bloodGroup,
      appointmentDate: '2026-11-20',
      appointmentTime: '10:30 AM',
      city: donorDoc.city,
      contactNumber: donorDoc.phone,
      status: 'Confirmed',
      recommendedCenter: centerDoc._id
    });

    // 4. Seed Valid Finalized Eligible Assessment Fixture for appointmentDoc
    await BloodDonorEligibilityAssessment.create({
      donorId: donorDoc._id,
      appointmentId: appointmentDoc._id,
      doctorId: new mongoose.Types.ObjectId(mockDoctorUser.id),
      doctorName: mockDoctorUser.account.fullName,
      doctorLicenseNumber: mockDoctorUser.account.licenseNumber,
      eligibilityStatus: 'Eligible',
      decisionRationale: 'Clinical clearance verified for whole blood donation.',
      assessmentDate: new Date(),
      finalizedAt: new Date()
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

  it('LIVE 1: should atomically execute transaction commit: create donation record, transition appointment to Completed, and increment donor donations', async () => {
    const { req, res, next } = createMockReqRes({
      appointmentId: appointmentDoc._id.toString(),
      unitsDonated: '1 Unit (450 mL)',
      donationDate: '2026-11-20',
      notes: 'Donor tolerated donation well without vasovagal reaction.'
    });

    await createDonationRecord(req, res, next);

    assert.equal(res.statusCode, 201);
    assert.equal(res.jsonData.record.status, 'Completed');
    assert.equal(res.jsonData.appointment.status, 'Completed');
    assert.equal(res.jsonData.donorStats.totalDonations, 1);
    assert.equal(res.jsonData.donorStats.lastDonationDate, '2026-11-20');

    // Verify directly in MongoDB database collections
    const recordInDb = await BloodDonationRecord.findOne({ appointmentId: appointmentDoc._id });
    assert.ok(recordInDb, 'BloodDonationRecord must exist in database');
    assert.equal(recordInDb.status, 'Completed');
    assert.equal(recordInDb.donorName, 'Robert Paulson');
    assert.equal(recordInDb.city, 'Springfield');
    assert.match(recordInDb.recordedBy, /Dr\. Evelyn Reed/);

    const apptInDb = await BloodDonorAppointment.findById(appointmentDoc._id);
    assert.equal(apptInDb.status, 'Completed', 'Appointment status in DB must be Completed');

    const donorInDb = await BloodDonorProfile.findById(donorDoc._id);
    assert.equal(donorInDb.totalDonations, 1, 'Donor totalDonations in DB must be 1');
    assert.equal(donorInDb.lastDonationDate, '2026-11-20');
  });

  it('LIVE 2: should reject duplicate record creation attempt for the same appointment with 409 Conflict', async () => {
    // For this scenario, set the appointment back to 'Confirmed' in the isolated test database
    // so we can test the explicit duplicate-record check (BloodDonationRecord.findOne)
    // rather than relying solely on the Completed status check.
    await BloodDonorAppointment.findByIdAndUpdate(appointmentDoc._id, { $set: { status: 'Confirmed' } });

    const { req, res, next } = createMockReqRes({
      appointmentId: appointmentDoc._id.toString(),
      unitsDonated: '1 Unit (450 mL)'
    });

    await createDonationRecord(req, res, next);

    // Verify duplicate record rejection: controller returns 409 Conflict
    assert.equal(res.statusCode, 409, 'Duplicate donation creation must return 409 Conflict');
    assert.match(res.jsonData.message, /already been created for this appointment/i);

    // Verify that exactly 1 record exists in DB, never 2
    const totalRecords = await BloodDonationRecord.countDocuments({ appointmentId: appointmentDoc._id });
    assert.equal(totalRecords, 1, 'Never allow duplicate donation records');

    // Verify donor donation count was NOT incremented again
    const donorInDb = await BloodDonorProfile.findById(donorDoc._id);
    assert.equal(donorInDb.totalDonations, 1, 'Donor donation count must remain 1 after duplicate attempt');
  });

  it('LIVE 3: should atomically rollback the entire transaction if an operation fails, leaving no partial changes', async () => {
    // Create a new Confirmed appointment
    const testAppt2 = await BloodDonorAppointment.create({
      donorId: donorDoc._id,
      donorName: donorDoc.fullName,
      donorAge: donorDoc.age,
      bloodGroup: donorDoc.bloodGroup,
      appointmentDate: '2026-11-22',
      appointmentTime: '11:00 AM',
      city: donorDoc.city,
      contactNumber: donorDoc.phone,
      status: 'Confirmed',
      recommendedCenter: centerDoc._id
    });

    // Seed Valid Finalized Eligible Assessment Fixture for testAppt2
    await BloodDonorEligibilityAssessment.create({
      donorId: donorDoc._id,
      appointmentId: testAppt2._id,
      doctorId: new mongoose.Types.ObjectId(mockDoctorUser.id),
      doctorName: mockDoctorUser.account.fullName,
      doctorLicenseNumber: mockDoctorUser.account.licenseNumber,
      eligibilityStatus: 'Eligible',
      decisionRationale: 'Clinical clearance verified for rollback test appointment.',
      assessmentDate: new Date(),
      finalizedAt: new Date()
    });

    // Temporarily patch BloodDonationRecord.create to simulate a database failure
    const originalCreate = BloodDonationRecord.create;
    BloodDonationRecord.create = async () => {
      throw new Error('Simulated database write failure during donation record insertion');
    };

    try {
      const { req, res, next, getNextError } = createMockReqRes({
        appointmentId: testAppt2._id.toString(),
        unitsDonated: '1 Unit (450 mL)'
      });

      await createDonationRecord(req, res, next);

      // Verify that next was called with the error
      const error = getNextError();
      assert.ok(error);
      assert.match(error.message, /Simulated database write failure/);

      // Verify complete rollback in the live database:
      // 1. Appointment status must NOT be changed to Completed (must remain Confirmed)
      const apptAfterAbort = await BloodDonorAppointment.findById(testAppt2._id);
      assert.equal(apptAfterAbort.status, 'Confirmed', 'Transaction rollback must preserve Confirmed status');

      // 2. Donor total donations count must NOT be incremented
      const donorAfterAbort = await BloodDonorProfile.findById(donorDoc._id);
      assert.equal(donorAfterAbort.totalDonations, 1, 'Transaction rollback must not increment donation count');

      // 3. No BloodDonationRecord must exist for testAppt2
      const recordAfterAbort = await BloodDonationRecord.findOne({ appointmentId: testAppt2._id });
      assert.equal(recordAfterAbort, null, 'No donation record should exist after transaction rollback');
    } finally {
      BloodDonationRecord.create = originalCreate;
    }
  });
});
