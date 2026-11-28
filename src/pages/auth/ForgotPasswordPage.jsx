import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Mail, ArrowLeft, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SyntheticDataBadge } from '../../components/common/Badge';

export const ForgotPasswordPage = () => {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await forgotPassword(email);
      setResult(res);
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Failed to submit password reset request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 mb-2">
            <div className="w-10 h-10 rounded-xl bg-primary-600 flex items-center justify-center text-white shadow-md">
              <Activity className="w-6 h-6 stroke-[2.5]" />
            </div>
            <span className="text-2xl font-black text-slate-900 tracking-tight">
              Life<span className="text-primary-600">Link</span>
            </span>
          </Link>
          <h2 className="text-xl font-extrabold text-slate-900">Reset Password</h2>
          <p className="text-xs text-slate-500 mt-1">Enter your email address to receive password reset instructions</p>
          <div className="mt-2">
            <SyntheticDataBadge />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
          {error && (
            <div className="p-3 mb-4 rounded-xl bg-red-50 text-red-700 text-xs font-semibold flex items-center gap-2 border border-red-200">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {submitted ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                {result?.message || 'Password Reset Request Recorded'}
              </h3>
              <p className="text-xs text-slate-600">
                A password reset request has been recorded for <strong>{email}</strong>.
              </p>

              {result?.isPrototypeNotice && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-left space-y-1.5">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900 text-xs">
                    <Info className="w-4 h-4 flex-shrink-0 text-amber-600" />
                    <span>Prototype Environment Notice</span>
                  </div>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    {result.prototypeDetails ||
                      'External email delivery is not configured in this local development environment. For testing and demonstration, please sign in using the pre-seeded credentials or 1-Click Persona switcher on the login page.'}
                  </p>
                </div>
              )}

              <Link
                to="/login"
                className="inline-block mt-4 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold transition-colors"
              >
                Return to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Registered Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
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
                {loading ? 'Submitting Request...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100 text-center">
            <Link to="/login" className="text-xs text-slate-500 hover:text-slate-800 font-semibold flex items-center justify-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

