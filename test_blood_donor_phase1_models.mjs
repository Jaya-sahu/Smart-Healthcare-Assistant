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
console.log('🧪 Starting Phase 1 Blood Donor Database Models Verification');
console.log('===============================================================');

// 1. File existence checks
console.log('\n--- 1. Model File Existence Checks ---');
const expectedModels = [
  'server/src/models/BloodDonorProfile.model.js',
  'server/src/models/BloodDonationCenter.model.js',
  'server/src/models/BloodDonorAppointment.model.js',
  'server/src/models/BloodDonationRecord.model.js',
  'server/src/models/BloodDonorDoctor.model.js'
];

expectedModels.forEach((file) => {
  assert(fs.existsSync(file), `Model file exists: ${file}`);
});

// 2. Schema structure & field verification
console.log('\n--- 2. Schema Structure & Field Verification ---');

// BloodDonorProfile
const donorCode = fs.readFileSync('server/src/models/BloodDonorProfile.model.js', 'utf-8');
assert(donorCode.includes("ref: 'User'"), "BloodDonorProfile references 'User' model");
assert(donorCode.includes('unique: true'), 'BloodDonorProfile enforces unique userId');
assert(donorCode.includes('fullName'), 'BloodDonorProfile contains fullName');
assert(donorCode.includes('bloodGroup'), 'BloodDonorProfile contains bloodGroup');
assert(donorCode.includes('availabilityStatus'), 'BloodDonorProfile contains availabilityStatus');

// BloodDonationCenter
const centerCode = fs.readFileSync('server/src/models/BloodDonationCenter.model.js', 'utf-8');
assert(centerCode.includes('centerName'), 'BloodDonationCenter contains centerName');
assert(centerCode.includes('centerCode'), 'BloodDonationCenter contains centerCode');
assert(centerCode.includes('verificationStatus'), 'BloodDonationCenter contains verificationStatus');
assert(centerCode.includes('rejectionReason'), 'BloodDonationCenter contains rejectionReason');

// BloodDonorAppointment
const aptCode = fs.readFileSync('server/src/models/BloodDonorAppointment.model.js', 'utf-8');
assert(aptCode.includes("ref: 'BloodDonorProfile'"), "BloodDonorAppointment references 'BloodDonorProfile'");
assert(aptCode.includes("ref: 'BloodDonationCenter'"), "BloodDonorAppointment references 'BloodDonationCenter'");
assert(aptCode.includes('doctorRecommendation'), 'BloodDonorAppointment contains doctorRecommendation');
assert(aptCode.includes('Pending') && aptCode.includes('Center Recommended'), 'BloodDonorAppointment includes full triage enum statuses');

// BloodDonationRecord
const recordCode = fs.readFileSync('server/src/models/BloodDonationRecord.model.js', 'utf-8');
assert(recordCode.includes("ref: 'BloodDonorAppointment'"), "BloodDonationRecord references 'BloodDonorAppointment'");
assert(recordCode.includes("ref: 'BloodDonorProfile'"), "BloodDonationRecord references 'BloodDonorProfile'");
assert(recordCode.includes("ref: 'BloodDonationCenter'"), "BloodDonationRecord references 'BloodDonationCenter'");
assert(recordCode.includes('recordedBy'), 'BloodDonationRecord contains recordedBy');
assert(recordCode.includes('unitsDonated'), 'BloodDonationRecord contains unitsDonated');

// BloodDonorDoctor
const doctorCode = fs.readFileSync('server/src/models/BloodDonorDoctor.model.js', 'utf-8');
assert(doctorCode.includes('fullName'), 'BloodDonorDoctor contains fullName');
assert(doctorCode.includes('email'), 'BloodDonorDoctor contains email');
assert(doctorCode.includes('licenseNumber'), 'BloodDonorDoctor contains licenseNumber');
assert(doctorCode.includes('verificationStatus'), 'BloodDonorDoctor contains verificationStatus');
assert(doctorCode.includes('select: false'), 'BloodDonorDoctor protects password with select: false');

// 3. Safety Check: Verify User.model.js and Doctor.model.js were NOT modified
console.log('\n--- 3. Safety Check: Existing Models Untouched ---');
const userModel = fs.readFileSync('server/src/models/user.model.js', 'utf-8');
const doctorModel = fs.readFileSync('server/src/models/Doctor.model.js', 'utf-8');

assert(!userModel.includes('BloodDonorProfile'), 'User.model.js has not been modified');
assert(!doctorModel.includes('BloodDonorDoctor'), 'Doctor.model.js has not been modified');

// 4. Runtime Mongoose Import & Compilation Verification
console.log('\n--- 4. Mongoose Compilation & Syntax Check ---');
try {
  const BloodDonorProfile = (await import('./server/src/models/BloodDonorProfile.model.js')).default;
  const BloodDonationCenter = (await import('./server/src/models/BloodDonationCenter.model.js')).default;
  const BloodDonorAppointment = (await import('./server/src/models/BloodDonorAppointment.model.js')).default;
  const BloodDonationRecord = (await import('./server/src/models/BloodDonationRecord.model.js')).default;
  const BloodDonorDoctor = (await import('./server/src/models/BloodDonorDoctor.model.js')).default;

  assert(BloodDonorProfile.modelName === 'BloodDonorProfile', 'BloodDonorProfile compiled successfully');
  assert(BloodDonationCenter.modelName === 'BloodDonationCenter', 'BloodDonationCenter compiled successfully');
  assert(BloodDonorAppointment.modelName === 'BloodDonorAppointment', 'BloodDonorAppointment compiled successfully');
  assert(BloodDonationRecord.modelName === 'BloodDonationRecord', 'BloodDonationRecord compiled successfully');
  assert(BloodDonorDoctor.modelName === 'BloodDonorDoctor', 'BloodDonorDoctor compiled successfully');
} catch (err) {
  assert(false, `Mongoose compilation failed: ${err.message}`);
}

console.log('\n===============================================================');
if (failed === 0) {
  console.log(`🎉 Phase 1 Database Models Complete: All ${passed} Checks Passed!`);
} else {
  console.error(`💥 Verification Finished with ${failed} failure(s) out of ${passed + failed} total checks.`);
  process.exit(1);
}
console.log('===============================================================');
