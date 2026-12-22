import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

// Application Models
import BloodDonorProfile from '../src/models/BloodDonorProfile.model.js';
import BloodDonorAppointment from '../src/models/BloodDonorAppointment.model.js';
import BloodDonorEligibilityAssessment from '../src/models/BloodDonorEligibilityAssessment.model.js';
import BloodDonationCenter from '../src/models/BloodDonationCenter.model.js';
import BloodDonationRecord from '../src/models/BloodDonationRecord.model.js';
import BloodDonorDoctor from '../src/models/BloodDonorDoctor.model.js';

// Application Controllers
import {
  submitScreeningQuestionnaire,
  submitEligibilityDecision
} from '../src/controllers/bloodDonorEligibility.controller.js';
import { createDonationRecord } from '../src/controllers/bloodDonationRecord.controller.js';

// STRICT SAFETY: Isolated test database URI ONLY
const ISOLATED_TEST_DB_NAME = 'test_smart_hospital_operational_d18g';
const TEST_DB_URI = `mongodb://127.0.0.1:27017/${ISOLATED_TEST_DB_NAME}?replicaSet=rs0`;

// Helper to create mock Express req, res, next pipeline
const createMockReqRes = (options = {}) => {
  const req = {
    body: options.body || {},
    params: options.params || {},
    query: options.query || {},
    user: options.user || null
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
    if (err && !res.statusCode) {
      res.statusCode = 500;
      res.jsonData = { error: 'Internal Server Error', message: err.message };
    }
  };

  return { req, res, next, getNextError: () => nextErr };
};

// Database safety assertion guard
const assertIsolatedDatabase = () => {
  assert.equal(
    mongoose.connection.name,
    ISOLATED_TEST_DB_NAME,
    `Safety Violation: Connected to '${mongoose.connection.name}' instead of isolated '${ISOLATED_TEST_DB_NAME}'`
  );
  assert.notEqual(
    mongoose.connection.name,
    'smart_hospital',
    'CRITICAL SAFETY VIOLATION: Primary smart_hospital database must never be accessed by test'
  );
};

describe('Phase D.18H — Isolated Clinical Screening & Donation Transaction Verification', () => {
  // Global Fixtures
  let verifiedDoctorDoc;

  before(async () => {
    // 1. Connect exclusively to isolated test database
    await mongoose.connect(TEST_DB_URI);
    assertIsolatedDatabase();

    // 2. Pre-initialize all collections and indexes before multi-document transactions begin
    await BloodDonorDoctor.init();
    await BloodDonorDoctor.createCollection();
    await BloodDonorProfile.init();
    await BloodDonorProfile.createCollection();
    await BloodDonorAppointment.init();
    await BloodDonorAppointment.createCollection();
    await BloodDonorEligibilityAssessment.init();
    await BloodDonorEligibilityAssessment.createCollection();
    await BloodDonationCenter.init();
    await BloodDonationCenter.createCollection();
    await BloodDonationRecord.init();
    await BloodDonationRecord.createCollection();

    assertIsolatedDatabase();

    // 3. Seed disposable verified doctor fixture
    verifiedDoctorDoc = await BloodDonorDoctor.create({
      fullName: 'Dr. Evelyn Reed (Disposable Test)',
      email: `disposable.doctor.${Date.now()}@test.edu`,
      password: 'DoctorPassword123!',
      phone: '+1-555-019-9999',
      specialization: 'Transfusion Medicine',
      qualification: 'MD Hematology',
      licenseNumber: `LIC-TEST-${Date.now()}`,
      verificationStatus: 'Verified',
      verifiedBy: 'Board of Transfusion Medicine',
      verifiedAt: new Date()
    });
  });

  after(async () => {
    // Teardown: Safely drop ONLY the isolated test database
    try {
      if (mongoose.connection.readyState === 1) {
        assertIsolatedDatabase();
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
      }
    } catch (err) {
      console.error('[Phase D.18H Teardown Error]:', err);
    }
  });

  /* ==========================================================================
     WORKFLOW 1: Clinical Screening Workflow Verification
     ========================================================================== */
  describe('Workflow 1 — Clinical Screening & Eligibility Decision', () => {
    let donorUser;
    let donorProfileDoc;
    let appointmentDoc;
    let assessmentId;

    it('Step 1.1: Create disposable donor profile and appointment', async () => {
      assertIsolatedDatabase();

      donorUser = {
        id: new mongoose.Types.ObjectId().toString(),
        role: 'patient',
        email: `disposable.donor.${Date.now()}@test.edu`
      };

      donorProfileDoc = await BloodDonorProfile.create({
        userId: donorUser.id,
        fullName: 'Disposable Triage Donor',
        age: 28,
        gender: 'Female',
        bloodGroup: 'B+',
        phone: '+91 9876543210',
        email: donorUser.email,
        address: '100 Medical Testing Way',
        city: 'Prayagraj',
        availabilityStatus: 'Available',
        totalDonations: 0
      });

      appointmentDoc = await BloodDonorAppointment.create({
        donorId: donorProfileDoc._id,
        donorName: donorProfileDoc.fullName,
        donorAge: donorProfileDoc.age,
        bloodGroup: donorProfileDoc.bloodGroup,
        appointmentDate: '2026-12-10',
        appointmentTime: '10:00 AM - 11:00 AM',
        city: 'Prayagraj',
        contactNumber: donorProfileDoc.phone,
        status: 'Pending'
      });

      assert.ok(donorProfileDoc._id);
      assert.ok(appointmentDoc._id);
      assert.equal(appointmentDoc.status, 'Pending');
    });

    it('Step 1.2: Submit patient pre-donation screening questionnaire', async () => {
      assertIsolatedDatabase();

      const { req, res, next } = createMockReqRes({
        user: donorUser,
        body: {
          appointmentId: appointmentDoc._id.toString(),
          questionnaireResponses: {
            hasChronicIllness: false,
            takingPrescriptionMedications: false,
            recentTravelHistory: false,
            recentTattoosOrPiercings: false,
            feelingWellToday: true,
            additionalDeclarationNotes: 'Donor reports feeling well with normal sleep and hydration.'
          }
        }
      });

      await submitScreeningQuestionnaire(req, res, next);

      assert.equal(res.statusCode, 201, `Expected 201 Created, got ${res.statusCode}: ${JSON.stringify(res.jsonData)}`);
      assert.ok(res.jsonData.success);
      assert.ok(res.jsonData.screening, 'Response should contain screening object');
      assert.equal(res.jsonData.screening.eligibilityStatus, 'Pending');

      assessmentId = res.jsonData.screening.id;
      assert.ok(assessmentId, 'Assessment ID must be defined');

      // Verify DB persistence
      const saved = await BloodDonorEligibilityAssessment.findById(assessmentId);
      assert.ok(saved);
      assert.equal(saved.eligibilityStatus, 'Pending');
      assert.equal(saved.finalizedAt, null);
    });

    it('Step 1.3: Reject unauthorized roles (patient & admin) from finalizing assessment', async () => {
      assertIsolatedDatabase();

      // Test Patient role rejection
      const { req: patientReq, res: patientRes, next: patientNext } = createMockReqRes({
        user: { id: donorUser.id, role: 'patient' },
        params: { id: assessmentId },
        body: {
          eligibilityStatus: 'Eligible',
          decisionRationale: 'Unauthorized patient self-approval attempt.'
        }
      });
      await submitEligibilityDecision(patientReq, patientRes, patientNext);
      assert.equal(patientRes.statusCode, 403, 'Should reject patient role with 403 Forbidden');

      // Test Admin role rejection (strict clinical role requirement: Doctor ONLY)
      const { req: adminReq, res: adminRes, next: adminNext } = createMockReqRes({
        user: { id: new mongoose.Types.ObjectId().toString(), role: 'admin' },
        params: { id: assessmentId },
        body: {
          eligibilityStatus: 'Eligible',
          decisionRationale: 'Administrative sign-off attempt.'
        }
      });
      await submitEligibilityDecision(adminReq, adminRes, adminNext);
      assert.equal(adminRes.statusCode, 403, 'Should reject admin role with 403 Forbidden');
    });

    it('Step 1.4: Reject unverified doctor from finalizing assessment', async () => {
      assertIsolatedDatabase();

      const unverifiedDoc = await BloodDonorDoctor.create({
        fullName: 'Dr. Pending Verification',
        email: `unverified.doc.${Date.now()}@test.edu`,
        password: 'Password123!',
        specialization: 'Internal Medicine',
        licenseNumber: `LIC-UNVER-${Date.now()}`,
        verificationStatus: 'Pending'
      });

      const { req, res, next } = createMockReqRes({
        user: { id: unverifiedDoc._id.toString(), role: 'doctor' },
        params: { id: assessmentId },
        body: {
          eligibilityStatus: 'Eligible',
          decisionRationale: 'Triage assessment sign-off.'
        }
      });
      await submitEligibilityDecision(req, res, next);
      assert.equal(res.statusCode, 403, 'Should reject unverified doctor with 403 Forbidden');
    });

    it('Step 1.5: Authenticated verified doctor submits vitals and finalizes eligibility decision as Eligible', async () => {
      assertIsolatedDatabase();

      const { req, res, next } = createMockReqRes({
        user: { id: verifiedDoctorDoc._id.toString(), role: 'doctor' },
        params: { id: assessmentId },
        body: {
          eligibilityStatus: 'Eligible',
          decisionRationale: 'Physician physical examination complete. Donor vital signs and screening within clinical limits.',
          clinicalMeasurements: {
            hemoglobinGdl: 14.5,
            weightKg: 68.0,
            systolicBp: 118,
            diastolicBp: 78,
            pulseBpm: 72,
            temperatureCelsius: 36.6
          }
        }
      });

      await submitEligibilityDecision(req, res, next);

      assert.equal(res.statusCode, 200, `Expected 200 OK, got ${res.statusCode}: ${JSON.stringify(res.jsonData)}`);
      assert.ok(res.jsonData.success);
      assert.ok(res.jsonData.screening);
      assert.equal(res.jsonData.screening.eligibilityStatus, 'Eligible');

      // Verify DB persistence of clinical review data
      const finalized = await BloodDonorEligibilityAssessment.findById(assessmentId);
      assert.equal(finalized.eligibilityStatus, 'Eligible');
      assert.ok(finalized.finalizedAt instanceof Date);
      assert.equal(finalized.doctorName, verifiedDoctorDoc.fullName);
      assert.equal(finalized.clinicalMeasurements.hemoglobinGdl, 14.5);
      assert.equal(finalized.clinicalMeasurements.systolicBp, 118);
    });

    it('Step 1.6: Verify immutability of finalized assessment (rejects second decision with 409 Conflict)', async () => {
      assertIsolatedDatabase();

      const { req, res, next } = createMockReqRes({
        user: { id: verifiedDoctorDoc._id.toString(), role: 'doctor' },
        params: { id: assessmentId },
        body: {
          eligibilityStatus: 'Permanently Ineligible',
          decisionRationale: 'Attempt to overwrite immutable finalized record.'
        }
      });

      await submitEligibilityDecision(req, res, next);
      assert.equal(res.statusCode, 409, 'Should return 409 Conflict when attempting to re-finalize an already finalized assessment');
      assert.match(res.jsonData.message, /already been finalized/i);
    });
  });

  /* ==========================================================================
     WORKFLOW 2: Donation Completion ACID Transaction Verification
     ========================================================================== */
  describe('Workflow 2 — Donation Completion ACID Transaction', () => {
    let donorProfileDoc;
    let centerDoc;
    let confirmedAptDoc;
    let createdRecordId;

    it('Step 2.1: Create disposable donor, verified center, Confirmed appointment, and Eligible assessment', async () => {
      assertIsolatedDatabase();

      // 1. Disposable Donor Profile
      donorProfileDoc = await BloodDonorProfile.create({
        userId: new mongoose.Types.ObjectId().toString(),
        fullName: 'ACID Test Voluntary Donor',
        age: 32,
        gender: 'Male',
        bloodGroup: 'O+',
        phone: '+91 9988776655',
        email: `acid.donor.${Date.now()}@test.edu`,
        address: '200 Transfusion Blvd',
        city: 'Prayagraj',
        availabilityStatus: 'Available',
        totalDonations: 0,
        lastDonationDate: null
      });

      // 2. Disposable Verified Center
      centerDoc = await BloodDonationCenter.create({
        centerName: 'Prayagraj Regional Transfusion Center (Test)',
        centerCode: `CEN-TEST-${Date.now()}`,
        address: '404 Academic Medical Campus',
        city: 'Prayagraj',
        contactNumber: '+91 9026557234',
        verificationStatus: 'Verified'
      });

      // 3. Disposable Confirmed Appointment
      confirmedAptDoc = await BloodDonorAppointment.create({
        donorId: donorProfileDoc._id,
        donorName: donorProfileDoc.fullName,
        donorAge: donorProfileDoc.age,
        bloodGroup: donorProfileDoc.bloodGroup,
        appointmentDate: '2026-12-05',
        appointmentTime: '09:00 AM - 10:00 AM',
        city: 'Prayagraj',
        contactNumber: donorProfileDoc.phone,
        status: 'Confirmed',
        recommendedCenter: centerDoc._id,
        doctorRecommendation: {
          centerId: centerDoc._id,
          centerName: centerDoc.centerName,
          address: centerDoc.address,
          city: centerDoc.city,
          contactNumber: centerDoc.contactNumber,
          appointmentDate: '2026-12-05',
          appointmentTime: '09:00 AM - 10:00 AM',
          doctorNotes: 'Cleared for standard whole blood donation.'
        }
      });

      // 4. Clinical Eligibility Assessment (Mandatory Prerequisite Guard in bloodDonationRecord.controller.js)
      await BloodDonorEligibilityAssessment.create({
        donorId: donorProfileDoc._id,
        appointmentId: confirmedAptDoc._id,
        eligibilityStatus: 'Eligible',
        decisionRationale: 'Donor vitals and screening cleared for whole blood donation.',
        doctorId: verifiedDoctorDoc._id,
        doctorName: verifiedDoctorDoc.fullName,
        doctorLicenseNumber: verifiedDoctorDoc.licenseNumber,
        clinicalMeasurements: {
          hemoglobinGdl: 14.0,
          weightKg: 72.0,
          systolicBp: 120,
          diastolicBp: 80,
          pulseBpm: 70,
          temperatureCelsius: 36.5
        },
        finalizedAt: new Date()
      });

      assert.ok(donorProfileDoc._id);
      assert.ok(centerDoc._id);
      assert.ok(confirmedAptDoc._id);
      assert.equal(confirmedAptDoc.status, 'Confirmed');
    });

    it('Step 2.2: Execute createDonationRecord controller and commit ACID transaction', async () => {
      assertIsolatedDatabase();

      const doctorUser = {
        id: verifiedDoctorDoc._id.toString(),
        role: 'doctor',
        account: {
          fullName: verifiedDoctorDoc.fullName,
          licenseNumber: verifiedDoctorDoc.licenseNumber
        }
      };

      const { req, res, next } = createMockReqRes({
        user: doctorUser,
        body: {
          appointmentId: confirmedAptDoc._id.toString(),
          unitsDonated: '1 Unit (450 mL)',
          donationDate: '2026-12-05',
          notes: 'Standard voluntary whole blood donation. No adverse reactions observed.'
        }
      });

      await createDonationRecord(req, res, next);

      assert.equal(res.statusCode, 201, `Expected 201 Created, got ${res.statusCode}: ${JSON.stringify(res.jsonData)}`);
      assert.ok(res.jsonData.record, 'Response should contain created record object');
      assert.equal(res.jsonData.appointment.status, 'Completed');

      createdRecordId = res.jsonData.record.id;
    });

    it('Step 2.3: Verify atomic multi-document persistence across collections', async () => {
      assertIsolatedDatabase();

      // 1. Verify BloodDonationRecord in DB
      const recordInDb = await BloodDonationRecord.findById(createdRecordId);
      assert.ok(recordInDb, 'BloodDonationRecord document must exist in database');
      assert.equal(recordInDb.appointmentId.toString(), confirmedAptDoc._id.toString());
      assert.equal(recordInDb.donorId.toString(), donorProfileDoc._id.toString());
      assert.equal(recordInDb.centerId.toString(), centerDoc._id.toString());
      assert.equal(recordInDb.unitsDonated, '1 Unit (450 mL)');
      assert.equal(recordInDb.recordedBy, `${verifiedDoctorDoc.fullName} (${verifiedDoctorDoc.licenseNumber})`);

      // 2. Verify Appointment status transition to 'Completed'
      const updatedApt = await BloodDonorAppointment.findById(confirmedAptDoc._id);
      assert.equal(updatedApt.status, 'Completed');

      // 3. Verify Donor Profile totalDonations incremented exactly once (0 -> 1)
      const updatedDonor = await BloodDonorProfile.findById(donorProfileDoc._id);
      assert.equal(updatedDonor.totalDonations, 1, 'Donor totalDonations must increment from 0 to 1');
      assert.equal(updatedDonor.lastDonationDate, '2026-12-05');
    });

    it('Step 2.4: Reject duplicate completion attempt on Completed appointment', async () => {
      assertIsolatedDatabase();

      const doctorUser = {
        id: verifiedDoctorDoc._id.toString(),
        role: 'doctor',
        account: {
          fullName: verifiedDoctorDoc.fullName,
          licenseNumber: verifiedDoctorDoc.licenseNumber
        }
      };

      const { req, res, next } = createMockReqRes({
        user: doctorUser,
        body: {
          appointmentId: confirmedAptDoc._id.toString(),
          unitsDonated: '1 Unit (450 mL)'
        }
      });

      await createDonationRecord(req, res, next);

      // Should be rejected because appointment is already in 'Completed' status
      assert.equal(res.statusCode, 400, 'Duplicate completion must be rejected with 400 Bad Request');
      assert.match(res.jsonData.message, /Only appointments in 'Confirmed' status can be processed|already been completed/i);

      // Verify donor totalDonations was NOT incremented again (must stay 1)
      const donorAfterDuplicate = await BloodDonorProfile.findById(donorProfileDoc._id);
      assert.equal(donorAfterDuplicate.totalDonations, 1, 'Donor count must not increment on rejected duplicate');
    });

    it('Step 2.5: Verify rollback behavior when transaction aborts due to unverified center', async () => {
      assertIsolatedDatabase();

      // Create an unverified center
      const unverifiedCenter = await BloodDonationCenter.create({
        centerName: 'Unverified Testing Center',
        centerCode: `CEN-UNVER-${Date.now()}`,
        address: '500 Test Rd',
        city: 'Prayagraj',
        contactNumber: '+91 9999988888',
        verificationStatus: 'Pending' // Unverified!
      });

      // Create appointment associated with unverified center
      const unverifiedCenterApt = await BloodDonorAppointment.create({
        donorId: donorProfileDoc._id,
        donorName: donorProfileDoc.fullName,
        donorAge: donorProfileDoc.age,
        bloodGroup: donorProfileDoc.bloodGroup,
        appointmentDate: '2026-12-12',
        appointmentTime: '11:00 AM - 12:00 PM',
        city: 'Prayagraj',
        contactNumber: donorProfileDoc.phone,
        status: 'Confirmed',
        recommendedCenter: unverifiedCenter._id
      });

      // Create Eligible assessment for unverifiedCenterApt
      await BloodDonorEligibilityAssessment.create({
        donorId: donorProfileDoc._id,
        appointmentId: unverifiedCenterApt._id,
        eligibilityStatus: 'Eligible',
        decisionRationale: 'Assessment passed.',
        doctorId: verifiedDoctorDoc._id,
        doctorName: verifiedDoctorDoc.fullName,
        clinicalMeasurements: { hemoglobinGdl: 14.2 },
        finalizedAt: new Date()
      });

      const donorBefore = await BloodDonorProfile.findById(donorProfileDoc._id);
      const donorDonationsBefore = donorBefore.totalDonations;

      const doctorUser = {
        id: verifiedDoctorDoc._id.toString(),
        role: 'doctor',
        account: { fullName: verifiedDoctorDoc.fullName }
      };

      const { req, res, next } = createMockReqRes({
        user: doctorUser,
        body: {
          appointmentId: unverifiedCenterApt._id.toString(),
          unitsDonated: '1 Unit (450 mL)'
        }
      });

      await createDonationRecord(req, res, next);

      // Transaction must fail with 400 Bad Request because center is unverified
      assert.equal(res.statusCode, 400, 'Must reject with 400 when donation center is unverified');
      assert.match(res.jsonData.message, /not verified/i);

      // VERIFY ROLLBACK ATOMICITY:
      // 1. Appointment status must still be 'Confirmed'
      const aptAfterAbort = await BloodDonorAppointment.findById(unverifiedCenterApt._id);
      assert.equal(aptAfterAbort.status, 'Confirmed', 'Appointment status must not change on aborted transaction');
      assert.ok(!aptAfterAbort.donationRecordId, 'Appointment donationRecordId must be unset on aborted transaction');

      // 2. Donor totalDonations must remain unchanged
      const donorAfterAbort = await BloodDonorProfile.findById(donorProfileDoc._id);
      assert.equal(donorAfterAbort.totalDonations, donorDonationsBefore, 'Donor donation counter must remain unchanged');

      // 3. No orphan BloodDonationRecord must exist for this appointment
      const orphanRecord = await BloodDonationRecord.findOne({ appointmentId: unverifiedCenterApt._id });
      assert.equal(orphanRecord, null, 'No orphaned donation record must be written on aborted transaction');
    });
  });
});
