import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  bloodAuthApi,
  donorProfileApi,
  donorAppointmentApi,
  appointmentManagementApi,
  donorManagementApi,
  doctorManagementApi,
  adminManagementApi,
  donationCenterApi,
  donationRecordApi,
  bloodDonorEligibilityApi,
  getPatientToken,
  getDoctorToken,
  getDoctorSession,
  clearDoctorSession,
  getAdminToken,
  getAdminSession,
  clearAdminSession,
  DOCTOR_AUTH_EXPIRED_EVENT,
  ADMIN_AUTH_EXPIRED_EVENT
} from '../../services/bloodDonorApi';

/**
 * Normalizes doctor user object ensuring all frontend layout & page properties exist
 */
export const normalizeDoctorUser = (doc) => {
  if (!doc) return null;
  const fullName = doc.fullName || doc.name || 'Attending Physician';
  return {
    ...doc,
    id: doc.id || doc._id || 'DOC-001',
    name: fullName,
    fullName: fullName,
    title: doc.title || doc.qualification || 'Senior Attending Physician',
    qualification: doc.qualification || doc.title || 'MD / Board Certified Specialist',
    specialty: doc.specialization || doc.specialty || 'Transfusion Medicine & Hematology',
    specialization: doc.specialization || doc.specialty || 'Transfusion Medicine & Hematology',
    hospital: doc.hospital || '',
    department: doc.department || 'Hematology & Blood Bank Services',
    licenseNumber: doc.licenseNumber || 'LIC-MED-2024-8891',
    phone: doc.phone || '',
    email: doc.email || ''
  };
};

/**
 * Normalizes admin user object ensuring all governance & profile properties exist
 */
export const normalizeAdminUser = (adm) => {
  if (!adm) return null;
  const name = adm.name || adm.fullName || 'System Administrator';
  return {
    ...adm,
    id: adm.id || adm._id || 'ADM-001',
    name: name,
    fullName: name,
    role: 'admin',
    department: adm.department || 'Clinical Governance & Transfusion Safety Board',
    phone: adm.phone || '+1 (555) 100-8800',
    accessLevel: adm.accessLevel || 'Super Administrator (Full Oversight)',
    email: adm.email || 'admin@smarthospital.edu'
  };
};

const BloodDonorContext = createContext(null);

const STORAGE_KEY_PROFILE = 'sh_blood_donor_profile';
const STORAGE_KEY_APPOINTMENTS = 'sh_blood_donor_appointments';
const STORAGE_KEY_HISTORY = 'sh_blood_donor_history';
const STORAGE_KEY_DOCTOR_AUTH = 'sh_doctor_auth';
const STORAGE_KEY_ADMIN_AUTH = 'sh_admin_auth';
const STORAGE_KEY_CENTERS = 'sh_blood_donor_centers';
const STORAGE_KEY_ADMIN_PROFILE = 'sh_admin_profile';

// Default Admin Profile Fallback (when no active admin session)
export const DEFAULT_ADMIN = {
  name: 'System Administrator',
  email: 'admin@smarthospital.edu',
  role: 'System Administrator',
  department: 'Clinical Governance & Transfusion Safety Board',
  phone: '+1 (555) 100-8800',
  accessLevel: 'Super Administrator (Full Oversight)',
  lastLogin: new Date().toISOString()
};

// Default Doctor Profile Fallback (when no active doctor session)
export const DEFAULT_DOCTOR = {
  id: 'DOC-HT-402',
  name: 'Dr. Evelyn Reed',
  email: 'doctor@smarthospital.edu',
  title: 'Senior Attending Physician',
  specialty: 'Transfusion Medicine & Hematology',
  department: 'Hematology & Blood Bank Services',
  hospital: '',
  phone: '+1 (555) 880-3400',
  shiftHours: '08:00 AM - 04:00 PM (Mon-Fri)',
  licenseNumber: 'LIC-MED-2024-8891'
};

// Verified Regional Centers for Doctor Recommendations
export const VERIFIED_DONATION_CENTERS = [
  {
    id: 'VDC-001',
    name: 'Metro Regional Blood Transfusion Center',
    address: 'Suite 200, 500 Medical Plaza Drive',
    city: 'Metro City',
    area: 'Downtown Health District',
    contactNumber: '+1 (555) 880-2566',
    operatingHours: '08:00 AM - 06:00 PM (Mon-Sat)',
    isVerified: true
  },
  {
    id: 'VDC-002',
    name: 'University Hospital Blood Donation Bank',
    address: 'Clinical Wing B, 1200 University Boulevard',
    city: 'Metro City',
    area: 'Central Hospital Campus',
    contactNumber: '+1 (555) 774-1920',
    operatingHours: '09:00 AM - 05:00 PM (Daily)',
    isVerified: true
  },
  {
    id: 'VDC-003',
    name: 'Central Health District Blood Center',
    address: '88 Civic Center Parkway',
    city: 'North District',
    area: 'Civic Center Zone',
    contactNumber: '+1 (555) 432-6789',
    operatingHours: '08:30 AM - 04:30 PM (Mon-Fri)',
    isVerified: true
  }
];

// Helper to calculate age from Date of Birth string (YYYY-MM-DD)
export function calculateAge(dobString) {
  if (!dobString) return '';
  const birthDate = new Date(dobString);
  if (isNaN(birthDate.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age >= 0 ? age : '';
}

// Clean empty baseline profile template
export const EMPTY_DONOR_PROFILE = {
  id: null,
  userId: null,
  fullName: '',
  age: '',
  gender: 'Female',
  bloodGroup: 'O+',
  phone: '',
  mobileNumber: '',
  email: '',
  city: '',
  address: '',
  state: '',
  zipCode: '',
  availabilityStatus: 'Available',
  lastDonationDate: null,
  totalDonations: 0,
  isRegistered: false
};

/**
 * Normalizes backend voluntary donor profile into frontend state shape
 */
export const normalizeDonorProfile = (backendProfile) => {
  if (!backendProfile) return null;
  const phone = backendProfile.phone || backendProfile.mobileNumber || '';
  return {
    id: backendProfile.id || backendProfile._id || null,
    userId: backendProfile.userId || null,
    fullName: backendProfile.fullName || '',
    age: backendProfile.age !== undefined && backendProfile.age !== null ? backendProfile.age : '',
    gender: backendProfile.gender || 'Female',
    bloodGroup: backendProfile.bloodGroup || 'O+',
    phone: phone,
    mobileNumber: phone, // maintain alias for existing components
    email: backendProfile.email || '',
    address: backendProfile.address || '',
    city: backendProfile.city || '',
    state: backendProfile.state || '',
    zipCode: backendProfile.zipCode || '',
    availabilityStatus: backendProfile.availabilityStatus || 'Available',
    lastDonationDate: backendProfile.lastDonationDate || null,
    totalDonations: backendProfile.totalDonations ?? 0,
    isRegistered: true,
    createdAt: backendProfile.createdAt || null,
    updatedAt: backendProfile.updatedAt || null
  };
};

/**
 * Normalizes backend appointment records into frontend state shape,
 * providing bidirectional compatibility for backend schema and existing frontend aliases.
 */
export const normalizeAppointment = (apt) => {
  if (!apt) return null;
  const id = apt.id || apt._id?.toString() || '';
  const appointmentDate = apt.appointmentDate || apt.requestedDate || '';
  const appointmentTime = apt.appointmentTime || apt.requestedTime || '';
  const area = apt.area || apt.preferredArea || '';
  const additionalInformation = apt.additionalInformation || apt.additionalInfo || '';

  return {
    ...apt,
    id,
    _id: apt._id || id,
    donorId: apt.donorId?._id?.toString() || apt.donorId?.toString() || apt.donorId || '',
    donorName: apt.donorName || '',
    donorAge: apt.donorAge,
    bloodGroup: apt.bloodGroup || '',
    appointmentDate,
    requestedDate: appointmentDate, // frontend alias
    appointmentTime,
    requestedTime: appointmentTime, // frontend alias
    city: apt.city || '',
    area,
    preferredArea: area, // frontend alias
    contactNumber: apt.contactNumber || '',
    additionalInformation,
    additionalInfo: additionalInformation, // frontend alias
    status: apt.status || 'Pending',
    recommendedCenter: apt.recommendedCenter?._id?.toString() || apt.recommendedCenter?.toString() || apt.recommendedCenter || null,
    doctorRecommendation: apt.doctorRecommendation || null,
    cancellationReason: apt.cancellationReason || '',
    rejectionReason: apt.rejectionReason || '',
    createdAt: apt.createdAt || new Date().toISOString(),
    updatedAt: apt.updatedAt || new Date().toISOString()
  };
};

/**
 * Normalizes screening assessment records into frontend state shape safely
 */
export const normalizeScreeningAssessment = (assessment) => {
  if (!assessment) return null;
  const id = assessment.id || assessment._id?.toString() || '';
  return {
    ...assessment,
    id,
    _id: assessment._id || id,
    donorId: assessment.donorId?._id?.toString() || assessment.donorId?.toString() || assessment.donorId || '',
    appointmentId: assessment.appointmentId?._id?.toString() || assessment.appointmentId?.toString() || assessment.appointmentId || '',
    doctorId: assessment.doctorId?._id?.toString() || assessment.doctorId?.toString() || assessment.doctorId || null,
    doctorName: assessment.doctorName || '',
    doctorLicenseNumber: assessment.doctorLicenseNumber || '',
    eligibilityStatus: assessment.eligibilityStatus || 'Pending',
    questionnaireResponses: assessment.questionnaireResponses || {},
    clinicalMeasurements: assessment.clinicalMeasurements || {},
    decisionRationale: assessment.decisionRationale || '',
    deferralStartDate: assessment.deferralStartDate || null,
    deferralEndDate: assessment.deferralEndDate || null,
    assessmentDate: assessment.assessmentDate || null,
    finalizedAt: assessment.finalizedAt || null,
    previousAssessmentId: assessment.previousAssessmentId?._id?.toString() || assessment.previousAssessmentId?.toString() || null,
    createdAt: assessment.createdAt || new Date().toISOString(),
    updatedAt: assessment.updatedAt || new Date().toISOString()
  };
};

/**
 * Normalizes blood donation center records from backend API into frontend state shape safely
 */
export const normalizeDonationCenter = (center) => {
  if (!center || typeof center !== 'object') return null;
  const id = center._id ? String(center._id) : String(center.id || '');
  const centerName = center.centerName || center.name || 'Regional Transfusion Center';
  const verificationStatus = center.verificationStatus || center.status || 'Pending';
  return {
    ...center,
    id,
    _id: id,
    name: centerName,
    centerName,
    centerCode: center.centerCode || '',
    address: center.address || '',
    city: center.city || '',
    state: center.state || '',
    zipCode: center.zipCode || '',
    contactNumber: center.contactNumber || '',
    email: center.email || '',
    operatingHours: center.operatingHours || '08:00 AM - 05:00 PM (Mon-Sat)',
    verificationStatus,
    status: verificationStatus,
    isVerified: verificationStatus === 'Verified' || Boolean(center.isVerified),
    verifiedBy: center.verifiedBy || '',
    verifiedAt: center.verifiedAt || null,
    verificationDate: center.verifiedAt ? String(center.verifiedAt).split('T')[0] : (center.verificationDate || ''),
    rejectionReason: center.rejectionReason || '',
    createdAt: center.createdAt || null,
    updatedAt: center.updatedAt || null
  };
};

export function BloodDonorProvider({ children }) {
  const { user } = useAuth();

  // Patient Voluntary Blood Donor Profile state (backed by real API)
  const [profile, setProfile] = useState(() => ({
    ...EMPTY_DONOR_PROFILE,
    fullName: user?.name || '',
    email: user?.email || ''
  }));
  const [hasDonorProfile, setHasDonorProfile] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState(null);

  // Toast notification state
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  // Clean up legacy Sarah Johnson profile and legacy demo history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_PROFILE);
      if (stored && stored.includes('Sarah Johnson')) {
        localStorage.removeItem(STORAGE_KEY_PROFILE);
      }
      localStorage.removeItem(STORAGE_KEY_HISTORY);
    } catch {
      // ignore
    }
  }, []);

  // Asynchronously load real Patient donor profile from backend API
  const loadProfile = useCallback(async () => {
    const patientToken = getPatientToken();
    if (!patientToken) {
      setProfileLoading(false);
      setHasDonorProfile(false);
      setProfile({
        ...EMPTY_DONOR_PROFILE,
        fullName: user?.name || '',
        email: user?.email || ''
      });
      return;
    }

    setProfileLoading(true);
    setProfileError(null);
    try {
      const data = await donorProfileApi.getMe();
      if (data && data.profile) {
        const normalized = normalizeDonorProfile(data.profile);
        setProfile(normalized);
        setHasDonorProfile(true);
      } else {
        setHasDonorProfile(false);
        setProfile({
          ...EMPTY_DONOR_PROFILE,
          fullName: user?.name || '',
          email: user?.email || ''
        });
      }
    } catch (err) {
      // 404 indicates authenticated patient has not registered as a blood donor yet
      if (err?.status === 404 || err?.statusCode === 404 || err?.data?.error === 'Not Found') {
        setHasDonorProfile(false);
        setProfile({
          ...EMPTY_DONOR_PROFILE,
          fullName: user?.name || '',
          email: user?.email || ''
        });
      } else if (err?.status === 401 || err?.statusCode === 401) {
        setHasDonorProfile(false);
        setProfileError('Authentication required. Please sign in with your patient account.');
      } else {
        console.warn('[BloodDonor] Error fetching patient donor profile:', err);
        setProfileError(err?.data?.message || err?.message || 'Failed to load blood donor profile.');
      }
    } finally {
      setProfileLoading(false);
    }
  }, [user]);

  // Load profile whenever active patient session or user changes
  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Appointments state (backed by real API)
  const [appointments, setAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState(null);
  const [bookingAppointment, setBookingAppointment] = useState(false);
  const [cancellingAppointment, setCancellingAppointment] = useState(false);

  // Clinical Eligibility Screening State (Patient & Doctor/Admin)
  const [myLatestScreening, setMyLatestScreening] = useState(null);
  const [appointmentScreeningHistory, setAppointmentScreeningHistory] = useState([]);
  const [appointmentScreeningLoading, setAppointmentScreeningLoading] = useState(false);
  const [appointmentScreeningError, setAppointmentScreeningError] = useState(null);
  const [screeningList, setScreeningList] = useState([]);
  const [selectedScreening, setSelectedScreening] = useState(null);
  const [screeningHistory, setScreeningHistory] = useState([]);
  const [screeningLoading, setScreeningLoading] = useState(false);
  const [screeningSubmitting, setScreeningSubmitting] = useState(false);
  const [screeningError, setScreeningError] = useState(null);

  // Asynchronously load Patient's own latest screening record
  const loadMyLatestScreening = useCallback(async () => {
    const patientToken = getPatientToken();
    if (!patientToken) {
      setMyLatestScreening(null);
      return;
    }

    try {
      const response = await bloodDonorEligibilityApi.getMyLatest();
      if (response && response.screening) {
        setMyLatestScreening(normalizeScreeningAssessment(response.screening));
      } else {
        setMyLatestScreening(null);
      }
    } catch (err) {
      // 404 means no screening questionnaire submitted yet
      if (err?.status !== 404 && err?.statusCode !== 404) {
        console.warn('[BloodDonor] Error fetching latest screening:', err?.message || err);
      }
      setMyLatestScreening(null);
    }
  }, []);

  // Asynchronously load Patient's screening history for a specific appointment
  const loadAppointmentScreeningHistory = useCallback(async (appointmentId) => {
    if (!appointmentId) {
      setAppointmentScreeningHistory([]);
      return { success: false, error: 'Appointment ID is required.' };
    }

    const patientToken = getPatientToken();
    if (!patientToken) {
      setAppointmentScreeningHistory([]);
      return { success: false, error: 'Patient authentication required.' };
    }

    setAppointmentScreeningLoading(true);
    setAppointmentScreeningError(null);
    try {
      const response = await bloodDonorEligibilityApi.getAppointmentHistory(appointmentId);
      if (response && Array.isArray(response.screenings)) {
        const normalized = response.screenings.map(normalizeScreeningAssessment).filter(Boolean);
        setAppointmentScreeningHistory(normalized);
        return { success: true, count: response.count ?? normalized.length, screenings: normalized };
      }
      setAppointmentScreeningHistory([]);
      return { success: true, count: 0, screenings: [] };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to load screening history for this appointment.';
      setAppointmentScreeningError(errMsg);
      setAppointmentScreeningHistory([]);
      return { success: false, error: errMsg };
    } finally {
      setAppointmentScreeningLoading(false);
    }
  }, []);

  // Submit pre-donation screening questionnaire (Patient)
  const submitScreeningQuestionnaire = useCallback(async (payload) => {
    if (screeningSubmitting) {
      return { success: false, error: 'Screening submission already in progress.' };
    }

    setScreeningSubmitting(true);
    setScreeningError(null);

    try {
      const response = await bloodDonorEligibilityApi.submitQuestionnaire(payload);
      if (response && response.screening) {
        const normalized = normalizeScreeningAssessment(response.screening);
        setMyLatestScreening(normalized);
        showToast('Screening questionnaire submitted successfully. Awaiting physician review.', 'success');
        return { success: true, screening: normalized };
      }
      showToast('Screening questionnaire submitted.', 'success');
      return { success: true };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to submit screening questionnaire.';
      setScreeningError(errMsg);
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    } finally {
      setScreeningSubmitting(false);
    }
  }, [screeningSubmitting, showToast]);

  // Load clinical staff screening submissions list (Doctor / Admin)
  const loadScreeningList = useCallback(async (params = {}, role = 'doctor') => {
    setScreeningLoading(true);
    setScreeningError(null);
    try {
      const response = await bloodDonorEligibilityApi.getScreeningList(params, role);
      if (response && Array.isArray(response.submissions)) {
        const normalized = response.submissions.map(normalizeScreeningAssessment).filter(Boolean);
        setScreeningList(normalized);
        return { success: true, submissions: normalized, pagination: response.pagination };
      }
      setScreeningList([]);
      return { success: true, submissions: [] };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to load screening submissions.';
      setScreeningError(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setScreeningLoading(false);
    }
  }, []);

  // Retrieve full screening details by ID for clinical review (Doctor / Admin)
  const loadScreeningDetails = useCallback(async (id, role = 'doctor') => {
    setScreeningLoading(true);
    setScreeningError(null);
    try {
      const response = await bloodDonorEligibilityApi.getScreeningById(id, role);
      if (response && response.screening) {
        const normalized = normalizeScreeningAssessment(response.screening);
        setSelectedScreening(normalized);
        return { success: true, screening: normalized };
      }
      return { success: false, error: 'Screening assessment record not found.' };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to load screening details.';
      setScreeningError(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setScreeningLoading(false);
    }
  }, []);

  // Doctor finalizes clinical eligibility decision
  const submitEligibilityDecision = useCallback(async (id, payload) => {
    setScreeningSubmitting(true);
    setScreeningError(null);
    try {
      const response = await bloodDonorEligibilityApi.submitDecision(id, payload);
      if (response && response.screening) {
        const normalized = normalizeScreeningAssessment(response.screening);
        setSelectedScreening(normalized);
        setScreeningList((prev) =>
          prev.map((item) => (item.id === id ? normalized : item))
        );
        showToast(`Eligibility assessment finalized as "${normalized.eligibilityStatus}".`, 'success');
        return { success: true, screening: normalized };
      }
      showToast('Eligibility decision saved.', 'success');
      return { success: true };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to finalize eligibility decision.';
      setScreeningError(errMsg);
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    } finally {
      setScreeningSubmitting(false);
    }
  }, [showToast]);

  // Load chronological screening history for a donor (Doctor / Admin)
  const loadDonorScreeningHistory = useCallback(async (donorId, role = 'doctor') => {
    setScreeningLoading(true);
    setScreeningError(null);
    try {
      const response = await bloodDonorEligibilityApi.getDonorScreeningHistory(donorId, role);
      if (response && Array.isArray(response.history)) {
        const normalized = response.history.map(normalizeScreeningAssessment).filter(Boolean);
        setScreeningHistory(normalized);
        return { success: true, history: normalized };
      }
      setScreeningHistory([]);
      return { success: true, history: [] };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to load donor screening history.';
      setScreeningError(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setScreeningLoading(false);
    }
  }, []);

  // Clean up legacy mock appointments from localStorage if present
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_APPOINTMENTS);
      if (stored && (stored.includes('BDA-DEMO') || stored.includes('Sarah Johnson'))) {
        localStorage.removeItem(STORAGE_KEY_APPOINTMENTS);
      }
    } catch {
      // ignore
    }
  }, []);

  // Asynchronously load authenticated Patient's appointments from backend
  const loadAppointments = useCallback(async () => {
    const patientToken = getPatientToken();
    if (!patientToken) {
      setAppointments([]);
      setAppointmentsLoading(false);
      return;
    }

    setAppointmentsLoading(true);
    setAppointmentsError(null);
    try {
      const response = await donorAppointmentApi.getAll();
      if (response && Array.isArray(response.appointments)) {
        const normalized = response.appointments.map(normalizeAppointment).filter(Boolean);
        setAppointments(normalized);
      } else {
        setAppointments([]);
      }
    } catch (err) {
      // If 404, patient has not registered as donor yet; empty appointment list
      if (err?.status === 404 || err?.statusCode === 404 || err?.data?.error === 'Not Found') {
        setAppointments([]);
      } else if (err?.status === 401 || err?.statusCode === 401) {
        setAppointments([]);
        setAppointmentsError('Authentication required to view appointments.');
      } else {
        console.warn('[BloodDonor] Error fetching appointments:', err);
        setAppointmentsError(err?.data?.message || err?.message || 'Failed to load appointments.');
      }
    } finally {
      setAppointmentsLoading(false);
    }
  }, []);

  // Authentic Voluntary Donor Completed Donation History state (Patient authenticated)
  const [donorHistory, setDonorHistory] = useState([]);
  const [donorHistoryLoading, setDonorHistoryLoading] = useState(false);
  const [donorHistoryError, setDonorHistoryError] = useState(null);

  const loadDonorHistory = useCallback(async () => {
    const patientToken = getPatientToken();
    if (!patientToken) {
      setDonorHistory([]);
      setDonorHistoryLoading(false);
      return { success: false, error: 'Patient authentication required.' };
    }

    setDonorHistoryLoading(true);
    setDonorHistoryError(null);
    try {
      const response = await donationRecordApi.getMyHistory();
      if (response && Array.isArray(response.records)) {
        setDonorHistory(response.records);
        return { success: true, records: response.records, count: response.count };
      }
      setDonorHistory([]);
      return { success: true, records: [], count: 0 };
    } catch (err) {
      console.warn('[BloodDonor] Error loading donor donation history:', err);
      const errMsg = err?.data?.message || err?.message || 'Failed to load donation history.';
      setDonorHistoryError(errMsg);
      setDonorHistory([]);
      return { success: false, error: errMsg };
    } finally {
      setDonorHistoryLoading(false);
    }
  }, []);

  // Reload appointments, screening, and donation history whenever authenticated patient session or user changes
  useEffect(() => {
    loadAppointments();
    loadMyLatestScreening();
    loadDonorHistory();
  }, [loadAppointments, loadMyLatestScreening, loadDonorHistory, user]);

  // Authentic Blood Donation Records state (Doctor & Admin, backed strictly by backend API)
  const [history, setHistory] = useState([]);
  const [donationRecordsLoading, setDonationRecordsLoading] = useState(false);
  const [donationRecordsError, setDonationRecordsError] = useState(null);
  const [donationRecordsTotal, setDonationRecordsTotal] = useState(0);
  const [donationRecordsPagination, setDonationRecordsPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    pageSize: 20
  });

  // Reference to track active in-flight records requests and prevent race conditions
  const activeRecordsReqRef = useRef(0);

  // Admin Profile & Session State
  const [admin, setAdmin] = useState(() => {
    try {
      const session = getAdminSession();
      if (session?.user) return normalizeAdminUser(session.user);
      const saved = localStorage.getItem(STORAGE_KEY_ADMIN_PROFILE);
      if (saved) return normalizeAdminUser(JSON.parse(saved));
    } catch (err) {
      console.warn('[BloodDonor] Error reading admin profile:', err);
    }
    return DEFAULT_ADMIN;
  });

  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => {
    return Boolean(getAdminToken());
  });

  const [isCheckingAdminAuth, setIsCheckingAdminAuth] = useState(() => {
    return Boolean(getAdminToken());
  });

  // Authentic Regional Blood Donation Centers State (backed by real API)
  const [donationCenters, setDonationCenters] = useState([]);
  const [donationCentersLoading, setDonationCentersLoading] = useState(false);
  const [donationCentersError, setDonationCentersError] = useState(null);

  // Clean up legacy mock centers from localStorage if present
  useEffect(() => {
    try {
      localStorage.removeItem(STORAGE_KEY_CENTERS);
    } catch {
      // ignore
    }
  }, []);

  // Authentic Admin Blood Donor Doctors Registry State (Phase D.13C-2 - backed by backend API)
  const [adminDoctors, setAdminDoctors] = useState([]);
  const [adminDoctorsLoading, setAdminDoctorsLoading] = useState(false);
  const [adminDoctorsError, setAdminDoctorsError] = useState(null);
  const [adminDoctorsPagination, setAdminDoctorsPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });

  const activeDoctorReqRef = useRef(0);

  const loadAdminDoctors = useCallback(async (params = {}) => {
    const adminToken = getAdminToken();
    if (!adminToken) {
      setAdminDoctors([]);
      setAdminDoctorsLoading(false);
      return { success: false, error: 'Administrator authentication required.' };
    }

    const currentReqId = ++activeDoctorReqRef.current;
    setAdminDoctorsLoading(true);
    setAdminDoctorsError(null);

    try {
      const response = await doctorManagementApi.getAll(params);
      if (currentReqId !== activeDoctorReqRef.current) return;

      if (response && Array.isArray(response.doctors)) {
        setAdminDoctors(response.doctors);
        if (response.pagination) {
          setAdminDoctorsPagination(response.pagination);
        }
        return { success: true, doctors: response.doctors, pagination: response.pagination };
      }
      setAdminDoctors([]);
      return { success: true, doctors: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    } catch (err) {
      if (currentReqId !== activeDoctorReqRef.current) return;
      console.warn('[BloodDonor] Error loading admin doctor registry:', err);
      const errMsg = err?.data?.message || err?.message || 'Failed to load doctor registry.';
      setAdminDoctorsError(errMsg);
      setAdminDoctors([]);
      return { success: false, error: errMsg };
    } finally {
      if (currentReqId === activeDoctorReqRef.current) {
        setAdminDoctorsLoading(false);
      }
    }
  }, []);

  // Authentic Admin Voluntary Donor Registry State (Phase D.13B - backed by backend API)
  const [adminDonors, setAdminDonors] = useState([]);
  const [adminDonorsLoading, setAdminDonorsLoading] = useState(false);
  const [adminDonorsError, setAdminDonorsError] = useState(null);
  const [adminDonorsPagination, setAdminDonorsPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });

  const activeDonorReqRef = useRef(0);

  const loadAdminDonors = useCallback(async (params = {}) => {
    const adminToken = getAdminToken();
    if (!adminToken) {
      setAdminDonors([]);
      setAdminDonorsLoading(false);
      return { success: false, error: 'Administrator authentication required.' };
    }

    const currentReqId = ++activeDonorReqRef.current;
    setAdminDonorsLoading(true);
    setAdminDonorsError(null);

    try {
      const response = await donorManagementApi.getAll(params);
      if (currentReqId !== activeDonorReqRef.current) return;

      if (response && Array.isArray(response.donors)) {
        setAdminDonors(response.donors);
        if (response.pagination) {
          setAdminDonorsPagination(response.pagination);
        }
        return { success: true, donors: response.donors, pagination: response.pagination };
      }
      setAdminDonors([]);
      return { success: true, donors: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    } catch (err) {
      if (currentReqId !== activeDonorReqRef.current) return;
      console.warn('[BloodDonor] Error loading admin donor registry:', err);
      const errMsg = err?.data?.message || err?.message || 'Failed to load donor registry.';
      setAdminDonorsError(errMsg);
      setAdminDonors([]);
      return { success: false, error: errMsg };
    } finally {
      if (currentReqId === activeDonorReqRef.current) {
        setAdminDonorsLoading(false);
      }
    }
  }, []);

  // Authentic Admin Overview Statistics State (Phase D.14B - backed by backend aggregate API)
  const [adminOverviewStats, setAdminOverviewStats] = useState(null);
  const [adminOverviewStatsLoading, setAdminOverviewStatsLoading] = useState(false);
  const [adminOverviewStatsError, setAdminOverviewStatsError] = useState(null);

  const loadAdminStats = useCallback(async () => {
    const adminToken = getAdminToken();
    if (!adminToken) {
      setAdminOverviewStats(null);
      setAdminOverviewStatsLoading(false);
      return { success: false, error: 'Administrator authentication required.' };
    }

    setAdminOverviewStatsLoading(true);
    setAdminOverviewStatsError(null);

    try {
      const response = await adminManagementApi.getOverviewStats();
      if (response && response.stats) {
        setAdminOverviewStats(response.stats);
        return { success: true, stats: response.stats };
      }
      return { success: false, error: 'No statistics returned from server.' };
    } catch (err) {
      console.warn('[BloodDonor] Error loading admin overview statistics:', err);
      const errMsg = err?.data?.message || err?.message || 'Failed to load administrator statistics.';
      setAdminOverviewStatsError(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setAdminOverviewStatsLoading(false);
    }
  }, []);

  // Safe helper to save to localStorage only if value has changed
  // This avoids unnecessary I/O and prevents write-back loops on cross-tab sync
  const saveToStorage = (key, value) => {
    try {
      const serialized = JSON.stringify(value);
      const existing = localStorage.getItem(key);
      if (existing !== serialized) {
        localStorage.setItem(key, serialized);
      }
    } catch (err) {
      console.warn(`[BloodDonor] Error saving ${key} to storage:`, err);
    }
  };

  useEffect(() => {
    saveToStorage(STORAGE_KEY_ADMIN_PROFILE, admin);
  }, [admin]);

  // Cross-Tab LocalStorage Synchronization Listener
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (!e) return;
      if (e.storageArea && e.storageArea !== window.localStorage) return;

      // Handle localStorage.clear() from another tab
      if (e.key === null) {
        setProfile({
          ...EMPTY_DONOR_PROFILE,
          fullName: user?.name || '',
          email: user?.email || ''
        });
        setHasDonorProfile(false);
        setAppointments([]);
        setDonorHistory([]);
        setHistory([]);
        setDonationRecordsTotal(0);
        setAdmin(DEFAULT_ADMIN);
        setDonationCenters([]);
        setAdminDonors([]);
        setAdminDoctors([]);
        return;
      }

      // Only synchronize our defined shared data keys (ignore auth, profile, appointments, foreign keys, and records)
      const sharedKeys = [
        STORAGE_KEY_ADMIN_PROFILE
      ];

      if (!sharedKeys.includes(e.key)) {
        return;
      }

      // Safe JSON parsing helper
      const parseValue = (raw) => {
        if (!raw) return null;
        try {
          return JSON.parse(raw);
        } catch (err) {
          console.warn(`[BloodDonor Sync] Invalid JSON received for key "${e.key}":`, err);
          return null;
        }
      };

      // Synchronize Admin Profile across tabs
      if (e.key === STORAGE_KEY_ADMIN_PROFILE) {
        if (e.newValue === null) {
          setAdmin(DEFAULT_ADMIN);
        } else {
          const parsed = parseValue(e.newValue);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            setAdmin(parsed);
          }
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [user]);

  // Save or update voluntary donor profile via backend API
  const updateProfile = useCallback(async (formData) => {
    if (profileSaving) {
      return { success: false, error: 'Save already in progress.' };
    }

    const patientToken = getPatientToken();
    if (!patientToken) {
      const authErrMsg = 'Authentication required. Please sign in with your patient account before registering as a blood donor.';
      setProfileError(authErrMsg);
      showToast(authErrMsg, 'error');
      return { success: false, error: authErrMsg };
    }

    setProfileSaving(true);
    setProfileError(null);

    // Build payload adhering strictly to backend profile schema
    // Fields: fullName, age, gender, bloodGroup, phone, email, address, city, state, zipCode, availabilityStatus, lastDonationDate
    // Omit client-only or unsupported fields: area, weight, totalDonations, dateOfBirth, userId, id
    const payload = {};
    if (formData.fullName !== undefined) payload.fullName = String(formData.fullName).trim();
    if (formData.age !== undefined && formData.age !== '') payload.age = Number(formData.age);
    if (formData.gender !== undefined) payload.gender = formData.gender;
    if (formData.bloodGroup !== undefined) payload.bloodGroup = String(formData.bloodGroup).trim();

    const phoneVal = formData.phone || formData.mobileNumber;
    if (phoneVal !== undefined) payload.phone = String(phoneVal).trim();

    if (formData.email !== undefined) payload.email = String(formData.email).trim().toLowerCase();
    if (formData.address !== undefined) payload.address = String(formData.address).trim();
    if (formData.city !== undefined) payload.city = String(formData.city).trim();
    if (formData.state !== undefined) payload.state = String(formData.state).trim();
    if (formData.zipCode !== undefined) payload.zipCode = String(formData.zipCode).trim();
    if (formData.availabilityStatus !== undefined) payload.availabilityStatus = formData.availabilityStatus;
    if (formData.lastDonationDate !== undefined) payload.lastDonationDate = formData.lastDonationDate;

    try {
      let response;
      if (!hasDonorProfile) {
        response = await donorProfileApi.create(payload);
        showToast('Voluntary blood donor profile registered successfully!', 'success');
      } else {
        response = await donorProfileApi.updateMe(payload);
        showToast('Blood donor profile updated successfully!', 'success');
      }

      if (response && response.profile) {
        const normalized = normalizeDonorProfile(response.profile);
        setProfile(normalized);
        setHasDonorProfile(true);
        return { success: true, profile: normalized };
      }
      return { success: true };
    } catch (err) {
      // If create failed due to 409 Conflict, retry as update
      if (!hasDonorProfile && (err?.status === 409 || err?.statusCode === 409)) {
        try {
          const updateRes = await donorProfileApi.updateMe(payload);
          if (updateRes && updateRes.profile) {
            const normalized = normalizeDonorProfile(updateRes.profile);
            setProfile(normalized);
            setHasDonorProfile(true);
            showToast('Blood donor profile updated successfully!', 'success');
            return { success: true, profile: normalized };
          }
        } catch (updateErr) {
          // fall through
        }
      }
      const errMsg = err?.data?.message || err?.message || 'Failed to save donor profile.';
      setProfileError(errMsg);
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    } finally {
      setProfileSaving(false);
    }
  }, [hasDonorProfile, profileSaving, showToast]);

  // Book appointment handler (asynchronous backend operation)
  const bookAppointment = useCallback(async (formData) => {
    if (bookingAppointment) {
      return { success: false, error: 'Appointment booking already in progress.' };
    }

    setBookingAppointment(true);
    setAppointmentsError(null);

    // Map frontend fields to backend schema
    // Schema fields: appointmentDate, appointmentTime, city, area, contactNumber, additionalInformation, recommendedCenter
    const payload = {
      appointmentDate: (formData.preferredDate || formData.appointmentDate || '').trim(),
      appointmentTime: (formData.preferredTime || formData.appointmentTime || '').trim(),
      city: (formData.city || '').trim(),
      area: (formData.preferredArea || formData.area || '').trim(),
      contactNumber: (formData.contactNumber || '').trim(),
      additionalInformation: (formData.additionalInfo || formData.additionalInformation || '').trim()
    };

    if (formData.recommendedCenter) {
      payload.recommendedCenter = formData.recommendedCenter;
    }

    try {
      const response = await donorAppointmentApi.create(payload);
      if (response && response.appointment) {
        const normalized = normalizeAppointment(response.appointment);
        setAppointments((prev) => [normalized, ...prev]);
        showToast('Blood donation appointment request submitted successfully. Pending doctor review.', 'success');
        return { success: true, appointment: normalized };
      }
      showToast('Appointment request submitted successfully.', 'success');
      return { success: true };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to book appointment.';
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    } finally {
      setBookingAppointment(false);
    }
  }, [bookingAppointment, showToast]);

  // Cancel appointment handler (asynchronous backend PATCH operation)
  const cancelAppointment = useCallback(async (appointmentId, reason = '') => {
    if (cancellingAppointment) {
      return { success: false, error: 'Cancellation already in progress.' };
    }

    setCancellingAppointment(true);

    try {
      const response = await donorAppointmentApi.cancel(appointmentId, reason);
      if (response && response.appointment) {
        const normalized = normalizeAppointment(response.appointment);
        setAppointments((prev) =>
          prev.map((apt) => (apt.id === appointmentId ? normalized : apt))
        );
        showToast(`Appointment ${appointmentId} was cancelled successfully.`, 'info');
        return { success: true, appointment: normalized };
      }
      // Fallback state update if response did not include full appointment object
      setAppointments((prev) =>
        prev.map((apt) =>
          apt.id === appointmentId
            ? { ...apt, status: 'Cancelled', cancellationReason: reason || 'Cancelled by donor' }
            : apt
        )
      );
      showToast(`Appointment ${appointmentId} was cancelled.`, 'info');
      return { success: true };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to cancel appointment.';
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    } finally {
      setCancellingAppointment(false);
    }
  }, [cancellingAppointment, showToast]);

  // Doctor Profile & Session State
  const [doctor, setDoctor] = useState(() => {
    try {
      const session = getDoctorSession();
      if (session?.user) return normalizeDoctorUser(session.user);
    } catch (err) {
      console.warn('[BloodDonor] Error reading doctor session from storage:', err);
    }
    return DEFAULT_DOCTOR;
  });

  const [isDoctorAuthenticated, setIsDoctorAuthenticated] = useState(() => {
    return Boolean(getDoctorToken());
  });

  const [isCheckingDoctorAuth, setIsCheckingDoctorAuth] = useState(() => {
    return Boolean(getDoctorToken());
  });

  // Doctor-Side Appointments State (backed by real /api/blood-donor/manage/appointments)
  const [doctorAppointments, setDoctorAppointments] = useState([]);
  const [doctorAppointmentsLoading, setDoctorAppointmentsLoading] = useState(false);
  const [doctorAppointmentsError, setDoctorAppointmentsError] = useState(null);
  const [doctorActionLoading, setDoctorActionLoading] = useState(false);

  // Asynchronously load all appointment triage requests for Staff (Doctor or Admin)
  const loadDoctorAppointments = useCallback(async (params = {}, role = 'staff') => {
    const effectiveRole = role === 'admin' ? 'admin' : (role === 'doctor' ? 'doctor' : (getDoctorToken() ? 'doctor' : 'admin'));
    const token = effectiveRole === 'admin' ? getAdminToken() : getDoctorToken();
    if (!token) {
      setDoctorAppointments([]);
      setDoctorAppointmentsLoading(false);
      return;
    }

    setDoctorAppointmentsLoading(true);
    setDoctorAppointmentsError(null);
    try {
      const query = { limit: 50, ...params };
      const response = await appointmentManagementApi.getAll(query, effectiveRole);
      if (response && Array.isArray(response.appointments)) {
        const normalized = response.appointments.map(normalizeAppointment).filter(Boolean);
        setDoctorAppointments(normalized);
      } else {
        setDoctorAppointments([]);
      }
    } catch (err) {
      if (err?.status === 401 || err?.statusCode === 401) {
        setDoctorAppointments([]);
        setDoctorAppointmentsError(`${effectiveRole === 'admin' ? 'Administrator' : 'Doctor'} session expired. Please sign in again.`);
      } else {
        console.warn('[BloodDonor] Error fetching appointments:', err);
        setDoctorAppointmentsError(err?.data?.message || err?.message || 'Failed to load appointments.');
      }
    } finally {
      setDoctorAppointmentsLoading(false);
    }
  }, []);

  // Verify and restore Doctor session on mount
  useEffect(() => {
    const doctorToken = getDoctorToken();
    if (!doctorToken) {
      setIsDoctorAuthenticated(false);
      setIsCheckingDoctorAuth(false);
      return;
    }

    let isMounted = true;
    bloodAuthApi.getDoctorMe()
      .then((data) => {
        if (!isMounted) return;
        if (data?.user) {
          const normalized = normalizeDoctorUser(data.user);
          setDoctor(normalized);
          setIsDoctorAuthenticated(true);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn('[BloodDonor] Doctor session verification failed:', err?.message || err);
        clearDoctorSession();
        localStorage.removeItem(STORAGE_KEY_DOCTOR_AUTH);
        setIsDoctorAuthenticated(false);
        setDoctor(DEFAULT_DOCTOR);
      })
      .finally(() => {
        if (isMounted) setIsCheckingDoctorAuth(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Verify and restore Admin session on mount
  useEffect(() => {
    const adminToken = getAdminToken();
    if (!adminToken) {
      setIsAdminAuthenticated(false);
      setIsCheckingAdminAuth(false);
      return;
    }

    let isMounted = true;
    bloodAuthApi.getAdminMe()
      .then((data) => {
        if (!isMounted) return;
        if (data?.user) {
          const normalized = normalizeAdminUser(data.user);
          setAdmin(normalized);
          setIsAdminAuthenticated(true);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn('[BloodDonor] Admin session verification failed:', err?.message || err);
        clearAdminSession();
        localStorage.removeItem(STORAGE_KEY_ADMIN_AUTH);
        setIsAdminAuthenticated(false);
        setAdmin(DEFAULT_ADMIN);
      })
      .finally(() => {
        if (isMounted) setIsCheckingAdminAuth(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Listen for session expiration events from API client
  useEffect(() => {
    const handleDoctorExpired = () => {
      clearDoctorSession();
      localStorage.removeItem(STORAGE_KEY_DOCTOR_AUTH);
      setIsDoctorAuthenticated(false);
      setDoctor(DEFAULT_DOCTOR);
      setDoctorAppointments([]);
      setHistory([]);
      setDonationRecordsTotal(0);
      setDonationCenters([]);
      setDonationCentersError(null);
      showToast('Doctor session expired. Please sign in again.', 'error');
    };

    const handleAdminExpired = () => {
      clearAdminSession();
      localStorage.removeItem(STORAGE_KEY_ADMIN_AUTH);
      setIsAdminAuthenticated(false);
      setAdmin(DEFAULT_ADMIN);
      setHistory([]);
      setDonationRecordsTotal(0);
      setDonationCenters([]);
      setDonationCentersError(null);
      setAdminDonors([]);
      setAdminDonorsError(null);
      setAdminDoctors([]);
      setAdminDoctorsError(null);
      showToast('Administrator session expired. Please sign in again.', 'error');
    };

    window.addEventListener(DOCTOR_AUTH_EXPIRED_EVENT, handleDoctorExpired);
    window.addEventListener(ADMIN_AUTH_EXPIRED_EVENT, handleAdminExpired);

    return () => {
      window.removeEventListener(DOCTOR_AUTH_EXPIRED_EVENT, handleDoctorExpired);
      window.removeEventListener(ADMIN_AUTH_EXPIRED_EVENT, handleAdminExpired);
    };
  }, [showToast]);

  const doctorLogin = useCallback(async (email, password) => {
    if (!email || !password) {
      return { success: false, error: 'Both email and password are required.' };
    }
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return { success: false, error: 'Please enter a valid doctor email address.' };
    }
    if (password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters.' };
    }

    try {
      const response = await bloodAuthApi.doctorLogin(trimmedEmail, password);
      if (response && response.token) {
        bloodAuthApi.saveDoctorSession(response.token, response.user);
        const normalized = normalizeDoctorUser(response.user);
        setDoctor(normalized);
        setIsDoctorAuthenticated(true);
        localStorage.removeItem(STORAGE_KEY_DOCTOR_AUTH);
        showToast(`Welcome, ${normalized.name}. Doctor Portal active.`, 'success');
        return { success: true, user: response.user };
      }
      return { success: false, error: 'Authentication failed: No token returned.' };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Invalid doctor credentials.';
      return { success: false, error: errMsg };
    }
  }, [showToast]);

  const doctorLogout = useCallback(() => {
    clearDoctorSession();
    localStorage.removeItem(STORAGE_KEY_DOCTOR_AUTH);
    setIsDoctorAuthenticated(false);
    setDoctor(DEFAULT_DOCTOR);
    setDoctorAppointments([]);
    setHistory([]);
    setDonationRecordsTotal(0);
    setDonationRecordsError(null);
    setDonationCenters([]);
    setDonationCentersError(null);
    showToast('Doctor session ended.', 'info');
  }, [showToast]);

  // Doctor Action: Update Appointment Status via real backend PATCH
  const updateAppointmentStatus = useCallback(async (appointmentId, newStatus, reason = '') => {
    setDoctorActionLoading(true);
    try {
      let response;
      if (newStatus === 'Under Review') {
        response = await appointmentManagementApi.review(appointmentId, 'doctor');
      } else if (newStatus === 'Approved') {
        response = await appointmentManagementApi.approve(appointmentId, 'doctor');
      } else if (newStatus === 'Rejected') {
        response = await appointmentManagementApi.reject(appointmentId, reason || 'Clinical rejection by attending physician', 'doctor');
      } else {
        throw new Error(`Unsupported status transition to "${newStatus}".`);
      }

      const updatedRecord = response?.appointment ? normalizeAppointment(response.appointment) : null;

      // Update doctor appointments state
      setDoctorAppointments((prev) =>
        prev.map((apt) => {
          if (apt.id === appointmentId) {
            return updatedRecord || {
              ...apt,
              status: newStatus,
              rejectionReason: newStatus === 'Rejected' ? reason : apt.rejectionReason,
              updatedAt: new Date().toISOString()
            };
          }
          return apt;
        })
      );

      // Also update patient appointments state if currently viewing same session
      setAppointments((prev) =>
        prev.map((apt) => {
          if (apt.id === appointmentId) {
            return updatedRecord || {
              ...apt,
              status: newStatus,
              rejectionReason: newStatus === 'Rejected' ? reason : apt.rejectionReason,
              updatedAt: new Date().toISOString()
            };
          }
          return apt;
        })
      );

      showToast(`Appointment ${appointmentId} updated to "${newStatus}".`, 'success');
      return { success: true, appointment: updatedRecord };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || `Failed to update status to ${newStatus}.`;
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    } finally {
      setDoctorActionLoading(false);
    }
  }, [showToast]);

  // Doctor Action: Recommend Center for Appointment via real backend PATCH
  const recommendCenter = useCallback(async (appointmentId, recommendationData) => {
    setDoctorActionLoading(true);
    try {
      const payload = {
        centerId: recommendationData.centerId || recommendationData.centerName,
        appointmentDate: recommendationData.appointmentDate,
        appointmentTime: recommendationData.appointmentTime,
        doctorNotes: recommendationData.doctorNotes || 'Recommended by attending physician after clinical review.'
      };

      const response = await appointmentManagementApi.recommendCenter(appointmentId, payload, 'doctor');
      const updatedRecord = response?.appointment ? normalizeAppointment(response.appointment) : null;

      setDoctorAppointments((prev) =>
        prev.map((apt) => (apt.id === appointmentId ? (updatedRecord || apt) : apt))
      );

      setAppointments((prev) =>
        prev.map((apt) => (apt.id === appointmentId ? (updatedRecord || apt) : apt))
      );

      showToast(`Center recommendation assigned to ${appointmentId}.`, 'success');
      return { success: true, appointment: updatedRecord };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to recommend donation center.';
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    } finally {
      setDoctorActionLoading(false);
    }
  }, [showToast]);

  // Doctor/Staff Action: Confirm Appointment schedule (Center Recommended -> Confirmed)
  const confirmAppointment = useCallback(async (appointmentId, authRole = 'doctor') => {
    setDoctorActionLoading(true);
    try {
      const response = await appointmentManagementApi.confirm(appointmentId, authRole);
      const updatedRecord = response?.appointment ? normalizeAppointment(response.appointment) : null;

      // Update doctor appointments state
      setDoctorAppointments((prev) =>
        prev.map((apt) => {
          if (apt.id === appointmentId) {
            return updatedRecord || {
              ...apt,
              status: 'Confirmed',
              updatedAt: new Date().toISOString()
            };
          }
          return apt;
        })
      );

      // Also update patient appointments state if currently viewing same session
      setAppointments((prev) =>
        prev.map((apt) => {
          if (apt.id === appointmentId) {
            return updatedRecord || {
              ...apt,
              status: 'Confirmed',
              updatedAt: new Date().toISOString()
            };
          }
          return apt;
        })
      );

      showToast(`Appointment ${appointmentId} confirmed successfully.`, 'success');
      return { success: true, appointment: updatedRecord };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to confirm appointment.';
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    } finally {
      setDoctorActionLoading(false);
    }
  }, [showToast]);

  // Doctor/Staff Action: Load authentic Blood Donation Records from backend API
  const loadDonationRecords = useCallback(async (params = {}, role = 'doctor') => {
    const requestId = ++activeRecordsReqRef.current;
    const effectiveRole = role === 'admin' ? 'admin' : 'doctor';
    const token = effectiveRole === 'admin' ? getAdminToken() : getDoctorToken();

    if (!token) {
      setHistory([]);
      setDonationRecordsTotal(0);
      setDonationRecordsError(null);
      setDonationRecordsLoading(false);
      return { success: false, error: `${effectiveRole === 'admin' ? 'Administrator' : 'Doctor'} session required.` };
    }

    setDonationRecordsLoading(true);
    setDonationRecordsError(null);

    try {
      const response = await donationRecordApi.getAll(params, effectiveRole);
      if (requestId !== activeRecordsReqRef.current) return { success: false, aborted: true };

      if (response && Array.isArray(response.records)) {
        setHistory(response.records);
        const total = typeof response.totalRecords === 'number' ? response.totalRecords : response.records.length;
        setDonationRecordsTotal(total);
        setDonationRecordsPagination({
          currentPage: response.currentPage || 1,
          totalPages: response.totalPages || 1,
          pageSize: response.pageSize || response.records.length
        });
        return { success: true, records: response.records, totalRecords: total };
      } else {
        setHistory([]);
        setDonationRecordsTotal(0);
        return { success: true, records: [], totalRecords: 0 };
      }
    } catch (err) {
      if (requestId !== activeRecordsReqRef.current) return { success: false, aborted: true };
      console.warn('[BloodDonor] Error loading donation records:', err);
      const errMsg = err?.data?.message || err?.message || 'Failed to load blood donation records.';
      setDonationRecordsError(errMsg);
      setHistory([]);
      setDonationRecordsTotal(0);
      return { success: false, error: errMsg };
    } finally {
      if (requestId === activeRecordsReqRef.current) {
        setDonationRecordsLoading(false);
      }
    }
  }, []);

  // Staff/Admin Action: Load authentic Regional Blood Donation Centers from backend API
  const loadDonationCenters = useCallback(async (params = {}, role = 'staff') => {
    setDonationCentersLoading(true);
    setDonationCentersError(null);
    try {
      const effectiveRole = role === 'admin' ? 'admin' : (role === 'doctor' ? 'doctor' : 'staff');
      const response = await donationCenterApi.getAll(params, effectiveRole);
      if (response && Array.isArray(response.centers)) {
        const normalized = response.centers.map(normalizeDonationCenter).filter(Boolean);
        setDonationCenters(normalized);
        return { success: true, centers: normalized, total: response.pagination?.total || normalized.length };
      } else {
        setDonationCenters([]);
        return { success: true, centers: [], total: 0 };
      }
    } catch (err) {
      console.warn('[BloodDonor] Error loading donation centers:', err);
      const errMsg = err?.data?.message || err?.message || 'Failed to load blood donation centers.';
      setDonationCentersError(errMsg);
      return { success: false, error: errMsg };
    } finally {
      setDonationCentersLoading(false);
    }
  }, []);

  // Fetch doctor appointments and verified centers whenever doctor authentication state changes to true
  useEffect(() => {
    if (isDoctorAuthenticated) {
      loadDoctorAppointments({}, 'doctor');
      loadDonationRecords({}, 'doctor');
      loadDonationCenters({ verificationStatus: 'Verified' }, 'doctor');
    } else {
      setDoctorAppointments([]);
    }
  }, [isDoctorAuthenticated, loadDoctorAppointments, loadDonationRecords, loadDonationCenters]);

  // Fetch admin appointments, donation records, regional centers, donor/doctor registries, and overview statistics whenever admin authentication state changes to true
  useEffect(() => {
    if (isAdminAuthenticated) {
      loadDoctorAppointments({}, 'admin');
      loadDonationRecords({}, 'admin');
      loadDonationCenters({}, 'admin');
      loadAdminDonors({});
      loadAdminDoctors({});
      loadAdminStats();
    }
  }, [isAdminAuthenticated, loadDoctorAppointments, loadDonationRecords, loadDonationCenters, loadAdminDonors, loadAdminDoctors, loadAdminStats]);

  // Doctor/Staff Action: Create real Blood Donation Record via backend API
  const recordDonation = useCallback(async (donationData, authRole = 'doctor') => {
    if (!donationData || !donationData.appointmentId) {
      const err = 'Appointment ID is required to complete donation record.';
      showToast(err, 'error');
      return { success: false, error: err };
    }

    setDoctorActionLoading(true);
    try {
      const payload = {
        appointmentId: donationData.appointmentId,
        unitsDonated: donationData.unitsDonated || '1 Unit (450 mL)',
        notes: donationData.notes || ''
      };
      if (donationData.donationDate) {
        payload.donationDate = donationData.donationDate;
      }

      // Determine correct staff auth token: 'doctor' or 'admin' strictly
      const effectiveRole = authRole === 'admin' ? 'admin' : 'doctor';
      const response = await donationRecordApi.create(payload, effectiveRole);

      if (response && response.record) {
        const createdRecord = response.record;

        // Prepend new authentic donation record to history without creating duplicates
        setHistory((prev) => {
          const exists = prev.some((r) => r.id === createdRecord.id);
          return exists ? prev : [createdRecord, ...prev];
        });
        setDonationRecordsTotal((prev) => (typeof prev === 'number' ? prev + 1 : 1));

        // Reflect 'Completed' status on the appointment only after backend confirmed success
        const updatedStatus = response.appointment?.status || 'Completed';

        setDoctorAppointments((prev) =>
          prev.map((apt) =>
            apt.id === donationData.appointmentId
              ? { ...apt, status: updatedStatus, updatedAt: new Date().toISOString() }
              : apt
          )
        );

        setAppointments((prev) =>
          prev.map((apt) =>
            apt.id === donationData.appointmentId
              ? { ...apt, status: updatedStatus, updatedAt: new Date().toISOString() }
              : apt
          )
        );

        showToast('Blood donation completed and logged successfully.', 'success');
        return { success: true, record: createdRecord, appointment: response.appointment };
      }

      showToast('Blood donation logged.', 'success');
      return { success: true };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to record donation completion.';
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    } finally {
      setDoctorActionLoading(false);
    }
  }, [showToast]);

  // Doctor Dashboard Overview Statistics
  const doctorStats = useMemo(() => {
    const list = doctorAppointments.length > 0 ? doctorAppointments : appointments;
    const totalRequests = list.length;
    const pendingRequests = list.filter(
      (a) => a.status === 'Pending' || a.status === 'Under Review'
    ).length;
    const approvedAppointments = list.filter(
      (a) => a.status === 'Approved' || a.status === 'Center Recommended' || a.status === 'Confirmed'
    ).length;
    const rejectedRequests = list.filter((a) => a.status === 'Rejected').length;
    const completedDonations = typeof donationRecordsTotal === 'number' && donationRecordsTotal > 0
      ? donationRecordsTotal
      : history.filter((h) => h.status === 'Completed').length;

    return {
      totalRequests,
      pendingRequests,
      approvedAppointments,
      rejectedRequests,
      completedDonations
    };
  }, [doctorAppointments, appointments, donationRecordsTotal, history]);

  // Derived statistics for donor overview
  const stats = useMemo(() => {
    const totalAppointments = appointments.length;
    const pendingAppointments = appointments.filter(
      (a) => a.status === 'Pending' || a.status === 'Under Review'
    ).length;
    const approvedAppointments = appointments.filter(
      (a) => a.status === 'Approved' || a.status === 'Center Recommended' || a.status === 'Confirmed'
    ).length;
    // Prefer real backend profile totalDonations if available, otherwise 0
    const completedDonations = (profile?.totalDonations !== undefined && profile?.totalDonations !== null)
      ? profile.totalDonations
      : 0;

    // Profile completion score based on backend-persisted voluntary donor schema
    const requiredFields = [
      'fullName',
      'age',
      'gender',
      'bloodGroup',
      'phone',
      'email',
      'city',
      'address'
    ];
    const filledFields = requiredFields.filter((f) => {
      const val = profile ? (profile[f] || (f === 'phone' ? profile.mobileNumber : undefined)) : null;
      return val !== undefined && val !== null && String(val).trim() !== '';
    });
    const completionPercentage = Math.round((filledFields.length / requiredFields.length) * 100);

    return {
      totalAppointments,
      pendingAppointments,
      approvedAppointments,
      completedDonations,
      completionPercentage
    };
  }, [appointments, history, profile]);

  // Recommended centers derived from appointments with recommendations
  const recommendedCenters = useMemo(() => {
    const list = [];
    appointments.forEach((apt) => {
      if (apt.doctorRecommendation && apt.doctorRecommendation.centerName) {
        list.push({
          appointmentId: apt.id,
          status: apt.status,
          ...apt.doctorRecommendation
        });
      }
    });
    return list;
  }, [appointments]);

  // Admin Authentication & Session
  const adminLogin = useCallback(async (email, password) => {
    if (!email || !password) {
      return { success: false, error: 'Both administrator email and password are required.' };
    }
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return { success: false, error: 'Please enter a valid administrative email address.' };
    }
    if (password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters.' };
    }

    try {
      const response = await bloodAuthApi.adminLogin(trimmedEmail, password);
      if (response && response.token) {
        bloodAuthApi.saveAdminSession(response.token, response.user);
        const normalized = normalizeAdminUser(response.user);
        setAdmin(normalized);
        setIsAdminAuthenticated(true);
        localStorage.removeItem(STORAGE_KEY_ADMIN_AUTH);
        showToast(`Welcome, ${normalized.name}. Administrator session active.`, 'success');
        return { success: true, user: response.user };
      }
      return { success: false, error: 'Authentication failed: No token returned.' };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Invalid administrator credentials.';
      return { success: false, error: errMsg };
    }
  }, [showToast]);

  const adminLogout = useCallback(() => {
    clearAdminSession();
    localStorage.removeItem(STORAGE_KEY_ADMIN_AUTH);
    setIsAdminAuthenticated(false);
    setAdmin(DEFAULT_ADMIN);
    setHistory([]);
    setDonationRecordsTotal(0);
    setDonationRecordsError(null);
    setDonationCenters([]);
    setDonationCentersError(null);
    setAdminDonors([]);
    setAdminDonorsError(null);
    setAdminDoctors([]);
    setAdminDoctorsError(null);
    setAdminOverviewStats(null);
    setAdminOverviewStatsError(null);
    showToast('Administrator session ended.', 'info');
  }, [showToast]);

  const updateAdminProfile = useCallback((updatedFields) => {
    setAdmin((prev) => {
      const next = { ...prev, ...updatedFields, lastLogin: new Date().toISOString() };
      return next;
    });
    showToast('Administrator profile updated successfully.', 'success');
    return { success: true };
  }, [showToast]);

  // Doctor Verification by Admin (Phase D.13C-2: Real API Integration)
  const verifyDoctor = useCallback(async (doctorId, newStatus, rejectionReason = '') => {
    try {
      let response;
      if (newStatus === 'Verified') {
        response = await doctorManagementApi.verify(doctorId);
      } else if (newStatus === 'Rejected') {
        response = await doctorManagementApi.reject(doctorId, rejectionReason);
      } else if (newStatus === 'Pending') {
        response = await doctorManagementApi.resetToPending(doctorId);
      } else {
        throw new Error(`Unsupported doctor status transition to "${newStatus}".`);
      }

      if (response && response.doctor) {
        setAdminDoctors((prev) =>
          prev.map((doc) => (doc.id === doctorId ? response.doctor : doc))
        );
        showToast(`Doctor credentials updated to "${newStatus}".`, 'success');
        loadAdminStats();
        return { success: true, doctor: response.doctor };
      }

      showToast(`Doctor credentials updated to "${newStatus}".`, 'success');
      await loadAdminDoctors({});
      loadAdminStats();
      return { success: true };
    } catch (err) {
      console.warn('[BloodDonor] Error updating doctor status:', err);
      const errMsg = err?.data?.message || err?.message || `Failed to update doctor status to ${newStatus}.`;
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  }, [showToast, loadAdminDoctors, loadAdminStats]);

  // Authentic Regional Blood Donation Center Governance (Admin - real API)
  const addDonationCenter = useCallback(async (centerData) => {
    try {
      const payload = {
        centerName: centerData.centerName || centerData.name,
        centerCode: centerData.centerCode || (centerData.name ? centerData.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase() : 'CENT01'),
        address: centerData.address,
        city: centerData.city,
        state: centerData.state || '',
        zipCode: centerData.zipCode || '',
        contactNumber: centerData.contactNumber,
        email: centerData.email || '',
        operatingHours: centerData.operatingHours || '08:00 AM - 05:00 PM (Mon-Sat)'
      };
      const response = await donationCenterApi.create(payload, 'admin');
      if (response && response.center) {
        const normalized = normalizeDonationCenter(response.center);
        setDonationCenters((prev) => [normalized, ...prev]);
        showToast(`Donation Center "${normalized.name}" registered successfully.`, 'success');
        return { success: true, center: normalized };
      }
      showToast('Donation center registered successfully.', 'success');
      await loadDonationCenters({}, 'admin');
      return { success: true };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to register donation center.';
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  }, [showToast, loadDonationCenters]);

  const updateDonationCenter = useCallback(async (centerId, updatedData) => {
    try {
      const payload = {
        centerName: updatedData.centerName || updatedData.name,
        address: updatedData.address,
        city: updatedData.city,
        state: updatedData.state || '',
        zipCode: updatedData.zipCode || '',
        contactNumber: updatedData.contactNumber,
        email: updatedData.email || '',
        operatingHours: updatedData.operatingHours || '08:00 AM - 05:00 PM (Mon-Sat)'
      };
      const response = await donationCenterApi.update(centerId, payload, 'admin');
      if (response && response.center) {
        const normalized = normalizeDonationCenter(response.center);
        setDonationCenters((prev) =>
          prev.map((center) => (center.id === centerId ? normalized : center))
        );
        showToast('Donation center updated successfully.', 'success');
        return { success: true, center: normalized };
      }
      showToast('Donation center updated successfully.', 'success');
      return { success: true };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || 'Failed to update donation center.';
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  }, [showToast]);

  const verifyDonationCenter = useCallback(async (centerId, newStatus, rejectionReason = '') => {
    try {
      let response;
      if (newStatus === 'Verified') {
        response = await donationCenterApi.verify(centerId, 'admin');
      } else if (newStatus === 'Rejected') {
        response = await donationCenterApi.reject(centerId, { rejectionReason }, 'admin');
      } else {
        response = await donationCenterApi.verify(centerId, 'admin');
      }
      if (response && response.center) {
        const normalized = normalizeDonationCenter(response.center);
        setDonationCenters((prev) =>
          prev.map((center) => (center.id === centerId ? normalized : center))
        );
        showToast(`Donation Center "${normalized.name}" marked as ${newStatus}.`, 'success');
        return { success: true, center: normalized };
      }
      showToast(`Donation Center marked as ${newStatus}.`, 'success');
      await loadDonationCenters({}, 'admin');
      return { success: true };
    } catch (err) {
      const errMsg = err?.data?.message || err?.message || `Failed to update center status to ${newStatus}.`;
      showToast(errMsg, 'error');
      return { success: false, error: errMsg };
    }
  }, [showToast, loadDonationCenters]);

  // Admin Dashboard Overview Statistics (8 distinct metrics - authentic backend aggregate data)
  const adminStats = useMemo(() => {
    // If authentic aggregate backend stats are loaded, use them directly
    if (adminOverviewStats && typeof adminOverviewStats === 'object') {
      return {
        totalDoctors: adminOverviewStats.totalDoctors ?? 0,
        verifiedDoctors: adminOverviewStats.verifiedDoctors ?? 0,
        pendingDoctors: adminOverviewStats.pendingDoctors ?? 0,
        rejectedDoctors: adminOverviewStats.rejectedDoctors ?? 0,
        totalCenters: adminOverviewStats.totalCenters ?? 0,
        verifiedCentersCount: adminOverviewStats.verifiedCentersCount ?? 0,
        pendingCenters: adminOverviewStats.pendingCenters ?? 0,
        totalDonors: adminOverviewStats.totalDonors ?? 0,
        totalAppointments: adminOverviewStats.totalAppointments ?? 0,
        pendingAppointments: adminOverviewStats.pendingAppointments ?? 0,
        completedDonations: adminOverviewStats.completedDonations ?? 0
      };
    }

    // Authentic fallback: Derive from authentic paginated registry totals and live entity lists
    const totalDoctors = typeof adminDoctorsPagination?.total === 'number' && adminDoctorsPagination.total > 0
      ? adminDoctorsPagination.total
      : adminDoctors.length;
    const verifiedDoctors = adminDoctors.filter((d) => d.verificationStatus === 'Verified').length;
    const pendingDoctors = adminDoctors.filter((d) => d.verificationStatus === 'Pending' || !d.verificationStatus).length;
    const rejectedDoctors = adminDoctors.filter((d) => d.verificationStatus === 'Rejected').length;

    const totalCenters = donationCenters.length;
    const verifiedCentersCount = donationCenters.filter((c) => c.status === 'Verified' || c.isVerified).length;
    const pendingCenters = donationCenters.filter((c) => c.status === 'Pending').length;

    const totalDonors = typeof adminDonorsPagination?.total === 'number' && adminDonorsPagination.total > 0
      ? adminDonorsPagination.total
      : adminDonors.length;
    const totalAppointments = doctorAppointments.length;
    const pendingAppointments = doctorAppointments.filter((a) => a.status === 'Pending' || a.status === 'Under Review').length;
    const completedDonations = typeof donationRecordsTotal === 'number' && donationRecordsTotal > 0
      ? donationRecordsTotal
      : history.filter((h) => h.status === 'Completed').length;

    return {
      totalDoctors,
      verifiedDoctors,
      pendingDoctors,
      rejectedDoctors,
      totalCenters,
      verifiedCentersCount,
      pendingCenters,
      totalDonors,
      totalAppointments,
      pendingAppointments,
      completedDonations
    };
  }, [
    adminOverviewStats,
    adminDoctorsPagination,
    adminDoctors,
    donationCenters,
    adminDonorsPagination,
    adminDonors,
    doctorAppointments,
    donationRecordsTotal,
    history
  ]);

  // Dynamically compute verifiedCenters for Doctor recommendations from authentic backend centers
  const verifiedCenters = useMemo(() => {
    return donationCenters.filter((c) => c.status === 'Verified' || c.verificationStatus === 'Verified' || c.isVerified);
  }, [donationCenters]);

  const value = {
    profile,
    hasDonorProfile,
    profileLoading,
    profileSaving,
    profileError,
    loadProfile,
    appointments,
    appointmentsLoading,
    appointmentsError,
    bookingAppointment,
    cancellingAppointment,
    loadAppointments,
    donorHistory,
    donorHistoryLoading,
    donorHistoryError,
    loadDonorHistory,
    history,
    donationRecordsLoading,
    donationRecordsError,
    donationRecordsTotal,
    donationRecordsPagination,
    loadDonationRecords,
    stats,
    doctorStats,
    recommendedCenters,
    toast,
    showToast,
    updateProfile,
    bookAppointment,
    cancelAppointment,
    // Clinical Eligibility Screening state & handlers
    myLatestScreening,
    appointmentScreeningHistory,
    appointmentScreeningLoading,
    appointmentScreeningError,
    loadAppointmentScreeningHistory,
    screeningList,
    selectedScreening,
    screeningHistory,
    screeningLoading,
    screeningSubmitting,
    screeningError,
    loadMyLatestScreening,
    submitScreeningQuestionnaire,
    loadScreeningList,
    loadScreeningDetails,
    submitEligibilityDecision,
    loadDonorScreeningHistory,
    // Doctor Portal properties & handlers
    doctor,
    isDoctorAuthenticated,
    isCheckingDoctorAuth,
    doctorLogin,
    doctorLogout,
    doctorAppointments,
    doctorAppointmentsLoading,
    doctorAppointmentsError,
    doctorActionLoading,
    loadDoctorAppointments,
    updateAppointmentStatus,
    recommendCenter,
    confirmAppointment,
    recordDonation,
    verifiedCenters,
    // Admin Portal properties & handlers
    admin,
    isAdminAuthenticated,
    isCheckingAdminAuth,
    adminLogin,
    adminLogout,
    updateAdminProfile,
    verifyDoctor,
    // Regional Blood Donation Centers State & Handlers
    donationCenters,
    donationCentersLoading,
    donationCentersError,
    loadDonationCenters,
    addDonationCenter,
    updateDonationCenter,
    verifyDonationCenter,
    // Admin Donor Registry State & Handlers (Phase D.13B)
    adminDonors,
    adminDonorsLoading,
    adminDonorsError,
    adminDonorsPagination,
    loadAdminDonors,
    // Admin Doctor Registry State & Handlers (Phase D.13C-2)
    adminDoctors,
    adminDoctorsLoading,
    adminDoctorsError,
    adminDoctorsPagination,
    loadAdminDoctors,
    // Admin Overview Statistics State & Handlers (Phase D.14B)
    adminOverviewStats,
    adminOverviewStatsLoading,
    adminOverviewStatsError,
    loadAdminStats,
    adminStats
  };

  return <BloodDonorContext.Provider value={value}>{children}</BloodDonorContext.Provider>;
}

export function useBloodDonor() {
  const context = useContext(BloodDonorContext);
  if (!context) {
    throw new Error('useBloodDonor must be used within a BloodDonorProvider');
  }
  return context;
}
