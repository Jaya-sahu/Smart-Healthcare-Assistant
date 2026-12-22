import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import BloodDonorDoctor from '../models/BloodDonorDoctor.model.js';

// Resolve directory and configure environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Confirmed Academic Demo Doctor Credentials & Profile
 * Source: src/blood-donor/doctor/DoctorLogin.jsx & src/blood-donor/context/BloodDonorContext.jsx
 */
export const DEMO_BLOOD_DONOR_DOCTOR = {
  fullName: 'Dr. Evelyn Reed',
  email: 'doctor@smarthospital.edu',
  password: 'Doctor@2026',
  phone: '+1-555-019-4402',
  specialization: 'Transfusion Medicine & Hematology',
  qualification: 'MD / Board Certified Specialist in Hematology & Transfusion Medicine',
  licenseNumber: 'LIC-BD-2026-4402',
  verificationStatus: 'Verified',
  verifiedBy: 'Academic Medical Board',
  verifiedAt: new Date('2026-01-01T00:00:00.000Z')
};

/**
 * Idempotent Seed Function for Blood Donor Demo Doctor
 *
 * Safety Guarantees:
 * 1. Checks if an account with this normalized email already exists in MongoDB.
 * 2. Checks if an account with this medical license number already exists.
 * 3. Never overwrites existing passwords, profiles, or verification statuses.
 * 4. Relies on the BloodDonorDoctor model pre-save hook for bcrypt hashing (salt rounds: 10).
 *    Never writes plaintext passwords to the database.
 * 5. Does not modify or seed Admin accounts.
 */
export async function seedBloodDonorDoctor(options = {}) {
  const { disconnectOnFinish = true } = options;

  console.log('==================================================');
  console.log('🩸 Blood Donor Module: Demo Doctor Account Seed');
  console.log('==================================================');

  // Display planned action before touching database
  console.log('\n[Action Preview]');
  console.log(`  Planned Action:      CREATE_DEMO_DOCTOR`);
  console.log(`  Target Email:        ${DEMO_BLOOD_DONOR_DOCTOR.email}`);
  console.log(`  Full Name:           ${DEMO_BLOOD_DONOR_DOCTOR.fullName}`);
  console.log(`  Specialization:      ${DEMO_BLOOD_DONOR_DOCTOR.specialization}`);
  console.log(`  Qualification:       ${DEMO_BLOOD_DONOR_DOCTOR.qualification}`);
  console.log(`  License Number:      ${DEMO_BLOOD_DONOR_DOCTOR.licenseNumber}`);
  console.log(`  Verification Status: ${DEMO_BLOOD_DONOR_DOCTOR.verificationStatus}`);
  console.log('  Password Hashing:    Bcrypt (via BloodDonorDoctor pre-save hook, salt rounds: 10)');

  try {
    if (mongoose.connection.readyState === 0) {
      await connectDB();
    }

    const normalizedEmail = DEMO_BLOOD_DONOR_DOCTOR.email.trim().toLowerCase();

    // 1. Check if doctor with this email already exists
    const existingByEmail = await BloodDonorDoctor.findOne({ email: normalizedEmail }).select('+password');
    if (existingByEmail) {
      console.log('\n[Account Check - Email Already Exists]');
      console.log(`  ↪ Found existing doctor account for: ${normalizedEmail}`);
      console.log(`  ↪ Doctor ID:           ${existingByEmail._id}`);
      console.log(`  ↪ Full Name:           ${existingByEmail.fullName}`);
      console.log(`  ↪ Verification Status: ${existingByEmail.verificationStatus}`);
      console.log(`  ↪ License Number:      ${existingByEmail.licenseNumber}`);
      console.log('  ⚠ [Safety Stop] Account already exists. No data was modified or overwritten.');
      console.log('==================================================\n');
      return { action: 'skipped', doctorId: existingByEmail._id, email: normalizedEmail };
    }

    // 2. Check if doctor with this license number already exists under another email
    const existingByLicense = await BloodDonorDoctor.findOne({
      licenseNumber: DEMO_BLOOD_DONOR_DOCTOR.licenseNumber.trim().toUpperCase()
    });
    if (existingByLicense) {
      console.log('\n[Account Check - License Already Exists]');
      console.log(`  ↪ License ${DEMO_BLOOD_DONOR_DOCTOR.licenseNumber} already registered to: ${existingByLicense.email}`);
      console.log(`  ↪ Doctor ID:           ${existingByLicense._id}`);
      console.log(`  ↪ Full Name:           ${existingByLicense.fullName}`);
      console.log(`  ↪ Verification Status: ${existingByLicense.verificationStatus}`);
      console.log('  ⚠ [Safety Stop] License already exists. No data was modified or overwritten.');
      console.log('==================================================\n');
      return { action: 'skipped', doctorId: existingByLicense._id, email: existingByLicense.email };
    }

    // 3. Create demo doctor using BloodDonorDoctor model (triggers pre-save bcrypt hash)
    console.log('\n[Account Action - Writing]');
    console.log(`  ➕ Provisioning verified demo doctor: ${normalizedEmail}`);

    const newDoctor = new BloodDonorDoctor(DEMO_BLOOD_DONOR_DOCTOR);
    await newDoctor.save();

    console.log(`  ✔ [Created] Successfully provisioned "${newDoctor.fullName}"`);
    console.log(`  ✔ Doctor ID:           ${newDoctor._id}`);
    console.log(`  ✔ Email:               ${newDoctor.email}`);
    console.log(`  ✔ Verification Status: ${newDoctor.verificationStatus}`);
    console.log('  ✔ Password Hash:       Successfully generated and stored via pre-save bcrypt hook');
    console.log('==================================================\n');

    return { action: 'created', doctorId: newDoctor._id, email: newDoctor.email };
  } catch (error) {
    console.error('❌ Error during demo doctor seeding:', error);
    throw error;
  } finally {
    if (disconnectOnFinish && mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log('🔌 Disconnected from MongoDB.');
    }
  }
}

// Execute standalone if called directly via CLI (e.g. `node src/seeds/seedBloodDonorDoctor.js`)
const isDirectExecution = process.argv[1] && process.argv[1].endsWith('seedBloodDonorDoctor.js');
if (isDirectExecution) {
  seedBloodDonorDoctor({ disconnectOnFinish: true })
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
