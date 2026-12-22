import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Admin from '../models/Admin.model.js';

// Resolve directory and configure environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Confirmed Academic Demo Admin Credentials & Profile
 * Source: src/blood-donor/admin/AdminLogin.jsx & server/src/models/Admin.model.js
 *
 * NOTE: Strictly restricted to fields defined in Admin.model.js schema:
 * - name (String, required)
 * - email (String, required, unique, lowercase)
 * - password (String, required, minlength 8)
 * - role (String, enum ['admin'], default 'admin')
 * - department (String, default 'Hospital Administration')
 * - isActive (Boolean, default true)
 */
export const DEMO_BLOOD_DONOR_ADMIN = {
  name: 'System Administrator',
  email: 'admin@smarthospital.edu',
  password: 'Admin@2026',
  role: 'admin',
  department: 'Hospital Administration',
  isActive: true
};

/**
 * Idempotent Seed Function for Blood Donor Demo Admin
 *
 * Safety Guarantees:
 * 1. Checks if an admin account with this normalized email already exists in MongoDB.
 * 2. Never overwrites existing passwords, profiles, or active status.
 * 3. Relies on the Admin model pre-save hook for bcrypt hashing (salt rounds: 10).
 *    Never writes plaintext passwords or logs credentials to console.
 * 4. Does not modify or seed Doctor or Donor accounts.
 * 5. Disconnects cleanly from MongoDB on completion.
 */
export async function seedBloodDonorAdmin(options = {}) {
  const { disconnectOnFinish = true } = options;

  console.log('==================================================');
  console.log('🛡️ Blood Donor Module: Demo Admin Account Seed');
  console.log('==================================================');

  // Display planned action before touching database
  console.log('\n[Action Preview]');
  console.log('  Planned Action:      CREATE_DEMO_ADMIN');
  console.log(`  Target Email:        ${DEMO_BLOOD_DONOR_ADMIN.email}`);
  console.log(`  Name:                ${DEMO_BLOOD_DONOR_ADMIN.name}`);
  console.log(`  Role:                ${DEMO_BLOOD_DONOR_ADMIN.role}`);
  console.log(`  Department:          ${DEMO_BLOOD_DONOR_ADMIN.department}`);
  console.log(`  Active Status:       ${DEMO_BLOOD_DONOR_ADMIN.isActive}`);
  console.log('  Password Hashing:    Bcrypt (via Admin model pre-save hook, salt rounds: 10)');

  try {
    if (mongoose.connection.readyState === 0) {
      await connectDB();
    }

    const normalizedEmail = DEMO_BLOOD_DONOR_ADMIN.email.trim().toLowerCase();

    // 1. Check if an admin with this normalized email already exists
    const existingAdmin = await Admin.findOne({ email: normalizedEmail }).select('+password');
    if (existingAdmin) {
      console.log('\n[Account Check - Admin Already Exists]');
      console.log(`  ↪ Found existing admin account for: ${normalizedEmail}`);
      console.log(`  ↪ Admin ID:       ${existingAdmin._id}`);
      console.log(`  ↪ Name:           ${existingAdmin.name}`);
      console.log(`  ↪ Role:           ${existingAdmin.role}`);
      console.log(`  ↪ Active Status:  ${existingAdmin.isActive}`);
      console.log('  ⚠ [Safety Stop] Account already exists. No data was modified or overwritten.');
      console.log('==================================================\n');
      return { action: 'skipped', adminId: existingAdmin._id, email: normalizedEmail };
    }

    // 2. Create demo admin using Admin model (triggers pre-save bcrypt hook)
    console.log('\n[Account Action - Writing]');
    console.log(`  ➕ Provisioning demo administrator: ${normalizedEmail}`);

    const newAdmin = new Admin(DEMO_BLOOD_DONOR_ADMIN);
    await newAdmin.save();

    console.log(`  ✔ [Created] Successfully provisioned "${newAdmin.name}"`);
    console.log(`  ✔ Admin ID:       ${newAdmin._id}`);
    console.log(`  ✔ Email:          ${newAdmin.email}`);
    console.log(`  ✔ Role:           ${newAdmin.role}`);
    console.log(`  ✔ Active Status:  ${newAdmin.isActive}`);
    console.log('  ✔ Password Hash:  Successfully generated and stored via pre-save bcrypt hook');
    console.log('==================================================\n');

    return { action: 'created', adminId: newAdmin._id, email: newAdmin.email };
  } catch (error) {
    console.error('❌ Error during demo admin seeding:', error);
    throw error;
  } finally {
    if (disconnectOnFinish && mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log('🔌 Disconnected from MongoDB.');
    }
  }
}

// Execute standalone if called directly via CLI (e.g. `node src/seeds/seedBloodDonorAdmin.js`)
const isDirectExecution = process.argv[1] && process.argv[1].endsWith('seedBloodDonorAdmin.js');
if (isDirectExecution) {
  seedBloodDonorAdmin({ disconnectOnFinish: true })
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
