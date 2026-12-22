import fs from 'fs';
import path from 'path';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

console.log('===============================================================');
console.log('🧪 Starting Phase 5 Admin Dashboard Verification Suite');
console.log('===============================================================');

// --- 1. File Existence Checks ---
console.log('\n--- 1. File Existence Checks ---');
const requiredFiles = [
  'src/blood-donor/admin/AdminLogin.jsx',
  'src/blood-donor/admin/AdminLogin.css',
  'src/blood-donor/admin/layout/AdminDashboardLayout.jsx',
  'src/blood-donor/admin/layout/AdminDashboardLayout.css',
  'src/blood-donor/admin/pages/AdminPages.css',
  'src/blood-donor/admin/pages/AdminOverview.jsx',
  'src/blood-donor/admin/pages/ManageDoctors.jsx',
  'src/blood-donor/admin/pages/ManageDonationCenters.jsx',
  'src/blood-donor/admin/pages/ManageDonors.jsx',
  'src/blood-donor/admin/pages/ManageAppointments.jsx',
  'src/blood-donor/admin/pages/DonationRecords.jsx',
  'src/blood-donor/admin/pages/AdminProfile.jsx'
];

requiredFiles.forEach((file) => {
  const exists = fs.existsSync(file);
  assert(exists, `${file} exists`);
});

// --- 2. BloodDonorContext Admin State & Methods Checks ---
console.log('\n--- 2. BloodDonorContext Admin Capabilities Checks ---');
const contextCode = fs.readFileSync('src/blood-donor/context/BloodDonorContext.jsx', 'utf-8');

assert(contextCode.includes('DEFAULT_ADMIN'), 'Context defines DEFAULT_ADMIN');
assert(contextCode.includes('INITIAL_DEMO_DOCTORS'), 'Context defines INITIAL_DEMO_DOCTORS');
assert(contextCode.includes('INITIAL_DEMO_CENTERS'), 'Context defines INITIAL_DEMO_CENTERS');
assert(contextCode.includes('INITIAL_DEMO_DONORS'), 'Context defines INITIAL_DEMO_DONORS');
assert(contextCode.includes('isAdminAuthenticated'), 'Context manages isAdminAuthenticated');
assert(contextCode.includes('adminLogin'), 'Context exports adminLogin handler');
assert(contextCode.includes('adminLogout'), 'Context exports adminLogout handler');
assert(contextCode.includes('updateAdminProfile'), 'Context exports updateAdminProfile handler');
assert(contextCode.includes('verifyDoctor'), 'Context exports verifyDoctor handler');
assert(contextCode.includes('addDonationCenter'), 'Context exports addDonationCenter handler');
assert(contextCode.includes('updateDonationCenter'), 'Context exports updateDonationCenter handler');
assert(contextCode.includes('verifyDonationCenter'), 'Context exports verifyDonationCenter handler');
assert(contextCode.includes('adminStats'), 'Context exports adminStats calculation');

// Verify 8 distinct stats in adminStats
const adminStatKeys = [
  'totalDoctors',
  'verifiedDoctors',
  'pendingDoctors',
  'totalCenters',
  'verifiedCentersCount',
  'totalDonors',
  'totalAppointments',
  'completedDonations'
];
adminStatKeys.forEach((statKey) => {
  assert(contextCode.includes(statKey), `adminStats includes "${statKey}"`);
});

// Check that verifiedCenters dynamically checks verification status
assert(
  contextCode.includes('c.status === \'Verified\' || c.isVerified'),
  'verifiedCenters is dynamically filtered for verified status'
);

// --- 3. App.jsx Route Registration Checks ---
console.log('\n--- 3. App.jsx Route Registration Checks ---');
const appCode = fs.readFileSync('src/App.jsx', 'utf-8');

assert(appCode.includes('path="/blood-donor/admin/login"'), 'Route /blood-donor/admin/login is registered');
assert(appCode.includes('path="/blood-donor/admin/dashboard"'), 'Route /blood-donor/admin/dashboard is registered');
assert(appCode.includes('path="doctors"'), 'Admin subroute "doctors" is registered');
assert(appCode.includes('path="centers"'), 'Admin subroute "centers" is registered');
assert(appCode.includes('path="donors"'), 'Admin subroute "donors" is registered');
assert(appCode.includes('path="appointments"'), 'Admin subroute "appointments" is registered');
assert(appCode.includes('path="records"'), 'Admin subroute "records" is registered');
assert(appCode.includes('path="profile"'), 'Admin subroute "profile" is registered');

// --- 4. AdminLogin Verification ---
console.log('\n--- 4. AdminLogin Verification ---');
const adminLoginCode = fs.readFileSync('src/blood-donor/admin/AdminLogin.jsx', 'utf-8');
assert(adminLoginCode.includes('adminLogin'), 'AdminLogin connects to adminLogin context handler');
assert(adminLoginCode.includes('showPassword'), 'AdminLogin has password visibility toggle');
assert(adminLoginCode.includes('Frontend Demonstration Mode'), 'AdminLogin has explicit frontend demo disclaimer');
assert(adminLoginCode.includes('admin@smarthospital.edu'), 'AdminLogin provides quick fill demo credentials');

// --- 5. AdminOverview Verification ---
console.log('\n--- 5. AdminOverview Verification ---');
const overviewCode = fs.readFileSync('src/blood-donor/admin/pages/AdminOverview.jsx', 'utf-8');
assert(overviewCode.includes('adminStats.totalDoctors'), 'AdminOverview displays Total Doctors');
assert(overviewCode.includes('adminStats.verifiedDoctors'), 'AdminOverview displays Verified Doctors');
assert(overviewCode.includes('adminStats.pendingDoctors'), 'AdminOverview displays Pending Doctors');
assert(overviewCode.includes('adminStats.totalCenters'), 'AdminOverview displays Total Centers');
assert(overviewCode.includes('adminStats.verifiedCentersCount'), 'AdminOverview displays Verified Centers');
assert(overviewCode.includes('adminStats.totalDonors'), 'AdminOverview displays Total Donors');
assert(overviewCode.includes('adminStats.totalAppointments'), 'AdminOverview displays Total Appointments');
assert(overviewCode.includes('adminStats.completedDonations'), 'AdminOverview displays Completed Donations');

// --- 6. ManageDoctors Verification ---
console.log('\n--- 6. ManageDoctors Verification ---');
const doctorsCode = fs.readFileSync('src/blood-donor/admin/pages/ManageDoctors.jsx', 'utf-8');
assert(doctorsCode.includes('verifyDoctor'), 'ManageDoctors connects to verifyDoctor context handler');
assert(doctorsCode.includes('searchTerm'), 'ManageDoctors includes search functionality');
assert(doctorsCode.includes('statusFilter'), 'ManageDoctors includes status filter pills');
assert(doctorsCode.includes('rejectionReason'), 'ManageDoctors supports rejection reason documentation');

// --- 7. ManageDonationCenters Verification ---
console.log('\n--- 7. ManageDonationCenters Verification ---');
const centersCode = fs.readFileSync('src/blood-donor/admin/pages/ManageDonationCenters.jsx', 'utf-8');
assert(centersCode.includes('addDonationCenter'), 'ManageDonationCenters connects to addDonationCenter');
assert(centersCode.includes('updateDonationCenter'), 'ManageDonationCenters connects to updateDonationCenter');
assert(centersCode.includes('verifyDonationCenter'), 'ManageDonationCenters connects to verifyDonationCenter');

// --- 8. ManageDonors Privacy Verification ---
console.log('\n--- 8. ManageDonors Privacy Verification ---');
const donorsCode = fs.readFileSync('src/blood-donor/admin/pages/ManageDonors.jsx', 'utf-8');
assert(
  donorsCode.includes('Confidentiality') || donorsCode.includes('Privacy'),
  'ManageDonors displays donor privacy / confidentiality notice'
);

// --- 9. ManageAppointments Safety Verification ---
console.log('\n--- 9. ManageAppointments Safety Verification ---');
const appointmentsCode = fs.readFileSync('src/blood-donor/admin/pages/ManageAppointments.jsx', 'utf-8');
assert(
  appointmentsCode.includes('cannot be falsely marked completed'),
  'ManageAppointments includes safety notice that appointments cannot be falsely marked completed by admin'
);

console.log('\n===============================================================');
if (failed === 0) {
  console.log(`🎉 Phase 5 Admin Dashboard Complete: All ${passed} Checks Passed!`);
} else {
  console.error(`💥 Verification Finished with ${failed} failure(s) out of ${passed + failed} total checks.`);
  process.exit(1);
}
console.log('===============================================================');
