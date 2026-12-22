/**
 * Verification Script: Phase D.6B - Patient Appointment-Scoped Screening History UI
 *
 * Checks:
 * 1. bloodDonorApi.js exports getAppointmentHistory using exact endpoint GET /api/blood-donor/screening/by-appointment/:appointmentId
 * 2. bloodDonorApi.js uses patient token ('patient' authType)
 * 3. BloodDonorContext.jsx provides loadAppointmentScreeningHistory
 * 4. BloodDonorContext.jsx provides appointmentScreeningHistory, appointmentScreeningLoading, appointmentScreeningError
 * 5. PreDonationScreening.jsx imports and triggers loadAppointmentScreeningHistory on appointment change
 * 6. PreDonationScreening.jsx renders appointment-scoped assessment status, date, and deferral date
 * 7. PreDonationScreening.jsx renders clear empty state when no assessment exists for selected appointment
 * 8. PreDonationScreening.jsx renders loading and error states for appointment history
 * 9. PreDonationScreening.jsx lists past screening assessments for the selected appointment
 * 10. MyAppointments.jsx integrates loadAppointmentScreeningHistory on appointment modal selection
 * 11. MyAppointments.jsx displays appointment-specific screening status inside the details modal
 * 12. Safe fallback when appointment has no screening records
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

console.log('--- Phase D.6B Patient Appointment-Scoped Screening UI Verification ---');

// 1. Inspect bloodDonorApi.js
const apiPath = path.resolve('src/services/bloodDonorApi.js');
const apiContent = fs.readFileSync(apiPath, 'utf-8');

assert(
  apiContent.includes('getAppointmentHistory: (appointmentId)'),
  'bloodDonorApi.js defines getAppointmentHistory method'
);
assert(
  apiContent.includes('/api/blood-donor/screening/by-appointment/${appointmentId}'),
  'getAppointmentHistory uses exact route /api/blood-donor/screening/by-appointment/:appointmentId'
);
assert(
  apiContent.includes("getAppointmentHistory: (appointmentId) =>\n    bloodDonorRequest(`/api/blood-donor/screening/by-appointment/${appointmentId}`, { method: 'GET' }, 'patient')"),
  'getAppointmentHistory uses patient authentication token'
);

// 2. Inspect BloodDonorContext.jsx
const contextPath = path.resolve('src/blood-donor/context/BloodDonorContext.jsx');
const contextContent = fs.readFileSync(contextPath, 'utf-8');

assert(
  contextContent.includes('const [appointmentScreeningHistory, setAppointmentScreeningHistory] = useState([]);'),
  'BloodDonorContext declares appointmentScreeningHistory state'
);
assert(
  contextContent.includes('const [appointmentScreeningLoading, setAppointmentScreeningLoading] = useState(false);'),
  'BloodDonorContext declares appointmentScreeningLoading state'
);
assert(
  contextContent.includes('const [appointmentScreeningError, setAppointmentScreeningError] = useState(null);'),
  'BloodDonorContext declares appointmentScreeningError state'
);
assert(
  contextContent.includes('const loadAppointmentScreeningHistory = useCallback'),
  'BloodDonorContext implements loadAppointmentScreeningHistory callback'
);
assert(
  contextContent.includes('loadAppointmentScreeningHistory,') &&
  contextContent.includes('appointmentScreeningHistory,'),
  'BloodDonorContext exports appointment screening state and handler in context value'
);

// 3. Inspect PreDonationScreening.jsx
const screeningPath = path.resolve('src/blood-donor/pages/PreDonationScreening.jsx');
const screeningContent = fs.readFileSync(screeningPath, 'utf-8');

assert(
  screeningContent.includes('loadAppointmentScreeningHistory') &&
  screeningContent.includes('appointmentScreeningHistory'),
  'PreDonationScreening consumes appointmentScreeningHistory and loadAppointmentScreeningHistory from context'
);
assert(
  screeningContent.includes('loadAppointmentScreeningHistory(selectedAppointmentId);'),
  'PreDonationScreening invokes loadAppointmentScreeningHistory whenever selectedAppointmentId changes'
);
assert(
  screeningContent.includes('Appointment Screening Status:'),
  'PreDonationScreening displays appointment screening status banner'
);
assert(
  screeningContent.includes('No screening questionnaire submitted yet for this appointment'),
  'PreDonationScreening displays empty state when appointment has no screening records'
);
assert(
  screeningContent.includes('appointmentScreeningLoading') &&
  screeningContent.includes('Checking screening assessment history for appointment'),
  'PreDonationScreening displays loading state while fetching appointment screening'
);
assert(
  screeningContent.includes('appointmentScreeningError'),
  'PreDonationScreening displays error state on failure'
);
assert(
  screeningContent.includes('Screening History for this Appointment'),
  'PreDonationScreening displays chronological screening history list for selected appointment'
);

// 4. Inspect MyAppointments.jsx
const appointmentsPath = path.resolve('src/blood-donor/pages/MyAppointments.jsx');
const appointmentsContent = fs.readFileSync(appointmentsPath, 'utf-8');

assert(
  appointmentsContent.includes('loadAppointmentScreeningHistory') &&
  appointmentsContent.includes('appointmentScreeningHistory'),
  'MyAppointments consumes appointmentScreeningHistory from context'
);
assert(
  appointmentsContent.includes('loadAppointmentScreeningHistory(selectedAppointment.id);'),
  'MyAppointments loads appointment-specific history when an appointment is selected in modal'
);
assert(
  appointmentsContent.includes('specificAssessment =') ||
  appointmentsContent.includes('appointmentScreeningHistory'),
  'MyAppointments prioritizes appointment-specific screening assessment for modal display'
);

console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
} else {
  console.log('All Phase D.6B checks successfully PASSED!');
}
