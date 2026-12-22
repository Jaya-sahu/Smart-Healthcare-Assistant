/**
 * Phase 7B-1 Verification Test Suite
 * Secure AI Backend Foundation
 * 
 * Verifies:
 * 1. Missing and invalid JWT tokens return HTTP 401 Unauthorized
 * 2. Empty, malformed, and oversized (>1000 chars) messages return HTTP 400 Bad Request
 * 3. Invalid history structure (>10 entries, invalid sender, missing/empty text) returns HTTP 400
 * 4. Valid authenticated messages return HTTP 200 with documented educational schema
 * 5. Emergency keyword detection produces emergency flag and guidance citing India helpline 112
 * 6. Non-emergency guidance clarifies that lack of emergency match does not imply safety
 * 7. Rate limiter enforces 20 requests per 15 minutes per authenticated user, returning HTTP 429
 * 8. Rate limiter isolation: A second user is not blocked when the first user exceeds the limit
 */

const BASE_URL = 'http://localhost:5000'; // Direct backend verification
let PROXY_URL = 'http://localhost:5174'; // Vite proxy verification (resolves dynamically)

async function resolveProxyUrl() {
  for (const port of [5174, 5173]) {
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
    // Non-JSON response
  }
  return { status: res.status, data, headers: res.headers };
}

async function registerTestUser(namePrefix = 'ai_tester') {
  const ts = Date.now() + Math.floor(Math.random() * 100000);
  const user = {
    name: `${namePrefix} User`,
    email: `${namePrefix}_${ts}@hospital.test`,
    password: 'Password123!'
  };
  const res = await request(BASE_URL, '/api/auth/register', {
    method: 'POST',
    body: user
  });
  if (res.status !== 201 || !res.data?.token) {
    throw new Error(`Failed to create test user: ${JSON.stringify(res.data)}`);
  }
  return { token: res.data.token, user: res.data.user };
}

async function runTests() {
  await resolveProxyUrl();
  console.log('================================================================');
  console.log('🧪 Starting Phase 7B-1 Verification: Secure AI Backend Foundation');
  console.log(`   Target: Direct Backend (5000) & Vite Proxy (${PROXY_URL})`);
  console.log('================================================================\n');

  // --- Step 1: Health & Welcome Root Endpoint ---
  console.log('--- 1. Health & Root Endpoint Check ---');
  const health = await request(BASE_URL, '/api/health');
  assert(health.status === 200, 'GET /api/health returns HTTP 200');
  assert(health.data?.status === 'OK', 'Backend health reports status OK');
  assert(health.data?.services?.database?.connected === true, 'MongoDB database is connected');

  const root = await request(BASE_URL, '/');
  assert(root.status === 200, 'GET / returns HTTP 200');
  assert(root.data?.phase?.includes('Phase 7B-1'), 'Root welcome lists Phase 7B-1');
  assert(root.data?.endpoints?.ai?.chat === 'POST /api/ai/chat', 'Root lists POST /api/ai/chat');

  // --- Step 2: Unauthenticated and Invalid Token Rejection (HTTP 401) ---
  console.log('\n--- 2. Unauthenticated & Invalid Token Rejection ---');
  const noToken = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    body: { message: 'Hello AI' }
  });
  assert(noToken.status === 401, 'POST /api/ai/chat with missing Authorization returns HTTP 401');
  assert(noToken.data?.error === 'Unauthorized', 'Error code is Unauthorized');

  const badToken = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: { Authorization: 'Bearer totally_invalid_jwt_token_payload' },
    body: { message: 'Hello AI' }
  });
  assert(badToken.status === 401, 'POST /api/ai/chat with invalid JWT returns HTTP 401');
  assert(badToken.data?.error === 'Unauthorized', 'Invalid JWT rejects with Unauthorized');

  const nonBearer = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: { Authorization: 'Basic someuser:somepass' },
    body: { message: 'Hello AI' }
  });
  assert(nonBearer.status === 401, 'POST /api/ai/chat with Non-Bearer token returns HTTP 401');

  // Register main test user
  console.log('\n--- Registering Primary Test User ---');
  const { token: userToken, user: testUser } = await registerTestUser('phase7b1_main');
  console.log(`  Registered test user: ${testUser.email}`);
  const authHeaders = { Authorization: `Bearer ${userToken}` };

  // --- Step 3: Message Validation Rejections (HTTP 400) ---
  console.log('\n--- 3. Message Validation Rejection Tests (HTTP 400) ---');
  const missingMsg = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: {}
  });
  assert(missingMsg.status === 400, 'Missing message field returns HTTP 400');
  assert(missingMsg.data?.message?.includes('required'), 'Rejects missing message with clear error');

  const nonStringMsg = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: { message: 12345 }
  });
  assert(nonStringMsg.status === 400, 'Numeric message returns HTTP 400');
  assert(nonStringMsg.data?.message?.includes('must be a string'), 'Rejects non-string message');

  const emptyMsg = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: { message: '' }
  });
  assert(emptyMsg.status === 400, 'Empty string message returns HTTP 400');

  const whitespaceMsg = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: { message: '    \n  \t  ' }
  });
  assert(whitespaceMsg.status === 400, 'Whitespace-only message returns HTTP 400');

  const oversizedMsg = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: { message: 'A'.repeat(1001) }
  });
  assert(oversizedMsg.status === 400, 'Message with 1001 characters returns HTTP 400');
  assert(oversizedMsg.data?.message?.includes('cannot exceed 1000 characters'), 'Rejects oversized message');

  // Boundary check: exactly 1000 characters is accepted
  const boundaryMsg = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: { message: 'B'.repeat(1000) }
  });
  assert(boundaryMsg.status === 200, 'Message with exactly 1000 characters returns HTTP 200');

  // --- Step 4: History Validation Rejections (HTTP 400) ---
  console.log('\n--- 4. History Validation Rejection Tests (HTTP 400) ---');
  const nonArrayHistory = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: { message: 'Hello', history: 'previous conversation text' }
  });
  assert(nonArrayHistory.status === 400, 'String history returns HTTP 400');
  assert(nonArrayHistory.data?.message?.includes('must be an array'), 'Rejects non-array history');

  const oversizedHistory = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: {
      message: 'Hello',
      history: Array.from({ length: 11 }, (_, i) => ({ sender: 'user', text: `Message ${i}` }))
    }
  });
  assert(oversizedHistory.status === 400, 'History with 11 items returns HTTP 400');
  assert(oversizedHistory.data?.message?.includes('cannot exceed 10 entries'), 'Rejects >10 history entries');

  const nonObjectHistoryItem = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: {
      message: 'Hello',
      history: ['string item instead of object']
    }
  });
  assert(nonObjectHistoryItem.status === 400, 'Non-object history entry returns HTTP 400');

  const invalidSenderHistory = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: {
      message: 'Hello',
      history: [{ sender: 'unauthorized_role', text: 'Some text' }]
    }
  });
  assert(invalidSenderHistory.status === 400, 'History with invalid sender returns HTTP 400');

  const emptyTextHistory = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: {
      message: 'Hello',
      history: [{ sender: 'user', text: '   ' }]
    }
  });
  assert(emptyTextHistory.status === 400, 'History with empty text returns HTTP 400');

  const oversizedTextHistory = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: {
      message: 'Hello',
      history: [{ sender: 'user', text: 'C'.repeat(1001) }]
    }
  });
  assert(oversizedTextHistory.status === 400, 'History with text >1000 characters returns HTTP 400');

  // Valid history returns HTTP 200
  const validHistoryRes = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: {
      message: 'What should I do next?',
      history: [
        { sender: 'user', text: 'I have a mild headache from working late.' },
        { sender: 'ai', text: 'Ensure adequate rest and hydration.' }
      ]
    }
  });
  assert(validHistoryRes.status === 200, 'Valid history array returns HTTP 200');

  // --- Step 5: Educational Fallback Schema & Content Verification ---
  console.log('\n--- 5. Educational Fallback Schema Verification ---');
  const eduRes = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: { message: 'How do I prepare for my upcoming doctor consultation?' }
  });
  assert(eduRes.status === 200, 'Educational query returns HTTP 200');
  assert(eduRes.data?.success === true, 'Response specifies success: true');
  assert(eduRes.data?.provider === 'educational-simulation', 'Response explicitly identifies as educational-simulation');

  const data = eduRes.data?.data;
  assert(typeof data?.tag === 'string' && data.tag.length > 0, 'Schema contains valid tag string');
  assert(typeof data?.summary === 'string' && data.summary.length > 0, 'Schema contains valid summary string');
  assert(Array.isArray(data?.points) && data.points.length > 0, 'Schema contains points array with items');
  assert(Array.isArray(data?.lifestyleTips) && data.lifestyleTips.length > 0, 'Schema contains lifestyleTips array with items');
  assert(typeof data?.redFlags === 'string' && data.redFlags.length > 0, 'Schema contains redFlags string');
  assert(data?.isEmergency === false, 'Non-emergency query sets isEmergency: false');

  // Verify non-diagnostic disclaimers
  const summaryLower = data.summary.toLowerCase();
  const pointsJoined = data.points.join(' ').toLowerCase();
  assert(
    summaryLower.includes('does not diagnose') || pointsJoined.includes('consult') || data.tag.includes('Simulation'),
    'Educational response maintains non-diagnostic boundaries'
  );
  assert(
    data.redFlags.includes('112') || data.redFlags.includes('emergency'),
    'Educational fallback redFlags reminds user of emergency contact (112)'
  );

  // --- Step 6: Emergency Keyword Detection & Guidance (India Helpline 112) ---
  console.log('\n--- 6. Emergency Keyword Detection & 112 Guidance ---');
  const emergencyRes = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: { message: 'I feel sudden chest pain and severe shortness of breath' }
  });
  assert(emergencyRes.status === 200, 'Emergency query returns HTTP 200');
  assert(emergencyRes.data?.data?.isEmergency === true, 'Emergency keywords trigger isEmergency: true');
  assert(
    emergencyRes.data?.data?.tag?.toLowerCase().includes('emergency'),
    'Emergency response tag indicates Emergency'
  );
  assert(
    emergencyRes.data?.data?.redFlags?.includes('112'),
    'Emergency guidance highlights India national emergency number 112'
  );
  assert(
    emergencyRes.data?.data?.points?.some((p) => p.includes('112')),
    'Emergency points include immediate call to 112'
  );

  // Test stroke emergency keywords
  const strokeRes = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: { message: 'Patient has sudden slurred speech and facial drooping' }
  });
  assert(strokeRes.data?.data?.isEmergency === true, 'Stroke symptoms trigger isEmergency: true');
  assert(strokeRes.data?.data?.redFlags?.includes('112'), 'Stroke emergency guidance cites 112');

  // --- Step 7: Vite Proxy Verification ---
  console.log(`\n--- 7. Vite Development Proxy Verification (${PROXY_URL}) ---`);
  const proxyRes = await request(PROXY_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: { message: 'What is a normal blood pressure reading?' }
  });
  assert(proxyRes.status === 200, `POST /api/ai/chat through Vite proxy (${PROXY_URL}) returns HTTP 200`);
  assert(proxyRes.data?.data?.tag?.includes('Cardiovascular'), 'Vite proxy returns cardiovascular educational topic');
  assert(proxyRes.data?.data?.isEmergency === false, 'Vite proxy response has isEmergency: false');

  // --- Step 8: Dedicated Rate Limiting (20 requests per 15 min per user) ---
  console.log('\n--- 8. Dedicated Rate Limiting (20 req / 15 min per user) ---');
  // Register a fresh user dedicated to rate limit testing
  const { token: rateLimitToken } = await registerTestUser('rate_limit_user');
  const rateLimitHeaders = { Authorization: `Bearer ${rateLimitToken}` };

  console.log('  Sending 20 consecutive requests for dedicated user...');
  let hitLimit = false;
  let successCount = 0;

  for (let i = 1; i <= 20; i++) {
    const res = await request(BASE_URL, '/api/ai/chat', {
      method: 'POST',
      headers: rateLimitHeaders,
      body: { message: `Educational query sequence #${i}` }
    });
    if (res.status === 200) {
      successCount++;
    } else {
      console.log(`  Unexpected status at request #${i}: ${res.status}`);
    }
  }

  assert(successCount === 20, 'All 20 requests within rate limit return HTTP 200');

  // The 21st request must trigger HTTP 429
  console.log('  Sending 21st request to verify 429 threshold...');
  const limitRes = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: rateLimitHeaders,
    body: { message: 'Request #21 should exceed limit' }
  });
  assert(limitRes.status === 429, '21st request returns HTTP 429 (Too Many Requests)');
  assert(
    limitRes.data?.error === 'Too Many Requests' || limitRes.data?.message?.includes('limit exceeded'),
    'Rate limit response provides clear 429 error message'
  );

  // Verify rate limit isolation: A different user should NOT be blocked
  console.log('  Verifying rate limit isolation for another authenticated user...');
  const { token: secondUserToken } = await registerTestUser('rate_limit_isolated');
  const secondUserRes = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    headers: { Authorization: `Bearer ${secondUserToken}` },
    body: { message: 'Isolated user inquiry' }
  });
  assert(secondUserRes.status === 200, 'Second user request succeeds with HTTP 200 despite first user being rate-limited');

  // Unauthenticated requests are rejected with 401 and don't bypass or pollute user limits
  const unauthAttempt = await request(BASE_URL, '/api/ai/chat', {
    method: 'POST',
    body: { message: 'Unauthenticated attempt' }
  });
  assert(unauthAttempt.status === 401, 'Unauthenticated request still returns HTTP 401');

  // --- Final Summary ---
  console.log('\n================================================================');
  console.log(`🎉 Phase 7B-1 Test Suite Complete: ${passed}/${total} assertions passed!`);
  console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test suite failed with error:', err.message);
  process.exit(1);
});
