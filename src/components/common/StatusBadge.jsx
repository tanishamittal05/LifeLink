import React from 'react';

export const StatusBadge = ({ status }) => {
  if (!status) return null;

  const normalized = status.toUpperCase();

  const statusConfigs = {
    // Hospital ED Statuses
    OPEN: { label: 'ED Open 24/7', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', dot: 'bg-emerald-500' },
    CRITICAL_CAPACITY: { label: 'High Load / Near Full', color: 'bg-amber-100 text-amber-800 border-amber-300', dot: 'bg-amber-500' },
    ON_DIVERSION: { label: 'On Emergency Diversion', color: 'bg-red-100 text-red-800 border-red-300', dot: 'bg-red-500 animate-pulse' },
    VERIFIED: { label: 'Registered Profile (Demo)', color: 'bg-blue-100 text-blue-800 border-blue-300', dot: 'bg-blue-500' },
    PENDING: { label: 'Pending Verification (Demo)', color: 'bg-slate-100 text-slate-800 border-slate-300', dot: 'bg-slate-400' },

    // Doctor Duty Statuses
    ON_DUTY: { label: 'On Duty', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', dot: 'bg-emerald-500' },
    ON_CALL: { label: 'On Call (15m ETA)', color: 'bg-sky-100 text-sky-800 border-sky-300', dot: 'bg-sky-500' },
    IN_SURGERY: { label: 'In Surgery', color: 'bg-amber-100 text-amber-800 border-amber-300', dot: 'bg-amber-500' },
    OFF_DUTY: { label: 'Off Duty', color: 'bg-slate-100 text-slate-600 border-slate-300', dot: 'bg-slate-400' },

    // Ambulance Statuses
    AVAILABLE: { label: 'Available (Ready)', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', dot: 'bg-emerald-500' },
    ASSIGNED: { label: 'Mission Dispatched', color: 'bg-sky-100 text-sky-800 border-sky-300', dot: 'bg-sky-500' },
    ACCEPTED: { label: 'Mission Accepted', color: 'bg-indigo-100 text-indigo-800 border-indigo-300', dot: 'bg-indigo-500' },
    ON_THE_WAY: { label: 'En Route to Patient', color: 'bg-amber-100 text-amber-800 border-amber-300', dot: 'bg-amber-500 animate-pulse' },
    ARRIVED: { label: 'At Patient Scene', color: 'bg-teal-100 text-teal-800 border-teal-300', dot: 'bg-teal-500' },
    PATIENT_PICKED_UP: { label: 'Patient In Transit to Hospital', color: 'bg-rose-100 text-rose-800 border-rose-300', dot: 'bg-rose-500 animate-pulse' },
    HOSPITAL_REACHED: { label: 'Arrived at Emergency Bay', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', dot: 'bg-emerald-500' },
    COMPLETED: { label: 'Mission Completed', color: 'bg-slate-100 text-slate-700 border-slate-300', dot: 'bg-slate-500' },
    MAINTENANCE: { label: 'Maintenance', color: 'bg-slate-100 text-slate-600 border-slate-300', dot: 'bg-slate-400' },
  };

  const config = statusConfigs[normalized] || {
    label: normalized.replace(/_/g, ' '),
    color: 'bg-slate-100 text-slate-700 border-slate-300',
    dot: 'bg-slate-400',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${config.color}`}>
      <span className={`w-2 h-2 rounded-full ${config.dot}`}></span>
      {config.label}
    </span>
  );
};
