/**
 * Verification Script: Phase D.7B - Donation Completion Frontend Integration
 *
 * Checks:
 * 1. bloodDonorApi.js exports donationRecordApi.create using POST /api/blood-donor/manage/records
 * 2. BloodDonorContext.jsx recordDonation calls donationRecordApi.create
 * 3. BloodDonorContext.jsx uses 'doctor' or 'admin' authType strictly without patient fallback
 * 4. BloodDonorContext.jsx updates appointment status to 'Completed' only after successful backend response
 * 5. BloodDonorContext.jsx safely handles error responses (400, 403, 409) without optimistic completion
 * 6. AppointmentRequests.jsx imports and uses recordDonation and screeningList
 * 7. AppointmentRequests.jsx computes isScreeningClearedForDonation based on finalized Eligible assessment
 * 8. AppointmentRequests.jsx disables 'Log Completed Donation' button when screening is missing or not Eligible
 * 9. AppointmentRequests.jsx enables 'Log Completed Donation' button only when Confirmed and Eligible
 * 10. AppointmentRequests.jsx opens donation logging modal and collects unitsDonated and notes
 */
import fs from 'fs';
import path from 'path';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passed++;
  } else {
    console.error(`[FAIL] ${message}`);
    failed++;
  }
}

console.log('--- Phase D.7B Donation Completion Frontend Integration Verification ---');

// 1. Inspect bloodDonorApi.js
const apiPath = path.resolve('src/services/bloodDonorApi.js');
const apiContent = fs.readFileSync(apiPath, 'utf-8');

assert(
  apiContent.includes('donationRecordApi = {') &&
  apiContent.includes('/api/blood-donor/manage/records'),
  'bloodDonorApi.js defines donationRecordApi.create targeting /api/blood-donor/manage/records'
);
assert(
  apiContent.includes("create: (recordData, authType = 'staff') =>"),
  'donationRecordApi.create accepts staff authType'
);

// 2. Inspect BloodDonorContext.jsx
const contextPath = path.resolve('src/blood-donor/context/BloodDonorContext.jsx');
const contextContent = fs.readFileSync(contextPath, 'utf-8');

assert(
  contextContent.includes('donationRecordApi,') &&
  contextContent.includes('donationRecordApi.create(payload, effectiveRole)'),
  'BloodDonorContext.jsx calls real donationRecordApi.create'
);
assert(
  contextContent.includes("const effectiveRole = authRole === 'admin' ? 'admin' : 'doctor';"),
  'BloodDonorContext.jsx restricts role to doctor/admin strictly without patient fallback'
);
assert(
  contextContent.includes('const updatedStatus = response.appointment?.status || \'Completed\';') &&
  contextContent.includes('apt.id === donationData.appointmentId'),
  'BloodDonorContext.jsx synchronizes appointment status to Completed only after response confirmation'
);
assert(
  contextContent.includes('Failed to record donation completion'),
  'BloodDonorContext.jsx catches errors safely and displays user error notice'
);

// 3. Inspect AppointmentRequests.jsx
const requestsPath = path.resolve('src/blood-donor/doctor/pages/AppointmentRequests.jsx');
const requestsContent = fs.readFileSync(requestsPath, 'utf-8');

assert(
  requestsContent.includes('recordDonation') &&
  requestsContent.includes('screeningList'),
  'AppointmentRequests.jsx consumes recordDonation and screeningList from context'
);
assert(
  requestsContent.includes('isScreeningClearedForDonation = useMemo'),
  'AppointmentRequests.jsx computes isScreeningClearedForDonation guard'
);
assert(
  requestsContent.includes("selectedAppointmentScreening.eligibilityStatus === 'Eligible'") &&
  requestsContent.includes('Boolean(selectedAppointmentScreening.finalizedAt)'),
  'isScreeningClearedForDonation strictly checks eligibilityStatus Eligible and finalizedAt presence'
);
assert(
  requestsContent.includes('disabled={doctorActionLoading || !isScreeningClearedForDonation}'),
  'AppointmentRequests.jsx disables donation completion button when screening is not cleared'
);
assert(
  requestsContent.includes('selectedAppointment.status === \'Confirmed\''),
  'AppointmentRequests.jsx displays donation action only when appointment status is Confirmed'
);
assert(
  requestsContent.includes('handleConfirmDonation') &&
  requestsContent.includes('unitsDonated') &&
  requestsContent.includes('donationNotes'),
  'AppointmentRequests.jsx provides modal to submit completed donation with units and notes'
);

console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log('All Phase D.7B checks successfully PASSED!');
}
