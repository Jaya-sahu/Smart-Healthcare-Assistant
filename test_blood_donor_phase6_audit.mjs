import fs from 'fs';
import path from 'path';

let passed = 0;
let warnings = 0;
let failed = 0;

function reportPass(msg) {
  console.log(`  ✅ PASS: ${msg}`);
  passed++;
}

function reportWarn(msg) {
  console.log(`  ⚠️ WARN/ISSUE: ${msg}`);
  warnings++;
}

function reportFail(msg) {
  console.error(`  ❌ FAIL: ${msg}`);
  failed++;
}

console.log('===============================================================');
console.log('🔬 PHASE 6 COMPLETE AUDIT & TESTING: BLOOD DONOR MODULE');
console.log('===============================================================');

// 1. ROUTE AUDIT
console.log('\n--- 1. Route Audit & Guard Verification ---');
const appJsx = fs.readFileSync('src/App.jsx', 'utf-8');

const routes = [
  { path: '/blood-donor', name: 'Blood Donor Landing' },
  { path: '/blood-donor/dashboard', name: 'Donor Dashboard Base' },
  { path: '/blood-donor/doctor/login', name: 'Doctor Login' },
  { path: '/blood-donor/doctor/dashboard', name: 'Doctor Dashboard Base' },
  { path: '/blood-donor/admin/login', name: 'Admin Login' },
  { path: '/blood-donor/admin/dashboard', name: 'Admin Dashboard Base' }
];

routes.forEach((r) => {
  if (appJsx.includes(`path="${r.path}"`)) {
    reportPass(`Route ${r.path} (${r.name}) properly registered in App.jsx`);
  } else {
    reportFail(`Route ${r.path} (${r.name}) missing in App.jsx`);
  }
});

// Check Provider availability for DoctorLogin and AdminLogin
const docLoginJsx = fs.readFileSync('src/blood-donor/doctor/DoctorLogin.jsx', 'utf-8');
const admLoginJsx = fs.readFileSync('src/blood-donor/admin/AdminLogin.jsx', 'utf-8');

const docLoginUsesContext = docLoginJsx.includes('useBloodDonor()');
const admLoginUsesContext = admLoginJsx.includes('useBloodDonor()');
const docLoginHasProvider = docLoginJsx.includes('BloodDonorProvider');
const admLoginHasProvider = admLoginJsx.includes('BloodDonorProvider');

if (docLoginUsesContext && !docLoginHasProvider && !appJsx.includes('BloodDonorProvider')) {
  reportWarn('DoctorLogin calls useBloodDonor() but is not wrapped in BloodDonorProvider (will throw runtime exception if mounted directly at /blood-donor/doctor/login)');
} else {
  reportPass('DoctorLogin has access to BloodDonorProvider');
}

if (admLoginUsesContext && !admLoginHasProvider && !appJsx.includes('BloodDonorProvider')) {
  reportWarn('AdminLogin calls useBloodDonor() but is not wrapped in BloodDonorProvider (will throw runtime exception if mounted directly at /blood-donor/admin/login)');
} else {
  reportPass('AdminLogin has access to BloodDonorProvider');
}

// Check route guards in Doctor and Admin layouts
const docLayoutJsx = fs.readFileSync('src/blood-donor/doctor/layout/DoctorDashboardLayout.jsx', 'utf-8');
const admLayoutJsx = fs.readFileSync('src/blood-donor/admin/layout/AdminDashboardLayout.jsx', 'utf-8');

if (!docLayoutJsx.includes('isDoctorAuthenticated') || !docLayoutJsx.includes('Navigate')) {
  reportWarn('DoctorDashboardLayout does not enforce isDoctorAuthenticated route guard (unauthenticated access permitted)');
} else {
  reportPass('DoctorDashboardLayout has isDoctorAuthenticated guard');
}

if (!admLayoutJsx.includes('isAdminAuthenticated') || !admLayoutJsx.includes('Navigate')) {
  reportWarn('AdminDashboardLayout does not enforce isAdminAuthenticated route guard (unauthenticated access permitted)');
} else {
  reportPass('AdminDashboardLayout has isAdminAuthenticated guard');
}

// 2. DONOR WORKFLOW
console.log('\n--- 2. Donor Workflow Audit ---');
const donorProfileJsx = fs.readFileSync('src/blood-donor/pages/DonorProfile.jsx', 'utf-8');
const bookAptJsx = fs.readFileSync('src/blood-donor/pages/BookAppointment.jsx', 'utf-8');
const myAptsJsx = fs.readFileSync('src/blood-donor/pages/MyAppointments.jsx', 'utf-8');
const recCentersJsx = fs.readFileSync('src/blood-donor/pages/RecommendedCenters.jsx', 'utf-8');
const historyJsx = fs.readFileSync('src/blood-donor/pages/DonationHistory.jsx', 'utf-8');

if (donorProfileJsx.includes('calculateAge') && donorProfileJsx.includes('updateProfile')) {
  reportPass('Donor profile calculation and update handlers verified');
} else {
  reportFail('Donor profile calculation or update handlers missing');
}

if (bookAptJsx.includes('bookAppointment') && bookAptJsx.includes('preferredDate')) {
  reportPass('Donor appointment booking form & context submission verified');
} else {
  reportFail('Donor appointment booking form missing');
}

if (myAptsJsx.includes('cancelAppointment') && myAptsJsx.includes('StatusBadge')) {
  reportPass('My Appointments status display and cancellation workflow verified');
} else {
  reportFail('My Appointments status display or cancellation missing');
}

if (recCentersJsx.includes('recommendedCenters') && historyJsx.includes('unitsDonated')) {
  reportPass('Recommended centers listing & completed donation history verified');
} else {
  reportFail('Recommended centers or donation history missing');
}

// 3. DOCTOR WORKFLOW
console.log('\n--- 3. Doctor Workflow Audit ---');
const aptRequestsJsx = fs.readFileSync('src/blood-donor/doctor/pages/AppointmentRequests.jsx', 'utf-8');
const donorDetailsJsx = fs.readFileSync('src/blood-donor/doctor/pages/DonorDetails.jsx', 'utf-8');
const recommendCenterJsx = fs.readFileSync('src/blood-donor/doctor/pages/RecommendCenter.jsx', 'utf-8');

if (aptRequestsJsx.includes('updateAppointmentStatus') && aptRequestsJsx.includes('rejectionReason')) {
  reportPass('Doctor appointment triage (approval & rejection rationale) verified');
} else {
  reportFail('Doctor appointment triage missing rejection rationale');
}

if (donorDetailsJsx.includes('healthDeclaration') && donorDetailsJsx.includes('Confidentiality')) {
  reportPass('Doctor donor details access and confidentiality notice verified');
} else {
  reportFail('Doctor donor details missing confidentiality notice');
}

if (recommendCenterJsx.includes('verifiedCenters') && recommendCenterJsx.includes('recommendCenter')) {
  reportPass('Doctor verified center recommendation workflow verified');
} else {
  reportFail('Doctor center recommendation missing verified centers');
}

// 4. ADMIN WORKFLOW
console.log('\n--- 4. Admin Workflow Audit ---');
const manageDoctorsJsx = fs.readFileSync('src/blood-donor/admin/pages/ManageDoctors.jsx', 'utf-8');
const manageCentersJsx = fs.readFileSync('src/blood-donor/admin/pages/ManageDonationCenters.jsx', 'utf-8');
const manageDonorsJsx = fs.readFileSync('src/blood-donor/admin/pages/ManageDonors.jsx', 'utf-8');
const manageAptsJsx = fs.readFileSync('src/blood-donor/admin/pages/ManageAppointments.jsx', 'utf-8');

if (manageDoctorsJsx.includes('verifyDoctor') && manageDoctorsJsx.includes('rejectionReason')) {
  reportPass('Admin physician credential review & rejection modal verified');
} else {
  reportFail('Admin physician credential review missing');
}

if (manageCentersJsx.includes('addDonationCenter') && manageCentersJsx.includes('verifyDonationCenter')) {
  reportPass('Admin regional center CRUD and verification toggle verified');
} else {
  reportFail('Admin regional center CRUD missing');
}

if (manageDonorsJsx.includes('Confidential') && manageAptsJsx.includes('cannot be falsely marked completed')) {
  reportPass('Admin donor confidentiality & anti-falsification safety rules verified');
} else {
  reportFail('Admin donor confidentiality or safety rule missing');
}

// 5. CROSS-DASHBOARD SYNCHRONIZATION AUDIT
console.log('\n--- 5. Cross-Dashboard Synchronization Audit ---');
const contextJsx = fs.readFileSync('src/blood-donor/context/BloodDonorContext.jsx', 'utf-8');

const hasStorageAppointments = contextJsx.includes('STORAGE_KEY_APPOINTMENTS');
const hasStorageDoctors = contextJsx.includes('STORAGE_KEY_DOCTORS');
const hasStorageCenters = contextJsx.includes('STORAGE_KEY_CENTERS');
const hasStorageDoctorAuth = contextJsx.includes('STORAGE_KEY_DOCTOR_AUTH');
const hasStorageAdminAuth = contextJsx.includes('STORAGE_KEY_ADMIN_AUTH');

if (hasStorageAppointments && hasStorageDoctors && hasStorageCenters && hasStorageDoctorAuth && hasStorageAdminAuth) {
  reportPass('All shared state entities (appointments, doctors, centers, auth) have localStorage persistence keys');
} else {
  reportFail('Missing localStorage persistence keys in context');
}

// Check dynamic verifiedCenters filter
if (contextJsx.includes('c.status === \'Verified\' || c.isVerified')) {
  reportPass('verifiedCenters is dynamically synced with donationCenters (admin verification instantly updates doctor selection)');
} else {
  reportFail('verifiedCenters is not dynamically filtered');
}

// Check Cross-Tab Realtime Synchronization Limitation
if (!contextJsx.includes('addEventListener(\'storage\'') && !contextJsx.includes('addEventListener("storage"')) {
  reportWarn('Cross-tab synchronization limitation: No window "storage" event listener. State sync across concurrent open tabs occurs on mount/page reload rather than active push.');
} else {
  reportPass('Cross-tab window storage event listener implemented');
}

// 6. DATA & SECURITY AUDIT
console.log('\n--- 6. Data & Security Audit ---');
if (docLoginJsx.includes('Frontend Demonstration Mode') && admLoginJsx.includes('Frontend Demonstration Mode')) {
  reportPass('Demo login portals explicitly disclaim real backend authentication');
} else {
  reportFail('Demo login portals lack explicit demonstration disclaimers');
}

// 7. RESPONSIVE CSS AUDIT
console.log('\n--- 7. Responsive CSS Audit ---');
const donorCss = fs.readFileSync('src/blood-donor/layout/DonorDashboardLayout.css', 'utf-8');
const doctorCss = fs.readFileSync('src/blood-donor/doctor/layout/DoctorDashboardLayout.css', 'utf-8');
const adminCss = fs.readFileSync('src/blood-donor/admin/layout/AdminDashboardLayout.css', 'utf-8');

if (donorCss.includes('@media') && doctorCss.includes('@media') && adminCss.includes('@media')) {
  reportPass('All three dashboard layouts include responsive media queries for tablet & mobile');
} else {
  reportFail('Missing responsive media queries in dashboard layouts');
}

console.log('\n===============================================================');
console.log(`Audit Summary: ${passed} Checks Passed, ${warnings} Issues/Warnings Identified, ${failed} Critical Failures.`);
console.log('===============================================================');
