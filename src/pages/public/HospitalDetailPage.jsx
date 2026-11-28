import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Phone,
  Clock,
  Bed,
  Stethoscope,
  Truck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  Share2,
  Activity,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { hospitalService } from '../../services/hospitalService';
import { StatusBadge } from '../../components/common/StatusBadge';
import { StaleDataBadge, SyntheticDataBadge } from '../../components/common/Badge';
import { MapView } from '../../components/maps/MapView';
import { useEmergency } from '../../context/EmergencyContext';

export const HospitalDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userLocation, selectHospitalForEmergency } = useEmergency();

  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHospital = async () => {
      setLoading(true);
      try {
        const hosp = await hospitalService.getById(id);
        setHospital(hosp);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchHospital();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500 font-bold">Loading verified hospital telemetry...</p>
        </div>
      </div>
    );
  }

  if (!hospital) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center max-w-md">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Hospital Record Not Found</h2>
          <p className="text-xs text-slate-500 mt-1">The requested medical facility could not be retrieved.</p>
          <Link to="/hospitals" className="mt-4 inline-block px-4 py-2 bg-primary-600 text-white rounded-xl text-xs font-bold">
            Back to Hospital Finder
          </Link>
        </div>
      </div>
    );
  }

  const {
    name,
    licenseNumber,
    address,
    city,
    state,
    pincode,
    primaryPhone,
    emergencyPhone,
    ed_status,
    trauma_level,
    rating,
    reviewsCount,
    beds,
    departments,
    facilities,
    doctorsOnDuty,
    ambulancesAvailable,
    last_resource_update,
    image,
    coordinates
  } = hospital;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Top Back Navigation Bar */}
        <div className="flex items-center justify-between">
          <Link
            to="/hospitals"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Hospital Finder</span>
          </Link>

          <div className="flex items-center gap-2">
            <SyntheticDataBadge />
            <button
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                alert("Hospital profile link copied to clipboard!");
              }}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
              title="Share Link"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hero Header Card */}
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-soft">
          <div className="relative h-64 md:h-80 w-full bg-slate-900">
            <img src={image} alt={name} className="w-full h-full object-cover opacity-60" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent" />

            <div className="absolute bottom-6 left-6 right-6 flex flex-col md:flex-row md:items-end justify-between gap-4 text-white">
              <div>
                <div className="flex flex-wrap gap-2 items-center mb-2">
                  <StatusBadge status={ed_status} />
                  <span className="px-2.5 py-1 rounded-full bg-slate-800/90 text-teal-300 text-xs font-bold border border-slate-700">
                    Trauma Level {trauma_level}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-800/90 text-amber-300 text-xs font-bold border border-slate-700">
                    ★ {rating} ({reviewsCount} reviews)
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-white">{name}</h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-red-400 flex-shrink-0" />
                  <span>{address}, {city}, {state} - {pincode}</span>
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                <a
                  href={`tel:${emergencyPhone}`}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs shadow-emergency flex items-center gap-2 transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call Emergency: {emergencyPhone}</span>
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    await selectHospitalForEmergency(hospital);
                    navigate('/emergency');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-extrabold text-xs shadow-md transition-colors"
                >
                  Select for Emergency
                </button>
              </div>
            </div>
          </div>

          {/* Quick Sub-Bar: License & Telemetry Age */}
          <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span>Medical Council License: <strong className="text-slate-800">{licenseNumber}</strong></span>
            <span>Landline Phone: <strong className="text-slate-800">{primaryPhone}</strong></span>
            <span className="text-slate-600 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Simulated Telemetry Log: {new Date(last_resource_update).toLocaleTimeString()}
            </span>
          </div>
        </div>

        {/* Grid Layout: Beds, Doctors, Facilities */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (8 Cols): Beds & Facilities */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Live Bed Inventory Card */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Bed className="w-5 h-5 text-primary-600" />
                  <span>Simulated Emergency Bed Capacity</span>
                </h2>
                <span className="text-[10px] uppercase font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                  Demo Prototype Data
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-xs font-semibold text-slate-500 block uppercase">ICU Beds</span>
                  <div className="mt-1 flex items-baseline justify-center gap-1">
                    <span className="text-2xl font-black text-emerald-700">{beds.availableIcu}</span>
                    <span className="text-xs text-slate-400">/ {beds.totalIcu}</span>
                  </div>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-1">Available Now</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-xs font-semibold text-slate-500 block uppercase">General ER Beds</span>
                  <div className="mt-1 flex items-baseline justify-center gap-1">
                    <span className="text-2xl font-black text-slate-900">{beds.availableGeneral}</span>
                    <span className="text-xs text-slate-400">/ {beds.totalGeneral}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-bold block mt-1">Available Now</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-xs font-semibold text-slate-500 block uppercase">Ventilators</span>
                  <div className="mt-1 flex items-baseline justify-center gap-1">
                    <span className="text-2xl font-black text-primary-700">{beds.availableVentilators}</span>
                    <span className="text-xs text-slate-400">/ {beds.totalVentilators}</span>
                  </div>
                  <span className="text-[10px] text-primary-600 font-bold block mt-1">Available Units</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-xs font-semibold text-slate-500 block uppercase">NICU (Neonatal)</span>
                  <div className="mt-1 flex items-baseline justify-center gap-1">
                    <span className="text-xl font-black text-slate-800">{beds.availableNicu}</span>
                    <span className="text-xs text-slate-400">/ {beds.totalNicu}</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-xs font-semibold text-slate-500 block uppercase">PICU (Pediatric)</span>
                  <div className="mt-1 flex items-baseline justify-center gap-1">
                    <span className="text-xl font-black text-slate-800">{beds.availablePicu}</span>
                    <span className="text-xs text-slate-400">/ {beds.totalPicu}</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-xs font-semibold text-slate-500 block uppercase">Ambulances Ready</span>
                  <div className="mt-1 flex items-baseline justify-center gap-1">
                    <span className="text-xl font-black text-red-600">{ambulancesAvailable.als + ambulancesAvailable.bls}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 block mt-1 font-mono">
                    {ambulancesAvailable.als} ALS | {ambulancesAvailable.bls} BLS
                  </span>
                </div>
              </div>
            </div>

            {/* Specialized Critical Facilities Grid */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft">
              <h2 className="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-2">
                <Activity className="w-5 h-5 text-teal-600" />
                <span>Specialized Diagnostic & Resuscitation Equipment</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {facilities.map((fac, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-900">{fac.name}</span>
                      <span className="text-[10px] text-slate-400 block font-mono">Type: {fac.type}</span>
                    </div>
                    {fac.isOperational ? (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Operational
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-red-700 bg-red-100 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5 text-red-600" /> Maintenance
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Active Medical Departments */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft">
              <h2 className="text-base font-extrabold text-slate-900 mb-3">
                Certified Clinical Departments
              </h2>
              <div className="flex flex-wrap gap-2">
                {departments.map((dept, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800"
                  >
                    {dept.name}
                  </span>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column (4 Cols): On-Duty Doctors & Map Pin */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* On-Duty Specialist Clinicians (Demo Data) */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-purple-600" />
                  <span>On-Duty Emergency Doctors</span>
                </h3>
                <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                  Demo Roster
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-3">Specialist shift assignments are simulated for capstone demonstration.</p>

              <div className="space-y-3">
                {doctorsOnDuty.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3">No specialists on emergency rotation currently.</p>
                ) : (
                  doctorsOnDuty.map((doc) => (
                    <div key={doc.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">{doc.name}</h4>
                        <span className="text-[11px] text-slate-500 font-medium block">{doc.specialty}</span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        {doc.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Location Map */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-soft">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                Geographic Location
              </span>
              <MapView
                center={[coordinates.lat, coordinates.lon]}
                zoom={14}
                hospitals={[hospital]}
                className="h-56 w-full"
              />
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
