/**
 * Automated Verification Script for Contact Page Authentication Protection
 * Tests route configuration, ProtectedRoute logic, Login destination redirection,
 * and live backend authentication endpoints.
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const BACKEND_URL = 'http://localhost:5000';
const FRONTEND_URL = 'http://localhost:5173';

console.log('=====================================================');
console.log(' SMART-HOSPITAL: CONTACT PAGE AUTH VERIFICATION');
console.log('=====================================================\n');

let passCount = 0;
let totalCount = 0;

function test(description, fn) {
  totalCount++;
  try {
    fn();
    console.log(`[PASS] ${description}`);
    passCount++;
  } catch (err) {
    console.error(`[FAIL] ${description}`);
    console.error(`       Error: ${err.message}`);
  }
}

async function asyncTest(description, fn) {
  totalCount++;
  try {
    await fn();
    console.log(`[PASS] ${description}`);
    passCount++;
  } catch (err) {
    console.error(`[FAIL] ${description}`);
    console.error(`       Error: ${err.message}`);
  }
}

// 1. Static Route Configuration Verification in App.jsx
test('1. App.jsx route configuration protects /contact', () => {
  const appCode = fs.readFileSync(path.resolve('src/App.jsx'), 'utf-8');
  
  // Verify /contact is wrapped inside ProtectedRoute
  const protectedContactRegex = /<Route\s+element=\{<ProtectedRoute\s*\/>\}>\s*<Route\s+path="\/contact"\s+element=\{<Contact\s*\/>\}\s*\/>\s*<\/Route>/;
  assert(protectedContactRegex.test(appCode), 'App.jsx must wrap /contact inside <Route element={<ProtectedRoute />}>');
});

test('2. App.jsx preserves other public routes outside ProtectedRoute', () => {
  const appCode = fs.readFileSync(path.resolve('src/App.jsx'), 'utf-8');
  
  assert(appCode.includes('<Route path="/" element={<Home />} />'), 'Home route must be public');
  assert(appCode.includes('<Route path="/about" element={<About />} />'), 'About route must be public');
  assert(appCode.includes('<Route path="/features" element={<Features />} />'), 'Features route must be public');
  assert(appCode.includes('<Route path="/login" element={<Login />} />'), 'Login route must be accessible');
  assert(appCode.includes('<Route path="/register" element={<Register />} />'), 'Register route must be accessible');
});

// 2. ProtectedRoute logic verification
test('3. ProtectedRoute redirects unauthenticated users to /login preserving state.from', () => {
  const guardCode = fs.readFileSync(path.resolve('src/components/ProtectedRoute.jsx'), 'utf-8');
  
  assert(guardCode.includes('!isAuthenticated'), 'ProtectedRoute must check !isAuthenticated');
  assert(
    guardCode.includes('<Navigate to="/login" state={{ from: location }} replace />'),
    'ProtectedRoute must navigate to /login with state={{ from: location }}'
  );
  assert(guardCode.includes('<Outlet />'), 'ProtectedRoute must render <Outlet /> for authenticated users');
});

// 3. Login redirect destination resolution
test('4. Login.jsx preserves and prioritizes state.from destination', () => {
  const loginCode = fs.readFileSync(path.resolve('src/pages/Login.jsx'), 'utf-8');
  
  assert(
    loginCode.includes("location.state?.from?.pathname"),
    'Login.jsx must check location.state?.from?.pathname'
  );
  assert(
    loginCode.includes("navigate(from, { replace: true })"),
    'Login.jsx must navigate(from, { replace: true }) after successful login'
  );
  assert(
    loginCode.includes('Create an account') || loginCode.includes('register') || loginCode.includes('Register'),
    'Login.jsx must retain link to Register page'
  );
});

// 4. Contact UI Preservation
test('5. Contact.jsx preserves UI, emergency warning, and contact form', () => {
  const contactCode = fs.readFileSync(path.resolve('src/pages/Contact.jsx'), 'utf-8');
  
  assert(contactCode.includes('Contact Smart-Hospital'), 'Contact header title preserved');
  assert(contactCode.includes('Medical Emergency Warning') || contactCode.includes('emergency'), 'Emergency notice preserved');
  assert(contactCode.includes('department'), 'Department selection preserved');
  assert(contactCode.includes('Send Us a Message') || contactCode.includes('handleSubmit'), 'Contact form preserved');
});

// 5. Backend Auth Endpoints Live Verification
await asyncTest('6. Backend authentication API verifies valid login and generates JWT', async () => {
  const testEmail = 'contact.tester@smart-hospital.health';
  const testPassword = 'SecurePassword2026!';
  
  // Try register first in case user doesn't exist
  let token = null;
  const regRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Contact Test User',
      email: testEmail,
      password: testPassword
    })
  });

  if (regRes.status === 201) {
    const data = await regRes.json();
    token = data.token;
  } else {
    // Already registered, perform login
    const loginRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword
      })
    });
    assert.strictEqual(loginRes.status, 200, 'Login response should be HTTP 200');
    const data = await loginRes.json();
    token = data.token;
  }

  assert(token, 'Response should contain a valid JWT token');

  // Verify /api/auth/me using token (simulates session restoration on page refresh)
  const meRes = await fetch(`${BACKEND_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.strictEqual(meRes.status, 200, 'Token session verification should be HTTP 200');
  const meData = await meRes.json();
  assert.strictEqual(meData.user?.email, testEmail, 'Me endpoint returns correct user');
});

await asyncTest('7. Backend rejects unauthenticated or invalid session check', async () => {
  const badRes = await fetch(`${BACKEND_URL}/api/auth/me`, {
    headers: { Authorization: 'Bearer invalid_or_expired_token' }
  });
  assert.strictEqual(badRes.status, 401, 'Invalid token must return HTTP 401 Unauthorized');
});

// 6. Frontend Dev Server Delivery
await asyncTest('8. Frontend dev server serves React application', async () => {
  const res = await fetch(FRONTEND_URL);
  assert.strictEqual(res.status, 200, 'Frontend Vite dev server responds with HTTP 200');
  const text = await res.text();
  assert(text.includes('Smart-Hospital') || text.includes('root'), 'Frontend serves valid HTML');
});

console.log('\n-----------------------------------------------------');
console.log(`Results: ${passCount}/${totalCount} tests passed.`);
console.log('=====================================================');

if (passCount !== totalCount) {
  process.exit(1);
}
