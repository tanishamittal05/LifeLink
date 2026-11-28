import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

// Public Pages
import { LandingPage } from '../pages/public/LandingPage';
import { EmergencySosPage } from '../pages/public/EmergencySosPage';
import { HospitalFinderPage } from '../pages/public/HospitalFinderPage';
import { HospitalDetailPage } from '../pages/public/HospitalDetailPage';
import { HospitalComparePage } from '../pages/public/HospitalComparePage';
import { AiAssistantPage } from '../pages/public/AiAssistantPage';
import { HelplinesPage } from '../pages/public/HelplinesPage';
import { PredictiveAnalyticsPage } from '../pages/analytics/PredictiveAnalyticsPage';

// Auth Pages
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';

// Role Dashboards
import { UserDashboard } from '../pages/user/UserDashboard';
import { HospitalAdminDashboard } from '../pages/hospital/HospitalAdminDashboard';
import { DoctorDashboard } from '../pages/doctor/DoctorDashboard';
import { AmbulanceDashboard } from '../pages/ambulance/AmbulanceDashboard';
import { SuperAdminDashboard } from '../pages/admin/SuperAdminDashboard';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* 1. Public & Core Emergency Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/emergency" element={<EmergencySosPage />} />
      <Route path="/hospitals" element={<HospitalFinderPage />} />
      <Route path="/hospitals/:id" element={<HospitalDetailPage />} />
      <Route path="/compare" element={<HospitalComparePage />} />
      <Route path="/ai-assistant" element={<AiAssistantPage />} />
      <Route path="/helplines" element={<HelplinesPage />} />
      <Route path="/analytics" element={<PredictiveAnalyticsPage />} />

      {/* 2. Authentication Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* 3. Citizen User Portal */}
      <Route
        path="/user/dashboard"
        element={
          <ProtectedRoute allowedRoles={['USER', 'HOSPITAL_ADMIN', 'DOCTOR', 'AMBULANCE_OPERATOR', 'SUPER_ADMIN']}>
            <UserDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/profile"
        element={
          <ProtectedRoute allowedRoles={['USER', 'HOSPITAL_ADMIN', 'DOCTOR', 'AMBULANCE_OPERATOR', 'SUPER_ADMIN']}>
            <UserDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/history"
        element={
          <ProtectedRoute allowedRoles={['USER', 'HOSPITAL_ADMIN', 'DOCTOR', 'AMBULANCE_OPERATOR', 'SUPER_ADMIN']}>
            <UserDashboard />
          </ProtectedRoute>
        }
      />

      {/* 4. Hospital Operations Command (Hospital Admin) */}
      <Route
        path="/hospital/dashboard"
        element={
          <ProtectedRoute allowedRoles={['HOSPITAL_ADMIN', 'SUPER_ADMIN']}>
            <HospitalAdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hospital/beds"
        element={
          <ProtectedRoute allowedRoles={['HOSPITAL_ADMIN', 'SUPER_ADMIN']}>
            <HospitalAdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hospital/doctors"
        element={
          <ProtectedRoute allowedRoles={['HOSPITAL_ADMIN', 'SUPER_ADMIN']}>
            <HospitalAdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hospital/inbound"
        element={
          <ProtectedRoute allowedRoles={['HOSPITAL_ADMIN', 'SUPER_ADMIN']}>
            <HospitalAdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hospital/analytics"
        element={
          <ProtectedRoute allowedRoles={['HOSPITAL_ADMIN', 'SUPER_ADMIN']}>
            <HospitalAdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/hospital/facilities"
        element={
          <ProtectedRoute allowedRoles={['HOSPITAL_ADMIN', 'SUPER_ADMIN']}>
            <HospitalAdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* 5. Clinical Duty Portal (Doctor) */}
      <Route
        path="/doctor/dashboard"
        element={
          <ProtectedRoute allowedRoles={['DOCTOR', 'SUPER_ADMIN']}>
            <DoctorDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctor/patients"
        element={
          <ProtectedRoute allowedRoles={['DOCTOR', 'SUPER_ADMIN']}>
            <DoctorDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctor/profile"
        element={
          <ProtectedRoute allowedRoles={['DOCTOR', 'SUPER_ADMIN']}>
            <DoctorDashboard />
          </ProtectedRoute>
        }
      />

      {/* 6. Emergency Fleet Management (Ambulance Crew) */}
      <Route
        path="/ambulance/dashboard"
        element={
          <ProtectedRoute allowedRoles={['AMBULANCE_OPERATOR', 'SUPER_ADMIN']}>
            <AmbulanceDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ambulance/active-mission"
        element={
          <ProtectedRoute allowedRoles={['AMBULANCE_OPERATOR', 'SUPER_ADMIN']}>
            <AmbulanceDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ambulance/vehicle"
        element={
          <ProtectedRoute allowedRoles={['AMBULANCE_OPERATOR', 'SUPER_ADMIN']}>
            <AmbulanceDashboard />
          </ProtectedRoute>
        }
      />

      {/* 7. Platform Governance & Audits (Super Admin) */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/verifications"
        element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/system-health"
        element={
          <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* 8. Fallback Catch-all Route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
