/**
 * Smart Healthcare Assistant - Centralized Blood Donor API Client (Phase A)
 *
 * Provides organized, typed, and authenticated API methods for all 26 Blood Donor
 * backend endpoints across 7 functional groups:
 *   1. Staff Authentication (Doctor & Admin)
 *   2. Donor Profile (Patient)
 *   3. Donor Search (Patient)
 *   4. Donor Appointments (Patient)
 *   5. Appointment Management & Triage (Doctor & Admin)
 *   6. Regional Blood Donation Centers (Admin Governance)
 *   7. Blood Donation Records (Doctor & Admin)
 *
 * TOKEN ISOLATION ARCHITECTURE:
 * - Patient:  localStorage.getItem('sh_auth_token')
 * - Doctor:   localStorage.getItem('sh_doctor_token')
 * - Admin:    localStorage.getItem('sh_admin_token')
 *
 * Storing Doctor and Admin session tokens under dedicated keys prevents session
 * collisions and preserves patient login state.
 */

// Storage keys
export const PATIENT_TOKEN_KEY = 'sh_auth_token';
export const DOCTOR_TOKEN_KEY = 'sh_doctor_token';
export const ADMIN_TOKEN_KEY = 'sh_admin_token';
export const DOCTOR_USER_KEY = 'sh_doctor_user';
export const ADMIN_USER_KEY = 'sh_admin_user';

// Expiration / unauthorized event names
export const PATIENT_AUTH_EXPIRED_EVENT = 'sh_auth_expired';
export const DOCTOR_AUTH_EXPIRED_EVENT = 'sh_doctor_auth_expired';
export const ADMIN_AUTH_EXPIRED_EVENT = 'sh_admin_auth_expired';

/**
 * Token Management Helper Functions
 */
export const getPatientToken = () => {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return localStorage.getItem(PATIENT_TOKEN_KEY);
};

export const setPatientToken = (token) => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (token) {
    localStorage.setItem(PATIENT_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(PATIENT_TOKEN_KEY);
  }
};

export const removePatientToken = () => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  localStorage.removeItem(PATIENT_TOKEN_KEY);
};

export const getDoctorToken = () => {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return localStorage.getItem(DOCTOR_TOKEN_KEY);
};

export const setDoctorToken = (token) => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (token) {
    localStorage.setItem(DOCTOR_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(DOCTOR_TOKEN_KEY);
  }
};

export const removeDoctorToken = () => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  localStorage.removeItem(DOCTOR_TOKEN_KEY);
};

export const getAdminToken = () => {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return localStorage.getItem(ADMIN_TOKEN_KEY);
};

export const setAdminToken = (token) => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
};

export const removeAdminToken = () => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  localStorage.removeItem(ADMIN_TOKEN_KEY);
};

/**
 * Get staff token by role or fallback to active staff session
 * @param {'doctor'|'admin'|'staff'} [role='staff']
 * @returns {string|null}
 */
export const getStaffToken = (role = 'staff') => {
  if (role === 'doctor') return getDoctorToken();
  if (role === 'admin') return getAdminToken();
  return getDoctorToken() || getAdminToken();
};

/**
 * Clear all staff authentication tokens and cached user objects
 */
export const clearStaffTokens = () => {
  removeDoctorToken();
  removeAdminToken();
  if (typeof window !== 'undefined' && window.localStorage) {
    localStorage.removeItem(DOCTOR_USER_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
  }
};

/**
 * Helper to build URL query strings omitting undefined, null, or empty string values.
 * @param {Record<string, any>} [params]
 * @returns {string} Query string with leading '?' or empty string
 */
export function buildQueryString(params) {
  if (!params || typeof params !== 'object') return '';
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

/**
 * Base HTTP request wrapper for Blood Donor APIs with multi-token authorization.
 *
 * @param {string} endpoint - Relative API route (e.g. '/api/blood-donor/...')
 * @param {RequestInit} [options={}] - Standard fetch options (method, body, headers)
 * @param {'patient'|'doctor'|'admin'|'staff'|'none'|string} [authType='patient'] - Auth context or literal token
 * @returns {Promise<any>}
 */
export async function bloodDonorRequest(endpoint, options = {}, authType = 'patient') {
  let token = null;
  let effectiveAuthType = authType;

  if (authType === 'doctor') {
    token = getDoctorToken();
  } else if (authType === 'admin') {
    token = getAdminToken();
  } else if (authType === 'staff') {
    token = getDoctorToken();
    effectiveAuthType = 'doctor';
    if (!token) {
      token = getAdminToken();
      effectiveAuthType = 'admin';
    }
  } else if (authType === 'patient') {
    token = getPatientToken();
  } else if (authType === 'none' || !authType) {
    token = null;
  } else {
    // Literal token passed directly
    token = authType;
  }

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const config = {
    method: options.method || 'GET',
    headers
  };

  if (options.body !== undefined) {
    if (isFormData) {
      config.body = options.body;
    } else {
      config.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
    }
  }

  let response;
  try {
    response = await fetch(endpoint, config);
  } catch {
    throw new Error('Unable to connect to the server. Please ensure the backend server is running.');
  }

  // Handle 401 Unauthorized: token expired or invalid
  if (response.status === 401) {
    let message = 'Session expired or unauthorized. Please sign in again.';
    let errJson = null;
    try {
      errJson = await response.json();
      if (errJson?.message) message = errJson.message;
    } catch {
      // Non-JSON response fallback
    }

    const isTokenError =
      message.includes('token') ||
      message.includes('Access denied') ||
      message.includes('Session expired') ||
      !token;

    if (isTokenError) {
      if (effectiveAuthType === 'doctor') {
        removeDoctorToken();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent(DOCTOR_AUTH_EXPIRED_EVENT));
        }
      } else if (effectiveAuthType === 'admin') {
        removeAdminToken();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent(ADMIN_AUTH_EXPIRED_EVENT));
        }
      } else if (effectiveAuthType === 'patient') {
        removePatientToken();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent(PATIENT_AUTH_EXPIRED_EVENT));
        }
      }
    }

    const authErr = new Error(message);
    authErr.status = 401;
    authErr.data = errJson;
    throw authErr;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.message || data?.error || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

/**
 * ============================================================================
 * Group 1: Staff Authentication APIs (Doctor & Admin)
 * ============================================================================
 */
export const bloodAuthApi = {
  /**
   * Authenticate Blood Donor Doctor and receive JWT token
   * @param {string|{email: string, password: string}} emailOrCreds
   * @param {string} [password]
   */
  doctorLogin: (emailOrCreds, password) => {
    const body = typeof emailOrCreds === 'object' && emailOrCreds !== null
      ? emailOrCreds
      : { email: emailOrCreds, password };
    return bloodDonorRequest('/api/blood-donor/auth/doctor/login', {
      method: 'POST',
      body
    }, 'none');
  },

  /**
   * Authenticate System Admin and receive JWT token
   * @param {string|{email: string, password: string}} emailOrCreds
   * @param {string} [password]
   */
  adminLogin: (emailOrCreds, password) => {
    const body = typeof emailOrCreds === 'object' && emailOrCreds !== null
      ? emailOrCreds
      : { email: emailOrCreds, password };
    return bloodDonorRequest('/api/blood-donor/auth/admin/login', {
      method: 'POST',
      body
    }, 'none');
  },

  /**
   * Verify authenticated staff session identity
   * @param {'doctor'|'admin'|'staff'} [authType='staff']
   */
  getMe: (authType = 'staff') =>
    bloodDonorRequest('/api/blood-donor/auth/me', { method: 'GET' }, authType),

  /**
   * Verify Doctor session identity
   */
  getDoctorMe: () =>
    bloodDonorRequest('/api/blood-donor/auth/me', { method: 'GET' }, 'doctor'),

  /**
   * Verify Admin session identity
   */
  getAdminMe: () =>
    bloodDonorRequest('/api/blood-donor/auth/me', { method: 'GET' }, 'admin'),

  /**
   * Save doctor session to localStorage
   */
  saveDoctorSession: (token, doctor) => {
    setDoctorToken(token);
    if (typeof window !== 'undefined' && window.localStorage && doctor) {
      localStorage.setItem(DOCTOR_USER_KEY, JSON.stringify(doctor));
    }
  },

  /**
   * Save admin session to localStorage
   */
  saveAdminSession: (token, admin) => {
    setAdminToken(token);
    if (typeof window !== 'undefined' && window.localStorage && admin) {
      localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(admin));
    }
  },

  /**
   * Retrieve active doctor session from localStorage
   */
  getDoctorSession: () => {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { token: null, user: null };
    }
    const token = getDoctorToken();
    let user = null;
    try {
      const stored = localStorage.getItem(DOCTOR_USER_KEY);
      if (stored) user = JSON.parse(stored);
    } catch {
      user = null;
    }
    return { token, user };
  },

  /**
   * Retrieve active admin session from localStorage
   */
  getAdminSession: () => {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { token: null, user: null };
    }
    const token = getAdminToken();
    let user = null;
    try {
      const stored = localStorage.getItem(ADMIN_USER_KEY);
      if (stored) user = JSON.parse(stored);
    } catch {
      user = null;
    }
    return { token, user };
  },

  /**
   * Clear doctor session
   */
  clearDoctorSession: () => {
    removeDoctorToken();
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem(DOCTOR_USER_KEY);
    }
  },

  /**
   * Clear admin session
   */
  clearAdminSession: () => {
    removeAdminToken();
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.removeItem(ADMIN_USER_KEY);
    }
  }
};

// Convenience named exports for staff session persistence
export const saveDoctorSession = bloodAuthApi.saveDoctorSession;
export const getDoctorSession = bloodAuthApi.getDoctorSession;
export const clearDoctorSession = bloodAuthApi.clearDoctorSession;
export const saveAdminSession = bloodAuthApi.saveAdminSession;
export const getAdminSession = bloodAuthApi.getAdminSession;
export const clearAdminSession = bloodAuthApi.clearAdminSession;

/**
 * ============================================================================
 * Group 2: Voluntary Donor Profile APIs (Patient Authenticated)
 * ============================================================================
 */
export const donorProfileApi = {
  /**
   * Register a new voluntary blood donor profile for current Patient
   * @param {Object} profileData
   */
  create: (profileData) =>
    bloodDonorRequest('/api/blood-donor/profile', {
      method: 'POST',
      body: profileData
    }, 'patient'),

  /**
   * Retrieve current Patient's blood donor profile
   */
  getMe: () =>
    bloodDonorRequest('/api/blood-donor/profile/me', { method: 'GET' }, 'patient'),

  /**
   * Update current Patient's blood donor profile
   * @param {Object} profileData
   */
  updateMe: (profileData) =>
    bloodDonorRequest('/api/blood-donor/profile/me', {
      method: 'PUT',
      body: profileData
    }, 'patient')
};

/**
 * ============================================================================
 * Group 3: Voluntary Donor Search API (Patient Authenticated)
 * ============================================================================
 */
export const donorSearchApi = {
  /**
   * Search voluntary blood donors with filters and pagination
   * @param {{bloodGroup?: string, city?: string, availabilityStatus?: string, page?: number, limit?: number}} [params]
   */
  search: (params = {}) =>
    bloodDonorRequest(
      '/api/blood-donor/search' + buildQueryString(params),
      { method: 'GET' },
      'patient'
    )
};

/**
 * ============================================================================
 * Group 4: Blood Donor Appointment APIs (Patient Authenticated)
 * ============================================================================
 */
export const donorAppointmentApi = {
  /**
   * Book a blood donation appointment for current Patient
   * @param {Object} appointmentData
   */
  create: (appointmentData) =>
    bloodDonorRequest('/api/blood-donor/appointments', {
      method: 'POST',
      body: appointmentData
    }, 'patient'),

  /**
   * Retrieve appointments for current Patient with optional pagination
   * @param {{page?: number, limit?: number}} [params]
   */
  getAll: (params = {}) =>
    bloodDonorRequest(
      '/api/blood-donor/appointments' + buildQueryString(params),
      { method: 'GET' },
      'patient'
    ),

  /**
   * Retrieve single appointment details by ID for current Patient
   * @param {string} id
   */
  getById: (id) =>
    bloodDonorRequest(`/api/blood-donor/appointments/${id}`, { method: 'GET' }, 'patient'),

  /**
   * Cancel an appointment booked by current Patient
   * @param {string} id
   * @param {string|{cancellationReason: string}} cancellationReason
   */
  cancel: (id, cancellationReason) => {
    const body = typeof cancellationReason === 'object' && cancellationReason !== null
      ? cancellationReason
      : { cancellationReason: cancellationReason || 'Cancelled by donor' };
    return bloodDonorRequest(`/api/blood-donor/appointments/${id}/cancel`, {
      method: 'PATCH',
      body
    }, 'patient');
  }
};

/**
 * ============================================================================
 * Group 5: Staff Appointment Management & Triage APIs (Doctor / Admin)
 * ============================================================================
 */
export const appointmentManagementApi = {
  /**
   * List appointments with filters and pagination
   * @param {{status?: string, city?: string, bloodGroup?: string, appointmentDate?: string, page?: number, limit?: number}} [params]
   * @param {'doctor'|'admin'|'staff'} [authType='staff']
   */
  getAll: (params = {}, authType = 'staff') =>
    bloodDonorRequest(
      '/api/blood-donor/manage/appointments' + buildQueryString(params),
      { method: 'GET' },
      authType
    ),

  /**
   * Retrieve full appointment details by ID
   * @param {string} id
   * @param {'doctor'|'admin'|'staff'} [authType='staff']
   */
  getById: (id, authType = 'staff') =>
    bloodDonorRequest(`/api/blood-donor/manage/appointments/${id}`, { method: 'GET' }, authType),

  /**
   * Mark appointment Under Review (Doctor)
   * @param {string} id
   * @param {'doctor'|'admin'|'staff'} [authType='doctor']
   */
  review: (id, authType = 'doctor') =>
    bloodDonorRequest(`/api/blood-donor/manage/appointments/${id}/review`, {
      method: 'PATCH'
    }, authType),

  /**
   * Clinically approve appointment (Doctor)
   * @param {string} id
   * @param {'doctor'|'admin'|'staff'} [authType='doctor']
   */
  approve: (id, authType = 'doctor') =>
    bloodDonorRequest(`/api/blood-donor/manage/appointments/${id}/approve`, {
      method: 'PATCH'
    }, authType),

  /**
   * Clinically reject appointment (Doctor)
   * @param {string} id
   * @param {string|{rejectionReason: string}} reasonOrData
   * @param {'doctor'|'admin'|'staff'} [authType='doctor']
   */
  reject: (id, reasonOrData, authType = 'doctor') => {
    const body = typeof reasonOrData === 'object' && reasonOrData !== null
      ? reasonOrData
      : { rejectionReason: reasonOrData };
    return bloodDonorRequest(`/api/blood-donor/manage/appointments/${id}/reject`, {
      method: 'PATCH',
      body
    }, authType);
  },

  /**
   * Recommend donation center and instructions (Doctor)
   * @param {string} id
   * @param {{centerId?: string, recommendedCenter?: string, notes?: string, doctorRecommendation?: string}} recommendationData
   * @param {'doctor'|'admin'|'staff'} [authType='doctor']
   */
  recommendCenter: (id, recommendationData, authType = 'doctor') =>
    bloodDonorRequest(`/api/blood-donor/manage/appointments/${id}/recommend-center`, {
      method: 'PATCH',
      body: recommendationData
    }, authType),

  /**
   * Confirm appointment slot & center readiness (Admin or Doctor)
   * @param {string} id
   * @param {'doctor'|'admin'|'staff'} [authType='admin']
   */
  confirm: (id, authType = 'admin') =>
    bloodDonorRequest(`/api/blood-donor/manage/appointments/${id}/confirm`, {
      method: 'PATCH'
    }, authType)
};

/**
 * ============================================================================
 * Group 5A-2: Admin Overview Statistics API (Admin) — Phase D.14B
 * ============================================================================
 */
export const adminManagementApi = {
  /**
   * Retrieve aggregate Admin Overview statistics (authentic database counts)
   * @returns {Promise<{success: boolean, stats: {totalDoctors: number, verifiedDoctors: number, pendingDoctors: number, rejectedDoctors: number, totalCenters: number, verifiedCentersCount: number, pendingCenters: number, totalDonors: number, totalAppointments: number, pendingAppointments: number, completedDonations: number}}>}
   */
  getOverviewStats: () =>
    bloodDonorRequest('/api/blood-donor/manage/overview-stats', { method: 'GET' }, 'admin')
};

/**
 * ============================================================================
 * Group 5B: Admin Donor Registry APIs (Admin) — Phase D.13B
 * ============================================================================
 */
export const donorManagementApi = {
  /**
   * Retrieve hospital-wide registered voluntary blood donors with filters and pagination
   * @param {{bloodGroup?: string, city?: string, availabilityStatus?: string, search?: string, page?: number, limit?: number}} [params]
   * @returns {Promise<{success: boolean, donors: Array, pagination: {total: number, page: number, limit: number, totalPages: number}}>}
   */
  getAll: (params = {}) =>
    bloodDonorRequest(
      '/api/blood-donor/manage/donors' + buildQueryString(params),
      { method: 'GET' },
      'admin'
    )
};

/**
 * ============================================================================
 * Group 5C: Admin Doctor Registry APIs (Admin) — Phase D.13C-1
 * ============================================================================
 */
export const doctorManagementApi = {
  /**
   * Retrieve hospital-wide attending blood donor doctors with filters and pagination
   * @param {{verificationStatus?: string, search?: string, page?: number, limit?: number}} [params]
   * @returns {Promise<{success: boolean, doctors: Array, pagination: {total: number, page: number, limit: number, totalPages: number}}>}
   */
  getAll: (params = {}) =>
    bloodDonorRequest(
      '/api/blood-donor/manage/doctors' + buildQueryString(params),
      { method: 'GET' },
      'admin'
    ),

  /**
   * Verify attending doctor credentials (Admin)
   * @param {string} id
   * @returns {Promise<{message: string, doctor: Object}>}
   */
  verify: (id) =>
    bloodDonorRequest(`/api/blood-donor/manage/doctors/${id}/verify`, {
      method: 'PATCH'
    }, 'admin'),

  /**
   * Reject attending doctor credentials with required clinical reason (Admin)
   * @param {string} id
   * @param {string|{rejectionReason: string}} reasonOrData
   * @returns {Promise<{message: string, doctor: Object}>}
   */
  reject: (id, reasonOrData) => {
    const body = typeof reasonOrData === 'object' && reasonOrData !== null
      ? reasonOrData
      : { rejectionReason: reasonOrData };
    return bloodDonorRequest(`/api/blood-donor/manage/doctors/${id}/reject`, {
      method: 'PATCH',
      body
    }, 'admin');
  },

  /**
   * Reset doctor verification status to Pending (Admin)
   * @param {string} id
   * @returns {Promise<{message: string, doctor: Object}>}
   */
  resetToPending: (id) =>
    bloodDonorRequest(`/api/blood-donor/manage/doctors/${id}/pending`, {
      method: 'PATCH'
    }, 'admin')
};

/**
 * ============================================================================
 * Group 6: Regional Blood Donation Center Governance APIs (Admin)
 * ============================================================================
 */
export const donationCenterApi = {
  /**
   * Register a new regional donation center (Admin)
   * @param {Object} centerData
   * @param {'admin'|'staff'} [authType='admin']
   */
  create: (centerData, authType = 'admin') =>
    bloodDonorRequest('/api/blood-donor/manage/centers', {
      method: 'POST',
      body: centerData
    }, authType),

  /**
   * List donation centers with filters and pagination
   * @param {{verificationStatus?: string, city?: string, state?: string, page?: number, limit?: number}} [params]
   * @param {'admin'|'doctor'|'staff'} [authType='staff']
   */
  getAll: (params = {}, authType = 'staff') =>
    bloodDonorRequest(
      '/api/blood-donor/manage/centers' + buildQueryString(params),
      { method: 'GET' },
      authType
    ),

  /**
   * Retrieve single donation center details by ID
   * @param {string} id
   * @param {'admin'|'staff'} [authType='admin']
   */
  getById: (id, authType = 'admin') =>
    bloodDonorRequest(`/api/blood-donor/manage/centers/${id}`, { method: 'GET' }, authType),

  /**
   * Update donation center details
   * @param {string} id
   * @param {Object} centerData
   * @param {'admin'|'staff'} [authType='admin']
   */
  update: (id, centerData, authType = 'admin') =>
    bloodDonorRequest(`/api/blood-donor/manage/centers/${id}`, {
      method: 'PUT',
      body: centerData
    }, authType),

  /**
   * Officially verify a donation center
   * @param {string} id
   * @param {'admin'|'staff'} [authType='admin']
   */
  verify: (id, authType = 'admin') =>
    bloodDonorRequest(`/api/blood-donor/manage/centers/${id}/verify`, {
      method: 'PATCH'
    }, authType),

  /**
   * Reject donation center application
   * @param {string} id
   * @param {string|{rejectionReason: string}} reasonOrData
   * @param {'admin'|'staff'} [authType='admin']
   */
  reject: (id, reasonOrData, authType = 'admin') => {
    const body = typeof reasonOrData === 'object' && reasonOrData !== null
      ? reasonOrData
      : { rejectionReason: reasonOrData };
    return bloodDonorRequest(`/api/blood-donor/manage/centers/${id}/reject`, {
      method: 'PATCH',
      body
    }, authType);
  }
};

/**
 * ============================================================================
 * Group 7: Blood Donation Records APIs (Doctor & Admin)
 * ============================================================================
 */
export const donationRecordApi = {
  /**
   * Create an immutable blood donation record from a Confirmed appointment
   * Uses ACID transaction on backend Replica Set rs0.
   * @param {{appointmentId: string, unitsDonated?: number, donationDate?: string, notes?: string}} recordData
   * @param {'doctor'|'admin'|'staff'} [authType='staff']
   */
  create: (recordData, authType = 'staff') =>
    bloodDonorRequest('/api/blood-donor/manage/records', {
      method: 'POST',
      body: recordData
    }, authType),

  /**
   * List paginated blood donation records with schema-aligned filters
   * @param {{page?: number, limit?: number, bloodGroup?: string, centerId?: string, doctor?: string, recordedBy?: string, donationDate?: string, startDate?: string, endDate?: string}} [params]
   * @param {'doctor'|'admin'|'staff'} [authType='staff']
   */
  getAll: (params = {}, authType = 'staff') =>
    bloodDonorRequest(
      '/api/blood-donor/manage/records' + buildQueryString(params),
      { method: 'GET' },
      authType
    ),

  /**
   * Retrieve detailed blood donation record by ID
   * @param {string} id
   * @param {'doctor'|'admin'|'staff'} [authType='staff']
   */
  getById: (id, authType = 'staff') =>
    bloodDonorRequest(`/api/blood-donor/manage/records/${id}`, { method: 'GET' }, authType),

  /**
   * Retrieve authenticated voluntary donor's own completed donation records (Patient)
   */
  getMyHistory: () =>
    bloodDonorRequest('/api/blood-donor/records/my-history', { method: 'GET' }, 'patient')
};

/**
 * ============================================================================
 * Group 8: Clinical Eligibility & Medical Screening APIs (Patient / Doctor / Admin)
 * ============================================================================
 */
export const bloodDonorEligibilityApi = {
  /**
   * Submit donor pre-donation screening questionnaire (Patient Authenticated)
   * @param {{appointmentId: string, questionnaireResponses?: Object, previousAssessmentId?: string}} payload
   */
  submitQuestionnaire: (payload) =>
    bloodDonorRequest(
      '/api/blood-donor/screening',
      {
        method: 'POST',
        body: payload
      },
      'patient'
    ),

  /**
   * Retrieve authenticated Patient's own latest screening record (sanitized)
   */
  getMyLatest: () =>
    bloodDonorRequest('/api/blood-donor/screening/my-latest', { method: 'GET' }, 'patient'),

  /**
   * Retrieve authenticated Patient's screening assessment history for a specific appointment (sanitized)
   * @param {string} appointmentId
   */
  getAppointmentHistory: (appointmentId) =>
    bloodDonorRequest(`/api/blood-donor/screening/by-appointment/${appointmentId}`, { method: 'GET' }, 'patient'),

  /**
   * List screening submissions with filters and pagination (Doctor / Admin)
   * @param {{status?: string, donorId?: string, appointmentId?: string, page?: number, limit?: number}} [params]
   * @param {'doctor'|'admin'|'staff'} [authType='doctor']
   */
  getScreeningList: (params = {}, authType = 'doctor') =>
    bloodDonorRequest(
      '/api/blood-donor/manage/screening' + buildQueryString(params),
      { method: 'GET' },
      authType
    ),

  /**
   * Retrieve full screening questionnaire responses and measurements by ID (Doctor / Admin)
   * @param {string} id
   * @param {'doctor'|'admin'|'staff'} [authType='doctor']
   */
  getScreeningById: (id, authType = 'doctor') =>
    bloodDonorRequest(`/api/blood-donor/manage/screening/${id}`, { method: 'GET' }, authType),

  /**
   * Doctor exclusively evaluates and finalizes clinical eligibility decision
   * @param {string} id
   * @param {{eligibilityStatus: string, decisionRationale: string, deferralStartDate?: string, deferralEndDate?: string, clinicalMeasurements?: Object}} payload
   */
  submitDecision: (id, payload) =>
    bloodDonorRequest(
      `/api/blood-donor/manage/screening/${id}/decision`,
      {
        method: 'PATCH',
        body: payload
      },
      'doctor'
    ),

  /**
   * Retrieve chronological screening and assessment history for a specific donor (Doctor / Admin)
   * @param {string} donorId
   * @param {'doctor'|'admin'|'staff'} [authType='doctor']
   */
  getDonorScreeningHistory: (donorId, authType = 'doctor') =>
    bloodDonorRequest(
      `/api/blood-donor/manage/screening/donors/${donorId}/history`,
      { method: 'GET' },
      authType
    )
};

/**
 * Consolidated Blood Donor API namespace
 */
export const bloodDonorApi = {
  auth: bloodAuthApi,
  profile: donorProfileApi,
  search: donorSearchApi,
  appointments: donorAppointmentApi,
  management: appointmentManagementApi,
  donorManagement: donorManagementApi,
  doctorManagement: doctorManagementApi,
  centers: donationCenterApi,
  records: donationRecordApi,
  eligibility: bloodDonorEligibilityApi
};

export default bloodDonorApi;
