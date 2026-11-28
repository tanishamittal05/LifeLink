import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Activity, User, Mail, Lock, Phone, Shield, ArrowRight, AlertCircle } from 'lucide-react';
import { SyntheticDataBadge } from '../../components/common/Badge';

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'USER',
  });
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const res = await register(formData);
      if (res.requiresVerification) {
        setNotice('Registration successful! Since you selected an institutional role, access requires Super Admin verification. Switched to Citizen User for now.');
        setTimeout(() => navigate('/hospital/dashboard'), 2500);
      } else {
        navigate('/user/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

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
          <h2 className="text-xl font-extrabold text-slate-900">Create an Account</h2>
          <p className="text-xs text-slate-500 mt-1">Register for LifeLink Emergency & Healthcare Telemetry</p>
          <div className="mt-2">
            <SyntheticDataBadge />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
          {error && (
            <div className="p-3 mb-4 rounded-xl bg-red-50 text-red-700 text-xs font-semibold flex items-center gap-2 border border-red-200">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="p-3 mb-4 rounded-xl bg-teal-50 text-teal-800 text-xs font-semibold flex items-center gap-2 border border-teal-200">
              <Shield className="w-4 h-4 text-teal-600 flex-shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Full Name</label>
              <input
                type="text"
                placeholder="Rohan Verma"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Email Address</label>
              <input
                type="email"
                placeholder="rohan@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Phone Number</label>
              <input
                type="tel"
                placeholder="+91-98765-43210"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Role Type</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none"
              >
                <option value="USER">Citizen User / Patient / Bystander</option>
                <option value="HOSPITAL_ADMIN">Hospital Administrator</option>
                <option value="DOCTOR">Doctor / Clinician</option>
                <option value="AMBULANCE_OPERATOR">Ambulance Operator / Driver</option>
              </select>
              {formData.role !== 'USER' && (
                <p className="text-[11px] text-amber-700 mt-1">
                  ⚠️ Institutional roles will be created in PENDING status requiring Super Admin approval.
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-extrabold text-xs shadow-md transition-colors disabled:opacity-50"
            >
              {loading ? 'Registering...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="text-primary-600 font-bold hover:underline">
              Log in here
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
};
