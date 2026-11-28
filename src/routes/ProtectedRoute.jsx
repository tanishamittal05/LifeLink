import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, ArrowLeft, LogIn } from 'lucide-react';

export const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs text-slate-500 font-bold">Verifying role claims...</p>
        </div>
      </div>
    );
  }

  // If user is not authenticated at all, redirect to login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If role is required and user role is not permitted
  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    const getDashboardPath = (userRole) => {
      switch (userRole) {
        case 'HOSPITAL_ADMIN':
          return '/hospital/dashboard';
        case 'DOCTOR':
          return '/doctor/dashboard';
        case 'AMBULANCE_OPERATOR':
          return '/ambulance/dashboard';
        case 'SUPER_ADMIN':
          return '/admin/dashboard';
        case 'USER':
        default:
          return '/user/dashboard';
      }
    };

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 max-w-md text-center shadow-soft">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-black text-slate-900">Access Restricted by Role</h2>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            This module requires <strong>{allowedRoles.join(' or ')}</strong> permissions. You are currently authenticated as <strong>{role}</strong> ({user.fullName || user.email}).
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to={getDashboardPath(role)}
              className="w-full sm:w-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Return to My Dashboard
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5" /> Switch Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
};

