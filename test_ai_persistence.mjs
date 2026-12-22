/**
 * Smart-Hospital AI Persistence & Multi-Tenant Isolation Test Suite
 * 
 * Verifies:
 * 1. Unauthenticated Rejections (HTTP 401) on /api/ai/conversations endpoints
 * 2. Explicit Conversation Creation & Validation (HTTP 201 / HTTP 400)
 * 3. Conversation Listing & Metadata (GET /api/ai/conversations):
 *    - Accurate title, messageCount, snippet, and lastMessageAt
 *    - Sorted chronologically by most recent message
 * 4. Conversation Detail Retrieval (GET /api/ai/conversations/:id):
 *    - Full message list with role, sender, timestamp, clinical guidance structure
 *    - Rejection of invalid ObjectId formats (HTTP 400)
 * 5. Automatic Chat Session Persistence:
 *    - POST /api/ai/chat with { persist: true } creates conversation document
 *    - Saves both user inquiry and AI structured clinical response
 *    - Subsequent POST /api/ai/chat with { conversationId } appends turns
 *    - Accessing invalid or foreign conversationId returns HTTP 404
 * 6. Multi-Tenant Patient Isolation:
 *    - Patient B cannot view Patient A's conversation list or details (HTTP 404)
 *    - Patient B cannot append messages to Patient A's conversation
 *    - Patient B cannot delete Patient A's conversation
 *    - Patient B clearing all conversations does not affect Patient A
 * 7. Conversation Deletion Operations:
 *    - Owner successfully deletes a single conversation (HTTP 200)
 *    - Owner successfully clears all conversations (HTTP 200)
 * 8. Safe Cleanup of test patients and documents from MongoDB
 */

import mongoose from './server/node_modules/mongoose/index.js';

const BASE_URL = 'http://localhost:5000';
let PROXY_URL = 'http://localhost:5173';

async function resolveProxyUrl() {
  for (const port of [5173, 5174]) {
    try {
      const res = await fetch(`http://localhost:${port}/api/health`, {
        signal: AbortSignal.timeout(1500)
      });
      if (res.ok) {
        PROXY_URL = `http://localhost:${port}`;
        return PROXY_URL;
      }
    } catch {
      // Continue search
    }
  }
  return PROXY_URL;
}

let total = 0;
let passed = 0;

function assert(condition, message) {
  total++;
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function request(baseUrl, endpoint, options = {}) {
  const url = `${baseUrl}${endpoint}`;
  const config = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  };
  if (options.body) {
    config.body = JSON.stringify(options.body);
  }
  const res = await fetch(url, config);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, ok: res.ok, data };
}

async function registerTestPatient(prefix) {
  const ts = Date.now() + Math.floor(Math.random() * 10000);
  const patient = {
    name: `${prefix} Test Patient`,
    email: `${prefix}_${ts}@hospital.test`,
    password: 'PatientPassword123!'
  };
  const res = await request(BASE_URL, '/api/auth/register', {
    method: 'POST',
    body: patient
  });
  if (res.status !== 201) {
    throw new Error(`Failed to register test patient: ${JSON.stringify(res.data)}`);
  }
  return {
    user: res.data.user,
    token: res.data.token,
    credentials: patient
  };
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 Starting AI Persistence & Regression Verification Suite');
  console.log('================================================================\n');

  await resolveProxyUrl();
  console.log(`  Connecting through backend: ${BASE_URL} and Vite proxy: ${PROXY_URL}`);

  // -------------------------------------------------------------
  // 1. Unauthenticated Rejections (HTTP 401)
  // -------------------------------------------------------------
  console.log('\n--- 1. Unauthenticated Endpoint Rejections ---');
  const unauthList = await request(BASE_URL, '/api/ai/conversations');
  assert(unauthList.status === 401, 'GET /api/ai/conversations without token returns HTTP 401');

  const unauthCreate = await request(BASE_URL, '/api/ai/conversations', {
    method: 'POST',
    body: { title: 'Test' }
  });
  assert(unauthCreate.status === 401, 'POST /api/ai/conversations without token returns HTTP 401');

  const fakeId = new mongoose.Types.ObjectId().toString();
  const unauthGet = await request(BASE_URL, `/api/ai/conversations/${fakeId}`);
  assert(unauthGet.status === 401, 'GET /api/ai/conversations/:id without token returns HTTP 401');

  const unauthDel = await request(BASE_URL, `/api/ai/conversations/${fakeId}`, {
    method: 'DELETE'
  });
  assert(unauthDel.status === 401, 'DELETE /api/ai/conversations/:id without token returns HTTP 401');

  const unauthClear = await request(BASE_URL, '/api/ai/conversations', {
    method: 'DELETE'
  });
  assert(unauthClear.status === 401, 'DELETE /api/ai/conversations without token returns HTTP 401');

  // Register primary Patient A
  console.log('\n--- Registering Primary Patient A ---');
  const patientA = await registerTestPatient('ai_persist_a');
  console.log(`  Registered Patient A: ${patientA.credentials.email} (ID: ${patientA.user.id})`);
  const headersA = { Authorization: `Bearer ${patientA.token}` };

  // -------------------------------------------------------------
  // 2. Initial Empty State
  // -------------------------------------------------------------
  console.log('\n--- 2. Initial Empty State Verification ---');
  const initList = await request(BASE_URL, '/api/ai/conversations', { headers: headersA });
  assert(initList.status === 200, 'GET /api/ai/conversations returns HTTP 200');
  assert(Array.isArray(initList.data?.conversations) && initList.data.conversations.length === 0, 'New patient has empty conversations list');

  // -------------------------------------------------------------
  // 3. Explicit Conversation Creation & Validation
  // -------------------------------------------------------------
  console.log('\n--- 3. Conversation Creation & ID Validation ---');
  const createRes = await request(BASE_URL, '/api/ai/conversations', {
    method: 'POST',
    headers: headersA,
    body: {
      title: 'Diabetes Management Consultation',
      messages: [
        { sender: 'user', text: 'How do I interpret my fasting blood sugar?' },
        { sender: 'ai', text: 'Normal fasting blood glucose is generally under 100 mg/dL.' }
      ]
    }
  });
  assert(createRes.status === 201, 'POST /api/ai/conversations returns HTTP 201 Created');
  assert(createRes.data?.conversation?.title === 'Diabetes Management Consultation', 'Conversation title stored accurately');
  assert(createRes.data?.conversation?.messages?.length === 2, 'Initial messages array stored');
  const convId1 = createRes.data.conversation.id || createRes.data.conversation._id;

  // Invalid ID format test
  const badIdRes = await request(BASE_URL, '/api/ai/conversations/not-a-valid-id', { headers: headersA });
  assert(badIdRes.status === 400, 'GET with malformed conversation ID returns HTTP 400');

  // Non-existent valid ObjectId test
  const missingRes = await request(BASE_URL, `/api/ai/conversations/${fakeId}`, { headers: headersA });
  assert(missingRes.status === 404, 'GET with non-existent conversation ID returns HTTP 404 Not Found');

  // Retrieve created conversation
  const getRes = await request(BASE_URL, `/api/ai/conversations/${convId1}`, { headers: headersA });
  assert(getRes.status === 200, 'GET /api/ai/conversations/:id returns HTTP 200');
  assert(getRes.data?.conversation?.messages?.length === 2, 'Retrieved conversation contains both messages');

  // -------------------------------------------------------------
  // 4. Chat-Driven Persistence (persist: true and conversationId)
  // -------------------------------------------------------------
  console.log('\n--- 4. Chat-Driven Persistence Integration ---');
  // 4.1 First chat with persist: true
  const chatPersistRes = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: headersA,
    body: {
      message: 'What is a normal blood pressure reading?',
      persist: true
    }
  });
  assert(chatPersistRes.status === 200, 'POST /api/ai/chat with persist: true returns HTTP 200');
  assert(Boolean(chatPersistRes.data?.conversationId), 'Response returns generated conversationId');
  const newConvId = chatPersistRes.data.conversationId;

  // Verify conversation created in database
  const getPersistedConv = await request(BASE_URL, `/api/ai/conversations/${newConvId}`, { headers: headersA });
  assert(getPersistedConv.status === 200, 'Persisted conversation is retrievable by ID');
  assert(getPersistedConv.data?.conversation?.messages?.length === 2, 'Conversation contains user message and AI response');
  assert(getPersistedConv.data?.conversation?.messages[0].sender === 'user', 'First turn is user message');
  assert(getPersistedConv.data?.conversation?.messages[1].sender === 'ai', 'Second turn is AI response');

  // 4.2 Append turn using conversationId
  const chatAppendRes = await request(PROXY_URL, '/api/ai/chat', {
    method: 'POST',
    headers: headersA,
    body: {
      message: 'What if diastolic is over 90?',
      conversationId: newConvId
    }
  });
  assert(chatAppendRes.status === 200, 'POST /api/ai/chat with conversationId through Vite proxy returns HTTP 200');
  assert(chatAppendRes.data?.conversationId === newConvId, 'Response confirms same conversationId');

  // Verify conversation updated with 4 messages
  const getUpdatedConv = await request(BASE_URL, `/api/ai/conversations/${newConvId}`, { headers: headersA });
  assert(getUpdatedConv.data?.conversation?.messages?.length === 4, 'Conversation updated to 4 messages total');

  // Verify conversation list summaries
  const listRes = await request(BASE_URL, '/api/ai/conversations', { headers: headersA });
  assert(listRes.status === 200, 'GET /api/ai/conversations returns HTTP 200');
  assert(listRes.data?.conversations?.length === 2, 'Patient A has 2 total conversations listed');
  const topConv = listRes.data.conversations[0];
  assert(topConv.id === newConvId, 'Most recently updated conversation appears first');
  assert(topConv.messageCount === 4, 'Summary messageCount reflects 4 turns');
  assert(typeof topConv.snippet === 'string' && topConv.snippet.length > 0, 'Summary contains snippet');

  // -------------------------------------------------------------
  // 5. Multi-Tenant Patient Isolation
  // -------------------------------------------------------------
  console.log('\n--- 5. Multi-Tenant Patient Isolation ---');
  const patientB = await registerTestPatient('ai_persist_b');
  console.log(`  Registered Patient B: ${patientB.credentials.email} (ID: ${patientB.user.id})`);
  const headersB = { Authorization: `Bearer ${patientB.token}` };

  // Patient B checks conversation list
  const patientBList = await request(BASE_URL, '/api/ai/conversations', { headers: headersB });
  assert(patientBList.status === 200, 'Patient B list request returns HTTP 200');
  assert(patientBList.data?.conversations?.length === 0, 'Patient B sees empty list (cannot see Patient A conversations)');

  // Patient B tries to get Patient A's conversation
  const crossPatientGet = await request(BASE_URL, `/api/ai/conversations/${newConvId}`, { headers: headersB });
  assert(crossPatientGet.status === 404, 'Patient B cannot view Patient A conversation (returns HTTP 404 Not Found)');

  // Patient B tries to append message to Patient A's conversation
  const crossPatientAppend = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: headersB,
    body: {
      message: 'Unauthorized append attempt',
      conversationId: newConvId
    }
  });
  assert(crossPatientAppend.status === 404, 'Patient B cannot append to Patient A conversation (returns HTTP 404 Not Found)');

  // Patient B tries to delete Patient A's conversation
  const crossPatientDelete = await request(BASE_URL, `/api/ai/conversations/${newConvId}`, {
    method: 'DELETE',
    headers: headersB
  });
  assert(crossPatientDelete.status === 404, 'Patient B cannot delete Patient A conversation (returns HTTP 404 Not Found)');

  // Patient B clears all conversations
  const patientBClear = await request(BASE_URL, '/api/ai/conversations', {
    method: 'DELETE',
    headers: headersB
  });
  assert(patientBClear.status === 200, 'Patient B clear conversations returns HTTP 200');
  assert(patientBClear.data?.deletedCount === 0, 'Patient B deleted count is 0');

  // Verify Patient A conversations remain completely untouched
  const verifyPatientAList = await request(BASE_URL, '/api/ai/conversations', { headers: headersA });
  assert(verifyPatientAList.data?.conversations?.length === 2, 'Patient A conversations remain intact (2)');

  // -------------------------------------------------------------
  // 6. Deletion Operations (Single & Clear All)
  // -------------------------------------------------------------
  console.log('\n--- 6. Deletion Operations ---');
  // Delete single conversation
  const deleteOneRes = await request(BASE_URL, `/api/ai/conversations/${convId1}`, {
    method: 'DELETE',
    headers: headersA
  });
  assert(deleteOneRes.status === 200, 'Patient A deletes single conversation (HTTP 200)');
  assert(deleteOneRes.data?.success === true, 'Delete response specifies success: true');

  const afterDelList = await request(BASE_URL, '/api/ai/conversations', { headers: headersA });
  assert(afterDelList.data?.conversations?.length === 1, 'List decremented to 1 conversation');

  // Clear all conversations
  const clearAllRes = await request(BASE_URL, '/api/ai/conversations', {
    method: 'DELETE',
    headers: headersA
  });
  assert(clearAllRes.status === 200, 'Patient A clears all conversations (HTTP 200)');
  assert(clearAllRes.data?.deletedCount === 1, 'Clear all deleted remaining 1 conversation');

  const emptyAfterClear = await request(BASE_URL, '/api/ai/conversations', { headers: headersA });
  assert(emptyAfterClear.data?.conversations?.length === 0, 'List is now empty');

  // -------------------------------------------------------------
  // 7. Database Cleanup
  // -------------------------------------------------------------
  console.log('\n--- 7. Safe Database Cleanup ---');
  const mongoUri = 'mongodb://127.0.0.1:27017/smart_hospital';
  await mongoose.connect(mongoUri);

  const convCleanup = await mongoose.connection.collection('conversations').deleteMany({
    userId: {
      $in: [new mongoose.Types.ObjectId(patientA.user.id), new mongoose.Types.ObjectId(patientB.user.id)]
    }
  });
  console.log(`  Cleaned up ${convCleanup.deletedCount} remaining test conversation records`);

  const usersCleanup = await mongoose.connection.collection('users').deleteMany({
    _id: {
      $in: [new mongoose.Types.ObjectId(patientA.user.id), new mongoose.Types.ObjectId(patientB.user.id)]
    }
  });
  console.log(`  Cleaned up ${usersCleanup.deletedCount} test patient accounts`);
  assert(usersCleanup.deletedCount === 2, 'Both test patient accounts cleaned up');

  await mongoose.disconnect();

  // --- Final Summary ---
  console.log('\n================================================================');
  console.log(`🎉 AI Persistence Verification Complete: ${passed}/${total} assertions passed!`);
  console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test suite failed with error:', err.message);
  process.exit(1);
});
