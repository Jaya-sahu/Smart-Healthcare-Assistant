import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Outlet, useLocation, Navigate } from 'react-router-dom';

// Layout Components
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Public Pages
import Home from './pages/Home';
import About from './pages/About';
import Features from './pages/Features';
import Contact from './pages/Contact';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import NotFound from './pages/NotFound';

// Blood Donor Module Pages
import BloodDonorLanding from './blood-donor/BloodDonorLanding';
import DonorDashboardLayout from './blood-donor/layout/DonorDashboardLayout';
import DonorOverview from './blood-donor/pages/DonorOverview';
import DonorProfile from './blood-donor/pages/DonorProfile';
import BookAppointment from './blood-donor/pages/BookAppointment';
import MyAppointments from './blood-donor/pages/MyAppointments';
import RecommendedCenters from './blood-donor/pages/RecommendedCenters';
import DonationHistory from './blood-donor/pages/DonationHistory';
import PreDonationScreening from './blood-donor/pages/PreDonationScreening';

// Blood Donor Doctor Portal Pages
import DoctorLogin from './blood-donor/doctor/DoctorLogin';
import DoctorDashboardLayout from './blood-donor/doctor/layout/DoctorDashboardLayout';
import DoctorOverview from './blood-donor/doctor/pages/DoctorOverview';
import AppointmentRequests from './blood-donor/doctor/pages/AppointmentRequests';
import AllAppointments from './blood-donor/doctor/pages/AllAppointments';
import DonorDetails from './blood-donor/doctor/pages/DonorDetails';
import RecommendCenter from './blood-donor/doctor/pages/RecommendCenter';
import DonationRecords from './blood-donor/doctor/pages/DonationRecords';
import DoctorProfile from './blood-donor/doctor/pages/DoctorProfile';
import ClinicalScreeningQueue from './blood-donor/doctor/pages/ClinicalScreeningQueue';

// Admin Portal Layout & Pages
import AdminLogin from './blood-donor/admin/AdminLogin';
import AdminDashboardLayout from './blood-donor/admin/layout/AdminDashboardLayout';
import AdminOverview from './blood-donor/admin/pages/AdminOverview';
import ManageDoctors from './blood-donor/admin/pages/ManageDoctors';
import ManageDonationCenters from './blood-donor/admin/pages/ManageDonationCenters';
import ManageDonors from './blood-donor/admin/pages/ManageDonors';
import ManageAppointments from './blood-donor/admin/pages/ManageAppointments';
import AdminDonationRecords from './blood-donor/admin/pages/DonationRecords';
import AdminProfile from './blood-donor/admin/pages/AdminProfile';

// Authentication
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Patient Dashboard Layout & Pages
import DashboardLayout from './dashboard/DashboardLayout';
import DashboardOverview from './dashboard/DashboardOverview';
import AIAssistantPage from './dashboard/AIAssistantPage';
import SymptomCheckerPage from './dashboard/SymptomCheckerPage';
import HealthRecordsPage from './dashboard/HealthRecordsPage';
import AppointmentsPage from './dashboard/AppointmentsPage';
import ProfilePage from './dashboard/ProfilePage';
import SettingsPage from './dashboard/SettingsPage';

/**
 * ScrollToTop helper component: resets window scroll position on route change
 */
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

/**
 * PublicLayout: Wraps existing approved public pages with public Navbar and Footer
 */
function PublicLayout() {
  return (
    <div className="app-shell" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollToTop />
        <Routes>
          {/* Approved Public Website Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/features" element={<Features />} />
            <Route path="/blood-donor" element={<BloodDonorLanding />} />
            

            {/* Protected Contact Route (Requires Authentication) */}
            <Route element={<ProtectedRoute />}>
              <Route path="/contact" element={<Contact />} />
            </Route>

            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Protected Patient Dashboard Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardOverview />} />
              <Route path="assistant" element={<AIAssistantPage />} />
              <Route path="symptom-checker" element={<SymptomCheckerPage />} />
              <Route path="records" element={<HealthRecordsPage />} />
              <Route path="appointments" element={<AppointmentsPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<DashboardOverview />} />
            </Route>
          </Route>

          {/* Blood Donor Dashboard Routes (Requires Patient Authentication) */}
          <Route element={<ProtectedRoute />}>
            <Route path="/blood-donor/dashboard" element={<DonorDashboardLayout />}>
              <Route index element={<DonorOverview />} />
              <Route path="profile" element={<DonorProfile />} />
              <Route path="book" element={<BookAppointment />} />
              <Route path="appointments" element={<MyAppointments />} />
              <Route path="screening" element={<PreDonationScreening />} />
              <Route path="centers" element={<RecommendedCenters />} />
              <Route path="history" element={<DonationHistory />} />
              <Route path="*" element={<DonorOverview />} />
            </Route>
          </Route>

          {/* Blood Donor Landing Page Action Aliases */}
          <Route path="/blood-donor/donor/register" element={<Navigate to="/blood-donor/dashboard/profile" replace />} />
          <Route path="/blood-donor/donor/login" element={<Navigate to="/blood-donor/dashboard" replace />} />
          <Route path="/blood-donor/donor/dashboard" element={<Navigate to="/blood-donor/dashboard" replace />} />

          {/* Doctor Portal Routes */}
          <Route path="/blood-donor/doctor/login" element={<DoctorLogin />} />
          <Route path="/blood-donor/doctor/dashboard" element={<DoctorDashboardLayout />}>
            <Route index element={<DoctorOverview />} />
            <Route path="requests" element={<AppointmentRequests />} />
            <Route path="appointments" element={<AllAppointments />} />
            <Route path="screening" element={<ClinicalScreeningQueue />} />
            <Route path="donors" element={<DonorDetails />} />
            <Route path="recommend" element={<RecommendCenter />} />
            <Route path="records" element={<DonationRecords />} />
            <Route path="profile" element={<DoctorProfile />} />
            <Route path="*" element={<DoctorOverview />} />
          </Route>

          {/* Admin Portal Routes */}
          <Route path="/blood-donor/admin" element={<Navigate to="/blood-donor/admin/login" replace />} />
          <Route path="/blood-donor/admin/login" element={<AdminLogin />} />
          <Route path="/blood-donor/admin/dashboard" element={<AdminDashboardLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="doctors" element={<ManageDoctors />} />
            <Route path="centers" element={<ManageDonationCenters />} />
            <Route path="donors" element={<ManageDonors />} />
            <Route path="appointments" element={<ManageAppointments />} />
            <Route path="records" element={<AdminDonationRecords />} />
            <Route path="donation-records" element={<Navigate to="/blood-donor/admin/dashboard/records" replace />} />
            <Route path="profile" element={<AdminProfile />} />
            <Route path="*" element={<AdminOverview />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

