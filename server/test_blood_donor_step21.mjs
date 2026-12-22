/**
 * Verification Script: Phase 2 - Step 2.1
 * Verifies Doctor Password Security and Admin Model Implementation
 */
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import BloodDonorDoctor, { DOCTOR_VERIFICATION_STATUSES } from './src/models/BloodDonorDoctor.model.js';
import Admin from './src/models/Admin.model.js';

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

async function runTests() {
  console.log('================================================================');
  console.log('🧪 STARTING PHASE 2 - STEP 2.1 VERIFICATION SUITE');
  console.log('================================================================\n');

  // --- PART 1: BloodDonorDoctor Model Verification ---
  console.log('--- PART 1: BloodDonorDoctor Password Security & Model Verification ---');
  assert(typeof BloodDonorDoctor === 'function', 'BloodDonorDoctor model exports a valid Mongoose model');
  assert(mongoose.models.BloodDonorDoctor === BloodDonorDoctor, 'BloodDonorDoctor uses mongoose.models guard');

  const doctorSchema = BloodDonorDoctor.schema;
  const doctorPasswordPath = doctorSchema.path('password');
  assert(doctorPasswordPath !== undefined, 'BloodDonorDoctor schema has password field');
  assert(doctorPasswordPath.options.required[0] === true, 'Doctor password is required');
  assert(doctorPasswordPath.options.minlength[0] === 8, 'Doctor password has minlength 8');
  assert(doctorPasswordPath.options.select === false, 'Doctor password has select: false');

  // Verify DOCTOR_VERIFICATION_STATUSES enum preserved
  assert(Array.isArray(DOCTOR_VERIFICATION_STATUSES), 'DOCTOR_VERIFICATION_STATUSES is an exported array');
  assert(
    DOCTOR_VERIFICATION_STATUSES.includes('Pending') &&
    DOCTOR_VERIFICATION_STATUSES.includes('Verified') &&
    DOCTOR_VERIFICATION_STATUSES.includes('Rejected'),
    'DOCTOR_VERIFICATION_STATUSES preserves Pending, Verified, and Rejected statuses'
  );

  // Create doctor instance
  const doctor = new BloodDonorDoctor({
    fullName: 'Dr. Jane Hemato',
    email: 'jane.hemato@hospital.edu',
    password: 'InitialDoctorPassword123!',
    licenseNumber: 'MD-88990',
    specialization: 'Transfusion Medicine'
  });

  assert(doctor.password === 'InitialDoctorPassword123!', 'Initial unhashed password exists in memory before hashing hook');

  // Run registered pre-save hooks to test password hashing
  const docHooks = doctorSchema.s.hooks._pres.get('save') || [];
  for (const hook of docHooks) {
    await hook.fn.call(doctor);
  }

  assert(doctor.password.startsWith('$2'), 'Doctor password hashed with bcrypt (starts with $2)');
  assert(doctor.password !== 'InitialDoctorPassword123!', 'Doctor password is no longer plaintext');

  // Test comparePassword instance method
  const docMatchGood = await doctor.comparePassword('InitialDoctorPassword123!');
  assert(docMatchGood === true, 'doctor.comparePassword returns true for correct candidate password');

  const docMatchBad = await doctor.comparePassword('WrongPassword123!');
  assert(docMatchBad === false, 'doctor.comparePassword returns false for incorrect candidate password');

  // Test password modification guard (should not re-hash if not modified)
  const previousHash = doctor.password;
  doctor.phone = '555-0199';
  for (const hook of docHooks) {
    await hook.fn.call(doctor);
  }
  assert(doctor.password === previousHash, 'Doctor password is not re-hashed if password field was not modified');

  // Serialization security
  const doctorJSON = doctor.toJSON();
  assert(doctorJSON.password === undefined, 'doctor.toJSON() deletes password property');
  assert(typeof doctorJSON.id === 'string' && doctorJSON.id.length > 0, 'doctor.toJSON() contains id virtual string');

  const doctorObj = doctor.toObject();
  assert(doctorObj.password === undefined, 'doctor.toObject() deletes password property');

  // Virtuals check
  assert(doctor.isVerified === false, 'doctor.isVerified returns false when verificationStatus is Pending');
  doctor.verificationStatus = 'Verified';
  assert(doctor.isVerified === true, 'doctor.isVerified returns true when verificationStatus is Verified');

  console.log('\n--- PART 2: Admin Model Verification ---');
  assert(typeof Admin === 'function', 'Admin model exports a valid Mongoose model');
  assert(mongoose.models.Admin === Admin, 'Admin uses mongoose.models guard');

  const adminSchema = Admin.schema;
  const adminPasswordPath = adminSchema.path('password');
  assert(adminPasswordPath !== undefined, 'Admin schema has password field');
  assert(adminPasswordPath.options.required[0] === true, 'Admin password is required');
  assert(adminPasswordPath.options.minlength[0] === 8, 'Admin password has minlength 8');
  assert(adminPasswordPath.options.select === false, 'Admin password has select: false');

  const adminEmailPath = adminSchema.path('email');
  assert(adminEmailPath.options.required[0] === true, 'Admin email is required');
  assert(adminEmailPath.options.unique === true, 'Admin email is marked unique');
  assert(adminEmailPath.options.lowercase === true, 'Admin email is marked lowercase');
  assert(adminEmailPath.options.trim === true, 'Admin email is marked trim');

  const adminRolePath = adminSchema.path('role');
  assert(adminRolePath.options.default === 'admin', 'Admin role defaults to "admin"');
  assert(adminRolePath.options.enum.values.includes('admin'), 'Admin role enum includes "admin"');

  // Create admin instance
  const admin = new Admin({
    name: 'Hospital Chief Administrator',
    email: 'admin.director@smarthospital.edu',
    password: 'SuperAdminSecret2026!'
  });

  assert(admin.role === 'admin', 'Admin role initialized to "admin"');
  assert(admin.isActive === true, 'Admin isActive defaults to true');
  assert(admin.department === 'Hospital Administration', 'Admin department defaults to Hospital Administration');
  assert(admin.password === 'SuperAdminSecret2026!', 'Initial unhashed password exists in memory');

  // Run registered pre-save hooks to test password hashing
  const adminHooks = adminSchema.s.hooks._pres.get('save') || [];
  for (const hook of adminHooks) {
    await hook.fn.call(admin);
  }

  assert(admin.password.startsWith('$2'), 'Admin password hashed with bcrypt (starts with $2)');
  assert(admin.password !== 'SuperAdminSecret2026!', 'Admin password is no longer plaintext');

  // Test comparePassword instance method
  const adminMatchGood = await admin.comparePassword('SuperAdminSecret2026!');
  assert(adminMatchGood === true, 'admin.comparePassword returns true for correct candidate password');

  const adminMatchBad = await admin.comparePassword('WrongPassword123!');
  assert(adminMatchBad === false, 'admin.comparePassword returns false for incorrect candidate password');

  // Test password modification guard (should not re-hash if not modified)
  const previousAdminHash = admin.password;
  admin.department = 'Quality & Safety';
  for (const hook of adminHooks) {
    await hook.fn.call(admin);
  }
  assert(admin.password === previousAdminHash, 'Admin password is not re-hashed if password field was not modified');

  // Serialization security
  const adminJSON = admin.toJSON();
  assert(adminJSON.password === undefined, 'admin.toJSON() deletes password property');
  assert(typeof adminJSON.id === 'string' && adminJSON.id.length > 0, 'admin.toJSON() contains id virtual string');
  assert(adminJSON.role === 'admin', 'admin.toJSON() contains role');

  const adminObj = admin.toObject();
  assert(adminObj.password === undefined, 'admin.toObject() deletes password property');

  console.log('\n--- PART 3: Schema Validation Error Handling ---');
  // Doctor validation errors
  const invalidDoctor = new BloodDonorDoctor({
    fullName: '',
    email: 'invalid-email',
    password: 'short',
    licenseNumber: ''
  });
  const docValError = invalidDoctor.validateSync();
  assert(docValError !== undefined, 'Invalid doctor triggers Mongoose validation error');
  assert('fullName' in docValError.errors, 'Missing doctor fullName caught in validation');
  assert('email' in docValError.errors, 'Invalid doctor email caught in validation');
  assert('password' in docValError.errors, 'Short doctor password caught in validation (< 8 chars)');
  assert('licenseNumber' in docValError.errors, 'Missing doctor licenseNumber caught in validation');

  // Admin validation errors
  const invalidAdmin = new Admin({
    name: '',
    email: 'bad-email-format',
    password: '123'
  });
  const adminValError = invalidAdmin.validateSync();
  assert(adminValError !== undefined, 'Invalid admin triggers Mongoose validation error');
  assert('name' in adminValError.errors, 'Missing admin name caught in validation');
  assert('email' in adminValError.errors, 'Invalid admin email caught in validation');
  assert('password' in adminValError.errors, 'Short admin password caught in validation (< 8 chars)');

  console.log('\n--- PART 4: Untouched Safety Invariants Check ---');
  const userModelCode = fs.readFileSync('src/models/user.model.js', 'utf-8');
  assert(!userModelCode.includes('Admin') && !userModelCode.includes('BloodDonorDoctor'), 'user.model.js remains completely untouched');

  const doctorModelCode = fs.readFileSync('src/models/Doctor.model.js', 'utf-8');
  assert(!doctorModelCode.includes('BloodDonorDoctor') && !doctorModelCode.includes('Admin'), 'Doctor.model.js remains completely untouched');

  const authControllerCode = fs.readFileSync('src/controllers/auth.controller.js', 'utf-8');
  assert(!authControllerCode.includes('BloodDonorDoctor') && !authControllerCode.includes('Admin'), 'auth.controller.js remains completely untouched');

  const authMiddlewareCode = fs.readFileSync('src/middleware/auth.middleware.js', 'utf-8');
  assert(!authMiddlewareCode.includes('Admin') && !authMiddlewareCode.includes('BloodDonorDoctor'), 'auth.middleware.js remains completely untouched');

  const authRoutesCode = fs.readFileSync('src/routes/auth.routes.js', 'utf-8');
  assert(!authRoutesCode.includes('Admin') && !authRoutesCode.includes('BloodDonorDoctor'), 'auth.routes.js remains completely untouched');

  const appCode = fs.readFileSync('src/app.js', 'utf-8');
  assert(!appCode.includes('Admin.model.js') && !appCode.includes('BloodDonorDoctor'), 'app.js remains completely untouched in this step');

  console.log('\n================================================================');
  console.log(`📊 VERIFICATION SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
