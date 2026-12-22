/**
 * Phase D.5B Verification: Patient Pre-Donation Screening Questionnaire UI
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

console.log('--- Phase D.5B Patient Pre-Donation Screening Verification ---');

// 1. Verify PreDonationScreening.jsx existence & contents
const pagePath = path.resolve('src/blood-donor/pages/PreDonationScreening.jsx');
assert(fs.existsSync(pagePath), 'PreDonationScreening.jsx file exists');

const pageSource = fs.readFileSync(pagePath, 'utf8');

// Exact backend questionnaire fields
assert(pageSource.includes('hasChronicIllness'), 'PreDonationScreening contains hasChronicIllness field');
assert(pageSource.includes('takingPrescriptionMedications'), 'PreDonationScreening contains takingPrescriptionMedications field');
assert(pageSource.includes('recentTravelHistory'), 'PreDonationScreening contains recentTravelHistory field');
assert(pageSource.includes('recentTattoosOrPiercings'), 'PreDonationScreening contains recentTattoosOrPiercings field');
assert(pageSource.includes('feelingWellToday'), 'PreDonationScreening contains feelingWellToday field');
assert(pageSource.includes('additionalDeclarationNotes'), 'PreDonationScreening contains additionalDeclarationNotes field');

// No silent defaults (null initial values)
assert(pageSource.includes('hasChronicIllness: null') && pageSource.includes('feelingWellToday: null'), 'PreDonationScreening initializes boolean answers to null without silent defaults');

// 1000 character maximum
assert(pageSource.includes('1000') && pageSource.includes('additionalNotes.length'), 'PreDonationScreening enforces 1000 char maximum and renders counter');

// Appointment selection
assert(pageSource.includes('selectedAppointmentId') && pageSource.includes('compatibleAppointments'), 'PreDonationScreening provides appointment selection from compatible appointments');

// Context & API usage
assert(pageSource.includes('submitScreeningQuestionnaire'), 'PreDonationScreening uses submitScreeningQuestionnaire context handler');
assert(pageSource.includes('loadMyLatestScreening'), 'PreDonationScreening uses loadMyLatestScreening context handler');
assert(pageSource.includes('myLatestScreening'), 'PreDonationScreening reads myLatestScreening from context');

// Pending & Status display
assert(pageSource.includes('Pending Assessment'), 'PreDonationScreening displays Pending Assessment state');
assert(pageSource.includes('Educational Demo Guidance — Not a Medical Diagnosis'), 'PreDonationScreening displays required clinical disclaimer');

// No localStorage leak
assert(!pageSource.includes('localStorage.setItem'), 'PreDonationScreening does not store questionnaire responses in localStorage');

// 2. Verify App.jsx route wiring
const appPath = path.resolve('src/App.jsx');
const appSource = fs.readFileSync(appPath, 'utf8');
assert(appSource.includes("import PreDonationScreening from './blood-donor/pages/PreDonationScreening'"), 'App.jsx imports PreDonationScreening');
assert(appSource.includes('path="screening"') && appSource.includes('element={<PreDonationScreening />}'), 'App.jsx mounts screening route under patient dashboard');

// 3. Verify DonorDashboardLayout.jsx navigation
const layoutPath = path.resolve('src/blood-donor/layout/DonorDashboardLayout.jsx');
const layoutSource = fs.readFileSync(layoutPath, 'utf8');
assert(layoutSource.includes('/blood-donor/dashboard/screening'), 'DonorDashboardLayout includes NavLink for /screening');
assert(layoutSource.includes('Pre-Donation Screening'), 'DonorDashboardLayout includes "Pre-Donation Screening" text in navigation');
assert(layoutSource.includes("path.includes('/screening')"), 'DonorDashboardLayout getPageMeta handles /screening pathname');

// 4. Verify MyAppointments.jsx integration
const appointmentsPath = path.resolve('src/blood-donor/pages/MyAppointments.jsx');
const appointmentsSource = fs.readFileSync(appointmentsPath, 'utf8');
assert(appointmentsSource.includes('myLatestScreening'), 'MyAppointments accesses myLatestScreening from context');
assert(appointmentsSource.includes('/blood-donor/dashboard/screening?appointmentId='), 'MyAppointments provides direct link to pre-donation screening for appointments');

console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log('All Phase D.5B checks successfully PASSED!');
  process.exit(0);
}
