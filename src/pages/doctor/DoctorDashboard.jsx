import React, { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { doctorService } from '../../services/doctorService';
import { dashboardService } from '../../services/dashboardService';
import { useNotification } from '../../context/NotificationContext';
import { useSocket, useSocketEvent } from '../../context/SocketContext';
import {
  Stethoscope,
  Activity,
  AlertCircle,
  Clock,
  CheckCircle2,
  Phone,
  Building2,
  Calendar,
  FileText,
  User,
  RefreshCw
} from 'lucide-react';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SyntheticDataBadge } from '../../components/common/Badge';

export const DoctorDashboard = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const { joinHospital, leaveHospital } = useSocket();

  const [dashboardData, setDashboardData] = useState(null);
  const [doctor, setDoctor] = useState(null);
  const [activeEmergency, setActiveEmergency] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const doctorId = user?.doctorId || 'doc-101';
  const hospitalId = user?.hospitalId || 'hosp-001';

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dashboardService.getDoctorDashboard(doctorId, hospitalId);
      setDashboardData(data);
      setDoctor(data.doctor);
      setActiveEmergency(data.assignedEmergency);
    } catch (err) {
      console.error('Failed to load doctor dashboard:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load clinical dashboard');
    } finally {
      setLoading(false);
    }
  }, [doctorId, hospitalId]);

  useEffect(() => {
    loadDashboard();
    if (hospitalId) {
      joinHospital(hospitalId);
    }
    return () => {
      if (hospitalId) {
        leaveHospital(hospitalId);
      }
    };
  }, [loadDashboard, hospitalId, joinHospital, leaveHospital]);

  // Real-time synchronization
  useSocketEvent('doctor_duty_updated', (payload) => {
    if (payload?.id === doctorId) {
      setDoctor((prev) => ({ ...prev, ...payload }));
    }
  });

  useSocketEvent('emergency_status_updated', () => {
    loadDashboard();
  });

  const handleDutyToggle = async (newStatus) => {
    if (!doctor) return;
    setIsUpdatingStatus(true);
    try {
      const updated = await doctorService.updateDutyStatus(doctor.id, newStatus);
      setDoctor(updated);
      addNotification({
        type: 'success',
        title: 'Duty Status Updated',
        message: `You are now marked as ${newStatus.replace(/_/g, ' ')}.`,
      });
    } catch (err) {
      addNotification({
        type: 'warning',
        title: 'Status Update Failed',
        message: err.response?.data?.message || err.message,
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (loading || !doctor) {
    return (
      <DashboardLayout title="Doctor Clinical Portal">
        <div className="text-center py-16">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500 font-bold">Loading clinical schedule & assigned emergencies...</p>
        </div>
      </DashboardLayout>
    );
  }

  const shifts = dashboardData?.upcomingShifts || doctor?.upcomingShifts || [
    { ward: 'Emergency Resuscitation Bay A', day: 'Today (Active)', time: '08:00 - 20:00' },
    { ward: 'Cath Lab Post-Op Monitoring', day: 'Tomorrow', time: '08:00 - 16:00' },
  ];

  return (
    <DashboardLayout
      title={`Clinical Portal – ${doctor.name}`}
      subtitle={`Specialization: ${doctor.specialty}${doctor.subSpecialty ? ` (${doctor.subSpecialty})` : ''} • License: ${doctor.licenseNumber || 'MCI-REG-VALID'}`}
    >
      <div className="space-y-6">
        
        {/* Clinical Header Card with Duty Status Switch */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {doctor.avatar ? (
              <img
                src={doctor.avatar}
                alt={doctor.name}
                className="w-16 h-16 rounded-2xl object-cover ring-4 ring-purple-100"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-black text-2xl ring-4 ring-purple-50">
                {doctor.name.charAt(0)}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-900">{doctor.name}</h2>
                <StatusBadge status={doctor.dutyStatus} />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {dashboardData?.hospital?.name || doctor.hospitalName || 'AIIMS New Delhi'} • {doctor.experienceYears || 8} Years Clinical Experience
              </p>
            </div>
          </div>

          {/* Quick Duty Status Switcher */}
          <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
            <span className="text-xs font-bold text-slate-600 px-2">My Duty Status:</span>
            {['ON_DUTY', 'ON_CALL', 'IN_SURGERY', 'OFF_DUTY'].map((st) => (
              <button
                key={st}
                disabled={isUpdatingStatus}
                onClick={() => handleDutyToggle(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50 ${
                  doctor.dutyStatus === st
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="Active Duty Shift"
            value={shifts[0]?.ward || 'Emergency / Cath Lab'}
            subtext={shifts[0]?.time || '08:00 - 20:00 (Today)'}
            icon={Clock}
            color="purple"
          />
          <StatCard
            title="Assigned Emergency Case"
            value={activeEmergency ? activeEmergency.ticketNumber : "None"}
            subtext={activeEmergency ? `Category: ${activeEmergency.category}` : "Ready for next patient"}
            icon={AlertCircle}
            color="red"
          />
          <StatCard
            title="Emergency Turnaround"
            value="14 Mins"
            subtext="Average door-to-balloon time"
            icon={Activity}
            color="emerald"
          />
        </div>

        {/* Assigned Inbound Patient Pre-Arrival Card */}
        {activeEmergency ? (
          <div className="bg-white rounded-2xl p-6 border-2 border-red-500 shadow-soft space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-600 animate-ping"></span>
                <h3 className="font-extrabold text-sm text-slate-900">
                  Assigned Inbound Patient Case: {activeEmergency.ticketNumber}
                </h3>
              </div>
              <StatusBadge status={activeEmergency.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3.5 bg-red-50 rounded-xl">
                <span className="text-red-700 font-bold block text-[10px] uppercase">Emergency Condition</span>
                <strong className="text-slate-900 text-sm font-black">{activeEmergency.category}</strong>
                <p className="text-xs text-red-950 mt-1">{activeEmergency.notes || 'Emergency clinical triage alert.'}</p>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl">
                <span className="text-slate-400 font-bold block text-[10px] uppercase">Patient Vitals (Simulated Telemetry)</span>
                <p className="text-slate-800 font-bold mt-1">Pulse: 110 bpm | BP: 160/95</p>
                <p className="text-slate-600">Airway: Patent | Conscious</p>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl">
                <span className="text-slate-400 font-bold block text-[10px] uppercase">Inbound Ambulance</span>
                <p className="text-slate-800 font-bold mt-1">
                  {activeEmergency.ambulance?.vehicleNumber || 'DL-1TY-4420 (ALS)'}
                </p>
                <p className="text-red-600 font-extrabold text-sm">
                  ETA: {activeEmergency.ambulance?.etaMinutes ?? 8} minutes to ER Bay
                </p>
              </div>
            </div>

            {/* Doctor Pre-Arrival Action Buttons (Demo Simulation Controls) */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <a
                href={`tel:${activeEmergency.callerPhone || '+919873344119'}`}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2"
                title="Direct device telephony link (tel:)"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Paramedic Crew (tel:)</span>
              </a>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => addNotification({ type: 'success', title: 'Cath Lab Alerted [SIMULATED]', message: 'Demo simulation: Primary angioplasty team and scrub nurses mobilized.' })}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs shadow-sm"
                  title="Demo control: UI simulated notification only (no backend endpoint)"
                >
                  [DEMO] Confirm Cath Lab Ready
                </button>
                <button
                  onClick={() => addNotification({ type: 'info', title: 'ICU Bay Reserved [SIMULATED]', message: 'Demo simulation: Resuscitation Bay A & Invasive Ventilator reserved.' })}
                  className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-extrabold text-xs shadow-sm"
                  title="Demo control: UI simulated notification only (no backend endpoint)"
                >
                  [DEMO] Reserve ICU Bay A
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-500 text-xs">
            No active emergency patients currently assigned to your duty roster. Ready for next incoming patient.
          </div>
        )}

        {/* Upcoming Clinical Shifts */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-500" />
              <span>Upcoming Clinical Rota & Shifts</span>
            </h3>
            <button
              onClick={loadDashboard}
              className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
              title="Refresh Rota"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {shifts.map((shift, i) => (
              <div key={i} className="p-4 flex items-center justify-between hover:bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-purple-600"></div>
                  <div>
                    <strong className="text-slate-900">{shift.ward}</strong>
                    <span className="text-slate-400 block text-[11px]">{shift.day}</span>
                  </div>
                </div>
                <span className="font-mono font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-lg">
                  {shift.time}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default DoctorDashboard;
