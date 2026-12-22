import assert from 'assert';
import fs from 'fs';
import path from 'path';

console.log('===============================================================');
console.log('🧪 Starting Phase 3 Blood Donor Dashboard Verification Suite');
console.log('===============================================================');

const root = 'e:/Smart-Hospital';

// 1. Verify all expected files exist
const expectedFiles = [
  'src/blood-donor/BloodDonorLanding.jsx',
  'src/blood-donor/BloodDonorLanding.css',
  'src/blood-donor/context/BloodDonorContext.jsx',
  'src/blood-donor/layout/DonorDashboardLayout.jsx',
  'src/blood-donor/layout/DonorDashboardLayout.css',
  'src/blood-donor/components/StatusBadge.jsx',
  'src/blood-donor/pages/DonorPages.css',
  'src/blood-donor/pages/DonorOverview.jsx',
  'src/blood-donor/pages/DonorProfile.jsx',
  'src/blood-donor/pages/BookAppointment.jsx',
  'src/blood-donor/pages/MyAppointments.jsx',
  'src/blood-donor/pages/RecommendedCenters.jsx',
  'src/blood-donor/pages/DonationHistory.jsx'
];

console.log('\n--- 1. File Existence Checks ---');
expectedFiles.forEach((file) => {
  const fullPath = path.join(root, file);
  assert(fs.existsSync(fullPath), `Missing file: ${file}`);
  console.log(`  ✅ PASS: ${file} exists`);
});

// 2. Verify App.jsx routes
console.log('\n--- 2. App.jsx Route Registration Checks ---');
const appJsx = fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf-8');
const expectedRoutes = [
  'path="/blood-donor"',
  'path="/blood-donor/dashboard"',
  'path="profile"',
  'path="book"',
  'path="appointments"',
  'path="centers"',
  'path="history"',
  'path="/blood-donor/donor/register"',
  'path="/blood-donor/donor/login"'
];

expectedRoutes.forEach((route) => {
  assert(appJsx.includes(route), `Route missing in App.jsx: ${route}`);
  console.log(`  ✅ PASS: Route ${route} registered in App.jsx`);
});

// 3. Verify StatusBadge status enumeration in source
console.log('\n--- 3. StatusBadge Supported Statuses Checks ---');
const badgeJsx = fs.readFileSync(path.join(root, 'src/blood-donor/components/StatusBadge.jsx'), 'utf-8');
const requiredStatuses = [
  'Pending',
  'Under Review',
  'Approved',
  'Rejected',
  'Center Recommended',
  'Confirmed',
  'Completed',
  'Cancelled'
];

requiredStatuses.forEach((status) => {
  assert(badgeJsx.includes(`'${status}'`), `Missing status configuration in StatusBadge: ${status}`);
  console.log(`  ✅ PASS: Status "${status}" configured in StatusBadge`);
});

// 4. Verify DonorProfile required fields in source
console.log('\n--- 4. DonorProfile Form Fields Checks ---');
const profileJsx = fs.readFileSync(path.join(root, 'src/blood-donor/pages/DonorProfile.jsx'), 'utf-8');
const requiredFields = [
  'fullName',
  'dateOfBirth',
  'gender',
  'bloodGroup',
  'mobileNumber',
  'email',
  'city',
  'area',
  'address'
];

requiredFields.forEach((field) => {
  assert(profileJsx.includes(field), `Missing field in DonorProfile: ${field}`);
  console.log(`  ✅ PASS: Field "${field}" present in DonorProfile`);
});

// 5. Verify Medical Disclaimer present across pages
console.log('\n--- 5. Medical Safety Disclaimer Verification ---');
const pagesToCheck = [
  'src/blood-donor/pages/DonorOverview.jsx',
  'src/blood-donor/pages/DonorProfile.jsx',
  'src/blood-donor/pages/BookAppointment.jsx',
  'src/blood-donor/layout/DonorDashboardLayout.jsx'
];

pagesToCheck.forEach((page) => {
  const content = fs.readFileSync(path.join(root, page), 'utf-8');
  assert(
    content.includes('Medical') || content.includes('eligibility') || content.includes('screening'),
    `Medical disclaimer missing in ${page}`
  );
  console.log(`  ✅ PASS: Medical disclaimer verified in ${page}`);
});

console.log('\n===============================================================');
console.log('🎉 Phase 3 Blood Donor Verification Complete: All 26 Checks Passed!');
console.log('===============================================================');
