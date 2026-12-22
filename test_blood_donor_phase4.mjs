import assert from 'assert';
import fs from 'fs';
import path from 'path';

console.log('===============================================================');
console.log('🧪 Starting Phase 4 Doctor Dashboard Verification Suite');
console.log('===============================================================');

const root = 'e:/Smart-Hospital';

// 1. Verify all expected Doctor Dashboard files exist
const expectedFiles = [
  'src/blood-donor/doctor/DoctorLogin.jsx',
  'src/blood-donor/doctor/DoctorLogin.css',
  'src/blood-donor/doctor/layout/DoctorDashboardLayout.jsx',
  'src/blood-donor/doctor/layout/DoctorDashboardLayout.css',
  'src/blood-donor/doctor/pages/DoctorPages.css',
  'src/blood-donor/doctor/pages/DoctorOverview.jsx',
  'src/blood-donor/doctor/pages/AppointmentRequests.jsx',
  'src/blood-donor/doctor/pages/AllAppointments.jsx',
  'src/blood-donor/doctor/pages/DonorDetails.jsx',
  'src/blood-donor/doctor/pages/RecommendCenter.jsx',
  'src/blood-donor/doctor/pages/DonationRecords.jsx',
  'src/blood-donor/doctor/pages/DoctorProfile.jsx'
];

console.log('\n--- 1. File Existence Checks ---');
expectedFiles.forEach((file) => {
  const fullPath = path.join(root, file);
  assert(fs.existsSync(fullPath), `Missing file: ${file}`);
  console.log(`  ✅ PASS: ${file} exists`);
});

// 2. Verify App.jsx routes for Doctor Portal
console.log('\n--- 2. App.jsx Route Registration Checks ---');
const appJsx = fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf-8');
const expectedRoutes = [
  'path="/blood-donor/doctor/login"',
  'path="/blood-donor/doctor/dashboard"',
  'path="requests"',
  'path="appointments"',
  'path="donors"',
  'path="recommend"',
  'path="records"',
  'path="profile"'
];

expectedRoutes.forEach((route) => {
  assert(appJsx.includes(route), `Route missing in App.jsx: ${route}`);
  console.log(`  ✅ PASS: Route ${route} registered in App.jsx`);
});

// 3. Verify DoctorLogin features
console.log('\n--- 3. DoctorLogin Component Verification ---');
const loginJsx = fs.readFileSync(path.join(root, 'src/blood-donor/doctor/DoctorLogin.jsx'), 'utf-8');
assert(loginJsx.includes('email'), 'Email field missing in DoctorLogin');
assert(loginJsx.includes('password'), 'Password field missing in DoctorLogin');
assert(loginJsx.includes('showPassword'), 'Password toggle missing in DoctorLogin');
assert(loginJsx.includes('Frontend Demonstration Mode'), 'Demo notice missing in DoctorLogin');
assert(loginJsx.includes('Fill Sample Doctor Credentials'), 'Quick fill missing in DoctorLogin');
console.log('  ✅ PASS: DoctorLogin has email, password, toggle, demo notice & sample credentials');

// 4. Verify DoctorOverview 5 summary cards
console.log('\n--- 4. DoctorOverview Stat Cards Verification ---');
const overviewJsx = fs.readFileSync(path.join(root, 'src/blood-donor/doctor/pages/DoctorOverview.jsx'), 'utf-8');
const expectedStats = [
  'totalRequests',
  'pendingRequests',
  'approvedAppointments',
  'rejectedRequests',
  'completedDonations'
];

expectedStats.forEach((stat) => {
  assert(overviewJsx.includes(stat), `Stat missing in DoctorOverview: ${stat}`);
  console.log(`  ✅ PASS: Stat card for "${stat}" verified in DoctorOverview`);
});

// 5. Verify AppointmentRequests search and filters
console.log('\n--- 5. AppointmentRequests Search & Filters Verification ---');
const requestsJsx = fs.readFileSync(path.join(root, 'src/blood-donor/doctor/pages/AppointmentRequests.jsx'), 'utf-8');
assert(requestsJsx.includes('searchQuery'), 'Search query missing in AppointmentRequests');
assert(requestsJsx.includes('bloodFilter'), 'Blood filter missing in AppointmentRequests');
assert(requestsJsx.includes('statusFilter'), 'Status filter missing in AppointmentRequests');
assert(requestsJsx.includes('cityFilter'), 'City filter missing in AppointmentRequests');
assert(requestsJsx.includes('rejectionReason'), 'Rejection rationale missing in AppointmentRequests');
console.log('  ✅ PASS: AppointmentRequests verified with search, 3 filters & clinical review/reject protocol');

// 6. Verify DonorDetails Privacy protection notice
console.log('\n--- 6. Donor Details & Privacy Protection Verification ---');
const detailsJsx = fs.readFileSync(path.join(root, 'src/blood-donor/doctor/pages/DonorDetails.jsx'), 'utf-8');
assert(detailsJsx.includes('Confidentiality'), 'Confidentiality notice missing in DonorDetails');
assert(detailsJsx.includes('healthDeclaration'), 'Health declaration missing in DonorDetails');
console.log('  ✅ PASS: DonorDetails has donor directory and medical confidentiality notice');

// 7. Verify RecommendCenter assignment capability
console.log('\n--- 7. RecommendCenter Functionality Verification ---');
const recommendJsx = fs.readFileSync(path.join(root, 'src/blood-donor/doctor/pages/RecommendCenter.jsx'), 'utf-8');
assert(recommendJsx.includes('verifiedCenters'), 'Verified centers list missing in RecommendCenter');
assert(recommendJsx.includes('recommendCenter'), 'Recommend handler missing in RecommendCenter');
console.log('  ✅ PASS: RecommendCenter verified with verified facilities and assignment handler');

console.log('\n===============================================================');
console.log('🎉 Phase 4 Doctor Dashboard Verification Complete: All Checks Passed!');
console.log('===============================================================');
