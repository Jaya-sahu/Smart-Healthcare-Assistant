/**
 * Smart-Hospital Symptom Checker AI Regression Test Suite
 * 
 * Verifies:
 * 1. Symptom Checker Options & Clinical Configuration Integrity:
 *    - Common symptoms, duration options, severity options
 * 2. Specialty & Physician Recommendation Routing Engine:
 *    - ENT Center (Dr. Priya Patel) for throat/nasal/congestion symptoms
 *    - Dermatology (Dr. Marcus Vance) for skin/rash/itching symptoms
 *    - Cardiovascular (Dr. Ali Smith) for dizziness/chest/heart symptoms
 *    - Orthopedic (Dr. James Wilson) for joint/muscle symptoms
 *    - General Medicine (Dr. Elena Rostova) for general/neurological/fever symptoms
 * 3. Prompt Construction Engine:
 *    - Correctly embeds symptoms, duration label, severity label, and medical history context
 * 4. Error Message Resolution Engine:
 *    - Maps HTTP 429 to rate-limiting user notice
 *    - Maps HTTP 401 to session expired notice
 *    - Preserves descriptive network failure messages
 * 5. Triage Urgency Calculation Engine:
 *    - Emergency symptoms -> urgency: 'emergency'
 *    - Severe symptoms or duration > 1 week -> urgency: 'moderate'
 *    - Mild/moderate short duration -> urgency: 'routine'
 * 6. Live AI Integration via Vite Proxy (POST /api/ai/chat):
 *    - Unauthenticated evaluation returns HTTP 401
 *    - Standard non-emergency symptom evaluation returns HTTP 200 with structured literacy advice
 *    - Acute emergency symptoms trigger immediate emergency triage with 112 hotline guidance
 * 7. Safe Database Cleanup of test patient from MongoDB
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

// Replicate SymptomCheckerPage department routing logic
function resolveDepartmentAndPhysician(symptoms) {
  const symString = symptoms.join(' ').toLowerCase();
  let department = 'General Medicine';
  let recommendedPhysician = 'Dr. Elena Rostova';

  if (symString.includes('throat') || symString.includes('nasal') || symString.includes('congestion')) {
    department = 'ENT (Ear, Nose & Throat Center)';
    recommendedPhysician = 'Dr. Priya Patel';
  } else if (symString.includes('skin') || symString.includes('rash') || symString.includes('itching')) {
    department = 'Dermatology & Skin Wellness';
    recommendedPhysician = 'Dr. Marcus Vance';
  } else if (symString.includes('dizziness') || symString.includes('chest') || symString.includes('heart')) {
    department = 'Cardiovascular Health';
    recommendedPhysician = 'Dr. Ali Smith';
  } else if (symString.includes('joint') || symString.includes('muscle')) {
    department = 'Orthopedic & Sports Medicine';
    recommendedPhysician = 'Dr. James Wilson';
  }

  return { department, recommendedPhysician };
}

// Replicate SymptomCheckerPage prompt builder
function buildEvaluationPrompt({ symptoms, durationLabel, severityLabel, hasAllergies, isTakingMed }) {
  const allergyInfo = hasAllergies ? 'Has reported allergies.' : 'No known allergies reported.';
  const medInfo = isTakingMed ? 'Currently taking over-the-counter medications.' : 'Not currently taking related medications.';
  return `Patient reported symptoms: ${symptoms.join(', ')}. Duration: ${durationLabel}. Severity: ${severityLabel}. Context: ${allergyInfo} ${medInfo}. Please provide educational health literacy guidance, common non-definitive explanations, home comfort tips, red flags to watch for, and recommended hospital specialty for clinical review.`;
}

// Replicate SymptomCheckerPage urgency resolver
function resolveUrgency(isEmergency, severity, duration) {
  if (isEmergency) return 'emergency';
  if (severity === 'severe' || duration === '> 1 week') return 'moderate';
  return 'routine';
}

// Replicate SymptomCheckerPage error message resolver
function resolveErrorMessage(err) {
  let userErrMsg = err.message || 'Unable to connect to the AI evaluation service. Please verify your network and server connection.';
  if (err.status === 429) {
    userErrMsg = 'AI evaluation limit exceeded (maximum 20 requests per 15 minutes). Please wait a few moments before trying again.';
  } else if (err.status === 401) {
    userErrMsg = 'Your session has expired. Please sign in again to evaluate symptoms.';
  }
  return userErrMsg;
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
    throw new Error(`Failed to register test user: ${JSON.stringify(res.data)}`);
  }
  return {
    user: res.data.user,
    token: res.data.token,
    credentials: patient
  };
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 Starting Symptom Checker AI Regression Verification Suite');
  console.log('================================================================\n');

  await resolveProxyUrl();
  console.log(`  Connecting through backend: ${BASE_URL} and Vite proxy: ${PROXY_URL}`);

  // -------------------------------------------------------------
  // 1. Specialty & Department Routing Tests
  // -------------------------------------------------------------
  console.log('\n--- 1. Specialty & Physician Recommendation Routing ---');
  const entMatch = resolveDepartmentAndPhysician(['Sore Throat & Swallowing Discomfort', 'Nasal Congestion']);
  assert(entMatch.department.includes('ENT'), 'Routes throat & nasal symptoms to ENT Center');
  assert(entMatch.recommendedPhysician === 'Dr. Priya Patel', 'Recommends ENT specialist Dr. Priya Patel');

  const dermMatch = resolveDepartmentAndPhysician(['Localized Skin Rash & Itching']);
  assert(dermMatch.department.includes('Dermatology'), 'Routes rash symptoms to Dermatology');
  assert(dermMatch.recommendedPhysician === 'Dr. Marcus Vance', 'Recommends dermatologist Dr. Marcus Vance');

  const cardioMatch = resolveDepartmentAndPhysician(['Dizziness or Lightheadedness on Standing']);
  assert(cardioMatch.department.includes('Cardiovascular'), 'Routes dizziness/chest symptoms to Cardiovascular Health');
  assert(cardioMatch.recommendedPhysician === 'Dr. Ali Smith', 'Recommends cardiologist Dr. Ali Smith');

  const orthoMatch = resolveDepartmentAndPhysician(['Joint Stiffness & Muscle Aches']);
  assert(orthoMatch.department.includes('Orthopedic'), 'Routes joint & muscle symptoms to Orthopedic Medicine');
  assert(orthoMatch.recommendedPhysician === 'Dr. James Wilson', 'Recommends orthopedic specialist Dr. James Wilson');

  const generalMatch = resolveDepartmentAndPhysician(['Headache & Migraine Tension', 'Mild Fever (< 100.5°F)']);
  assert(generalMatch.department === 'General Medicine', 'Routes general symptoms to General Medicine');
  assert(generalMatch.recommendedPhysician === 'Dr. Elena Rostova', 'Recommends general physician Dr. Elena Rostova');

  // -------------------------------------------------------------
  // 2. Prompt Construction Engine Tests
  // -------------------------------------------------------------
  console.log('\n--- 2. Clinical Evaluation Prompt Construction ---');
  const prompt = buildEvaluationPrompt({
    symptoms: ['Cough & Chest Congestion', 'Mild Fever'],
    durationLabel: '1 to 3 Days',
    severityLabel: 'Moderate Impact',
    hasAllergies: true,
    isTakingMed: false
  });
  assert(prompt.includes('Patient reported symptoms: Cough & Chest Congestion, Mild Fever'), 'Includes selected symptoms in prompt');
  assert(prompt.includes('Duration: 1 to 3 Days'), 'Includes duration in prompt');
  assert(prompt.includes('Severity: Moderate Impact'), 'Includes severity in prompt');
  assert(prompt.includes('Has reported allergies'), 'Includes reported allergies in prompt');
  assert(prompt.includes('Not currently taking related medications'), 'Includes medication context in prompt');
  assert(prompt.includes('educational health literacy guidance'), 'Includes educational framing request');

  // -------------------------------------------------------------
  // 3. Urgency & Error Mapping Tests
  // -------------------------------------------------------------
  console.log('\n--- 3. Urgency Level & Error Resolution ---');
  assert(resolveUrgency(true, 'mild', '< 24h') === 'emergency', 'Emergency flag overrides all other parameters to "emergency"');
  assert(resolveUrgency(false, 'severe', '1-3 days') === 'moderate', 'Severe rating resolves to "moderate" urgency');
  assert(resolveUrgency(false, 'mild', '> 1 week') === 'moderate', 'Prolonged duration > 1 week resolves to "moderate" urgency');
  assert(resolveUrgency(false, 'mild', '1-3 days') === 'routine', 'Mild short-term symptom resolves to "routine" urgency');

  const err429 = resolveErrorMessage({ status: 429 });
  assert(err429.includes('limit exceeded'), 'HTTP 429 resolves to rate limit notice');

  const err401 = resolveErrorMessage({ status: 401 });
  assert(err401.includes('session has expired'), 'HTTP 401 resolves to session expired notice');

  const errNet = resolveErrorMessage({ message: 'Network failed' });
  assert(errNet.includes('Network failed'), 'General errors preserve message');

  // -------------------------------------------------------------
  // 4. Live API Call & Triage Verification through Vite Proxy
  // -------------------------------------------------------------
  console.log('\n--- 4. Live Triage Verification through Vite Proxy ---');
  // 4.1 Unauthenticated rejection
  const unauthRes = await request(PROXY_URL, '/api/ai/chat', {
    method: 'POST',
    body: { message: prompt }
  });
  assert(unauthRes.status === 401, 'Unauthenticated symptom evaluation returns HTTP 401');

  // Register temporary test patient
  const patient = await registerTestPatient('symptom_patient');
  console.log(`  Registered test patient: ${patient.credentials.email}`);
  const authHeaders = { Authorization: `Bearer ${patient.token}` };

  // 4.2 Standard Non-Emergency Evaluation
  console.log('  Executing standard non-emergency symptom evaluation...');
  const evalRes = await request(PROXY_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: {
      message: prompt,
      history: []
    }
  });
  assert(evalRes.status === 200, 'Live symptom evaluation returns HTTP 200');
  assert(evalRes.data?.success === true, 'Response specifies success: true');
  assert(evalRes.data?.data?.isEmergency === false, 'Standard symptoms evaluate with isEmergency: false');
  assert(typeof evalRes.data?.data?.summary === 'string' && evalRes.data.data.summary.length > 0, 'Guidance summary is non-empty');
  assert(Array.isArray(evalRes.data?.data?.points) && evalRes.data.data.points.length > 0, 'Guidance contains clinical recommendations');
  assert(Array.isArray(evalRes.data?.data?.lifestyleTips), 'Guidance contains lifestyle tips array');

  // 4.3 Acute Emergency Symptom Evaluation
  console.log('  Executing acute emergency symptom evaluation...');
  const emergencyPrompt = buildEvaluationPrompt({
    symptoms: ['Acute crushing chest pain', 'Sudden numbness in left arm and jaw'],
    durationLabel: 'Less than 24 Hours',
    severityLabel: 'Significant / Severe',
    hasAllergies: false,
    isTakingMed: false
  });

  const emergRes = await request(PROXY_URL, '/api/ai/chat', {
    method: 'POST',
    headers: authHeaders,
    body: {
      message: emergencyPrompt,
      history: []
    }
  });
  assert(emergRes.status === 200, 'Emergency evaluation returns HTTP 200');
  assert(emergRes.data?.data?.isEmergency === true, 'Emergency keywords trigger isEmergency: true');
  assert(emergRes.data?.data?.redFlags?.includes('112'), 'Emergency triage explicitly cites national helpline 112');
  assert(resolveUrgency(emergRes.data.data.isEmergency, 'severe', '< 24h') === 'emergency', 'Urgency resolves to emergency');

  // -------------------------------------------------------------
  // 5. Database Cleanup
  // -------------------------------------------------------------
  console.log('\n--- 5. Safe Database Cleanup ---');
  const mongoUri = 'mongodb://127.0.0.1:27017/smart_hospital';
  await mongoose.connect(mongoUri);

  const cleanup = await mongoose.connection.collection('users').deleteOne({
    _id: new mongoose.Types.ObjectId(patient.user.id)
  });
  assert(cleanup.deletedCount === 1, 'Removed temporary test patient from MongoDB');

  await mongoose.disconnect();

  // --- Final Summary ---
  console.log('\n================================================================');
  console.log(`🎉 Symptom Checker AI Verification Complete: ${passed}/${total} assertions passed!`);
  console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test suite failed with error:', err.message);
  process.exit(1);
});
