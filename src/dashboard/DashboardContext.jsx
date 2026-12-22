import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { appointmentApi, recordApi, authApi, vitalsApi, doctorApi, notificationApi, medicationApi } from '../services/api';
import {
  INITIAL_PATIENT_PROFILE,
  PAST_APPOINTMENTS
} from './demoData';

const DashboardContext = createContext(null);

// Helper to merge authenticated user data from MongoDB with clinical demo baseline
const mergeUserProfile = (baseProfile, userData) => {
  if (!userData) return baseProfile;
  return {
    ...baseProfile,
    fullName: userData.name || baseProfile.fullName,
    email: userData.email || baseProfile.email,
    id: userData.id ? `SH-PAT-${userData.id.slice(-6).toUpperCase()}` : baseProfile.id,
    rawUserId: userData.id || null,
    phone: userData.phone !== undefined && userData.phone !== '' ? userData.phone : baseProfile.phone,
    dateOfBirth: userData.dateOfBirth !== undefined && userData.dateOfBirth !== '' ? userData.dateOfBirth : baseProfile.dateOfBirth,
    gender: userData.gender !== undefined && userData.gender !== '' ? userData.gender : baseProfile.gender,
    bloodGroup: userData.bloodGroup !== undefined && userData.bloodGroup !== '' ? userData.bloodGroup : baseProfile.bloodGroup,
    address: userData.address !== undefined && userData.address !== '' ? userData.address : baseProfile.address,
    city: userData.city !== undefined && userData.city !== '' ? userData.city : baseProfile.city,
    state: userData.state !== undefined && userData.state !== '' ? userData.state : baseProfile.state,
    zipCode: userData.zipCode !== undefined && userData.zipCode !== '' ? userData.zipCode : baseProfile.zipCode,
    emergencyContact: userData.emergencyContact && (userData.emergencyContact.name || userData.emergencyContact.phone)
      ? {
          name: userData.emergencyContact.name || baseProfile.emergencyContact?.name || '',
          relationship: userData.emergencyContact.relationship || baseProfile.emergencyContact?.relationship || '',
          phone: userData.emergencyContact.phone || baseProfile.emergencyContact?.phone || ''
        }
      : baseProfile.emergencyContact,
    primaryPhysician: userData.primaryPhysician !== undefined && userData.primaryPhysician !== '' ? userData.primaryPhysician : baseProfile.primaryPhysician,
    knownAllergies: Array.isArray(userData.knownAllergies) && userData.knownAllergies.length > 0
      ? userData.knownAllergies
      : baseProfile.knownAllergies,
    chronicConditions: Array.isArray(userData.chronicConditions) && userData.chronicConditions.length > 0
      ? userData.chronicConditions
      : baseProfile.chronicConditions
  };
};

export function DashboardProvider({ children }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Patient Profile state
  const [profile, setProfile] = useState(() => {
    const saved = localStorage.getItem('sh_demo_profile');
    return saved ? JSON.parse(saved) : INITIAL_PATIENT_PROFILE;
  });

  // Dynamically overlay authenticated user credentials and persisted MongoDB fields onto profile display
  const effectiveProfile = user ? mergeUserProfile(profile, user) : profile;

  // Live Backend Patient Vitals State (Step 7)
  const [vitals, setVitals] = useState(null);
  const [vitalsHistory, setVitalsHistory] = useState([]);
  const [vitalsLoading, setVitalsLoading] = useState(true);
  const [vitalsError, setVitalsError] = useState(null);

  // Live Backend Appointments State
  const [appointments, setAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState(null);

  // Past appointments
  const [pastAppointments] = useState(PAST_APPOINTMENTS);

  // Live Backend Health Records State
  const [records, setRecords] = useState([]);
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [recordsError, setRecordsError] = useState(null);

  // Live Backend Doctors State (Step 8)
  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState(null);

  // Notifications (Step 9: Dynamic MongoDB Integration)
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState(null);

  // Medications (Step 10: Dynamic MongoDB Integration)
  const [medications, setMedications] = useState([]);
  const [medicationsLoading, setMedicationsLoading] = useState(false);
  const [medicationsError, setMedicationsError] = useState(null);

  // Portal settings
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('sh_demo_settings');
    return saved
      ? JSON.parse(saved)
      : {
          emailReminders: true,
          smsAlerts: true,
          labAlerts: true,
          aiSummaries: true,
          newsletter: false,
          compactView: false,
          fontSize: 'normal',
          language: 'English',
          timezone: 'Central Time (US & Canada)',
          dateFormat: 'YYYY-MM-DD'
        };
  });

  // Logout modal state
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  // Toast / feedback message state
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = useCallback((text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  // Fetch appointments from Express API (GET /api/appointments)
  const fetchAppointments = useCallback(async () => {
    setAppointmentsLoading(true);
    setAppointmentsError(null);
    try {
      const data = await appointmentApi.getAll();
      setAppointments(data.appointments || []);
    } catch (err) {
      setAppointmentsError(err.message || 'Failed to load appointments from server.');
      setAppointments([]);
    } finally {
      setAppointmentsLoading(false);
    }
  }, []);

  // Fetch health records from Express API (GET /api/records)
  const fetchRecords = useCallback(async () => {
    setRecordsLoading(true);
    setRecordsError(null);
    try {
      const data = await recordApi.getAll();
      setRecords(data.records || []);
    } catch (err) {
      setRecordsError(err.message || 'Failed to load health records from server.');
      setRecords([]);
    } finally {
      setRecordsLoading(false);
    }
  }, []);

  // Fetch latest vital measurements from Express API (GET /api/vitals/latest)
  const fetchVitals = useCallback(async () => {
    setVitalsLoading(true);
    setVitalsError(null);
    try {
      const data = await vitalsApi.getLatest();
      setVitals(data?.latest || null);
      setVitalsHistory(data?.recentHistory || []);
    } catch (err) {
      setVitalsError(err.message || 'Failed to load vital measurements.');
      setVitals(null);
      setVitalsHistory([]);
    } finally {
      setVitalsLoading(false);
    }
  }, []);

  // Fetch active doctors from Express API (GET /api/doctors)
  const fetchDoctors = useCallback(async (params) => {
    setDoctorsLoading(true);
    setDoctorsError(null);
    try {
      const data = await doctorApi.getAll(params);
      setDoctors(data?.doctors || []);
    } catch (err) {
      setDoctorsError(err.message || 'Failed to load doctors from directory.');
      setDoctors([]);
    } finally {
      setDoctorsLoading(false);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    setNotificationsLoading(true);
    setNotificationsError(null);
    try {
      const res = await notificationApi.getAll();
      setNotifications(res.notifications || []);
    } catch (err) {
      console.warn('Failed to load notifications from database:', err.message);
      setNotificationsError(err.message);
    } finally {
      setNotificationsLoading(false);
    }
  }, [user]);

  const fetchMedications = useCallback(async (params) => {
    if (!user) {
      setMedications([]);
      return;
    }
    setMedicationsLoading(true);
    setMedicationsError(null);
    try {
      const res = await medicationApi.getAll(params);
      setMedications(res.medications || []);
    } catch (err) {
      console.warn('Failed to load medications from database:', err.message);
      setMedicationsError(err.message || 'Failed to load medication records.');
      setMedications([]);
    } finally {
      setMedicationsLoading(false);
    }
  }, [user]);

  // Synchronize live data whenever the authenticated user changes
  useEffect(() => {
    if (user) {
      fetchAppointments();
      fetchRecords();
      fetchVitals();
      fetchDoctors();
      fetchNotifications();
      fetchMedications();
    } else {
      setAppointments([]);
      setRecords([]);
      setVitals(null);
      setVitalsHistory([]);
      setDoctors([]);
      setNotifications([]);
      setMedications([]);
      setAppointmentsLoading(false);
      setRecordsLoading(false);
      setVitalsLoading(false);
      setDoctorsLoading(false);
      setNotificationsLoading(false);
      setMedicationsLoading(false);
    }
  }, [user, fetchAppointments, fetchRecords, fetchVitals, fetchDoctors, fetchNotifications, fetchMedications]);

  // Sync settings and non-clinical preferences to localStorage
  useEffect(() => {
    localStorage.setItem('sh_demo_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem('sh_demo_settings', JSON.stringify(settings));
  }, [settings]);

  // Appointment Mutations
  const addAppointment = async (newAppt) => {
    try {
      const data = await appointmentApi.create(newAppt);
      await fetchAppointments();
      fetchNotifications();
      showToast('Appointment scheduled successfully!', 'success');
      return data.appointment;
    } catch (err) {
      showToast(err.message || 'Failed to schedule appointment.', 'error');
      throw err;
    }
  };

  const updateAppointment = async (id, updatedFields) => {
    try {
      const data = await appointmentApi.update(id, updatedFields);
      await fetchAppointments();
      fetchNotifications();
      showToast('Appointment updated successfully!', 'success');
      return data.appointment;
    } catch (err) {
      showToast(err.message || 'Failed to update appointment.', 'error');
      throw err;
    }
  };

  const cancelAppointment = async (appointmentId) => {
    try {
      await appointmentApi.delete(appointmentId);
      await fetchAppointments();
      fetchNotifications();
      showToast('Appointment cancelled successfully.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to cancel appointment.', 'error');
      throw err;
    }
  };

  // Health Record Mutations
  const addRecord = async (newRecord) => {
    try {
      const data = await recordApi.create(newRecord);
      await fetchRecords();
      fetchNotifications();
      showToast('Health record created successfully!', 'success');
      return data.record;
    } catch (err) {
      showToast(err.message || 'Failed to create health record.', 'error');
      throw err;
    }
  };

  const updateRecord = async (id, updatedFields) => {
    try {
      const data = await recordApi.update(id, updatedFields);
      await fetchRecords();
      showToast('Health record updated successfully!', 'success');
      return data.record;
    } catch (err) {
      showToast(err.message || 'Failed to update health record.', 'error');
      throw err;
    }
  };

  const deleteRecord = async (recordId) => {
    try {
      await recordApi.delete(recordId);
      await fetchRecords();
      showToast('Health record deleted successfully.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to delete health record.', 'error');
      throw err;
    }
  };

  const downloadRecord = async (record) => {
    const recordId = record.id || record._id;
    if (!recordId) {
      showToast('Record ID not found for download.', 'error');
      return;
    }
    try {
      const fallbackName = `${record.title || 'health_record'}.${(record.fileType || 'pdf').toLowerCase()}`;
      await recordApi.download(recordId, fallbackName);
      showToast(`Downloaded: ${record.originalName || record.title || 'document'}`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to download health document.', 'error');
      throw err;
    }
  };

  // Vital Measurements Mutations
  const addVital = async (vitalData) => {
    try {
      const res = await vitalsApi.create(vitalData);
      await fetchVitals();
      showToast('Vital measurement recorded successfully!', 'success');
      return res.vital;
    } catch (err) {
      showToast(err.message || 'Failed to record vital measurement.', 'error');
      throw err;
    }
  };

  const deleteVital = async (vitalId) => {
    try {
      await vitalsApi.delete(vitalId);
      await fetchVitals();
      showToast('Vital measurement deleted.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to delete vital measurement.', 'error');
      throw err;
    }
  };

  // Medication Mutations (Step 10)
  const addMedication = async (medData) => {
    try {
      const res = await medicationApi.create(medData);
      await fetchMedications();
      showToast('Medication record added successfully!', 'success');
      return res.medication;
    } catch (err) {
      showToast(err.message || 'Failed to add medication record.', 'error');
      throw err;
    }
  };

  const updateMedication = async (id, updatedFields) => {
    try {
      const res = await medicationApi.update(id, updatedFields);
      await fetchMedications();
      showToast('Medication record updated successfully!', 'success');
      return res.medication;
    } catch (err) {
      showToast(err.message || 'Failed to update medication record.', 'error');
      throw err;
    }
  };

  const updateMedicationStatus = async (id, status) => {
    try {
      const res = await medicationApi.updateStatus(id, status);
      await fetchMedications();
      showToast(`Medication status updated to ${status}.`, 'success');
      return res.medication;
    } catch (err) {
      showToast(err.message || 'Failed to update medication status.', 'error');
      throw err;
    }
  };

  const deleteMedication = async (id) => {
    try {
      await medicationApi.delete(id);
      await fetchMedications();
      showToast('Medication record deleted successfully.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to delete medication record.', 'error');
      throw err;
    }
  };

  // Profile and display actions
  const updateProfile = async (updatedData) => {
    // Only send permitted profile fields
    const payload = {
      phone: updatedData.phone || '',
      dateOfBirth: updatedData.dateOfBirth || '',
      gender: updatedData.gender || '',
      bloodGroup: updatedData.bloodGroup || '',
      address: updatedData.address || '',
      city: updatedData.city || '',
      state: updatedData.state || '',
      zipCode: updatedData.zipCode || '',
      emergencyContact: {
        name: updatedData.emergencyContact?.name || '',
        relationship: updatedData.emergencyContact?.relationship || '',
        phone: updatedData.emergencyContact?.phone || ''
      },
      primaryPhysician: updatedData.primaryPhysician || '',
      knownAllergies: Array.isArray(updatedData.knownAllergies) ? updatedData.knownAllergies : [],
      chronicConditions: Array.isArray(updatedData.chronicConditions) ? updatedData.chronicConditions : []
    };

    try {
      const response = await authApi.updateProfile(payload);
      const serverUser = response.user;

      const merged = {
        ...profile,
        ...serverUser,
        fullName: serverUser.name || profile.fullName,
        email: serverUser.email || profile.email,
        id: serverUser.id ? `SH-PAT-${serverUser.id.slice(-6).toUpperCase()}` : profile.id,
        rawUserId: serverUser.id || null
      };

      setProfile(merged);
      showToast('Patient profile successfully saved to MongoDB.', 'success');
      return merged;
    } catch (err) {
      const msg = err.message || 'Failed to save profile to database.';
      showToast(msg, 'error');
      throw err;
    }
  };

  const resetProfile = () => {
    const resetData = { ...INITIAL_PATIENT_PROFILE };
    if (user) {
      resetData.fullName = user.name;
      resetData.email = user.email;
      resetData.id = user.id ? `SH-PAT-${user.id.slice(-6).toUpperCase()}` : resetData.id;
    }
    setProfile(resetData);
    localStorage.removeItem('sh_demo_profile');
    showToast('Demo profile restored to defaults.', 'info');
  };

  const updateSettings = (newSettings) => {
    setSettings((prev) => ({
      ...prev,
      ...newSettings
    }));
    showToast('Display preferences updated.', 'success');
  };

  const resetAllDemoData = () => {
    setProfile(INITIAL_PATIENT_PROFILE);
    localStorage.removeItem('sh_demo_profile');
    localStorage.removeItem('sh_demo_settings');
    fetchAppointments();
    fetchRecords();
    fetchNotifications();
    fetchMedications();
    showToast('Preferences restored to defaults.', 'info');
  };

  const markNotificationRead = async (notifId) => {
    if (!notifId) return;
    setNotifications((prev) =>
      prev.map((n) => ((n.id || n._id) === notifId ? { ...n, isRead: true, read: true } : n))
    );
    try {
      await notificationApi.markAsRead(notifId);
    } catch (err) {
      console.warn('Failed to mark notification as read in database:', err.message);
      fetchNotifications();
    }
  };

  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true, read: true })));
    try {
      await notificationApi.markAllAsRead();
      showToast('All notifications marked as read.', 'info');
    } catch (err) {
      console.warn('Failed to mark all notifications as read:', err.message);
      fetchNotifications();
    }
  };

  const deleteNotification = async (notifId) => {
    if (!notifId) return;
    setNotifications((prev) => prev.filter((n) => (n.id || n._id) !== notifId));
    try {
      await notificationApi.delete(notifId);
      showToast('Notification removed.', 'info');
    } catch (err) {
      console.warn('Failed to delete notification:', err.message);
      fetchNotifications();
    }
  };

  const clearAllNotifications = async () => {
    setNotifications([]);
    try {
      await notificationApi.deleteAll();
      showToast('All notifications cleared.', 'info');
    } catch (err) {
      console.warn('Failed to clear notifications:', err.message);
      fetchNotifications();
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead && !n.read).length;

  const handleConfirmLogout = () => {
    setLogoutModalOpen(false);
    logout();
    navigate('/login');
  };

  const value = {
    profile: effectiveProfile,
    // Vitals
    vitals,
    vitalsHistory,
    vitalsLoading,
    vitalsError,
    fetchVitals,
    addVital,
    deleteVital,
    // Appointments
    appointments,
    appointmentsLoading,
    appointmentsError,
    fetchAppointments,
    addAppointment,
    updateAppointment,
    cancelAppointment,
    pastAppointments,
    // Health Records
    records,
    recordsLoading,
    recordsError,
    fetchRecords,
    addRecord,
    updateRecord,
    deleteRecord,
    downloadRecord,
    // Doctors (Step 8)
    doctors,
    doctorsLoading,
    doctorsError,
    // Notifications (Step 9)
    notifications,
    notificationsLoading,
    notificationsError,
    unreadCount,
    fetchNotifications,
    deleteNotification,
    clearAllNotifications,
    // Medications (Step 10)
    medications,
    medicationsLoading,
    medicationsError,
    fetchMedications,
    addMedication,
    updateMedication,
    updateMedicationStatus,
    deleteMedication,
    settings,
    logoutModalOpen,
    toastMessage,
    showToast,
    setLogoutModalOpen,
    updateProfile,
    resetProfile,
    updateSettings,
    resetAllDemoData,
    markNotificationRead,
    markAllNotificationsRead,
    handleConfirmLogout
  };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboard must be used within a DashboardProvider');
  }
  return context;
}
