/**
 * Smart-Hospital — Patient Dashboard Fictional Demo Data
 * 
 * NOTICE: All records, names, vitals, diagnoses, and clinic data below are
 * completely fictional sample data created strictly for an academic B.Tech
 * final-year project demonstration. No real patient data is used.
 */

export const INITIAL_PATIENT_PROFILE = {
  id: "SH-PAT-9042",
  fullName: "Sarah Johnson",
  dateOfBirth: "1994-06-14",
  age: 32,
  gender: "Female",
  bloodGroup: "O+",
  email: "sarah.johnson@example.com",
  phone: "+1 (555) 382-9104",
  address: "442 Evergreen Terrace",
  city: "Springfield",
  state: "IL",
  zipCode: "62704",
  emergencyContact: {
    name: "Michael Johnson",
    relationship: "Spouse",
    phone: "+1 (555) 382-9105"
  },
  primaryPhysician: "Dr. Ali Smith (Cardiology)",
  knownAllergies: ["Penicillin (Mild skin rash)", "Peanuts (Mild sensitivity)"],
  chronicConditions: ["Mild seasonal allergic rhinitis"],
  currentMedications: [
    {
      id: "med-1",
      name: "Loratadine",
      dosage: "10 mg",
      frequency: "Once daily as needed",
      indication: "Seasonal allergy symptom relief",
      prescribedBy: "Dr. Elena Rostova"
    },
    {
      id: "med-2",
      name: "Cholecalciferol (Vitamin D3)",
      dosage: "2000 IU",
      frequency: "Daily with food",
      indication: "Routine nutritional maintenance",
      prescribedBy: "Dr. Elena Rostova"
    }
  ]
};

export const INITIAL_VITALS = {
  bloodPressure: {
    value: "118/76",
    unit: "mmHg",
    status: "Optimal",
    lastRecorded: "Today, 08:30 AM",
    note: "Normal resting blood pressure"
  },
  heartRate: {
    value: "72",
    unit: "bpm",
    status: "Normal",
    lastRecorded: "Today, 08:30 AM",
    note: "Resting sinus rhythm"
  },
  oxygenSaturation: {
    value: "98",
    unit: "%",
    status: "Normal",
    lastRecorded: "Today, 08:30 AM",
    note: "Room air baseline"
  },
  bodyTemperature: {
    value: "98.4",
    unit: "°F",
    status: "Normal",
    lastRecorded: "Today, 08:30 AM",
    note: "Oral measurement"
  },
  bmi: {
    value: "22.4",
    unit: "kg/m²",
    status: "Healthy Weight",
    lastRecorded: "Oct 10, 2026",
    note: "Height: 5'6\" | Weight: 139 lbs"
  },
  bloodGlucose: {
    value: "92",
    unit: "mg/dL",
    status: "Normal",
    lastRecorded: "Oct 10, 2026",
    note: "Fasting morning sample"
  }
};

export const INITIAL_APPOINTMENTS = [
  {
    id: "APT-2026-8942",
    doctor: "Dr. Ali Smith",
    specialty: "Cardiology",
    department: "Cardiovascular Health",
    date: "2026-10-24",
    time: "10:30 AM",
    type: "In-Person",
    location: "Main Clinic, Suite 304",
    status: "Confirmed",
    reason: "Routine 6-month blood pressure review and preventive cardiovascular follow-up.",
    notes: "Please bring a log of morning blood pressure readings from the past 7 days."
  },
  {
    id: "APT-2026-9015",
    doctor: "Dr. Elena Rostova",
    specialty: "General Medicine",
    department: "Internal & Preventive Care",
    date: "2026-11-05",
    time: "02:15 PM",
    type: "Video Consultation",
    location: "Smart-Hospital Secure Telehealth Room",
    status: "Scheduled",
    reason: "Annual preventive wellness review & lab test discussion.",
    notes: "Ensure stable internet connection and audio test prior to session."
  }
];

export const PAST_APPOINTMENTS = [
  {
    id: "APT-2026-7120",
    doctor: "Dr. Marcus Vance",
    specialty: "Dermatology",
    department: "Dermatology & Skin Wellness",
    date: "2026-08-12",
    time: "11:00 AM",
    type: "In-Person",
    location: "East Wing, Suite 205",
    status: "Completed",
    reason: "Evaluation of mild localized skin irritation on forearm.",
    outcome: "Identified mild contact reaction. Recommended topical hydrocortisone and fragrance-free soap."
  },
  {
    id: "APT-2026-6401",
    doctor: "Dr. Priya Patel",
    specialty: "ENT (Otolaryngology)",
    department: "Ear, Nose & Throat Center",
    date: "2026-05-18",
    time: "09:00 AM",
    type: "In-Person",
    location: "Main Clinic, Suite 410",
    status: "Completed",
    reason: "Seasonal pollen allergy symptoms and nasal congestion assessment.",
    outcome: "Prescribed Loratadine 10mg once daily as needed during high pollen counts."
  }
];

export const INITIAL_RECORDS = [
  {
    id: "REC-1084",
    title: "Complete Blood Count (CBC) with Differential",
    category: "Lab Reports",
    date: "2026-10-10",
    doctor: "Dr. Elena Rostova",
    department: "Pathology & Diagnostics",
    status: "Verified",
    summary: "All hematological values are within standard physiological ranges.",
    fileType: "PDF",
    size: "184 KB",
    labDetails: [
      { test: "Hemoglobin", value: "14.1", range: "12.0 - 15.5 g/dL", status: "Normal" },
      { test: "Hematocrit", value: "41.8", range: "37.0 - 48.0 %", status: "Normal" },
      { test: "White Blood Cells (WBC)", value: "6.8", range: "4.5 - 11.0 K/uL", status: "Normal" },
      { test: "Red Blood Cells (RBC)", value: "4.52", range: "4.0 - 5.2 M/uL", status: "Normal" },
      { test: "Platelet Count", value: "260", range: "150 - 450 K/uL", status: "Normal" },
      { test: "Mean Corpuscular Volume (MCV)", value: "89.2", range: "80 - 100 fL", status: "Normal" }
    ],
    doctorComments: "CBC results are fully normal. No evidence of anemia or active infectious leukocytosis."
  },
  {
    id: "REC-1082",
    title: "Comprehensive Metabolic Panel (CMP)",
    category: "Lab Reports",
    date: "2026-09-15",
    doctor: "Dr. Ali Smith",
    department: "Biochemistry Services",
    status: "Verified",
    summary: "Fasting glucose, renal markers, and liver functional enzymes are within healthy ranges.",
    fileType: "PDF",
    size: "210 KB",
    labDetails: [
      { test: "Fasting Blood Glucose", value: "92", range: "70 - 99 mg/dL", status: "Normal" },
      { test: "Blood Urea Nitrogen (BUN)", value: "14", range: "7 - 20 mg/dL", status: "Normal" },
      { test: "Serum Creatinine", value: "0.85", range: "0.59 - 1.04 mg/dL", status: "Normal" },
      { test: "Sodium (Na+)", value: "139", range: "135 - 145 mEq/L", status: "Normal" },
      { test: "Potassium (K+)", value: "4.2", range: "3.5 - 5.1 mEq/L", status: "Normal" },
      { test: "ALT (Alanine Aminotransferase)", value: "22", range: "7 - 35 U/L", status: "Normal" },
      { test: "AST (Aspartate Aminotransferase)", value: "20", range: "8 - 33 U/L", status: "Normal" }
    ],
    doctorComments: "Renal and hepatic markers are consistent with excellent metabolic stability."
  },
  {
    id: "REC-1077",
    title: "Chest X-Ray Digital Diagnostic Report (PA & Lateral)",
    category: "Radiology",
    date: "2026-07-22",
    doctor: "Dr. Robert Chen",
    department: "Diagnostic Radiology",
    status: "Verified",
    summary: "Clear lung fields bilaterally without focal consolidation, effusion, or active disease.",
    fileType: "PDF",
    size: "1.4 MB",
    labDetails: [
      { test: "Bilateral Lung Fields", value: "Clear", range: "No infiltrates / effusion", status: "Normal" },
      { test: "Cardiothoracic Ratio", value: "0.45", range: "< 0.50 (Normal)", status: "Normal" },
      { test: "Mediastinum & Hila", value: "Unremarkable", range: "Standard contour", status: "Normal" },
      { test: "Costophrenic Angles", value: "Sharp", range: "Sharp / Clear", status: "Normal" }
    ],
    doctorComments: "Digital imaging demonstrates healthy, clear pulmonary parenchyma. No cardio-thoracic abnormalities detected."
  },
  {
    id: "REC-1065",
    title: "Annual Preventive Wellness Summary & Vitals Note",
    category: "Doctor Notes",
    date: "2026-05-18",
    doctor: "Dr. Elena Rostova",
    department: "General Medicine",
    status: "Verified",
    summary: "Annual clinical wellness review. Patient is in good general health.",
    fileType: "PDF",
    size: "95 KB",
    labDetails: [
      { test: "Resting BP", value: "120/78 mmHg", range: "< 120/80 mmHg", status: "Normal" },
      { test: "Resting Pulse", value: "70 bpm", range: "60 - 100 bpm", status: "Normal" },
      { test: "BMI Index", value: "22.3", range: "18.5 - 24.9 kg/m²", status: "Normal" }
    ],
    doctorComments: "Continue balanced dietary intake, maintain moderate cardiovascular activity 150 minutes per week, and stay hydrated."
  },
  {
    id: "REC-1051",
    title: "Electronic Prescription: Seasonal Allergy & Maintenance",
    category: "Prescriptions",
    date: "2026-05-18",
    doctor: "Dr. Elena Rostova",
    department: "Pharmacy Dispensary",
    status: "Active",
    summary: "Active medication authorization for Loratadine 10mg and Vitamin D3.",
    fileType: "PDF",
    size: "82 KB",
    labDetails: [
      { test: "Loratadine 10mg", value: "30 Tablets", range: "1 tab daily prn", status: "Active" },
      { test: "Vitamin D3 2000 IU", value: "90 Capsules", range: "1 cap daily with food", status: "Active" }
    ],
    doctorComments: "Pharmacy refills authorized through November 2026."
  }
];

export const AVAILABLE_DOCTORS = [
  {
    id: "doc-1",
    name: "Dr. Ali Smith",
    specialty: "Cardiology",
    department: "Cardiovascular Health",
    experience: "14 years experience",
    room: "Main Clinic, Suite 304",
    avatar: "AS",
    availableDays: ["Monday", "Wednesday", "Friday"],
    copay: "$45 (Demo Copay)",
    bio: "Specializes in preventive cardiology, hypertension management, and lifestyle cardiovascular care."
  },
  {
    id: "doc-2",
    name: "Dr. Elena Rostova",
    specialty: "General Medicine",
    department: "Internal & Preventive Care",
    experience: "11 years experience",
    room: "Main Clinic, Suite 102",
    avatar: "ER",
    availableDays: ["Monday", "Tuesday", "Thursday", "Friday"],
    copay: "$30 (Demo Copay)",
    bio: "Primary care physician focusing on holistic wellness, chronic disease prevention, and routine diagnostic follow-ups."
  },
  {
    id: "doc-3",
    name: "Dr. Marcus Vance",
    specialty: "Dermatology",
    department: "Dermatology & Skin Wellness",
    experience: "9 years experience",
    room: "East Wing, Suite 205",
    avatar: "MV",
    availableDays: ["Tuesday", "Wednesday", "Saturday"],
    copay: "$40 (Demo Copay)",
    bio: "Dermatologist with clinical expertise in allergic contact dermatitis, eczema, and skin health."
  },
  {
    id: "doc-4",
    name: "Dr. Priya Patel",
    specialty: "ENT (Otolaryngology)",
    department: "Ear, Nose & Throat Center",
    experience: "12 years experience",
    room: "Main Clinic, Suite 410",
    avatar: "PP",
    availableDays: ["Monday", "Thursday", "Saturday"],
    copay: "$40 (Demo Copay)",
    bio: "Specialist in upper respiratory allergies, sinus conditions, and vestibular balance assessments."
  },
  {
    id: "doc-5",
    name: "Dr. James Wilson",
    specialty: "Orthopedics",
    department: "Orthopedic & Sports Medicine",
    experience: "16 years experience",
    room: "West Pavilion, Suite 115",
    avatar: "JW",
    availableDays: ["Tuesday", "Friday"],
    copay: "$50 (Demo Copay)",
    bio: "Specializes in joint ergonomics, sports physical therapy coordination, and tendon recovery."
  },
  {
    id: "doc-6",
    name: "Dr. Sophia Martinez",
    specialty: "Pediatrics & Family Care",
    department: "Family Medicine",
    experience: "8 years experience",
    room: "East Wing, Suite 108",
    avatar: "SM",
    availableDays: ["Wednesday", "Thursday", "Friday"],
    copay: "$35 (Demo Copay)",
    bio: "Dedicated to comprehensive family medicine, routine immunizations, and developmental wellness."
  }
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: "notif-1",
    title: "Appointment Reminder",
    message: "Upcoming visit with Dr. Ali Smith on Oct 24 at 10:30 AM.",
    time: "1 hour ago",
    read: false,
    type: "appointment"
  },
  {
    id: "notif-2",
    title: "New Lab Result Ready",
    message: "CBC with Differential report verified and ready for review.",
    time: "Yesterday",
    read: false,
    type: "lab"
  },
  {
    id: "notif-3",
    title: "Seasonal Wellness Tip",
    message: "Hydration and indoor air filters can reduce autumn pollen reactions.",
    time: "3 days ago",
    read: true,
    type: "info"
  }
];

export const AI_SUGGESTED_PROMPTS = [
  "What does a resting blood pressure reading of 118/76 mmHg indicate?",
  "How can I prepare for an upcoming Cardiology consultation?",
  "What are recommended self-care steps for digital eye strain and mild tension headaches?",
  "When should I consult an ENT specialist vs a General Physician for sinus pressure?",
  "How do I interpret standard reference ranges in a Complete Blood Count (CBC) report?",
  "What simple dietary habits support healthy cardiovascular wellness?"
];

export const AI_SIMULATED_RESPONSES = {
  bp: {
    matchKeyword: ["blood pressure", "118/76", "bp", "hypertension", "systolic"],
    tag: "Cardiovascular Education (Demo)",
    summary: "A resting reading of 118/76 mmHg is categorized as an 'Optimal / Normal' blood pressure reading by major clinical bodies (such as the American Heart Association).",
    points: [
      "Systolic (118 mmHg): Represents peak arterial pressure during heart contraction; well below the 120 mmHg threshold.",
      "Diastolic (76 mmHg): Represents resting arterial pressure between beats; well below the 80 mmHg threshold.",
      "Interpretation: Your cardiovascular resistance and baseline resting load appear healthy.",
      "Recommended action: Maintain regular routine tracking every few months or as advised by Dr. Ali Smith."
    ],
    lifestyleTips: [
      "Continue moderate sodium consumption (< 2,300 mg daily).",
      "Engage in at least 150 minutes of weekly aerobic exercise (e.g. brisk walking).",
      "Stay hydrated and maintain consistent sleep hygiene."
    ],
    redFlags: "If you ever experience sudden chest tightness, radiating shoulder pain, severe shortness of breath, or sudden dizziness, seek emergency medical services immediately."
  },
  prepCardio: {
    matchKeyword: ["cardiology", "prepare", "consultation", "doctor appointment", "upcoming"],
    tag: "Appointment Preparation (Demo)",
    summary: "Here is a helpful checklist to prepare for your upcoming consultation with Dr. Ali Smith:",
    points: [
      "Vitals Log: Bring your recent 7-day home blood pressure and pulse readings.",
      "Medication List: Have your current prescriptions (Loratadine, Vitamin D3) and any supplements ready.",
      "Symptom Timeline: Note down any occasions of palpitations, fatigue, or shortness of breath with approximate times.",
      "Questions: Prepare 2-3 specific questions regarding exercise goals or diet adjustments."
    ],
    lifestyleTips: [
      "Arrive or log in 10 minutes early to verify vitals and intake details.",
      "Wear loose clothing if an in-office ECG or physical auscultation is scheduled."
    ],
    redFlags: "Always contact urgent triage if chest discomfort or acute shortness of breath develops before your scheduled visit date."
  },
  eyeStrain: {
    matchKeyword: ["eye strain", "headache", "computer", "screen", "tension headache"],
    tag: "Ergonomic & Self-Care Guidance (Demo)",
    summary: "Prolonged screen exposure frequently induces digital eye strain (asthenopia) and mild tension-type discomfort.",
    points: [
      "Practice the 20-20-20 Rule: Every 20 minutes, focus on an object at least 20 feet away for 20 seconds.",
      "Blink Frequency: Consciously blink to maintain corneal tear film lubrication.",
      "Lighting & Glare: Align your screen perpendicular to window light to prevent glare; adjust ambient brightness."
    ],
    lifestyleTips: [
      "Stay hydrated: Mild dehydration exacerbates muscle contraction headaches.",
      "Ergonomic setup: Position the top of your monitor at or slightly below eye level at arm's length."
    ],
    redFlags: "If headaches become sudden and excruciating ('thunderclap'), accompanied by visual loss, fever, or neck stiffness, emergency evaluation is mandatory."
  },
  entVsGp: {
    matchKeyword: ["ent", "general physician", "sinus", "gp", "sore throat"],
    tag: "Triage & Department Guidance (Demo)",
    summary: "Choosing between a General Physician (GP) and an Ear, Nose & Throat (ENT) specialist depends on symptom duration and severity:",
    points: [
      "Start with a General Physician: Best for acute symptoms (< 10-14 days), mild nasal congestion, seasonal sniffles, or routine sore throats.",
      "When to see an ENT: Indicated for recurrent chronic sinusitis (> 12 weeks), persistent ear pain or hearing changes, severe nasal obstruction, or hoarseness persisting over 3 weeks.",
      "Coordination: Your GP (like Dr. Elena Rostova) can perform initial evaluation and refer directly to Dr. Priya Patel if specialized endoscopy or imaging is beneficial."
    ],
    lifestyleTips: [
      "Use warm saline nasal rinses to gently clear allergen deposits.",
      "Use a room humidifier during dry nights to ease nasal passage irritation."
    ],
    redFlags: "Seek immediate care for difficulty swallowing or breathing, severe facial swelling, or high fever with severe lethargy."
  },
  cbcReport: {
    matchKeyword: ["cbc", "complete blood count", "reference range", "hemoglobin", "wbc"],
    tag: "Laboratory Education (Demo)",
    summary: "A Complete Blood Count (CBC) examines three primary cellular components of blood:",
    points: [
      "Red Blood Cells & Hemoglobin (e.g. 14.1 g/dL): Transports oxygen throughout body tissues; normal range for females is typically 12.0 - 15.5 g/dL.",
      "White Blood Cells (e.g. 6.8 K/uL): The body's immune defense; standard healthy range is 4.5 - 11.0 K/uL.",
      "Platelets (e.g. 260 K/uL): Essential for normal blood clotting; typical range is 150 - 450 K/uL.",
      "Sarah's CBC Note: All sample parameters in your recent record (REC-1084) are within standard target ranges."
    ],
    lifestyleTips: [
      "Dietary iron, folates, and B-vitamins support normal red cell production.",
      "Always discuss official diagnostic interpretation with the ordering physician."
    ],
    redFlags: "Unexplained bruising, persistent bleeding, extreme pallor, or unexplained fatigue should be evaluated promptly by a physician."
  },
  default: {
    tag: "General Health Education (Demo)",
    summary: "Thank you for your question. Here is an educational overview based on general clinical wellness standards:",
    points: [
      "Evidence-Based Habits: Regular physical activity, adequate hydration, balanced whole-food nutrition, and 7-9 hours of nightly sleep form the bedrock of vitality.",
      "Preventive Monitoring: Routine annual check-ups and keeping an organized personal health record empower proactive care.",
      "Clinical Collaboration: Always discuss specific symptoms or treatment plans with your assigned Smart-Hospital physician."
    ],
    lifestyleTips: [
      "Keep a structured log of any symptoms with dates and severity triggers.",
      "Share your questions during your next consultation."
    ],
    redFlags: "Reminder: This AI Assistant is an academic simulation only. For acute symptoms, chest pain, or emergencies, seek emergency healthcare immediately."
  }
};
