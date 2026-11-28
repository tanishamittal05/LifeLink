import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Activity,
  User,
  Building2,
  Stethoscope,
  Truck,
  Shield,
  ArrowRight,
  Lock,
  Mail,
  AlertCircle
} from 'lucide-react';
import { SyntheticDataBadge } from '../../components/common/Badge';
import { isDemoMode } from '../../services/authService';

export const LoginPage = () => {
  const { login, switchPersona } = useAuth();
  const navigate = useNavigate();
  const isDemo = isDemoMode();

  const [email, setEmail] = useState(import.meta.env.DEV ? 'citizen.rohan@lifelink.org' : '');
  const [password, setPassword] = useState(import.meta.env.DEV ? 'LifeLink@2026!' : '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const getDashboardPath = (role) => {
    switch (role) {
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

  const handleManualLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login({ email, password });
      navigate(getDashboardPath(user.role));
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPersona = async (roleKey) => {
    if (!isDemo) return;
    setLoading(true);
    setError('');
    try {
      const user = await switchPersona(roleKey);
      navigate(getDashboardPath(user.role));
    } catch (err) {
      setError(err.message || 'Failed to authenticate demo persona');
    } finally {
      setLoading(false);
    }
  };

  const demoPersonas = import.meta.env.DEV ? [
    { key: 'USER', label: 'Citizen User', desc: 'SOS Wizard, Saved Hospitals, Contacts', icon: User, color: 'hover:border-primary-500 bg-primary-50/40' },
    { key: 'HOSPITAL_ADMIN', label: 'Hospital Admin', desc: 'Bed Sliders, Doctor Roster, Diversion Switch', icon: Building2, color: 'hover:border-teal-500 bg-teal-50/40' },
    { key: 'DOCTOR', label: 'Doctor', desc: 'Duty Status Toggle, Inbound Patient Vitals', icon: Stethoscope, color: 'hover:border-purple-500 bg-purple-50/40' },
    { key: 'AMBULANCE_OPERATOR', label: 'Ambulance Crew', desc: 'Live Telemetry Map, FSM Dispatch Progress', icon: Truck, color: 'hover:border-amber-500 bg-amber-50/40' },
    { key: 'SUPER_ADMIN', label: 'Super Admin', desc: 'Verification Queue, Audit Logs, System Health', icon: Shield, color: 'hover:border-rose-500 bg-rose-50/40' },
  ] : [];

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
      <div className="max-w-md w-full mx-auto space-y-6">
        
        {/* Brand Header */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center text-white shadow-md">
              <Activity className="w-6 h-6 stroke-[2.5]" />
            </div>
            <span className="text-2xl font-black text-slate-900 tracking-tight">
              Life<span className="text-primary-600">Link</span>
            </span>
          </Link>
          <h2 className="text-xl font-extrabold text-slate-900">Sign in to your dashboard</h2>
          <p className="text-xs text-slate-500 mt-1">
            {isDemo
              ? 'Choose a demo persona or sign in with your credentials'
              : 'Sign in with your registered LifeLink credentials'}
          </p>
          <div className="mt-2">
            <SyntheticDataBadge />
          </div>
        </div>

        {/* 1-Click Persona Quick Selector - strictly gated to development / demo mode */}
        {isDemo && (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-soft">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-3">
              1-Click Demo Persona Sign-In:
            </span>
            <div className="space-y-2">
              {demoPersonas.map((p) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.key}
                    disabled={loading}
                    onClick={() => handleQuickPersona(p.key)}
                    className={`w-full p-2.5 rounded-xl border border-slate-200 text-left transition-all flex items-center justify-between group disabled:opacity-50 disabled:pointer-events-none ${p.color}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 group-hover:scale-105 transition-transform">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">{p.label}</h4>
                        <p className="text-[10px] text-slate-500">{p.desc}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 transition-colors" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Manual Credentials Form */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
          <form onSubmit={handleManualLogin} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">Password</label>
                <Link to="/forgot-password" className="text-xs text-primary-600 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-extrabold text-xs shadow-md transition-colors disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In with Credentials'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-500">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary-600 font-bold hover:underline">
              Register here
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
};
