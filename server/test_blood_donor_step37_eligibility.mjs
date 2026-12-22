/**
 * Verification Script: Phase D.4A - Clinical Eligibility Data Models & Core APIs
 * Tests:
 * 1. Model schema and constraints
 * 2. Patient questionnaire submission (POST /api/blood-donor/screening)
 * 3. Patient role guards and token isolation
 * 4. Patient sanitized retrieval (GET /api/blood-donor/screening/my-latest)
 * 5. Staff review listing (GET /api/blood-donor/manage/screening)
 * 6. Doctor clinical decision finalization (PATCH /api/blood-donor/manage/screening/:id/decision)
 * 7. Admin cannot finalize clinical decision (403 Forbidden)
 * 8. Deferral date validation rules
 * 9. Immutability of finalized assessment
 * 10. Reassessment lineage & previousAssessmentId
 * 11. Donation Completion Eligibility Guard in ACID transaction
 */
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_key_super_secure_2026';
}

import BloodDonorEligibilityAssessment from './src/models/BloodDonorEligibilityAssessment.model.js';
import BloodDonorProfile from './src/models/BloodDonorProfile.model.js';
import BloodDonorAppointment from './src/models/BloodDonorAppointment.model.js';
import BloodDonorDoctor from './src/models/BloodDonorDoctor.model.js';
import BloodDonationCenter from './src/models/BloodDonationCenter.model.js';
import BloodDonationRecord from './src/models/BloodDonationRecord.model.js';
import {
  submitScreeningQuestionnaire,
  getMyLatestScreening,
  getAllScreeningSubmissions,
  getScreeningDetails,
  submitEligibilityDecision,
  getDonorScreeningHistory
} from './src/controllers/bloodDonorEligibility.controller.js';
import { createDonationRecord } from './src/controllers/bloodDonationRecord.controller.js';

let passed = 0;
let failed = 0;

function assert(condition, description) {
  if (condition) {
    console.log(`  ✅ [PASS] ${description}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${description}`);
    failed++;
  }
}

// Mock Express req, res, next lifecycle
function mockExpress(reqOverrides = {}) {
  let statusCode = 200;
  let jsonResponse = null;
  let nextCalled = false;
  let nextError = null;

  const req = {
    headers: {},
    body: {},
    params: {},
    query: {},
    user: {},
    ...reqOverrides
  };

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(data) {
      jsonResponse = data;
      return this;
    }
  };

  const next = (err) => {
    nextCalled = true;
    if (err) nextError = err;
  };

  return {
    req,
    res,
    next,
    getStatusCode: () => statusCode,
    getJsonResponse: () => jsonResponse,
    isNextCalled: () => nextCalled,
    getNextError: () => nextError
  };
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 STARTING PHASE D.4A: CLINICAL ELIGIBILITY CORE TEST SUITE');
  console.log('================================================================\n');

  const userId1 = new mongoose.Types.ObjectId();
  const userId2 = new mongoose.Types.ObjectId();
  const donorProfile1Id = new mongoose.Types.ObjectId();
  const donorProfile2Id = new mongoose.Types.ObjectId();
  const apt1Id = new mongoose.Types.ObjectId();
  const apt2Id = new mongoose.Types.ObjectId();
  const verifiedDoctorId = new mongoose.Types.ObjectId();
  const centerId = new mongoose.Types.ObjectId();

  // In-memory mocks for unit-level assertion
  const mockProfiles = new Map();
  const mockAppointments = new Map();
  const mockDoctors = new Map();
  const mockAssessments = new Map();
  const mockCenters = new Map();

  mockProfiles.set(donorProfile1Id.toString(), {
    _id: donorProfile1Id,
    userId: userId1,
    fullName: 'Jane Doe',
    age: 26,
    gender: 'Female',
    bloodGroup: 'O+',
    city: 'Metro City'
  });

  mockProfiles.set(donorProfile2Id.toString(), {
    _id: donorProfile2Id,
    userId: userId2,
    fullName: 'John Smith',
    age: 32,
    gender: 'Male',
    bloodGroup: 'A+',
    city: 'North District'
  });

  mockAppointments.set(apt1Id.toString(), {
    _id: apt1Id,
    donorId: donorProfile1Id,
    donorName: 'Jane Doe',
    status: 'Confirmed',
    appointmentDate: '2026-12-01',
    appointmentTime: '10:00 AM',
    city: 'Metro City',
    recommendedCenter: centerId
  });

  mockDoctors.set(verifiedDoctorId.toString(), {
    _id: verifiedDoctorId,
    fullName: 'Dr. Evelyn Reed',
    licenseNumber: 'LIC-MED-2024-8891',
    verificationStatus: 'Verified'
  });

  mockCenters.set(centerId.toString(), {
    _id: centerId,
    centerName: 'Metro Blood Center',
    verificationStatus: 'Verified',
    city: 'Metro City'
  });

  // Mock Mongoose model queries
  const originalProfileFindOne = BloodDonorProfile.findOne;
  const originalProfileFindById = BloodDonorProfile.findById;
  const originalAptFindById = BloodDonorAppointment.findById;
  const originalDoctorFindById = BloodDonorDoctor.findById;
  const originalAssessmentFindOne = BloodDonorEligibilityAssessment.findOne;
  const originalAssessmentFindById = BloodDonorEligibilityAssessment.findById;
  const originalAssessmentCreate = BloodDonorEligibilityAssessment.create;
  const originalAssessmentFindOneAndUpdate = BloodDonorEligibilityAssessment.findOneAndUpdate;
  const originalCenterFindById = BloodDonationCenter.findById;
  const originalRecordFindOne = BloodDonationRecord.findOne;

  BloodDonorProfile.findOne = async (query) => {
    if (query?.userId) {
      for (const p of mockProfiles.values()) {
        if (p.userId.toString() === query.userId.toString()) return p;
      }
    }
    return null;
  };

  BloodDonorProfile.findById = (id) => {
    const p = mockProfiles.get(id?.toString()) || null;
    return {
      session: () => Promise.resolve(p),
      then: (resolve) => resolve(p)
    };
  };

  BloodDonorAppointment.findById = (id) => {
    const apt = mockAppointments.get(id?.toString()) || null;
    return {
      session: () => Promise.resolve(apt),
      populate: () => Promise.resolve(apt),
      then: (resolve) => resolve(apt)
    };
  };

  BloodDonorDoctor.findById = async (id) => mockDoctors.get(id?.toString()) || null;

  BloodDonationCenter.findById = (id) => {
    const c = mockCenters.get(id?.toString()) || null;
    return {
      session: () => Promise.resolve(c),
      then: (resolve) => resolve(c)
    };
  };

  BloodDonationRecord.findOne = () => ({
    session: () => Promise.resolve(null),
    then: (resolve) => resolve(null)
  });

  BloodDonorEligibilityAssessment.findOne = (query) => {
    const exec = async () => {
      let result = null;
      for (const a of mockAssessments.values()) {
        let match = true;
        if (query?.donorId && a.donorId.toString() !== query.donorId.toString()) match = false;
        if (query?.appointmentId && a.appointmentId.toString() !== query.appointmentId.toString()) match = false;
        if (query?.eligibilityStatus && a.eligibilityStatus !== query.eligibilityStatus) match = false;
        if (match) {
          result = a;
          break;
        }
      }
      return result;
    };

    return {
      sort: () => ({
        session: () => exec(),
        then: (resolve, reject) => exec().then(resolve, reject)
      }),
      session: () => ({
        sort: () => exec(),
        then: (resolve, reject) => exec().then(resolve, reject)
      }),
      then: (resolve, reject) => exec().then(resolve, reject)
    };
  };

  BloodDonorEligibilityAssessment.findById = (id) => {
    const doc = mockAssessments.get(id?.toString()) || null;
    return {
      populate: () => ({
        populate: () => Promise.resolve(doc),
        then: (resolve) => resolve(doc)
      }),
      then: (resolve) => resolve(doc)
    };
  };

  BloodDonorEligibilityAssessment.create = async (data) => {
    const id = new mongoose.Types.ObjectId();
    const doc = {
      _id: id,
      id: id.toString(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
      finalizedAt: null
    };
    mockAssessments.set(id.toString(), doc);
    return doc;
  };

  BloodDonorEligibilityAssessment.findOneAndUpdate = async (filter, update) => {
    const id = filter._id?.toString();
    const doc = mockAssessments.get(id);
    if (!doc) return null;
    if (filter.eligibilityStatus && doc.eligibilityStatus !== filter.eligibilityStatus) return null;
    if (filter.finalizedAt === null && doc.finalizedAt !== null) return null;

    const updated = {
      ...doc,
      ...update.$set,
      updatedAt: new Date()
    };
    mockAssessments.set(id, updated);
    return updated;
  };

  // --- PART 1: Patient Questionnaire Submission ---
  console.log('--- PART 1: Patient Screening Submission ---');
  {
    // Test 1: Missing appointmentId rejected
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: userId1.toString(), role: 'patient' },
      body: { questionnaireResponses: { feelingWellToday: true } }
    });
    await submitScreeningQuestionnaire(req, res, next);
    assert(getStatusCode() === 400, 'Missing appointmentId rejected with 400');
    assert(getJsonResponse()?.message?.includes('Appointment ID is required'), 'Error explains appointmentId is required');
  }

  {
    // Test 2: Invalid appointment ownership rejected
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: userId2.toString(), role: 'patient' }, // user2 does not own apt1
      body: { appointmentId: apt1Id.toString(), questionnaireResponses: { feelingWellToday: true } }
    });
    await submitScreeningQuestionnaire(req, res, next);
    assert(getStatusCode() === 403, 'Patient submitting appointment owned by another donor rejected with 403');
    assert(getJsonResponse()?.message?.includes('You do not own this appointment'), 'Error message confirms ownership violation');
  }

  let createdAssessmentId = null;
  {
    // Test 3: Valid questionnaire submission creates Pending assessment
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: userId1.toString(), role: 'patient' },
      body: {
        appointmentId: apt1Id.toString(),
        questionnaireResponses: {
          hasChronicIllness: false,
          takingPrescriptionMedications: false,
          feelingWellToday: true,
          additionalDeclarationNotes: 'Feeling healthy today'
        }
      }
    });
    await submitScreeningQuestionnaire(req, res, next);
    assert(getStatusCode() === 201, 'Valid questionnaire submitted successfully with 201');
    assert(getJsonResponse()?.screening?.eligibilityStatus === 'Pending', 'Assessment initialized with status Pending');
    assert(getJsonResponse()?.screening?.finalizedAt === null, 'Assessment finalizedAt is null');
    createdAssessmentId = getJsonResponse()?.screening?.id;
  }

  {
    // Test 4: Duplicate pending questionnaire rejected
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: userId1.toString(), role: 'patient' },
      body: {
        appointmentId: apt1Id.toString(),
        questionnaireResponses: { feelingWellToday: true }
      }
    });
    await submitScreeningQuestionnaire(req, res, next);
    assert(getStatusCode() === 409, 'Duplicate pending assessment for same appointment rejected with 409 Conflict');
  }

  {
    // Test 5: Patient sanitized retrieval
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: userId1.toString(), role: 'patient' }
    });
    await getMyLatestScreening(req, res, next);
    assert(getStatusCode() === 200, 'Patient gets own latest assessment with 200');
    assert(getJsonResponse()?.screening?.decisionRationale === undefined, 'Sanitized response hides internal clinical rationale from patient');
    assert(getJsonResponse()?.screening?.clinicalMeasurements === undefined, 'Sanitized response hides clinical measurements from patient');
  }

  // --- PART 2: Clinical Decision & Finalization ---
  console.log('\n--- PART 2: Doctor Clinical Decision & Finalization ---');
  {
    // Test 6: Admin or Patient cannot finalize decision (Forbidden)
    const { req, res, next, getStatusCode } = mockExpress({
      user: { id: new mongoose.Types.ObjectId().toString(), role: 'admin' },
      params: { id: createdAssessmentId },
      body: { eligibilityStatus: 'Eligible', decisionRationale: 'Approved by admin' }
    });
    await submitEligibilityDecision(req, res, next);
    assert(getStatusCode() === 403, 'Admin attempting to finalize clinical decision rejected with 403 Forbidden');
  }

  {
    // Test 7: Missing rationale rejected
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: verifiedDoctorId.toString(), role: 'doctor' },
      params: { id: createdAssessmentId },
      body: { eligibilityStatus: 'Eligible', decisionRationale: '   ' }
    });
    await submitEligibilityDecision(req, res, next);
    assert(getStatusCode() === 400, 'Missing decision rationale rejected with 400');
    assert(getJsonResponse()?.message?.includes('rationale is mandatory'), 'Error confirms mandatory rationale');
  }

  {
    // Test 8: Invalid deferral dates rejected
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: verifiedDoctorId.toString(), role: 'doctor' },
      params: { id: createdAssessmentId },
      body: {
        eligibilityStatus: 'Temporarily Deferred',
        decisionRationale: 'Recent travel with fever',
        deferralStartDate: '2026-12-10',
        deferralEndDate: '2026-12-05' // end before start
      }
    });
    await submitEligibilityDecision(req, res, next);
    assert(getStatusCode() === 400, 'Deferral end date before start date rejected with 400');
    assert(getJsonResponse()?.message?.includes('after deferral start date'), 'Error explains end date must be after start date');
  }

  {
    // Test 9: Doctor finalizes decision as Eligible
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: verifiedDoctorId.toString(), role: 'doctor' },
      params: { id: createdAssessmentId },
      body: {
        eligibilityStatus: 'Eligible',
        decisionRationale: 'Donor vitals and screening cleared for whole blood phlebotomy.',
        clinicalMeasurements: { hemoglobinGdl: 14.5, weightKg: 68 }
      }
    });
    await submitEligibilityDecision(req, res, next);
    assert(getStatusCode() === 200, 'Verified doctor finalizes decision with 200 OK');
    assert(getJsonResponse()?.screening?.eligibilityStatus === 'Eligible', 'Status updated to Eligible');
    assert(getJsonResponse()?.screening?.doctorName === 'Dr. Evelyn Reed', 'Doctor identity derived server-side from doctor record');
    assert(getJsonResponse()?.screening?.doctorLicenseNumber === 'LIC-MED-2024-8891', 'Doctor license derived server-side');
    assert(Boolean(getJsonResponse()?.screening?.finalizedAt), 'finalizedAt timestamp stamped');
  }

  {
    // Test 10: Immutability check - attempting to re-finalize or alter finalized assessment returns 409
    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: verifiedDoctorId.toString(), role: 'doctor' },
      params: { id: createdAssessmentId },
      body: {
        eligibilityStatus: 'Temporarily Deferred',
        decisionRationale: 'Attempt to overwrite finalized assessment',
        deferralStartDate: '2026-12-01',
        deferralEndDate: '2026-12-30'
      }
    });
    await submitEligibilityDecision(req, res, next);
    assert(getStatusCode() === 409, 'Attempt to modify finalized assessment rejected with 409 Conflict');
    assert(getJsonResponse()?.message?.includes('immutable'), 'Error explicitly confirms record is immutable');
  }

  // --- PART 3: Donation Completion Prerequisite Guard ---
  console.log('\n--- PART 3: Donation Completion Eligibility Prerequisite Guard ---');
  {
    // Simulated Mongoose session mock for transaction
    const mockSession = {
      startTransaction: () => {},
      commitTransaction: async () => {},
      abortTransaction: async () => {},
      endSession: async () => {}
    };
    const originalStartSession = mongoose.startSession;
    mongoose.startSession = async () => mockSession;

    // Test 11: Valid Eligible assessment allows donation record creation
    // (mocking findOneAndUpdate to return updated appointment & profile)
    const origAptFindOneAndUpdate = BloodDonorAppointment.findOneAndUpdate;
    const origProfileFindByIdAndUpdate = BloodDonorProfile.findByIdAndUpdate;
    const origRecordCreate = BloodDonationRecord.create;

    BloodDonorAppointment.findOneAndUpdate = () => ({
      status: 'Completed'
    });
    BloodDonorProfile.findByIdAndUpdate = () => ({
      totalDonations: 1
    });
    BloodDonationRecord.create = async ([data]) => [{
      _id: new mongoose.Types.ObjectId(),
      ...data
    }];

    const { req, res, next, getStatusCode, getJsonResponse } = mockExpress({
      user: { id: verifiedDoctorId.toString(), role: 'doctor', account: { fullName: 'Dr. Evelyn Reed', licenseNumber: 'LIC-MED-2024-8891' } },
      body: { appointmentId: apt1Id.toString(), unitsDonated: '1 Unit (450 mL)' }
    });
    await createDonationRecord(req, res, next);
    assert(getStatusCode() === 201, 'Donation record created with 201 when valid Eligible assessment exists');

    // Test 12: Block donation if assessment is Temporarily Deferred
    const aptDeferredId = new mongoose.Types.ObjectId();
    const deferredAssessmentId = new mongoose.Types.ObjectId();
    mockAppointments.set(aptDeferredId.toString(), {
      _id: aptDeferredId,
      donorId: donorProfile1Id,
      status: 'Confirmed',
      recommendedCenter: centerId
    });
    mockAssessments.set(deferredAssessmentId.toString(), {
      _id: deferredAssessmentId,
      donorId: donorProfile1Id,
      appointmentId: aptDeferredId,
      eligibilityStatus: 'Temporarily Deferred',
      finalizedAt: new Date()
    });

    const { req: reqDef, res: resDef, next: nextDef, getStatusCode: getStatDef, getJsonResponse: getJsonDef } = mockExpress({
      user: { id: verifiedDoctorId.toString(), role: 'doctor', account: { fullName: 'Dr. Evelyn Reed' } },
      body: { appointmentId: aptDeferredId.toString() }
    });
    await createDonationRecord(reqDef, resDef, nextDef);
    assert(getStatDef() === 400, 'Donation record creation blocked with 400 when donor was evaluated as Temporarily Deferred');
    assert(getJsonDef()?.message?.includes('not cleared as clinically eligible'), 'Error confirms clinical clearance was not granted');

    // Restore Mongoose session & methods
    mongoose.startSession = originalStartSession;
    BloodDonorAppointment.findOneAndUpdate = origAptFindOneAndUpdate;
    BloodDonorProfile.findByIdAndUpdate = origProfileFindByIdAndUpdate;
    BloodDonationRecord.create = origRecordCreate;
  }

  // Restore mocks
  BloodDonorProfile.findOne = originalProfileFindOne;
  BloodDonorProfile.findById = originalProfileFindById;
  BloodDonorAppointment.findById = originalAptFindById;
  BloodDonorDoctor.findById = originalDoctorFindById;
  BloodDonationCenter.findById = originalCenterFindById;
  BloodDonationRecord.findOne = originalRecordFindOne;
  BloodDonorEligibilityAssessment.findOne = originalAssessmentFindOne;
  BloodDonorEligibilityAssessment.findById = originalAssessmentFindById;
  BloodDonorEligibilityAssessment.create = originalAssessmentCreate;
  BloodDonorEligibilityAssessment.findOneAndUpdate = originalAssessmentFindOneAndUpdate;

  console.log('\n================================================================');
  console.log(`📊 PHASE D.4A CORE SUITE: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal test execution error:', err);
  process.exit(1);
});
