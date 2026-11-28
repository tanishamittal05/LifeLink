import React from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  MapPin,
  Phone,
  Bed,
  Stethoscope,
  Truck,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ShieldCheck,
  Building2
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { StaleDataBadge, SyntheticDataBadge } from '../common/Badge';

export const HospitalCard = ({
  hospital,
  onSelectForEmergency = null,
  onToggleCompare = null,
  isCompared = false,
  showSelectButton = true,
}) => {
  const {
    id,
    name,
    address,
    image,
    distanceKm = null,
    drivingTimeMin = null,
    suitabilityScore = null,
    finalScore = null,
    ed_status = 'OPEN',
    beds = {},
    doctorsOnDuty = [],
    ambulancesAvailable = {},
    facilities = [],
    staleStatus = 'FRESH',
    dataAgeHours = 0.5,
    reasons = [],
    primaryPhone,
    emergencyPhone,
    is_synthetic_data = true,
    resourceState = 'VERIFIED',
  } = hospital;

  const effectiveScore = Math.round(finalScore ?? suitabilityScore ?? 0);
  const hasValidTravelTime =
    typeof drivingTimeMin === 'number' &&
    typeof distanceKm === 'number' &&
    !isNaN(drivingTimeMin) &&
    !isNaN(distanceKm);

  const isUnknownResource = resourceState === 'UNKNOWN';
  const hasConfirmedIcu = !isUnknownResource && typeof beds?.availableIcu === 'number';
  const hasConfirmedGeneral = !isUnknownResource && typeof beds?.availableGeneral === 'number';
  const hasConfirmedDoctors = !isUnknownResource && Array.isArray(doctorsOnDuty);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft hover:shadow-md transition-all overflow-hidden flex flex-col justify-between">
      <div>
        {/* Top Image & Suitability Overlay */}
        <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
          <img
            src={image || "https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=600&q=80"}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-black/30" />

          {/* Top Floating Badges */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 items-center">
            <StatusBadge status={ed_status} />
            {is_synthetic_data && <SyntheticDataBadge />}
          </div>

          {/* Top Right: Compare Checkbox */}
          {onToggleCompare && (
            <label className="absolute top-3 right-3 bg-white/95 backdrop-blur px-2.5 py-1 rounded-lg text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer shadow-sm hover:bg-white">
              <input
                type="checkbox"
                checked={isCompared}
                onChange={() => onToggleCompare(hospital)}
                className="w-3.5 h-3.5 text-primary-600 rounded border-slate-300 focus:ring-primary-500"
              />
              <span>Compare</span>
            </label>
          )}

          {/* Bottom Overlay: Score & Travel Time */}
          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
            <div className="flex items-center gap-2">
              <div className="px-2.5 py-1 rounded-xl bg-emerald-600/90 backdrop-blur font-black text-sm flex items-center gap-1 shadow-sm">
                <span>{effectiveScore}%</span>
                <span className="text-[10px] font-medium opacity-90">Suitability</span>
              </div>
            </div>
            {hasValidTravelTime ? (
              <div className="flex items-center gap-1 text-xs font-bold bg-slate-900/80 backdrop-blur px-2.5 py-1 rounded-xl">
                <Clock className="w-3.5 h-3.5 text-primary-400" />
                <span>{drivingTimeMin} mins</span>
                <span className="opacity-60 font-normal">({distanceKm} km)</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-[11px] font-bold bg-slate-900/80 backdrop-blur px-2.5 py-1 rounded-xl text-slate-300">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Distance & ETA N/A</span>
              </div>
            )}
          </div>
        </div>

        {/* Card Content Body */}
        <div className="p-4 sm:p-5">
          
          {/* Hospital Title, Address & Contact */}
          <div className="mb-3">
            <h3 className="text-base font-extrabold text-slate-900 leading-snug line-clamp-1">{name}</h3>
            <p className="text-xs text-slate-500 mt-1 flex items-start gap-1 line-clamp-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
              <span>{address}</span>
            </p>
            {primaryPhone && (
              <p className="text-[11px] text-slate-600 font-medium mt-1 flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                <span>{primaryPhone}</span>
                {emergencyPhone && <span className="text-red-600 font-bold ml-1">(ER: {emergencyPhone})</span>}
              </p>
            )}
          </div>

          {/* Critical Resource Metrics Grid (Accurate Availability & Unknown Handling) */}
          <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-center mb-3">
            <div>
              <span className="text-[10px] font-semibold text-slate-500 block uppercase">ICU Beds</span>
              <span className={`text-base font-extrabold ${hasConfirmedIcu && beds.availableIcu > 0 ? 'text-emerald-700' : 'text-slate-700'}`}>
                {hasConfirmedIcu ? beds.availableIcu : '—'}
              </span>
            </div>
            <div className="border-x border-slate-200">
              <span className="text-[10px] font-semibold text-slate-500 block uppercase">ER Beds</span>
              <span className="text-base font-extrabold text-slate-800">
                {hasConfirmedGeneral ? beds.availableGeneral : '—'}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-500 block uppercase">On-Duty Docs</span>
              <span className="text-base font-extrabold text-primary-700">
                {hasConfirmedDoctors ? doctorsOnDuty.length : '—'}
              </span>
            </div>
          </div>

          {/* Key Available Facilities Badges */}
          {facilities && facilities.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1">
              {facilities.slice(0, 3).map((f) => (
                <span
                  key={f.type || f.name}
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200/60"
                >
                  {f.name || f.type}
                </span>
              ))}
              {facilities.length > 3 && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 text-slate-400">
                  +{facilities.length - 3} more
                </span>
              )}
            </div>
          )}

          {/* Telemetry Freshness Status */}
          <div className="mb-3 flex items-center justify-between text-[11px]">
            {isUnknownResource ? (
              <span className="text-amber-700 font-semibold flex items-center gap-1 text-[10px]">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                Unconfirmed Telemetry
              </span>
            ) : staleStatus !== 'FRESH' ? (
              <StaleDataBadge hours={dataAgeHours} />
            ) : (
              <span className="text-slate-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Live Telemetry (~{Math.round(dataAgeHours * 60)}m ago)
              </span>
            )}
            <span className="text-slate-400 font-mono text-[10px]">
              ALS: {ambulancesAvailable?.als ?? 0} | BLS: {ambulancesAvailable?.bls ?? 0}
            </span>
          </div>

          {/* Why Recommended Snippets */}
          {reasons && reasons.length > 0 && (
            <div className="mb-4 space-y-1 bg-primary-50/50 p-2.5 rounded-xl border border-primary-100/60">
              <span className="text-[10px] font-bold uppercase text-primary-800 tracking-wider block">Why Recommended:</span>
              <p className="text-xs text-primary-950 font-medium line-clamp-2">
                • {reasons[0]}
                {reasons[1] && <span className="block">• {reasons[1]}</span>}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Card Action Buttons */}
      <div className="p-4 sm:p-5 pt-0 border-t border-slate-100 mt-auto flex items-center justify-between gap-2">
        <Link
          to={`/hospitals/${id}`}
          className="text-xs font-bold text-slate-700 hover:text-primary-600 hover:bg-slate-100 px-3 py-2 rounded-xl transition-colors"
        >
          View Details
        </Link>

        {showSelectButton && onSelectForEmergency && (
          <button
            onClick={() => onSelectForEmergency(hospital)}
            className="flex-1 py-2 px-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-extrabold text-xs shadow-sm hover:shadow transition-all flex items-center justify-center gap-1"
          >
            <span>Direct Ambulance Here</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
