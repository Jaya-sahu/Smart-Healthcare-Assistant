/**
 * AI Assistant Service — Hybrid Gemini Integration & Educational Safety Fallback Engine
 * 
 * Phase 7B-2: Google Gemini Integration with Safe Fallback & Emergency Triage
 * 
 * IMPORTANT MEDICAL & SAFETY DISCLAIMER:
 * This service provides structured educational health guidance and clinic consultation preparation.
 * It does NOT diagnose medical conditions, provide medical treatment, or prescribe medications.
 * The absence of an automated emergency match does NOT guarantee a patient is safe.
 * Emergency assistance in India is accessible via national helpline 112.
 */

import { GoogleGenAI, Type } from '@google/genai';

// Critical emergency keywords that require immediate medical attention
export const EMERGENCY_KEYWORDS = [
  'chest pain',
  'chest pressure',
  'heart attack',
  'shortness of breath',
  'difficulty breathing',
  'cannot breathe',
  'cant breathe',
  'stroke',
  'face drooping',
  'facial drooping',
  'slurred speech',
  'sudden numbness',
  'unconscious',
  'loss of consciousness',
  'severe bleeding',
  'heavy bleeding',
  'coughing blood',
  'vomiting blood',
  'anaphylaxis',
  'severe allergic reaction',
  'poisoning',
  'overdose',
  'suicidal',
  'severe burns'
];

/**
 * Checks if the user message contains any high-acuity emergency keywords
 * @param {string} text - User message string
 * @returns {boolean}
 */
export const detectEmergency = (text) => {
  if (!text || typeof text !== 'string') return false;
  const lower = text.toLowerCase();
  return EMERGENCY_KEYWORDS.some((kw) => lower.includes(kw));
};

/**
 * Generates an emergency alert response advising immediate action via helpline 112
 * @returns {object} Structured emergency guidance response
 */
export const buildEmergencyResponse = () => {
  return {
    tag: 'Emergency Medical Alert (Immediate Action Required)',
    summary:
      'Potential medical emergency detected. This educational platform CANNOT provide emergency triage, diagnose conditions, or manage acute medical crises. Please seek immediate professional emergency medical care.',
    points: [
      'Call national emergency services immediately at 112 (or your local emergency number like 911 / 999).',
      'Proceed immediately to the nearest hospital emergency department or casualty ward.',
      'Do not attempt self-medication, home remedies, or drive yourself if experiencing chest pain, dizziness, or weakness.',
      'Inform a family member, colleague, or bystander nearby so they can assist you while emergency responders arrive.'
    ],
    lifestyleTips: [
      'Emergency symptoms require immediate physical evaluation by trained emergency medical specialists.',
      'Do not wait for appointment scheduling or online guidance when severe symptoms develop.'
    ],
    redFlags:
      'CRITICAL EMERGENCY: Call 112 immediately. Acute chest discomfort, breathing failure, sudden paralysis, or severe trauma require rapid emergency intervention.',
    isEmergency: true
  };
};

/**
 * Common educational topic templates matching clinic guidance domains
 */
export const EDUCATIONAL_TOPICS = {
  bp: {
    matchKeywords: ['blood pressure', 'bp', 'hypertension', 'systolic', 'diastolic'],
    tag: 'Cardiovascular Educational Overview (Simulation)',
    summary:
      'Blood pressure reflects the hydrostatic force exerted by circulating blood against arterial walls. Standard adult resting guidelines categorize values below 120/80 mmHg as optimal.',
    points: [
      'Systolic (upper number): Peak arterial pressure during left ventricular contraction.',
      'Diastolic (lower number): Resting arterial pressure between cardiac contractions.',
      'A single isolated high or low reading does not establish a clinical condition; trends over multiple days provide meaningful diagnostic data for your doctor.',
      'Discuss consecutive morning and evening home log readings with Dr. Ali Smith (Cardiology) during a formal consultation.'
    ],
    lifestyleTips: [
      'Moderate dietary sodium consumption (< 2,300 mg/day) and maintain adequate hydration.',
      'Engage in at least 150 minutes of moderate aerobic activity weekly as approved by your physician.'
    ]
  },
  headache: {
    matchKeywords: ['headache', 'migraine', 'eye strain', 'screen', 'tension headache'],
    tag: 'Ergonomic & Wellness Education (Simulation)',
    summary:
      'Prolonged visual display screen exposure frequently induces digital asthenopia (eye strain) and mild cervical tension-type headaches.',
    points: [
      'Practice the 20-20-20 rule: Every 20 minutes, focus on an object 20 feet away for 20 seconds.',
      'Maintain adequate ambient lighting to reduce high-contrast glare between your screen and surroundings.',
      'Stay hydrated, as mild subclinical dehydration frequently triggers tension headaches.'
    ],
    lifestyleTips: [
      'Position your workstation display monitor at or slightly below eye level at arm length distance.',
      'Schedule routine preventive checkups if headaches become recurrent or alter in pattern.'
    ]
  },
  consultation: {
    matchKeywords: ['consultation', 'doctor', 'appointment', 'prepare', 'physician', 'visit'],
    tag: 'Consultation Preparation Guidance (Simulation)',
    summary:
      'Preparing in advance for your clinic visit enables comprehensive communication and maximizes consultation value with your physician.',
    points: [
      'Prepare a chronological timeline of your symptoms, noting when they began and any identifiable triggers.',
      'List all current medications, dietary supplements, and documented allergies.',
      'Bring recent laboratory or diagnostic radiology reports for physician review.',
      'Write down 2-3 specific questions regarding your preventive health goals.'
    ],
    lifestyleTips: [
      'Arrive 10 minutes early to complete vitals baseline checkups.',
      'Wear loose-fitting clothing if auscultation, ECG, or physical examination is anticipated.'
    ]
  },
  labs: {
    matchKeywords: ['lab', 'cbc', 'blood test', 'diagnostic', 'hemoglobin', 'platelet', 'wbc'],
    tag: 'Diagnostic Laboratory Literacy (Simulation)',
    summary:
      'Routine laboratory panels (such as Complete Blood Count or Metabolic Panels) provide quantitative physiological indicators that physicians correlate with physical findings.',
    points: [
      'Reference intervals reflect standard population statistical distributions and vary slightly between laboratory assays.',
      'Isolated minor deviations from reference ranges frequently have benign physiological explanations.',
      'Only your ordering physician (such as Dr. Elena Rostova) can provide definitive clinical interpretation of diagnostic reports.'
    ],
    lifestyleTips: [
      'Always follow pre-test fasting instructions precisely when metabolic panels or lipid profiles are scheduled.',
      'Keep copies of previous lab reports to track physiological trends across time.'
    ]
  }
};

/**
 * Builds a deterministic educational response for non-emergency user inquiries
 * @param {string} text - User message string
 * @returns {object} Structured educational guidance response
 */
export const buildEducationalResponse = (text) => {
  const lower = (text || '').toLowerCase();

  // Find matching educational topic
  let matchedTopic = null;
  for (const topic of Object.values(EDUCATIONAL_TOPICS)) {
    if (topic.matchKeywords.some((kw) => lower.includes(kw))) {
      matchedTopic = topic;
      break;
    }
  }

  const tag = matchedTopic ? matchedTopic.tag : 'Educational Guidance (Simulated Backend Fallback)';
  const summary = matchedTopic
    ? matchedTopic.summary
    : 'Thank you for your inquiry. This educational fallback engine provides general healthcare literacy and clinic preparation guidance. This system does not diagnose medical conditions or prescribe therapeutic regimens.';

  const points = matchedTopic
    ? matchedTopic.points
    : [
        'Document symptom duration, severity, and any aggravating or relieving factors in a personal health log.',
        'Schedule a routine consultation with an appropriate Smart-Hospital department (e.g. General Medicine, Cardiology, Dermatology, ENT, or Orthopedics) for personalized medical evaluation.',
        'Consult licensed clinical staff before making alterations to prescribed medications or starting unverified health supplements.'
      ];

  const lifestyleTips = matchedTopic
    ? matchedTopic.lifestyleTips
    : [
        'Balanced whole-food nutrition, adequate daily hydration, and 7-9 hours of nightly sleep support baseline wellness.',
        'Always consult with your assigned Smart-Hospital physician for clinical evaluations and personal health decisions.'
      ];

  const redFlags =
    'Safety Notice: The absence of an automated emergency flag does NOT guarantee that symptoms are non-urgent. If you experience crushing chest pain, difficulty breathing, sudden numbness, or severe trauma, seek emergency medical care or call 112 immediately.';

  return {
    tag,
    summary,
    points,
    lifestyleTips,
    redFlags,
    isEmergency: false
  };
};

/**
 * Strict System Instruction enforcing non-diagnostic boundaries and safety rules
 */
export const GEMINI_SYSTEM_INSTRUCTION = `You are an educational and informational healthcare assistant prototype for the Smart-Hospital system.

CRITICAL MEDICAL & SAFETY RULES:
1. EDUCATIONAL ONLY: You provide general healthcare education, patient health literacy, lifestyle wellness tips, and doctor appointment preparation ONLY.
2. NO DIAGNOSES: You CANNOT and MUST NOT diagnose any medical condition, illness, or disorder.
3. NO PRESCRIPTIONS: You CANNOT and MUST NOT prescribe, suggest, or recommend medications, pharmaceuticals, or drug dosages.
4. CLINICAL REFERRAL: Always advise patients to seek formal physical evaluation from a licensed medical professional or their Smart-Hospital physician for definitive diagnosis and treatment.
5. EMERGENCY TRIAGE: If the user describes potentially life-threatening or acute symptoms (e.g. severe chest pain, breathing failure, slurred speech, sudden facial drooping, severe blood loss, loss of consciousness):
   - Set "isEmergency" to true.
   - Instruct the patient to call the national emergency services in India at 112 immediately or proceed to the nearest hospital emergency room.
   - Prohibit self-medication, home remedies, or operating a motor vehicle.
6. NON-EMERGENCY: If the symptoms are mild or educational, set "isEmergency" to false and include preventive, ergonomic, or preparation guidance. Always remind the user in "redFlags" that absence of an alert does not guarantee safety and to call 112 if condition worsens.
7. STRUCTURED FORMAT: You MUST return a JSON object adhering exactly to the specified JSON schema.`;

/**
 * JSON Schema for Gemini structured output
 */
export const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    tag: {
      type: Type.STRING,
      description: "Short topic category (e.g. 'Cardiovascular Literacy', 'Ergonomic Education', 'Consultation Preparation')"
    },
    summary: {
      type: Type.STRING,
      description: 'Clear, empathetic educational summary adhering strictly to non-diagnostic boundaries'
    },
    points: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 4 educational points for patient literacy and clinic preparation'
    },
    lifestyleTips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '1 to 3 lifestyle, ergonomic, or consultation preparation tips'
    },
    redFlags: {
      type: Type.STRING,
      description: 'Critical warning signs requiring immediate medical care, explicitly noting India emergency helpline 112'
    },
    isEmergency: {
      type: Type.BOOLEAN,
      description: 'True if symptoms indicate a potential medical emergency; false otherwise'
    }
  },
  required: ['tag', 'summary', 'points', 'lifestyleTips', 'redFlags', 'isEmergency']
};

/**
 * Formats conversation history and current message into valid alternating Gemini contents
 * @param {string} message - Current user message
 * @param {Array} history - Array of previous messages [{ sender: 'user'|'ai', text: string }]
 * @returns {Array} Gemini contents array
 */
export const buildGeminiContents = (message, history = []) => {
  const turns = [];

  for (const item of history) {
    if (!item || typeof item.text !== 'string' || !item.text.trim()) continue;
    const role = (item.sender === 'user') ? 'user' : 'model';

    // Gemini API requires the first content turn to have role 'user'
    if (turns.length === 0 && role === 'model') {
      continue;
    }

    const lastTurn = turns[turns.length - 1];
    if (lastTurn && lastTurn.role === role) {
      // Consolidate consecutive turns of the same role
      lastTurn.parts[0].text += `\n${item.text.trim()}`;
    } else {
      turns.push({
        role,
        parts: [{ text: item.text.trim() }]
      });
    }
  }

  // Append current user message
  const lastTurn = turns[turns.length - 1];
  if (lastTurn && lastTurn.role === 'user') {
    lastTurn.parts[0].text += `\n${message.trim()}`;
  } else {
    turns.push({
      role: 'user',
      parts: [{ text: message.trim() }]
    });
  }

  return turns;
};

/**
 * Validates that an object conforms to the expected educational response schema
 * @param {any} data
 * @returns {boolean}
 */
export const validateGeminiOutput = (data) => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;

  if (typeof data.tag !== 'string' || !data.tag.trim()) return false;
  if (typeof data.summary !== 'string' || !data.summary.trim()) return false;

  if (!Array.isArray(data.points) || data.points.length === 0) return false;
  if (!data.points.every((p) => typeof p === 'string' && p.trim().length > 0)) return false;

  if (!Array.isArray(data.lifestyleTips) || data.lifestyleTips.length === 0) return false;
  if (!data.lifestyleTips.every((t) => typeof t === 'string' && t.trim().length > 0)) return false;

  if (typeof data.redFlags !== 'string' || !data.redFlags.trim()) return false;
  if (typeof data.isEmergency !== 'boolean') return false;

  return true;
};

/**
 * Utility to run an async operation with a hard timeout limit
 */
export const runWithTimeout = (promise, ms = 20000) => {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`AI provider request timed out after ${ms}ms`));
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timer);
  });
};

/**
 * Calls the official Google Gemini API to generate structured educational responses
 * @param {string} message - Trimmed user query
 * @param {Array} history - Validated history array
 * @param {object} [clientOverride] - Optional injected client for testing
 * @returns {Promise<object>} Structured response conforming to UI schema
 */
export const callGemini = async (message, history = [], clientOverride = null) => {
  const apiKey = process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.trim() : '';
  if (!apiKey && !clientOverride) {
    throw new Error('GEMINI_API_KEY is not configured in server environment');
  }

  const modelName = process.env.GEMINI_MODEL ? process.env.GEMINI_MODEL.trim() : 'gemini-3.5-flash-lite';
  const ai = clientOverride || new GoogleGenAI({ apiKey });

  const contents = buildGeminiContents(message, history);

  const apiCall = ai.models.generateContent({
    model: modelName,
    contents,
    config: {
      systemInstruction: GEMINI_SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: GEMINI_RESPONSE_SCHEMA,
      temperature: 0.2
    }
  });

  const response = await runWithTimeout(apiCall, 20000);

  if (!response || !response.text) {
    throw new Error('Empty response received from Gemini provider');
  }

  let parsed;
  try {
    parsed = JSON.parse(response.text);
  } catch (parseError) {
    throw new Error(`Failed to parse Gemini output as JSON: ${parseError.message}`);
  }

  if (!validateGeminiOutput(parsed)) {
    throw new Error('Gemini output failed schema validation');
  }

  // Safety reinforcement: if marked emergency, ensure 112 is referenced in redFlags
  if (parsed.isEmergency && !parsed.redFlags.includes('112')) {
    parsed.redFlags = `EMERGENCY ALERT: Call national emergency services at 112 immediately. ${parsed.redFlags}`;
  }

  return parsed;
};

/**
 * Main service entrypoint: Coordinates independent safety gating, Gemini generation, and safe fallbacks
 * @param {string} message - Validated user query
 * @param {Array} [history] - Validated previous conversation history
 * @param {object} [options] - Optional testing configuration
 * @returns {Promise<{ provider: string, data: object }>}
 */
export const generateAIResponse = async (message, history = [], options = {}) => {
  // 1. Independent Emergency Keyword Detection (Gated before any external API call)
  if (detectEmergency(message)) {
    return {
      provider: 'educational-simulation',
      data: buildEmergencyResponse()
    };
  }

  // 2. Check if a Gemini API key is configured
  const apiKey = process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.trim() : '';
  if (!apiKey && !options.clientOverride) {
    // Graceful, transparent deterministic educational fallback
    return {
      provider: 'educational-simulation',
      data: buildEducationalResponse(message)
    };
  }

  // 3. Attempt Gemini Generation with safe fallback
  try {
    const data = await callGemini(message, history, options.clientOverride);
    return {
      provider: 'gemini',
      data
    };
  } catch (error) {
    // Never log patient query, credentials, or keys
    console.warn(
      '[AI Service] Gemini call failed; falling back to deterministic educational response:',
      error?.message || 'Unknown error'
    );
    return {
      provider: 'educational-simulation',
      data: buildEducationalResponse(message)
    };
  }
};

/**
 * Backwards compatibility helper returning the data payload directly
 */
export const generateEducationalResponse = async (message, history = []) => {
  const result = await generateAIResponse(message, history);
  return result.data;
};
