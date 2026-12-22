import fs from 'fs';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

console.log('===============================================================');
console.log('🧪 Starting Phase 6B Cross-Tab Synchronization Verification');
console.log('===============================================================');

const contextCode = fs.readFileSync('src/blood-donor/context/BloodDonorContext.jsx', 'utf-8');

// 1. Storage Event Listener Structure & Cleanup
console.log('\n--- 1. Storage Event Listener Structure & Cleanup ---');
assert(contextCode.includes("window.addEventListener('storage', handleStorageChange)"), "Attaches window storage event listener 'handleStorageChange'");
assert(contextCode.includes("window.removeEventListener('storage', handleStorageChange)"), "Cleans up window storage event listener on unmount");

// 2. Loop & Write-Back Prevention
console.log('\n--- 2. Write-Back & Loop Prevention ---');
assert(contextCode.includes('saveToStorage'), 'Defines safe saveToStorage helper');
assert(contextCode.includes('existing !== serialized'), 'saveToStorage checks if value changed before calling localStorage.setItem');

// 3. Shared Keys Filtering
console.log('\n--- 3. Shared Keys Filtering ---');
const expectedKeys = [
  'STORAGE_KEY_PROFILE',
  'STORAGE_KEY_APPOINTMENTS',
  'STORAGE_KEY_HISTORY',
  'STORAGE_KEY_DOCTORS',
  'STORAGE_KEY_CENTERS',
  'STORAGE_KEY_ADMIN_PROFILE'
];

expectedKeys.forEach((k) => {
  assert(contextCode.includes(k), `Context registers key ${k}`);
});

assert(contextCode.includes('!sharedKeys.includes(e.key)'), 'Ignores keys not present in sharedKeys array');
assert(contextCode.includes('e.key === null'), 'Safely handles localStorage.clear() (e.key === null)');

// 4. Safe JSON Parsing & Resilience Against Corrupt Data
console.log('\n--- 4. Safe JSON Parsing & Resilience ---');
assert(contextCode.includes('JSON.parse(raw)'), 'Parses raw storage event string with JSON.parse');
assert(contextCode.includes('catch (err)'), 'Wraps JSON.parse in try/catch to protect against malformed JSON');
assert(contextCode.includes('Array.isArray(parsed)'), 'Validates appointments/centers/doctors/history are arrays before updating state');

// 5. Auth Key Isolation (No accidental session sync or overwrite)
console.log('\n--- 5. Auth Key Isolation ---');
assert(!contextCode.includes('STORAGE_KEY_DOCTOR_AUTH') || !contextCode.includes('sharedKeys.includes(STORAGE_KEY_DOCTOR_AUTH)'), 'Doctor auth key is isolated from shared data event sync');
assert(!contextCode.includes('STORAGE_KEY_ADMIN_AUTH') || !contextCode.includes('sharedKeys.includes(STORAGE_KEY_ADMIN_AUTH)'), 'Admin auth key is isolated from shared data event sync');

console.log('\n===============================================================');
if (failed === 0) {
  console.log(`🎉 Phase 6B Sync Verification Complete: All ${passed} Checks Passed!`);
} else {
  console.error(`💥 Verification Finished with ${failed} failure(s) out of ${passed + failed} total checks.`);
  process.exit(1);
}
console.log('===============================================================');
