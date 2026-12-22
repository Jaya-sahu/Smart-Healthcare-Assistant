import assert from 'assert';
import mongoose from './server/node_modules/mongoose/index.js';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
const PROXY_URL = 'http://localhost:5173';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_hospital';

console.log('================================================================');
console.log('🧪 Starting Step 9 Verification: Dynamic Notification System');
console.log('================================================================\n');

async function api(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  const res = await fetch(url, {
    ...options,
    headers
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  const testRunId = Date.now();
  console.log(`  Connecting through backend: ${BACKEND_URL} and Vite proxy: ${PROXY_URL}\n`);

  // --- 1. Unauthenticated Endpoint Rejections ---
  console.log('--- 1. Unauthenticated Endpoint Rejections ---');
  const unauthList = await api(`${BACKEND_URL}/api/notifications`);
  assert.strictEqual(unauthList.status, 401, 'GET /api/notifications without JWT returns HTTP 401');
  console.log('  ✅ PASS: GET /api/notifications without JWT returns HTTP 401');

  const unauthCount = await api(`${BACKEND_URL}/api/notifications/unread-count`);
  assert.strictEqual(unauthCount.status, 401, 'GET /api/notifications/unread-count without JWT returns HTTP 401');
  console.log('  ✅ PASS: GET /api/notifications/unread-count without JWT returns HTTP 401');

  const unauthReadAll = await api(`${BACKEND_URL}/api/notifications/read-all`, { method: 'PATCH' });
  assert.strictEqual(unauthReadAll.status, 401, 'PATCH /api/notifications/read-all without JWT returns HTTP 401');
  console.log('  ✅ PASS: PATCH /api/notifications/read-all without JWT returns HTTP 401');

  const unauthReadOne = await api(`${BACKEND_URL}/api/notifications/650000000000000000000000/read`, { method: 'PATCH' });
  assert.strictEqual(unauthReadOne.status, 401, 'PATCH /api/notifications/:id/read without JWT returns HTTP 401');
  console.log('  ✅ PASS: PATCH /api/notifications/:id/read without JWT returns HTTP 401');

  const unauthDeleteOne = await api(`${BACKEND_URL}/api/notifications/650000000000000000000000`, { method: 'DELETE' });
  assert.strictEqual(unauthDeleteOne.status, 401, 'DELETE /api/notifications/:id without JWT returns HTTP 401');
  console.log('  ✅ PASS: DELETE /api/notifications/:id without JWT returns HTTP 401');

  const unauthDeleteAll = await api(`${BACKEND_URL}/api/notifications`, { method: 'DELETE' });
  assert.strictEqual(unauthDeleteAll.status, 401, 'DELETE /api/notifications without JWT returns HTTP 401');
  console.log('  ✅ PASS: DELETE /api/notifications without JWT returns HTTP 401');

  // --- Register Primary Patient A ---
  console.log('\n--- Registering Primary Patient A ---');
  const patientAData = {
    name: 'Eleanor Vance',
    email: `notif_patient_a_${testRunId}@hospital.test`,
    password: 'Password123!'
  };
  const regARes = await api(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    body: JSON.stringify(patientAData)
  });
  assert.strictEqual(regARes.status, 201, 'Patient A registers successfully');
  const tokenA = regARes.data.token;
  const userAId = regARes.data.user.id || regARes.data.user._id;
  console.log(`  Registered Patient A: ${patientAData.email} (ID: ${userAId})`);

  const authHeadersA = { Authorization: `Bearer ${tokenA}` };

  // --- 2. Initial Empty State Verification ---
  console.log('\n--- 2. Initial Empty State Verification ---');
  const initList = await api(`${BACKEND_URL}/api/notifications`, { headers: authHeadersA });
  assert.strictEqual(initList.status, 200, 'GET /api/notifications returns HTTP 200');
  assert.strictEqual(initList.data.success, true, 'Response specifies success: true');
  assert.strictEqual(initList.data.count, 0, 'New patient notification count is 0');
  assert.strictEqual(initList.data.unreadCount, 0, 'New patient unreadCount is 0');
  assert(Array.isArray(initList.data.notifications), 'Notifications is an array');
  assert.strictEqual(initList.data.notifications.length, 0, 'Notifications array is empty');
  console.log('  ✅ PASS: New patient has empty notifications list (count: 0, unreadCount: 0)');

  const initUnreadCount = await api(`${BACKEND_URL}/api/notifications/unread-count`, { headers: authHeadersA });
  assert.strictEqual(initUnreadCount.status, 200, 'GET /api/notifications/unread-count returns HTTP 200');
  assert.strictEqual(initUnreadCount.data.unreadCount, 0, 'Unread count is strictly 0');
  console.log('  ✅ PASS: Initial unread-count is 0');

  // --- 3. Parameter Validation & Error Handling ---
  console.log('\n--- 3. Parameter Validation & Error Handling ---');
  const badIdRead = await api(`${BACKEND_URL}/api/notifications/invalid-id-format/read`, {
    method: 'PATCH',
    headers: authHeadersA
  });
  assert.strictEqual(badIdRead.status, 400, 'Malformed ID on read returns HTTP 400');
  console.log('  ✅ PASS: Malformed ID on read returns HTTP 400 Bad Request');

  const badIdDelete = await api(`${BACKEND_URL}/api/notifications/invalid-id-format`, {
    method: 'DELETE',
    headers: authHeadersA
  });
  assert.strictEqual(badIdDelete.status, 400, 'Malformed ID on delete returns HTTP 400');
  console.log('  ✅ PASS: Malformed ID on delete returns HTTP 400 Bad Request');

  const fakeId = '650000000000000000000000';
  const missingRead = await api(`${BACKEND_URL}/api/notifications/${fakeId}/read`, {
    method: 'PATCH',
    headers: authHeadersA
  });
  assert.strictEqual(missingRead.status, 404, 'Non-existent notification on read returns HTTP 404');
  console.log('  ✅ PASS: Non-existent notification on read returns HTTP 404 Not Found');

  const missingDelete = await api(`${BACKEND_URL}/api/notifications/${fakeId}`, {
    method: 'DELETE',
    headers: authHeadersA
  });
  assert.strictEqual(missingDelete.status, 404, 'Non-existent notification on delete returns HTTP 404');
  console.log('  ✅ PASS: Non-existent notification on delete returns HTTP 404 Not Found');

  // --- 4. Event 1: Appointment Booking Triggers Notification ---
  console.log('\n--- 4. Event 1: Appointment Booking Triggers Notification ---');
  const apptPayload = {
    doctor: 'Dr. Ali Smith',
    specialty: 'Cardiovascular Health',
    department: 'Cardiology',
    date: '2026-11-20',
    time: '10:30 AM',
    type: 'In-Person',
    reason: 'Routine cardiovascular follow-up'
  };
  const bookRes = await api(`${PROXY_URL}/api/appointments`, {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify(apptPayload)
  });
  assert.strictEqual(bookRes.status, 201, 'Appointment successfully booked (HTTP 201)');
  const createdAppt = bookRes.data.appointment;
  const apptId = createdAppt._id || createdAppt.id;

  const notifAfterBook = await api(`${BACKEND_URL}/api/notifications`, { headers: authHeadersA });
  assert.strictEqual(notifAfterBook.status, 200, 'GET /api/notifications returns HTTP 200');
  assert.strictEqual(notifAfterBook.data.count, 1, 'Notifications count is 1 after booking');
  assert.strictEqual(notifAfterBook.data.unreadCount, 1, 'Unread count is 1 after booking');

  const notif1 = notifAfterBook.data.notifications[0];
  assert.strictEqual(notif1.type, 'appointment', 'Notification type is "appointment"');
  assert.strictEqual(notif1.title, 'Appointment Scheduled', 'Title is "Appointment Scheduled"');
  assert(notif1.message.includes('Dr. Ali Smith'), 'Message includes physician name');
  assert(notif1.message.includes('2026-11-20'), 'Message includes appointment date');
  assert.strictEqual(notif1.relatedId, apptId, 'relatedId matches appointment ID');
  assert.strictEqual(notif1.isRead, false, 'isRead is false initially');
  console.log('  ✅ PASS: Appointment booking automatically generates appointment notification');
  console.log('  ✅ PASS: Notification correctly records relatedId, title, message, and unread status');

  // --- 5. Event 2: Appointment Reschedule Triggers Notification ---
  console.log('\n--- 5. Event 2: Appointment Reschedule Triggers Notification ---');
  const rescheduleRes = await api(`${BACKEND_URL}/api/appointments/${apptId}`, {
    method: 'PUT',
    headers: authHeadersA,
    body: JSON.stringify({
      date: '2026-11-25',
      time: '02:00 PM'
    })
  });
  assert.strictEqual(rescheduleRes.status, 200, 'Appointment rescheduled successfully (HTTP 200)');

  const notifAfterReschedule = await api(`${BACKEND_URL}/api/notifications`, { headers: authHeadersA });
  assert.strictEqual(notifAfterReschedule.data.count, 2, 'Notifications count is 2 after reschedule');
  assert.strictEqual(notifAfterReschedule.data.unreadCount, 2, 'Unread count is 2 after reschedule');

  const notif2 = notifAfterReschedule.data.notifications[0]; // Newest first
  assert.strictEqual(notif2.type, 'appointment', 'Reschedule notification type is "appointment"');
  assert.strictEqual(notif2.title, 'Appointment Rescheduled', 'Title is "Appointment Rescheduled"');
  assert(notif2.message.includes('2026-11-25'), 'Message contains rescheduled date');
  assert(notif2.message.includes('02:00 PM'), 'Message contains rescheduled time');
  assert.strictEqual(notif2.relatedId, apptId, 'relatedId matches appointment ID');
  console.log('  ✅ PASS: Rescheduling appointment automatically generates "Appointment Rescheduled" notification');

  // --- 6. Event 3: Health Record Upload Triggers Notification ---
  console.log('\n--- 6. Event 3: Health Record Upload Triggers Notification ---');
  const recordPayload = {
    title: 'Lipid Panel Laboratory Report',
    category: 'Lab Report',
    type: 'Lab Report',
    date: '2026-11-01',
    doctor: 'Dr. Ali Smith',
    department: 'Cardiology',
    notes: 'Total cholesterol 185 mg/dL within reference interval.'
  };
  const recordRes = await api(`${PROXY_URL}/api/records`, {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify(recordPayload)
  });
  assert.strictEqual(recordRes.status, 201, 'Health record created (HTTP 201)');
  const createdRecord = recordRes.data.record;
  const recordId = createdRecord._id || createdRecord.id;

  const notifAfterRecord = await api(`${BACKEND_URL}/api/notifications`, { headers: authHeadersA });
  assert.strictEqual(notifAfterRecord.data.count, 3, 'Notifications count is 3 after record upload');
  assert.strictEqual(notifAfterRecord.data.unreadCount, 3, 'Unread count is 3 after record upload');

  const notif3 = notifAfterRecord.data.notifications[0]; // Newest first
  assert.strictEqual(notif3.type, 'health-record', 'Notification type is "health-record"');
  assert.strictEqual(notif3.title, 'Health Record Uploaded', 'Title is "Health Record Uploaded"');
  assert(notif3.message.includes('Lipid Panel Laboratory Report'), 'Message includes document title');
  assert.strictEqual(notif3.relatedId, recordId, 'relatedId matches record ID');
  console.log('  ✅ PASS: Health record upload automatically generates "Health Record Uploaded" notification');

  // --- 7. Event 4: Appointment Cancellation Triggers Notification ---
  console.log('\n--- 7. Event 4: Appointment Cancellation Triggers Notification ---');
  const cancelRes = await api(`${BACKEND_URL}/api/appointments/${apptId}`, {
    method: 'DELETE',
    headers: authHeadersA
  });
  assert.strictEqual(cancelRes.status, 200, 'Appointment deleted/cancelled successfully (HTTP 200)');

  const notifAfterCancel = await api(`${BACKEND_URL}/api/notifications`, { headers: authHeadersA });
  assert.strictEqual(notifAfterCancel.data.count, 4, 'Notifications count is 4 after cancellation');
  assert.strictEqual(notifAfterCancel.data.unreadCount, 4, 'Unread count is 4 after cancellation');

  const notif4 = notifAfterCancel.data.notifications[0]; // Newest first
  assert.strictEqual(notif4.type, 'appointment', 'Cancellation notification type is "appointment"');
  assert.strictEqual(notif4.title, 'Appointment Cancelled', 'Title is "Appointment Cancelled"');
  assert(notif4.message.includes('cancelled'), 'Message mentions cancellation');
  console.log('  ✅ PASS: Appointment cancellation automatically generates "Appointment Cancelled" notification');

  // --- 8. Mark Single Notification as Read (PATCH /api/notifications/:id/read) ---
  console.log('\n--- 8. Mark Single Notification as Read ---');
  const targetNotifId = notif4._id || notif4.id;
  const readOneRes = await api(`${PROXY_URL}/api/notifications/${targetNotifId}/read`, {
    method: 'PATCH',
    headers: authHeadersA
  });
  assert.strictEqual(readOneRes.status, 200, 'PATCH /api/notifications/:id/read returns HTTP 200');
  assert.strictEqual(readOneRes.data.success, true, 'Response specifies success: true');
  assert.strictEqual(readOneRes.data.notification.isRead, true, 'Target notification isRead is now true');
  assert.strictEqual(readOneRes.data.unreadCount, 3, 'Remaining unreadCount is 3');

  const verifyUnread = await api(`${BACKEND_URL}/api/notifications/unread-count`, { headers: authHeadersA });
  assert.strictEqual(verifyUnread.data.unreadCount, 3, 'GET /api/notifications/unread-count confirms 3 unread');
  console.log('  ✅ PASS: Successfully marked single notification as read');
  console.log('  ✅ PASS: Unread count decremented from 4 to 3');

  // Calling read on already-read notification remains read (idempotent)
  const readAgainRes = await api(`${BACKEND_URL}/api/notifications/${targetNotifId}/read`, {
    method: 'PATCH',
    headers: authHeadersA
  });
  assert.strictEqual(readAgainRes.status, 200, 'Re-marking as read returns HTTP 200');
  assert.strictEqual(readAgainRes.data.unreadCount, 3, 'Unread count remains 3');
  console.log('  ✅ PASS: Re-marking already read notification is idempotent');

  // --- 9. Filtering and Pagination ---
  console.log('\n--- 9. Filtering and Pagination ---');
  const apptFilter = await api(`${BACKEND_URL}/api/notifications?type=appointment`, { headers: authHeadersA });
  assert.strictEqual(apptFilter.status, 200, 'Filtering by type=appointment returns HTTP 200');
  assert.strictEqual(apptFilter.data.count, 3, 'Patient has 3 appointment notifications');
  assert(apptFilter.data.notifications.every((n) => n.type === 'appointment'), 'All filtered items are appointment type');
  console.log('  ✅ PASS: Filtering by type="appointment" returns only appointment notifications');

  const recordFilter = await api(`${BACKEND_URL}/api/notifications?type=health-record`, { headers: authHeadersA });
  assert.strictEqual(recordFilter.status, 200, 'Filtering by type=health-record returns HTTP 200');
  assert.strictEqual(recordFilter.data.count, 1, 'Patient has 1 health-record notification');
  assert.strictEqual(recordFilter.data.notifications[0].type, 'health-record', 'Item is health-record');
  console.log('  ✅ PASS: Filtering by type="health-record" returns only health-record notifications');

  const limitFilter = await api(`${BACKEND_URL}/api/notifications?limit=2`, { headers: authHeadersA });
  assert.strictEqual(limitFilter.status, 200, 'Limit query returns HTTP 200');
  assert.strictEqual(limitFilter.data.notifications.length, 2, 'Result length capped at limit 2');
  assert.strictEqual(limitFilter.data.totalCount, 4, 'Total count reflects 4 total notifications');
  console.log('  ✅ PASS: Pagination limit works properly');

  // --- 10. Mark All Notifications as Read (PATCH /api/notifications/read-all) ---
  console.log('\n--- 10. Mark All Notifications as Read ---');
  const readAllRes = await api(`${PROXY_URL}/api/notifications/read-all`, {
    method: 'PATCH',
    headers: authHeadersA
  });
  assert.strictEqual(readAllRes.status, 200, 'PATCH /api/notifications/read-all returns HTTP 200');
  assert.strictEqual(readAllRes.data.success, true, 'Response specifies success: true');
  assert.strictEqual(readAllRes.data.modifiedCount, 3, 'Modified count is 3 (3 were unread)');
  assert.strictEqual(readAllRes.data.unreadCount, 0, 'Response reports unreadCount: 0');

  const verifyAllRead = await api(`${BACKEND_URL}/api/notifications`, { headers: authHeadersA });
  assert.strictEqual(verifyAllRead.data.unreadCount, 0, 'Unread count is 0');
  assert(verifyAllRead.data.notifications.every((n) => n.isRead === true), 'All notifications are now read');
  console.log('  ✅ PASS: markAllAsRead marks all remaining notifications as read');
  console.log('  ✅ PASS: Verified all items in list have isRead: true');

  // --- 11. Multi-Tenant Patient Isolation ---
  console.log('\n--- 11. Multi-Tenant Patient Isolation ---');
  const patientBData = {
    name: 'Julian Bashir',
    email: `notif_patient_b_${testRunId}@hospital.test`,
    password: 'Password123!'
  };
  const regBRes = await api(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    body: JSON.stringify(patientBData)
  });
  assert.strictEqual(regBRes.status, 201, 'Patient B registers successfully');
  const tokenB = regBRes.data.token;
  const userBId = regBRes.data.user.id || regBRes.data.user._id;
  console.log(`  Registered Patient B: ${patientBData.email} (ID: ${userBId})`);

  const authHeadersB = { Authorization: `Bearer ${tokenB}` };

  const patientBList = await api(`${BACKEND_URL}/api/notifications`, { headers: authHeadersB });
  assert.strictEqual(patientBList.status, 200, 'Patient B retrieves notifications (HTTP 200)');
  assert.strictEqual(patientBList.data.count, 0, 'Patient B sees 0 notifications (cannot see Patient A)');
  assert.strictEqual(patientBList.data.unreadCount, 0, 'Patient B sees 0 unread');
  console.log('  ✅ PASS: Patient B cannot view Patient A notifications (isolated data space)');

  // Patient B attempts to mark Patient A's notification as read
  const crossReadRes = await api(`${BACKEND_URL}/api/notifications/${targetNotifId}/read`, {
    method: 'PATCH',
    headers: authHeadersB
  });
  assert.strictEqual(crossReadRes.status, 404, 'Cross-tenant mark-read returns HTTP 404 Not Found');
  console.log('  ✅ PASS: Patient B cannot mark Patient A notification as read (HTTP 404 Not Found)');

  // Patient B attempts to delete Patient A's notification
  const crossDeleteRes = await api(`${BACKEND_URL}/api/notifications/${targetNotifId}`, {
    method: 'DELETE',
    headers: authHeadersB
  });
  assert.strictEqual(crossDeleteRes.status, 404, 'Cross-tenant delete returns HTTP 404 Not Found');
  console.log('  ✅ PASS: Patient B cannot delete Patient A notification (HTTP 404 Not Found)');

  // Patient B calls DELETE /api/notifications (bulk clear)
  const bClearRes = await api(`${BACKEND_URL}/api/notifications`, {
    method: 'DELETE',
    headers: authHeadersB
  });
  assert.strictEqual(bClearRes.status, 200, 'Patient B clear all returns HTTP 200');
  assert.strictEqual(bClearRes.data.deletedCount, 0, 'Patient B deleted 0 notifications');

  // Verify Patient A still has all 4 notifications
  const verifyACount = await api(`${BACKEND_URL}/api/notifications`, { headers: authHeadersA });
  assert.strictEqual(verifyACount.data.count, 4, 'Patient A still has all 4 notifications intact');
  console.log('  ✅ PASS: Patient B clearing notifications has zero impact on Patient A');

  // --- 12. Single and Bulk Deletion for Patient A ---
  console.log('\n--- 12. Single and Bulk Deletion for Patient A ---');
  const deleteOneRes = await api(`${PROXY_URL}/api/notifications/${targetNotifId}`, {
    method: 'DELETE',
    headers: authHeadersA
  });
  assert.strictEqual(deleteOneRes.status, 200, 'DELETE /api/notifications/:id returns HTTP 200');
  assert.strictEqual(deleteOneRes.data.success, true, 'Delete response specifies success: true');

  const afterDeleteOne = await api(`${BACKEND_URL}/api/notifications`, { headers: authHeadersA });
  assert.strictEqual(afterDeleteOne.data.count, 3, 'Notification count decremented to 3');
  console.log('  ✅ PASS: Successfully deleted single notification by ID');

  const deleteAllRes = await api(`${PROXY_URL}/api/notifications`, {
    method: 'DELETE',
    headers: authHeadersA
  });
  assert.strictEqual(deleteAllRes.status, 200, 'DELETE /api/notifications returns HTTP 200');
  assert.strictEqual(deleteAllRes.data.success, true, 'Delete all response specifies success: true');
  assert.strictEqual(deleteAllRes.data.deletedCount, 3, 'Deleted count reflects remaining 3 notifications');

  const afterDeleteAll = await api(`${BACKEND_URL}/api/notifications`, { headers: authHeadersA });
  assert.strictEqual(afterDeleteAll.data.count, 0, 'Notification count is now 0');
  assert.strictEqual(afterDeleteAll.data.unreadCount, 0, 'Unread count is now 0');
  console.log('  ✅ PASS: Successfully deleted all notifications for patient');

  // --- 13. Safe MongoDB Cleanup ---
  console.log('\n--- 13. Safe MongoDB Cleanup ---');
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;

  await db.collection('healthrecords').deleteMany({ userId: new mongoose.Types.ObjectId(userAId) });
  await db.collection('notifications').deleteMany({
    userId: { $in: [new mongoose.Types.ObjectId(userAId), new mongoose.Types.ObjectId(userBId)] }
  });
  await db.collection('users').deleteMany({
    _id: { $in: [new mongoose.Types.ObjectId(userAId), new mongoose.Types.ObjectId(userBId)] }
  });
  await mongoose.disconnect();
  console.log('  ✅ PASS: Successfully cleaned up temporary test users, records, and notifications');

  console.log('\n================================================================');
  console.log('🎉 Step 9 Verification Complete: All assertions passed!');
  console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test execution failed:', err);
  process.exit(1);
});
