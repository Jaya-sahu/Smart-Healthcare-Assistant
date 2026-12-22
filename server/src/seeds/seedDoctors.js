import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import Doctor from '../models/Doctor.model.js';
import connectDB from '../config/db.js';

// Resolve directory and configure environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Fictional Sample Doctors Dataset
 * NOTICE: Created strictly for academic B.Tech project presentation.
 * All doctors are fictional sample demo profiles.
 */
export const SAMPLE_DOCTORS = [
  {
    name: 'Dr. Ali Smith',
    specialty: 'Cardiology',
    department: 'Cardiovascular Health',
    qualification: 'MD (Cardiology), FACC',
    experience: '14 years experience',
    experienceYears: 14,
    consultationFee: 45,
    copay: '$45 (Demo Copay)',
    room: 'Main Clinic, Suite 304',
    profileImage: '/images/appointment_doctor.jpg',
    avatar: 'AS',
    availableDays: ['Monday', 'Wednesday', 'Friday'],
    availableTimeSlots: [
      '09:00 AM',
      '09:45 AM',
      '10:15 AM',
      '11:00 AM',
      '01:30 PM',
      '02:15 PM',
      '03:45 PM',
      '04:30 PM'
    ],
    bio: 'Specializes in preventive cardiology, hypertension management, and lifestyle cardiovascular care.',
    isActive: true,
    isSampleData: true,
    disclaimer: 'Academic B.Tech project demo profile. Not a real practicing physician.'
  },
  {
    name: 'Dr. Elena Rostova',
    specialty: 'General Medicine',
    department: 'Internal & Preventive Care',
    qualification: 'MD (Internal Medicine)',
    experience: '11 years experience',
    experienceYears: 11,
    consultationFee: 30,
    copay: '$30 (Demo Copay)',
    room: 'Main Clinic, Suite 102',
    profileImage: '/images/appointment_doctor.jpg',
    avatar: 'ER',
    availableDays: ['Monday', 'Tuesday', 'Thursday', 'Friday'],
    availableTimeSlots: [
      '09:00 AM',
      '10:00 AM',
      '11:00 AM',
      '02:00 PM',
      '03:00 PM',
      '04:00 PM'
    ],
    bio: 'Primary care physician focusing on holistic wellness, chronic disease prevention, and routine diagnostic follow-ups.',
    isActive: true,
    isSampleData: true,
    disclaimer: 'Academic B.Tech project demo profile. Not a real practicing physician.'
  },
  {
    name: 'Dr. Marcus Vance',
    specialty: 'Dermatology',
    department: 'Dermatology & Skin Wellness',
    qualification: 'MD, FAAD (Dermatology)',
    experience: '9 years experience',
    experienceYears: 9,
    consultationFee: 40,
    copay: '$40 (Demo Copay)',
    room: 'East Wing, Suite 205',
    profileImage: '/images/appointment_doctor.jpg',
    avatar: 'MV',
    availableDays: ['Tuesday', 'Wednesday', 'Saturday'],
    availableTimeSlots: [
      '09:30 AM',
      '10:30 AM',
      '11:30 AM',
      '01:30 PM',
      '02:30 PM'
    ],
    bio: 'Dermatologist with clinical expertise in allergic contact dermatitis, eczema, and skin health.',
    isActive: true,
    isSampleData: true,
    disclaimer: 'Academic B.Tech project demo profile. Not a real practicing physician.'
  },
  {
    name: 'Dr. Priya Patel',
    specialty: 'ENT (Otolaryngology)',
    department: 'Ear, Nose & Throat Center',
    qualification: 'MS (Otolaryngology), FAAOA',
    experience: '12 years experience',
    experienceYears: 12,
    consultationFee: 40,
    copay: '$40 (Demo Copay)',
    room: 'Main Clinic, Suite 410',
    profileImage: '/images/appointment_doctor.jpg',
    avatar: 'PP',
    availableDays: ['Monday', 'Thursday', 'Saturday'],
    availableTimeSlots: [
      '09:00 AM',
      '09:45 AM',
      '10:30 AM',
      '11:15 AM',
      '02:00 PM',
      '03:15 PM'
    ],
    bio: 'Specialist in upper respiratory allergies, sinus conditions, and vestibular balance assessments.',
    isActive: true,
    isSampleData: true,
    disclaimer: 'Academic B.Tech project demo profile. Not a real practicing physician.'
  },
  {
    name: 'Dr. James Wilson',
    specialty: 'Orthopedics',
    department: 'Orthopedic & Sports Medicine',
    qualification: 'MD (Orthopedic Surgery), FAAOS',
    experience: '16 years experience',
    experienceYears: 16,
    consultationFee: 50,
    copay: '$50 (Demo Copay)',
    room: 'West Pavilion, Suite 115',
    profileImage: '/images/appointment_doctor.jpg',
    avatar: 'JW',
    availableDays: ['Tuesday', 'Friday'],
    availableTimeSlots: [
      '10:00 AM',
      '11:00 AM',
      '01:30 PM',
      '02:30 PM',
      '04:00 PM'
    ],
    bio: 'Specializes in joint ergonomics, sports physical therapy coordination, and tendon recovery.',
    isActive: true,
    isSampleData: true,
    disclaimer: 'Academic B.Tech project demo profile. Not a real practicing physician.'
  },
  {
    name: 'Dr. Sophia Martinez',
    specialty: 'Pediatrics & Family Care',
    department: 'Family Medicine',
    qualification: 'MD (Pediatrics & Family Medicine)',
    experience: '8 years experience',
    experienceYears: 8,
    consultationFee: 35,
    copay: '$35 (Demo Copay)',
    room: 'East Wing, Suite 108',
    profileImage: '/images/appointment_doctor.jpg',
    avatar: 'SM',
    availableDays: ['Wednesday', 'Thursday', 'Friday'],
    availableTimeSlots: [
      '09:15 AM',
      '10:00 AM',
      '11:30 AM',
      '01:45 PM',
      '03:00 PM'
    ],
    bio: 'Dedicated to comprehensive family medicine, routine immunizations, and developmental wellness.',
    isActive: true,
    isSampleData: true,
    disclaimer: 'Academic B.Tech project demo profile. Not a real practicing physician.'
  }
];

/**
 * Idempotently seeds sample doctor records into MongoDB.
 * Running this script multiple times will NOT duplicate or overwrite existing records.
 */
export async function seedDoctors({ disconnectOnFinish = false } = {}) {
  let createdCount = 0;
  let skippedCount = 0;

  try {
    if (mongoose.connection.readyState === 0) {
      await connectDB();
    }

    console.log('🌱 Starting Doctor Directory Seeding...');

    for (const doc of SAMPLE_DOCTORS) {
      // Check if a doctor with this exact name already exists
      const existing = await Doctor.findOne({ name: doc.name });
      if (existing) {
        console.log(`  ↪ [Skipped] "${doc.name}" already exists in directory (ID: ${existing._id}).`);
        skippedCount++;
      } else {
        const created = await Doctor.create(doc);
        console.log(`  ✔ [Created] "${created.name}" - ${created.specialty} (${created.department})`);
        createdCount++;
      }
    }

    const totalActive = await Doctor.countDocuments({ isActive: true });
    console.log('--------------------------------------------------');
    console.log(`🎉 Seeding Complete: ${createdCount} created, ${skippedCount} skipped.`);
    console.log(`📋 Total Active Doctors in Directory: ${totalActive}`);
    console.log('--------------------------------------------------');

    return { createdCount, skippedCount, totalActive };
  } catch (error) {
    console.error('❌ Error during doctor seeding:', error);
    throw error;
  } finally {
    if (disconnectOnFinish && mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log('🔌 Disconnected from MongoDB.');
    }
  }
}

// Execute standalone if called directly via CLI (e.g., `npm run seed:doctors` or `node seedDoctors.js`)
const isDirectExecution = process.argv[1] && process.argv[1].endsWith('seedDoctors.js');
if (isDirectExecution) {
  seedDoctors({ disconnectOnFinish: true })
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
