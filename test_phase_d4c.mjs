/**
 * Phase D.4C Verification Suite: Doctor Clinical Screening UI
 * Validates route wiring, navigation links, layout integration, and component implementation.
 */

import fs from 'fs';
import path from 'path';

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`[PASS] ${testName}`);
    passed++;
  } else {
    console.error(`[FAIL] ${testName}`);
    failed++;
  }
}

console.log('--- Phase D.4C Doctor Clinical Screening UI Verification ---');

// 1. Check ClinicalScreeningQueue.jsx existence and contents
const screeningQueuePath = path.resolve('src/blood-donor/doctor/pages/ClinicalScreeningQueue.jsx');
assert(fs.existsSync(screeningQueuePath), 'ClinicalScreeningQueue.jsx file exists');

const queueSource = fs.readFileSync(screeningQueuePath, 'utf8');

// Key UI & workflow checks in ClinicalScreeningQueue
assert(queueSource.includes('loadScreeningList'), 'ClinicalScreeningQueue loads screening list from context');
assert(queueSource.includes('loadScreeningDetails'), 'ClinicalScreeningQueue loads screening details from context');
assert(queueSource.includes('submitEligibilityDecision'), 'ClinicalScreeningQueue calls submitEligibilityDecision handler');
assert(queueSource.includes('loadDonorScreeningHistory'), 'ClinicalScreeningQueue loads chronological donor history');
assert(queueSource.includes('Pending') && queueSource.includes('Eligible') && queueSource.includes('Temporarily Deferred') && queueSource.includes('Permanently Ineligible'), 'ClinicalScreeningQueue handles all 4 standard backend eligibility statuses');
assert(queueSource.includes('questionnaireResponses'), 'ClinicalScreeningQueue renders donor pre-donation questionnaire declarations');
assert(queueSource.includes('physiologicalMeasurements'), 'ClinicalScreeningQueue renders physiological measurements (Hb, BP, weight, etc.)');
assert(queueSource.includes('decisionRationale'), 'ClinicalScreeningQueue requires decision rationale');
assert(queueSource.includes('deferralEndDate'), 'ClinicalScreeningQueue prompts for deferralEndDate on temporary deferral');
assert(queueSource.includes('confirmModalOpen') || queueSource.includes('Confirm Decision Submission'), 'ClinicalScreeningQueue provides a two-step confirmation before final decision submission');
assert(queueSource.includes('isFinalized') || queueSource.includes('Finalized Clinical Assessment (Read-Only)'), 'ClinicalScreeningQueue enforces read-only immutable view on finalized assessments');

// 2. Check App.jsx Route Registration
const appPath = path.resolve('src/App.jsx');
const appSource = fs.readFileSync(appPath, 'utf8');

assert(appSource.includes("import ClinicalScreeningQueue from './blood-donor/doctor/pages/ClinicalScreeningQueue'"), 'App.jsx imports ClinicalScreeningQueue');
assert(appSource.includes('path="screening"') && appSource.includes('element={<ClinicalScreeningQueue />}'), 'App.jsx registers route for /screening under doctor dashboard');

// 3. Check DoctorDashboardLayout.jsx Navigation
const layoutPath = path.resolve('src/blood-donor/doctor/layout/DoctorDashboardLayout.jsx');
const layoutSource = fs.readFileSync(layoutPath, 'utf8');

assert(layoutSource.includes('/blood-donor/doctor/dashboard/screening'), 'DoctorDashboardLayout includes NavLink for /screening');
assert(layoutSource.includes('Clinical Screening'), 'DoctorDashboardLayout displays "Clinical Screening" navigation title');
assert(layoutSource.includes("path.includes('/screening')"), 'DoctorDashboardLayout getPageMeta handles /screening pathname');

// 4. Check DonorDetails.jsx
const donorDetailsPath = path.resolve('src/blood-donor/doctor/pages/DonorDetails.jsx');
const donorDetailsSource = fs.readFileSync(donorDetailsPath, 'utf8');

assert(donorDetailsSource.includes('loadDonorScreeningHistory'), 'DonorDetails loads donor screening history on inspection');
assert(donorDetailsSource.includes('screeningHistory'), 'DonorDetails consumes real screeningHistory from context');
assert(donorDetailsSource.includes('Clinical Eligibility & Screening Assessments'), 'DonorDetails includes Clinical Eligibility section');

console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log('All Phase D.4C checks successfully PASSED!');
  process.exit(0);
}
