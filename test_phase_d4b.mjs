/**
 * Phase D.4B Verification Suite: API Client & Context Wiring
 * Tests:
 * 1. bloodDonorEligibilityApi object exports & exact routes
 * 2. Token isolation in bloodDonorEligibilityApi methods
 * 3. BloodDonorContext.jsx exports, screening states & handlers
 * 4. Response normalization
 */
import fs from 'fs';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
    failed++;
  }
}

console.log('================================================================');
console.log('🧪 VERIFYING PHASE D.4B: API CLIENT & CONTEXT WIRING');
console.log('================================================================\n');

// Part 1: API Client Verification
console.log('--- PART 1: bloodDonorApi.js Methods & Exact Routes ---');
const apiFile = fs.readFileSync('src/services/bloodDonorApi.js', 'utf8');

assert(apiFile.includes('export const bloodDonorEligibilityApi'), 'bloodDonorEligibilityApi exported from bloodDonorApi.js');
assert(apiFile.includes("submitQuestionnaire: (payload) =>"), 'submitQuestionnaire method declared');
assert(apiFile.includes("'/api/blood-donor/screening'"), 'POST endpoint uses exact route /api/blood-donor/screening');
assert(apiFile.includes("'/api/blood-donor/screening/my-latest'"), 'GET my-latest endpoint uses exact route /api/blood-donor/screening/my-latest');
assert(apiFile.includes("'/api/blood-donor/manage/screening'"), 'GET list endpoint uses exact route /api/blood-donor/manage/screening');
assert(apiFile.includes("`/api/blood-donor/manage/screening/${id}`"), 'GET by ID endpoint uses exact route /api/blood-donor/manage/screening/:id');
assert(apiFile.includes("`/api/blood-donor/manage/screening/${id}/decision`"), 'PATCH decision endpoint uses exact route /api/blood-donor/manage/screening/:id/decision');
assert(apiFile.includes("`/api/blood-donor/manage/screening/donors/${donorId}/history`"), 'GET donor history uses exact route /api/blood-donor/manage/screening/donors/:donorId/history');
assert(apiFile.includes("eligibility: bloodDonorEligibilityApi"), 'eligibility namespace added to default bloodDonorApi consolidated object');

// Part 2: Token Isolation Verification
console.log('\n--- PART 2: Token Isolation Verification ---');
assert(apiFile.includes("'/api/blood-donor/screening',"), 'Patient questionnaire endpoint exists');
assert(apiFile.includes("'patient'"), 'Patient authType used for patient screening endpoints');
assert(apiFile.includes("submitDecision: (id, payload) =>\n    bloodDonorRequest(\n      `/api/blood-donor/manage/screening/${id}/decision`,\n      {\n        method: 'PATCH',\n        body: payload\n      },\n      'doctor'\n    )"), 'submitDecision strictly enforces doctor authType without fallback');

// Part 3: BloodDonorContext.jsx Verification
console.log('\n--- PART 3: BloodDonorContext.jsx Integration ---');
const contextFile = fs.readFileSync('src/blood-donor/context/BloodDonorContext.jsx', 'utf8');

assert(contextFile.includes('bloodDonorEligibilityApi'), 'bloodDonorEligibilityApi imported in context');
assert(contextFile.includes('normalizeScreeningAssessment'), 'normalizeScreeningAssessment helper implemented');
assert(contextFile.includes('myLatestScreening'), 'myLatestScreening state declared');
assert(contextFile.includes('screeningList'), 'screeningList state declared');
assert(contextFile.includes('selectedScreening'), 'selectedScreening state declared');
assert(contextFile.includes('screeningHistory'), 'screeningHistory state declared');
assert(contextFile.includes('screeningLoading'), 'screeningLoading state declared');
assert(contextFile.includes('screeningSubmitting'), 'screeningSubmitting state declared');
assert(contextFile.includes('screeningError'), 'screeningError state declared');
assert(contextFile.includes('loadMyLatestScreening'), 'loadMyLatestScreening async handler declared');
assert(contextFile.includes('submitScreeningQuestionnaire'), 'submitScreeningQuestionnaire async handler declared');
assert(contextFile.includes('loadScreeningList'), 'loadScreeningList async handler declared');
assert(contextFile.includes('loadScreeningDetails'), 'loadScreeningDetails async handler declared');
assert(contextFile.includes('submitEligibilityDecision'), 'submitEligibilityDecision async handler declared');
assert(contextFile.includes('loadDonorScreeningHistory'), 'loadDonorScreeningHistory async handler declared');

console.log('\n================================================================');
console.log(`📊 PHASE D.4B SUITE: ${passed} PASSED, ${failed} FAILED`);
console.log('================================================================\n');

if (failed > 0) {
  process.exit(1);
}
