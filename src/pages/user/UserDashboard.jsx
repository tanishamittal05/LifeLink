import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useEmergency } from '../../context/EmergencyContext';
import { dashboardService } from '../../services/dashboardService';
import { useSocketEvent } from '../../context/SocketContext';
import {
  AlertCircle,
  Heart,
  Phone,
  Clock,
  MapPin,
  Building2,
  Users,
  Edit2,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Activity,
  RefreshCw
} from 'lucide-react';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';

export const UserDashboard = () => {
  const { user, updateProfile } = useAuth();
  const { activeEmergency } = useEmergency();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    bloodGroup: 'O+',
    allergies: '',
    chronicConditions: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    consentFamilyAlert: true,
  });

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dashboardService.getUserDashboard();
      setDashboardData(data);
      if (data?.user?.medicalProfile) {
        setProfileForm({
          bloodGroup: data.user.medicalProfile.bloodGroup || 'O+',
          allergies: data.user.medicalProfile.allergies || '',
          chronicConditions: data.user.medicalProfile.chronicConditions || '',
          emergencyContactName: data.user.medicalProfile.emergencyContactName || '',
          emergencyContactPhone: data.user.medicalProfile.emergencyContactPhone || '',
          consentFamilyAlert: data.user.medicalProfile.consentFamilyAlert ?? true,
        });
      }
    } catch (err) {
      console.error('Failed to load citizen dashboard:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user?.id]);

  // Real-time update on emergency status changes
  useSocketEvent('emergency_status_updated', () => {
    loadDashboard();
  });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ medicalProfile: profileForm });
      setIsEditProfileOpen(false);
      await loadDashboard();
    } catch (err) {
      console.error('Failed to update medical profile:', err);
    }
  };

  const currentProfile = dashboardData?.user?.medicalProfile || user?.medicalProfile || profileForm;
  const ongoingEmergency = activeEmergency || dashboardData?.activeEmergencies?.[0] || null;
  const historyList = dashboardData?.emergencyHistory || [];

  return (
    <DashboardLayout
      title="Citizen Health & Emergency Dashboard"
      subtitle={`Welcome back, ${dashboardData?.user?.fullName || user?.fullName || 'Citizen User'}. Your emergency vitals and live requests are monitored below.`}
    >
      <div className="space-y-6">
        
        {/* Top Emergency SOS Quick Action Bar */}
        <div className="bg-gradient-to-r from-red-600 via-red-600 to-emergency-700 text-white rounded-3xl p-6 sm:p-8 shadow-emergency flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center flex-shrink-0 animate-pulse">
              <AlertCircle className="w-8 h-8 text-white stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black">Experiencing a Sudden Medical Crisis?</h2>
              <p className="text-red-100 text-xs sm:text-sm mt-1">
                Initiate two-stage hospital recommendation and dispatch Advanced Life Support (ALS) ambulances instantly.
              </p>
            </div>
          </div>

          <Link
            to="/emergency"
            className="px-8 py-3.5 rounded-2xl bg-white text-red-700 hover:bg-slate-100 font-black text-sm shadow-xl transition-transform hover:scale-105 active:scale-95 text-center flex items-center justify-center gap-2"
          >
            <AlertCircle className="w-5 h-5 stroke-[2.5]" />
            <span>LAUNCH EMERGENCY SOS</span>
          </Link>
        </div>

        {/* Active Emergency Status Card (if emergency active) */}
        {ongoingEmergency && (
          <div className="bg-white rounded-2xl p-6 border-2 border-red-500 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-600 animate-ping"></span>
                <h3 className="font-extrabold text-sm text-slate-900">
                  Live Ongoing Emergency: {ongoingEmergency.ticketNumber}
                </h3>
              </div>
              <StatusBadge status={ongoingEmergency.status} />
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Category</span>
                <strong className="text-red-600 text-sm font-black">{ongoingEmergency.category}</strong>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Assigned Hospital</span>
                <strong className="text-slate-900 text-xs font-bold truncate block">
                  {ongoingEmergency.selectedHospital?.name || ongoingEmergency.hospitalName || 'Searching optimal hospital...'}
                </strong>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Ambulance Telemetry</span>
                <strong className="text-emerald-700 text-xs font-bold truncate block">
                  {ongoingEmergency.ambulance?.vehicleNumber ? `${ongoingEmergency.ambulance.vehicleNumber} (En Route)` : 'Dispatch Ready'}
                </strong>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end">
              <Link
                to="/emergency"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <span>Open Emergency Tracker Map</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* Loading Spinner */}
        {loading && !dashboardData && (
          <div className="text-center py-10">
            <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500 font-semibold">Loading live dashboard telemetry...</p>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Blood Group"
            value={currentProfile?.bloodGroup || 'O+'}
            subtext="Verified on profile"
            icon={Heart}
            color="red"
          />
          <StatCard
            title="Emergency Contact"
            value={currentProfile?.emergencyContactName ? 'Active' : 'Not Configured'}
            subtext={currentProfile?.emergencyContactName || 'Register primary contact'}
            icon={Phone}
            color="teal"
          />
          <StatCard
            title="Saved Hospitals"
            value={`${dashboardData?.savedHospitals?.length || 0} Hospitals`}
            subtext={dashboardData?.savedHospitals?.map(h => h.name).slice(0, 2).join(' & ') || 'Quick access facilities'}
            icon={Building2}
            color="blue"
          />
          <StatCard
            title="Past Emergency Requests"
            value={`${historyList.length} Recorded`}
            subtext={historyList.length > 0 ? 'Safely archived' : 'No past emergencies'}
            icon={Clock}
            color="purple"
          />
        </div>

        {/* Two-Column Grid: Medical Profile & Emergency Contacts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Medical Emergency Profile Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-red-600" />
                <h3 className="font-extrabold text-sm text-slate-900">Personal Emergency Medical Vitals</h3>
              </div>
              <button
                onClick={() => setIsEditProfileOpen(true)}
                className="p-1.5 rounded-lg text-primary-600 hover:bg-primary-50 text-xs font-bold flex items-center gap-1"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Vitals</span>
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
                <span className="font-semibold text-slate-500">Blood Group:</span>
                <span className="font-black text-red-600 text-sm">{currentProfile?.bloodGroup || 'O+'}</span>
              </div>
              <div className="flex items-start justify-between p-2.5 rounded-xl bg-slate-50">
                <span className="font-semibold text-slate-500">Known Drug Allergies:</span>
                <span className="font-bold text-slate-800 text-right">{currentProfile?.allergies || 'None reported'}</span>
              </div>
              <div className="flex items-start justify-between p-2.5 rounded-xl bg-slate-50">
                <span className="font-semibold text-slate-500">Chronic Conditions:</span>
                <span className="font-bold text-slate-800 text-right">{currentProfile?.chronicConditions || 'None reported'}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50">
                <span className="font-semibold text-slate-500">Family SOS Consent:</span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {currentProfile?.consentFamilyAlert !== false ? 'Enabled (Auto-Alert SMS)' : 'Disabled'}
                </span>
              </div>
            </div>
          </div>

          {/* Emergency Contacts Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-teal-600" />
                <h3 className="font-extrabold text-sm text-slate-900">Registered Emergency Contacts</h3>
              </div>
              <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                1-Tap Alert Active
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{currentProfile?.emergencyContactName || 'Primary Contact (Not set)'}</h4>
                  <span className="text-[11px] text-slate-500 block">Designated SOS Emergency Contact</span>
                </div>
                {currentProfile?.emergencyContactPhone ? (
                  <a
                    href={`tel:${currentProfile.emergencyContactPhone}`}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call</span>
                  </a>
                ) : (
                  <button
                    onClick={() => setIsEditProfileOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 font-bold text-xs hover:bg-slate-200"
                  >
                    Set Number
                  </button>
                )}
              </div>

              <div className="p-3 bg-primary-50/60 rounded-xl border border-primary-100 text-[11px] text-primary-900 leading-relaxed">
                When you initiate an SOS, LifeLink automatically prepares a localized tracking link ready to share with this contact over SMS or WhatsApp.
              </div>
            </div>
          </div>

        </div>

        {/* Past Emergency Requests History Table */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              <span>Past Emergency Request History</span>
            </h3>
            <button
              onClick={loadDashboard}
              className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
              title="Refresh history"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            {historyList.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No past emergency incidents recorded. All historical requests will be logged here.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px]">
                  <tr>
                    <th className="p-4">Ticket Number</th>
                    <th className="p-4">Emergency Category</th>
                    <th className="p-4">Admitted Hospital</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {historyList.map((h, i) => (
                    <tr key={h.id || h.ticketNumber || i} className="hover:bg-slate-50/50">
                      <td className="p-4 font-mono font-bold text-slate-900">{h.ticketNumber}</td>
                      <td className="p-4 font-semibold text-slate-800">{h.category}</td>
                      <td className="p-4 text-slate-600">{h.selectedHospital?.name || h.hospitalName || 'N/A'}</td>
                      <td className="p-4 text-slate-500">
                        {h.createdAt ? new Date(h.createdAt).toLocaleDateString() : 'Recent'}
                      </td>
                      <td className="p-4">
                        <StatusBadge status={h.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

      </div>

      {/* Edit Profile Modal */}
      <Modal isOpen={isEditProfileOpen} onClose={() => setIsEditProfileOpen(false)} title="Update Emergency Medical Vitals">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Blood Group</label>
            <select
              value={profileForm.bloodGroup}
              onChange={(e) => setProfileForm({ ...profileForm, bloodGroup: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white"
            >
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Known Drug Allergies</label>
            <input
              type="text"
              value={profileForm.allergies}
              onChange={(e) => setProfileForm({ ...profileForm, allergies: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
              placeholder="e.g. Penicillin, Sulfa drugs"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Pre-existing Chronic Conditions</label>
            <input
              type="text"
              value={profileForm.chronicConditions}
              onChange={(e) => setProfileForm({ ...profileForm, chronicConditions: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
              placeholder="e.g. Hypertension, Diabetes"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Emergency Contact Person & Relation</label>
            <input
              type="text"
              value={profileForm.emergencyContactName}
              onChange={(e) => setProfileForm({ ...profileForm, emergencyContactName: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
              placeholder="e.g. Spouse / Sibling / Parent"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Emergency Contact Phone</label>
            <input
              type="tel"
              value={profileForm.emergencyContactPhone}
              onChange={(e) => setProfileForm({ ...profileForm, emergencyContactPhone: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
              placeholder="+91-98765-43210"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsEditProfileOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs shadow-md"
            >
              Save Vitals
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
