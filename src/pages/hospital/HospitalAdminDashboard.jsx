import React, { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { hospitalService } from '../../services/hospitalService';
import { doctorService } from '../../services/doctorService';
import { dashboardService } from '../../services/dashboardService';
import { useNotification } from '../../context/NotificationContext';
import { useSocket, useSocketEvent } from '../../context/SocketContext';
import {
  Building2,
  Bed,
  Stethoscope,
  Activity,
  AlertCircle,
  Clock,
  CheckCircle2,
  SlidersHorizontal,
  Plus,
  RefreshCw,
  Phone,
  BarChart2,
  ShieldCheck,
  UserPlus
} from 'lucide-react';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { StaleDataBadge, SyntheticDataBadge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export const HospitalAdminDashboard = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const { joinHospital, leaveHospital } = useSocket();

  const hospitalId = user?.hospitalId || 'hosp-001';

  const [dashboardData, setDashboardData] = useState(null);
  const [hospital, setHospital] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [inboundEmergencies, setInboundEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Bed inventory editor state
  const [bedsForm, setBedsForm] = useState({
    totalGeneral: 65,
    availableGeneral: 18,
    totalIcu: 24,
    availableIcu: 5,
    totalNicu: 12,
    availableNicu: 3,
    totalPicu: 10,
    availablePicu: 2,
    totalVentilators: 18,
    availableVentilators: 6,
  });

  const [isUpdatingBeds, setIsUpdatingBeds] = useState(false);
  const [isAddDoctorOpen, setIsAddDoctorOpen] = useState(false);
  const [newDoctor, setNewDoctor] = useState({
    name: '',
    specialty: 'Cardiology',
    department: 'Cardiology',
    phone: '',
    email: '',
    qualifications: 'MBBS, MD',
    experienceYears: 5,
    dutyStatus: 'ON_DUTY',
  });
  const [isAddingDoctor, setIsAddingDoctor] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dashboardService.getHospitalAdminDashboard(hospitalId);
      setDashboardData(data);
      setHospital(data.hospital);
      if (data.beds) {
        setBedsForm(data.beds);
      }
      setInboundEmergencies(data.activeIncomingEmergencies || []);

      // Fetch full doctor roster for this hospital
      const docs = await doctorService.getByHospital(hospitalId);
      setDoctors(docs);
    } catch (err) {
      console.error('Failed to load hospital dashboard:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load hospital dashboard');
    } finally {
      setLoading(false);
    }
  }, [hospitalId]);

  useEffect(() => {
    loadData();
    joinHospital(hospitalId);

    return () => {
      leaveHospital(hospitalId);
    };
  }, [hospitalId, joinHospital, leaveHospital, loadData]);

  // Socket.IO event listeners for real-time synchronization
  useSocketEvent('beds_updated', (payload) => {
    if (payload?.hospitalId === hospitalId || payload?.id === hospitalId) {
      if (payload.beds) {
        setBedsForm(payload.beds);
      }
      setHospital((prev) => ({
        ...prev,
        last_resource_update: payload.last_resource_update || new Date().toISOString(),
      }));
    }
  });

  useSocketEvent('ed_status_updated', (payload) => {
    if (payload?.hospitalId === hospitalId || payload?.id === hospitalId) {
      setHospital((prev) => ({
        ...prev,
        ed_status: payload.ed_status,
      }));
    }
  });

  useSocketEvent('doctor_duty_updated', (payload) => {
    if (payload?.hospitalId === hospitalId) {
      setDoctors((prev) => prev.map((d) => (d.id === payload.id ? { ...d, ...payload } : d)));
    }
  });

  useSocketEvent('emergency_status_updated', () => {
    dashboardService.getHospitalAdminDashboard(hospitalId).then((data) => {
      if (data) {
        setInboundEmergencies(data.activeIncomingEmergencies || []);
      }
    });
  });

  useSocketEvent('emergency_created', () => {
    dashboardService.getHospitalAdminDashboard(hospitalId).then((data) => {
      if (data) {
        setInboundEmergencies(data.activeIncomingEmergencies || []);
      }
    });
  });

  // Handle bed capacity save
  const handleSaveBeds = async (e) => {
    e.preventDefault();
    setIsUpdatingBeds(true);
    try {
      const updated = await hospitalService.updateBeds(hospital.id, bedsForm);
      setHospital(updated);
      addNotification({
        type: 'success',
        title: 'Resource Telemetry Updated',
        message: 'Live bed counts updated. Stale-data penalty reset to 0.',
      });
    } catch (err) {
      addNotification({ type: 'warning', title: 'Update Failed', message: err.message });
    } finally {
      setIsUpdatingBeds(false);
    }
  };

  // Handle ED Diversion Status change
  const handleToggleEdStatus = async (newStatus) => {
    try {
      const updated = await hospitalService.updateEdStatus(hospital.id, newStatus);
      setHospital(updated);
      addNotification({
        type: 'info',
        title: 'Emergency Department Status Changed',
        message: `Status set to ${newStatus}. Stage 1 ranking updated automatically.`,
      });
    } catch (err) {
      alert(err.message);
    }
  };

  // Handle doctor status change
  const handleDoctorStatusChange = async (docId, newStatus) => {
    try {
      const updated = await doctorService.updateDutyStatus(docId, newStatus);
      setDoctors((prev) => prev.map((d) => (d.id === docId ? updated : d)));
      addNotification({
        type: 'info',
        title: 'Doctor Status Updated',
        message: `${updated.name} is now ${newStatus.replace(/_/g, ' ')}.`,
      });
    } catch (err) {
      alert(err.message);
    }
  };

  // Handle adding new doctor to roster
  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setIsAddingDoctor(true);
    try {
      const created = await doctorService.createDoctor({
        ...newDoctor,
        hospitalId: hospital.id,
      });
      setDoctors((prev) => [...prev, created]);
      setIsAddDoctorOpen(false);
      setNewDoctor({
        name: '',
        specialty: 'Cardiology',
        department: 'Cardiology',
        phone: '',
        email: '',
        qualifications: 'MBBS, MD',
        experienceYears: 5,
        dutyStatus: 'ON_DUTY',
      });
      addNotification({
        type: 'success',
        title: 'Physician Added to Roster',
        message: `${created.name} (${created.specialty}) is now part of the emergency roster.`,
      });
    } catch (err) {
      addNotification({
        type: 'warning',
        title: 'Add Doctor Failed',
        message: err.response?.data?.message || err.message,
      });
    } finally {
      setIsAddingDoctor(false);
    }
  };

  if (loading || !hospital) {
    return (
      <DashboardLayout title="Hospital Command Center">
        <div className="text-center py-16">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500 font-bold">Synchronizing hospital telemetry...</p>
        </div>
      </DashboardLayout>
    );
  }

  const chartData = [
    { time: '06:00', generalBeds: 22, icuBeds: 7 },
    { time: '09:00', generalBeds: 18, icuBeds: 6 },
    { time: '12:00', generalBeds: 15, icuBeds: 5 },
    { time: '15:00', generalBeds: 14, icuBeds: 4 },
    { time: '18:00', generalBeds: 12, icuBeds: 3 },
    { time: '21:00', generalBeds: bedsForm.availableGeneral, icuBeds: bedsForm.availableIcu },
  ];

  const occupancyRate = dashboardData?.occupancyMetrics?.occupancyRatePercent ?? 
    (bedsForm.totalGeneral + bedsForm.totalIcu > 0
      ? Math.round(
          ((bedsForm.totalGeneral + bedsForm.totalIcu - (bedsForm.availableGeneral + bedsForm.availableIcu)) /
            (bedsForm.totalGeneral + bedsForm.totalIcu)) *
            100
        )
      : 0);

  return (
    <DashboardLayout
      title={`${hospital.name} – Operations Command`}
      subtitle={`Hospital ID: ${hospital.id} • Trauma Level: ${hospital.trauma_level || 'Level I'} • Occupancy: ${occupancyRate}%`}
    >
      <div className="space-y-6">
        
        {/* Top Control Bar: ED Status & Telemetry Freshness */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Emergency Dept Status:</span>
                <StatusBadge status={hospital.ed_status} />
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Last telemetry update: {hospital.last_resource_update ? new Date(hospital.last_resource_update).toLocaleTimeString() : 'Live'}
              </p>
            </div>
          </div>

          {/* Quick Toggle Buttons for ED Diversion */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">Quick Toggle:</span>
            <button
              onClick={() => handleToggleEdStatus('OPEN')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                hospital.ed_status === 'OPEN'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Open 24/7
            </button>
            <button
              onClick={() => handleToggleEdStatus('CRITICAL_CAPACITY')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                hospital.ed_status === 'CRITICAL_CAPACITY'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Near Capacity
            </button>
            <button
              onClick={() => handleToggleEdStatus('ON_DIVERSION')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                hospital.ed_status === 'ON_DIVERSION'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              On Diversion
            </button>
          </div>
        </div>

        {/* Top Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Available ICU Beds"
            value={`${bedsForm.availableIcu} / ${bedsForm.totalIcu}`}
            subtext="Critical Care Capacity"
            icon={Bed}
            color="emerald"
          />
          <StatCard
            title="Available ER Beds"
            value={`${bedsForm.availableGeneral} / ${bedsForm.totalGeneral}`}
            subtext="Resuscitation Bays"
            icon={Activity}
            color="blue"
          />
          <StatCard
            title="On-Duty Specialists"
            value={`${doctors.filter((d) => d.dutyStatus === 'ON_DUTY').length} Doctors`}
            subtext={`${doctors.length} in total roster`}
            icon={Stethoscope}
            color="purple"
          />
          <StatCard
            title="Inbound Emergencies"
            value={`${inboundEmergencies.length} Active`}
            subtext="Pre-arrival prep"
            icon={AlertCircle}
            color="red"
          />
        </div>

        {/* Two-Column Grid: Bed Sliders & Real-Time Inbound Queue */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Bed Inventory Telemetry Sliders (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-primary-600" />
                  <span>Real-Time Bed & Resource Availability Sliders</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Adjusting sliders and clicking 'Publish Live Bed Counts' broadcasts via Socket.IO and resets the stale-data timer.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveBeds} className="space-y-5">
              
              {/* ICU Slider */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="text-slate-800">Available ICU Beds:</span>
                  <span className="text-emerald-700 font-extrabold text-sm">
                    {bedsForm.availableIcu} / {bedsForm.totalIcu}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={bedsForm.totalIcu}
                  value={bedsForm.availableIcu}
                  onChange={(e) => setBedsForm({ ...bedsForm, availableIcu: parseInt(e.target.value) || 0 })}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              {/* General ER Beds Slider */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="text-slate-800">Available General ER Beds:</span>
                  <span className="text-primary-700 font-extrabold text-sm">
                    {bedsForm.availableGeneral} / {bedsForm.totalGeneral}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={bedsForm.totalGeneral}
                  value={bedsForm.availableGeneral}
                  onChange={(e) => setBedsForm({ ...bedsForm, availableGeneral: parseInt(e.target.value) || 0 })}
                  className="w-full accent-primary-600 cursor-pointer"
                />
              </div>

              {/* Ventilators Slider */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="text-slate-800">Available Mechanical Ventilators:</span>
                  <span className="text-teal-700 font-extrabold text-sm">
                    {bedsForm.availableVentilators} / {bedsForm.totalVentilators}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={bedsForm.totalVentilators}
                  value={bedsForm.availableVentilators}
                  onChange={(e) => setBedsForm({ ...bedsForm, availableVentilators: parseInt(e.target.value) || 0 })}
                  className="w-full accent-teal-600 cursor-pointer"
                />
              </div>

              {/* NICU & PICU inputs */}
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Available NICU Beds</label>
                  <input
                    type="number"
                    min="0"
                    max={bedsForm.totalNicu}
                    value={bedsForm.availableNicu}
                    onChange={(e) => setBedsForm({ ...bedsForm, availableNicu: parseInt(e.target.value) || 0 })}
                    className="w-full p-2 rounded-xl border border-slate-200 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Available PICU Beds</label>
                  <input
                    type="number"
                    min="0"
                    max={bedsForm.totalPicu}
                    value={bedsForm.availablePicu}
                    onChange={(e) => setBedsForm({ ...bedsForm, availablePicu: parseInt(e.target.value) || 0 })}
                    className="w-full p-2 rounded-xl border border-slate-200 text-xs font-bold"
                  />
                </div>
              </div>

              {/* Save Button */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Live Socket.IO broadcast on save
                </span>
                <button
                  type="submit"
                  disabled={isUpdatingBeds}
                  className="px-6 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-extrabold text-xs shadow-md transition-colors disabled:opacity-50"
                >
                  {isUpdatingBeds ? 'Updating...' : 'Publish Live Bed Counts'}
                </button>
              </div>

            </form>
          </div>

          {/* Inbound Patients & Pre-Arrival Queue (5 Cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <h3 className="font-extrabold text-sm text-slate-900">Inbound Emergency Pre-Alerts</h3>
              </div>
              <span className="text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                Resuscitation Room Prep
              </span>
            </div>

            <div className="space-y-3 max-h-[380px] overflow-y-auto">
              {inboundEmergencies.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs">
                  No active inbound emergency transports currently.
                </div>
              ) : (
                inboundEmergencies.map((emg) => (
                  <div key={emg.id || emg.ticketNumber} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-red-600 font-mono">{emg.ticketNumber}</span>
                      <StatusBadge status={emg.status} />
                    </div>
                    <h4 className="text-xs font-bold text-slate-900">{emg.category}</h4>
                    <p className="text-[11px] text-slate-500">Caller: {emg.callerName} ({emg.callerPhone || 'Protected'})</p>
                    {emg.ambulance && (
                      <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60 font-semibold text-slate-700">
                        <span>Ambulance: {emg.ambulance.vehicleNumber}</span>
                        <span className="text-red-600 font-black">ETA: {emg.ambulance.etaMinutes ?? 8} mins</span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Doctor Roster & Duty Management Table */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-purple-600" />
                <span>Doctor Roster & Real-Time Duty Status</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Specialists on duty directly affect the hospital's Stage 2 ranking match.</p>
            </div>
            <button
              onClick={() => setIsAddDoctorOpen(true)}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Doctor</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            {doctors.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No doctors registered on this roster yet. Click "Add Doctor" above to enroll specialists.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px]">
                  <tr>
                    <th className="p-4">Physician Name</th>
                    <th className="p-4">Medical Specialty</th>
                    <th className="p-4">Medical License / ID</th>
                    <th className="p-4">Duty Status</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {doctors.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/50">
                      <td className="p-4 font-bold text-slate-900 flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs">
                          {doc.name ? doc.name.charAt(0) : 'D'}
                        </div>
                        <span>{doc.name}</span>
                      </td>
                      <td className="p-4 font-semibold text-slate-700">{doc.specialty}</td>
                      <td className="p-4 font-mono text-slate-500">{doc.licenseNumber || doc.id}</td>
                      <td className="p-4">
                        <StatusBadge status={doc.dutyStatus} />
                      </td>
                      <td className="p-4 text-right">
                        <select
                          value={doc.dutyStatus}
                          onChange={(e) => handleDoctorStatusChange(doc.id, e.target.value)}
                          className="text-xs font-bold p-1 rounded-lg border border-slate-200 bg-white"
                        >
                          <option value="ON_DUTY">On Duty</option>
                          <option value="ON_CALL">On Call</option>
                          <option value="IN_SURGERY">In Surgery</option>
                          <option value="OFF_DUTY">Off Duty</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Bed Occupancy Hourly Trend Chart (Recharts) */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-teal-600" />
                <span>Today's Bed & ICU Occupancy Trend</span>
              </h3>
              <p className="text-xs text-slate-500">Hourly telemetry tracking bed turnover and admissions.</p>
            </div>
            <SyntheticDataBadge />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorGeneral" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorIcu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip />
                <Area type="monotone" dataKey="generalBeds" stroke="#0284c7" fillOpacity={1} fill="url(#colorGeneral)" name="General Beds Available" />
                <Area type="monotone" dataKey="icuBeds" stroke="#059669" fillOpacity={1} fill="url(#colorIcu)" name="ICU Beds Available" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Add Doctor to Roster Modal */}
      <Modal isOpen={isAddDoctorOpen} onClose={() => setIsAddDoctorOpen(false)} title="Add Physician to Emergency Roster">
        <form onSubmit={handleAddDoctor} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Doctor Full Name</label>
            <input
              type="text"
              required
              value={newDoctor.name}
              onChange={(e) => setNewDoctor({ ...newDoctor, name: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
              placeholder="e.g. Dr. Ananya Sharma"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Specialty</label>
              <select
                value={newDoctor.specialty}
                onChange={(e) => setNewDoctor({ ...newDoctor, specialty: e.target.value, department: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white"
              >
                {['Cardiology', 'Neurology', 'Orthopedics', 'Trauma & Emergency', 'Pediatrics', 'General Surgery', 'Pulmonology'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Initial Duty Status</label>
              <select
                value={newDoctor.dutyStatus}
                onChange={(e) => setNewDoctor({ ...newDoctor, dutyStatus: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="ON_DUTY">On Duty</option>
                <option value="ON_CALL">On Call</option>
                <option value="OFF_DUTY">Off Duty</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Phone</label>
              <input
                type="tel"
                value={newDoctor.phone}
                onChange={(e) => setNewDoctor({ ...newDoctor, phone: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                placeholder="+91-98765-00000"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Experience (Years)</label>
              <input
                type="number"
                min="1"
                max="50"
                value={newDoctor.experienceYears}
                onChange={(e) => setNewDoctor({ ...newDoctor, experienceYears: parseInt(e.target.value) || 1 })}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Qualifications</label>
            <input
              type="text"
              value={newDoctor.qualifications}
              onChange={(e) => setNewDoctor({ ...newDoctor, qualifications: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
              placeholder="e.g. MBBS, MD (Cardiology)"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsAddDoctorOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isAddingDoctor}
              className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md disabled:opacity-50"
            >
              {isAddingDoctor ? 'Adding...' : 'Add to Roster'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default HospitalAdminDashboard;
