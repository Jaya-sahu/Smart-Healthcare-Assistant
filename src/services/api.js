/**
 * Smart-Hospital Centralized API Client
 * 
 * Provides unified request handling, JWT Authorization header injection,
 * safe response parsing, and session expiration handling.
 * 
 * SECURITY COMPLIANCE:
 * - Never logs authorization tokens, passwords, or clinical data to console.
 * - Medical records are never persisted to localStorage.
 */

const TOKEN_KEY = 'sh_auth_token';

export const AUTH_EXPIRED_EVENT = 'sh_auth_expired';

/**
 * Base fetch wrapper with automatic JWT injection and error handling
 */
export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);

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
      // fallback to default message
    }

    // Only clear token and trigger global logout if the token itself was rejected/expired/missing,
    // NOT when an authenticated endpoint returned 401 for an action-specific credential check (e.g. incorrect current password)
    const isTokenError =
      message.includes('token') ||
      message.includes('Access denied') ||
      message.includes('Session expired') ||
      !token;

    if (isTokenError) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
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
 * Authentication & Security API Services
 */
export const authApi = {
  changePassword: (passwordData) =>
    apiRequest('/api/auth/change-password', {
      method: 'PUT',
      body: passwordData
    }),
  getMe: () => apiRequest('/api/auth/me'),
  updateProfile: (profileData) =>
    apiRequest('/api/auth/profile', {
      method: 'PUT',
      body: profileData
    })
};

/**
 * Appointment Backend API Services
 */
export const appointmentApi = {
  getAll: () => apiRequest('/api/appointments'),
  getById: (id) => apiRequest(`/api/appointments/${id}`),
  create: (appointmentData) =>
    apiRequest('/api/appointments', {
      method: 'POST',
      body: appointmentData
    }),
  update: (id, updateData) =>
    apiRequest(`/api/appointments/${id}`, {
      method: 'PUT',
      body: updateData
    }),
  delete: (id) =>
    apiRequest(`/api/appointments/${id}`, {
      method: 'DELETE'
    })
};

/**
 * Health Record Backend API Services
 */
export const recordApi = {
  getAll: () => apiRequest('/api/records'),
  getById: (id) => apiRequest(`/api/records/${id}`),
  create: (recordData) =>
    apiRequest('/api/records', {
      method: 'POST',
      body: recordData
    }),
  update: (id, updateData) =>
    apiRequest(`/api/records/${id}`, {
      method: 'PUT',
      body: updateData
    }),
  delete: (id) =>
    apiRequest(`/api/records/${id}`, {
      method: 'DELETE'
    }),
  download: async (id, fallbackFilename = 'health_record.pdf') => {
    const token = localStorage.getItem(TOKEN_KEY);
    const response = await fetch(`/api/records/${id}/download`, {
      method: 'GET',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });

    if (response.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
      throw new Error('Session expired or unauthorized. Please sign in again.');
    }

    if (!response.ok) {
      let errMsg = 'Failed to download file';
      try {
        const errJson = await response.json();
        if (errJson?.message) errMsg = errJson.message;
      } catch {
        // non-json response
      }
      throw new Error(errMsg);
    }

    let filename = fallbackFilename;
    const disposition = response.headers.get('content-disposition');
    if (disposition && disposition.includes('filename=')) {
      const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (match && match[1]) {
        filename = match[1].replace(/['"]/g, '').trim();
      }
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
      if (a.parentNode) {
        a.parentNode.removeChild(a);
      }
    }, 200);

    return { success: true, filename };
  }
};

/**
 * AI Assistant Backend API Services (Phase 7B & Phase 9 Persistence)
 */
export const aiApi = {
  chat: (payload) =>
    apiRequest('/api/ai/chat', {
      method: 'POST',
      body: payload
    }),
  getConversations: () =>
    apiRequest('/api/ai/conversations'),
  getConversationById: (id) =>
    apiRequest(`/api/ai/conversations/${id}`),
  createConversation: (data = {}) =>
    apiRequest('/api/ai/conversations', {
      method: 'POST',
      body: data
    }),
  deleteConversation: (id) =>
    apiRequest(`/api/ai/conversations/${id}`, {
      method: 'DELETE'
    }),
  clearAllConversations: () =>
    apiRequest('/api/ai/conversations', {
      method: 'DELETE'
    })
};

/**
 * Patient Vitals Backend API Services (Step 7)
 */
export const vitalsApi = {
  getAll: (params) =>
    apiRequest('/api/vitals' + (params ? `?${new URLSearchParams(params)}` : '')),
  getLatest: () =>
    apiRequest('/api/vitals/latest'),
  create: (vitalData) =>
    apiRequest('/api/vitals', {
      method: 'POST',
      body: vitalData
    }),
  delete: (id) =>
    apiRequest(`/api/vitals/${id}`, {
      method: 'DELETE'
    })
};

/**
 * Doctor Directory Backend API Services (Step 8)
 */
export const doctorApi = {
  getAll: (params) =>
    apiRequest('/api/doctors' + (params ? `?${new URLSearchParams(params)}` : '')),
  getById: (id) =>
    apiRequest(`/api/doctors/${id}`)
};

/**
 * Patient Notification Backend API Services (Step 9)
 */
export const notificationApi = {
  getAll: (params) =>
    apiRequest('/api/notifications' + (params ? `?${new URLSearchParams(params)}` : '')),
  getUnreadCount: () =>
    apiRequest('/api/notifications/unread-count'),
  markAsRead: (id) =>
    apiRequest(`/api/notifications/${id}/read`, {
      method: 'PATCH'
    }),
  markAllAsRead: () =>
    apiRequest('/api/notifications/read-all', {
      method: 'PATCH'
    }),
  delete: (id) =>
    apiRequest(`/api/notifications/${id}`, {
      method: 'DELETE'
    }),
  deleteAll: () =>
    apiRequest('/api/notifications', {
      method: 'DELETE'
    })
};

/**
 * Patient Medication Backend API Services (Step 10)
 */
export const medicationApi = {
  getAll: (params) =>
    apiRequest('/api/medications' + (params ? `?${new URLSearchParams(params)}` : '')),
  getById: (id) =>
    apiRequest(`/api/medications/${id}`),
  create: (data) =>
    apiRequest('/api/medications', {
      method: 'POST',
      body: data
    }),
  update: (id, data) =>
    apiRequest(`/api/medications/${id}`, {
      method: 'PUT',
      body: data
    }),
  updateStatus: (id, status) =>
    apiRequest(`/api/medications/${id}/status`, {
      method: 'PATCH',
      body: { status }
    }),
  delete: (id) =>
    apiRequest(`/api/medications/${id}`, {
      method: 'DELETE'
    })
};



