import mongoose from 'mongoose';
import BloodDonationRecord from '../src/models/BloodDonationRecord.model.js';
import BloodDonorAppointment from '../src/models/BloodDonorAppointment.model.js';
import BloodDonorProfile from '../src/models/BloodDonorProfile.model.js';
import BloodDonationCenter from '../src/models/BloodDonationCenter.model.js';
import { createDonationRecord } from '../src/controllers/bloodDonationRecord.controller.js';

const TEST_CONCURRENCY_URI = 'mongodb://127.0.0.1:27017/test_concurrent_step361?replicaSet=rs0';

// Mock Express request/response pipeline matching Express error handler behavior
const createMockReqRes = (body, user) => {
  const req = { body, user };
  const res = {
    statusCode: null,
    jsonData: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.jsonData = data;
      return this;
    }
  };
  let nextErr = null;
  const next = (err) => {
    nextErr = err;
    if (err && !res.statusCode) {
      // Simulate Express error handling for Write Conflict / Concurrency
      if (err.message && err.message.includes('Write conflict')) {
        res.status(409).json({
          error: 'Conflict',
          message: 'Write conflict during plan execution: another transaction modified this appointment concurrently.'
        });
      } else {
        res.status(500).json({
          error: 'Internal Server Error',
          message: err.message
        });
      }
    }
  };
  return { req, res, next, getError: () => nextErr };
};

async function runConcurrencyTest() {
  console.log('========================================================');
  console.log('REAL CONCURRENT DUPLICATE-CREATION TEST ON REPLICA SET rs0');
  console.log('========================================================');
  await mongoose.connect(TEST_CONCURRENCY_URI);

  // 1. Ensure collections exist prior to transactions
  await BloodDonationRecord.init();
  await BloodDonationRecord.createCollection();
  await BloodDonorAppointment.init();
  await BloodDonorAppointment.createCollection();
  await BloodDonorProfile.init();
  await BloodDonorProfile.createCollection();
  await BloodDonationCenter.init();
  await BloodDonationCenter.createCollection();

  // Reset test collection state
  await BloodDonationRecord.deleteMany({});
  await BloodDonorAppointment.deleteMany({});
  await BloodDonorProfile.deleteMany({});
  await BloodDonationCenter.deleteMany({});

  // 2. Seed Verified Donation Center
  const center = await BloodDonationCenter.create({
    centerName: 'Metro Blood Bank & Transfusion Unit',
    centerCode: `CEN-CONCUR-${Date.now()}`,
    address: '100 Medical Center Blvd',
    city: 'Metropolis',
    contactNumber: '+1 555-8900',
    verificationStatus: 'Verified'
  });

  // 3. Seed Donor Profile
  const donor = await BloodDonorProfile.create({
    userId: new mongoose.Types.ObjectId(),
    fullName: 'Bruce Wayne',
    age: 35,
    gender: 'Male',
    bloodGroup: 'O-',
    phone: '+1 555-0999',
    email: `bruce.wayne.${Date.now()}@example.com`,
    address: '1007 Mountain Drive',
    city: 'Metropolis',
    totalDonations: 0,
    lastDonationDate: null,
    availabilityStatus: 'Available'
  });

  // 4. Seed Confirmed Appointment
  const appointment = await BloodDonorAppointment.create({
    donorId: donor._id,
    donorName: donor.fullName,
    donorAge: donor.age,
    bloodGroup: donor.bloodGroup,
    appointmentDate: '2026-11-20',
    appointmentTime: '02:00 PM',
    city: donor.city,
    contactNumber: donor.phone,
    status: 'Confirmed',
    recommendedCenter: center._id
  });

  console.log(`[Seed Data] Appointment [${appointment._id}] initialized with status: 'Confirmed'`);
  console.log(`[Seed Data] Donor Profile [${donor._id}] initialized with totalDonations: 0`);

  // 5. Simulate Two Attending Doctors issuing concurrent requests
  const doctor1 = {
    id: new mongoose.Types.ObjectId().toString(),
    role: 'doctor',
    account: {
      fullName: 'Dr. Evelyn Reed',
      licenseNumber: 'LIC-MED-2024-8891'
    }
  };

  const doctor2 = {
    id: new mongoose.Types.ObjectId().toString(),
    role: 'doctor',
    account: {
      fullName: 'Dr. Marcus Holloway',
      licenseNumber: 'LIC-MED-2024-1144'
    }
  };

  const clientA = createMockReqRes(
    {
      appointmentId: appointment._id.toString(),
      unitsDonated: '1 Unit (450 mL)',
      donationDate: '2026-11-20',
      notes: 'Request from Doctor 1 (Simultaneous)'
    },
    doctor1
  );

  const clientB = createMockReqRes(
    {
      appointmentId: appointment._id.toString(),
      unitsDonated: '1 Unit (450 mL)',
      donationDate: '2026-11-20',
      notes: 'Request from Doctor 2 (Simultaneous)'
    },
    doctor2
  );

  console.log('\n[Action] Firing two simultaneous creation requests for the exact same Confirmed appointment...');
  await Promise.all([
    createDonationRecord(clientA.req, clientA.res, clientA.next),
    createDonationRecord(clientB.req, clientB.res, clientB.next)
  ]);

  const results = [
    { client: 'Doctor 1 (Client A)', status: clientA.res.statusCode, data: clientA.res.jsonData, error: clientA.getError()?.message },
    { client: 'Doctor 2 (Client B)', status: clientB.res.statusCode, data: clientB.res.jsonData, error: clientB.getError()?.message }
  ];

  console.log('\n[HTTP Results]:');
  console.log(JSON.stringify(results, null, 2));

  // 6. Direct Database Inspections in MongoDB
  const totalRecordsInDb = await BloodDonationRecord.countDocuments({ appointmentId: appointment._id });
  const allRecords = await BloodDonationRecord.find({ appointmentId: appointment._id });
  const updatedAppointment = await BloodDonorAppointment.findById(appointment._id);
  const updatedDonor = await BloodDonorProfile.findById(donor._id);

  console.log('\n[MongoDB Database State After Concurrent Requests]:');
  console.log(`- Total BloodDonationRecord documents for appointment: ${totalRecordsInDb}`);
  console.log(`- Appointment final status in DB: '${updatedAppointment.status}'`);
  console.log(`- Donor profile final totalDonations: ${updatedDonor.totalDonations}`);
  console.log(`- Donor profile lastDonationDate: '${updatedDonor.lastDonationDate}'`);
  console.log(`- Recorded By in DB: '${allRecords[0]?.recordedBy}'`);

  await mongoose.disconnect();

  // 7. Rigorous Assertions
  const successCount = results.filter((r) => r.status === 201).length;
  const conflictCount = results.filter((r) => r.status === 409 || r.status === 400).length;

  console.log('\n[Verification Results]:');
  console.log(`1. Exactly one request succeeded (201): ${successCount === 1 ? 'YES (PASSED)' : 'NO'}`);
  console.log(`2. Losing request received conflict/rejection: ${conflictCount === 1 ? 'YES (PASSED)' : 'NO'}`);
  console.log(`3. Exactly one donation record created in DB: ${totalRecordsInDb === 1 ? 'YES (PASSED)' : 'NO'}`);
  console.log(`4. Appointment status became 'Completed' only once: ${updatedAppointment.status === 'Completed' ? 'YES (PASSED)' : 'NO'}`);
  console.log(`5. Donor totalDonations incremented exactly once (0 -> 1): ${updatedDonor.totalDonations === 1 ? 'YES (PASSED)' : 'NO'}`);

  if (successCount !== 1) throw new Error(`Expected 1 success, got ${successCount}`);
  if (conflictCount !== 1) throw new Error(`Expected 1 conflict rejection, got ${conflictCount}`);
  if (totalRecordsInDb !== 1) throw new Error(`Expected exactly 1 record, found ${totalRecordsInDb}`);
  if (updatedAppointment.status !== 'Completed') throw new Error(`Appointment status is not 'Completed'`);
  if (updatedDonor.totalDonations !== 1) throw new Error(`Donor totalDonations is not 1`);

  console.log('\n>>> REAL CONCURRENT DUPLICATE-CREATION TEST: 100% PASSED <<<');
}

runConcurrencyTest().catch((err) => {
  console.error('\nTEST FAILED:', err);
  process.exit(1);
});
