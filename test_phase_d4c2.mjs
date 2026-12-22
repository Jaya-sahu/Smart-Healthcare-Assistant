/**
 * Phase D.4C.2 Verification: Removal of Demo Clinical Data from Doctor Donor Details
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

console.log('--- Phase D.4C.2 Verification: Clean Doctor Donor Details ---');

const donorDetailsPath = path.resolve('src/blood-donor/doctor/pages/DonorDetails.jsx');
assert(fs.existsSync(donorDetailsPath), 'DonorDetails.jsx file exists');

const source = fs.readFileSync(donorDetailsPath, 'utf8');

// 1. Verify all demo clinical strings and hardcoded donor IDs are completely eliminated
assert(!source.includes('DNR-001'), 'No DNR-001 demo donor ID in DonorDetails.jsx');
assert(!source.includes('DNR-002'), 'No DNR-002 demo donor ID in DonorDetails.jsx');
assert(!source.includes('DNR-003'), 'No DNR-003 demo donor ID in DonorDetails.jsx');
assert(!source.includes('DNR-004'), 'No DNR-004 demo donor ID in DonorDetails.jsx');
assert(!source.includes('healthDeclaration'), 'No healthDeclaration property or fallback in DonorDetails.jsx');
assert(!source.includes('Clinical Demo'), 'No "Clinical Demo" marker in DonorDetails.jsx');
assert(!source.includes('13.8 g/dL'), 'No hardcoded fake hemoglobin (13.8 g/dL) in DonorDetails.jsx');
assert(!source.includes('Priority Universal Donor'), 'No fake eligibility standing labels in DonorDetails.jsx');

// 2. Verify real data derivation from context
assert(source.includes('doctorAppointments'), 'DonorDetails uses doctorAppointments from context');
assert(source.includes('screeningList'), 'DonorDetails uses screeningList from context');
assert(source.includes('loadDonorScreeningHistory'), 'DonorDetails loads donor screening history');
assert(source.includes('screeningHistory'), 'DonorDetails renders authentic screeningHistory');

// 3. Verify required empty states and missing data strings
assert(source.includes('No registered donors found.'), 'DonorDetails includes empty directory state message');
assert(source.includes('No recorded screening assessments on file.'), 'DonorDetails includes exact empty assessment history message');
assert(source.includes('Not provided.'), 'DonorDetails displays "Not provided." for missing measurements and fields');

console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log('All Phase D.4C.2 checks successfully PASSED!');
  process.exit(0);
}
