import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  GitCompare,
  ArrowLeft,
  Check,
  X,
  Clock,
  MapPin,
  Bed,
  Stethoscope,
  Activity,
  AlertTriangle,
  Building2
} from 'lucide-react';
import { hospitalService } from '../../services/hospitalService';
import { useEmergency } from '../../context/EmergencyContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { StaleDataBadge, SyntheticDataBadge } from '../../components/common/Badge';

export const HospitalComparePage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { userLocation, selectHospitalForEmergency } = useEmergency();

  const [comparedHospitals, setComparedHospitals] = useState([]);
  const [allHospitals, setAllHospitals] = useState([]);
  const [loading, setLoading] = useState(true);

  const idsParam = searchParams.get('ids') || 'hosp-001,hosp-004,hosp-002';

  useEffect(() => {
    const fetchComparison = async () => {
      setLoading(true);
      try {
        const ids = idsParam.split(',').filter(Boolean);
        const ranked = await hospitalService.getRanked(userLocation, 'cardiac');
        setAllHospitals(ranked);

        const selected = ranked.filter((h) => ids.includes(h.id));
        setComparedHospitals(selected.length > 0 ? selected : ranked.slice(0, 3));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchComparison();
  }, [idsParam, userLocation]);

  const handleAddHospital = (hospId) => {
    if (comparedHospitals.some((h) => h.id === hospId)) return;
    if (comparedHospitals.length >= 3) {
      alert("You can compare up to 3 hospitals at a time.");
      return;
    }
    const hosp = allHospitals.find((h) => h.id === hospId);
    if (hosp) {
      setComparedHospitals([...comparedHospitals, hosp]);
    }
  };

  const handleRemoveHospital = (hospId) => {
    setComparedHospitals(comparedHospitals.filter((h) => h.id !== hospId));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500 font-bold">Building Multi-Criteria Comparison Matrix...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Top Header */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link to="/hospitals" className="text-slate-400 hover:text-slate-700">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <GitCompare className="w-6 h-6 text-primary-600" />
                <span>Side-by-Side Hospital Comparison</span>
              </h1>
              <SyntheticDataBadge />
            </div>
            <p className="text-xs text-slate-500">
              Evaluated across registered emergency capabilities, on-duty specialist staffing, simulated ICU bed availability, and driving travel times.
            </p>
          </div>

          {/* Add Candidate Dropdown */}
          {comparedHospitals.length < 3 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600">Add to Compare:</span>
              <select
                onChange={(e) => handleAddHospital(e.target.value)}
                className="text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
                defaultValue=""
              >
                <option value="" disabled>Select hospital...</option>
                {allHospitals
                  .filter((h) => !comparedHospitals.some((c) => c.id === h.id))
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>

        {/* Comparison Matrix Table / Cards */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="p-4 w-48 text-slate-400 font-bold uppercase tracking-wider text-[11px]">
                    Attribute / Facility
                  </th>
                  {comparedHospitals.map((hosp) => (
                    <th key={hosp.id} className="p-4 min-w-[260px] max-w-[320px] align-top border-l border-slate-200">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <StatusBadge status={hosp.ed_status} />
                          <h3 className="font-extrabold text-sm text-slate-900 mt-2 leading-snug line-clamp-2">
                            {hosp.name}
                          </h3>
                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{hosp.address}</p>
                        </div>
                        {comparedHospitals.length > 1 && (
                          <button
                            onClick={() => handleRemoveHospital(hosp.id)}
                            className="text-slate-400 hover:text-red-600 p-1"
                            title="Remove from comparison"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Suitability Badge */}
                      <div className="mt-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-900">Suitability Match:</span>
                        <span className="text-base font-black text-emerald-700">{hosp.suitabilityScore}%</span>
                      </div>

                      {/* CTA Select */}
                      <button
                        type="button"
                        onClick={async () => {
                          await selectHospitalForEmergency(hosp);
                          navigate('/emergency');
                        }}
                        className="w-full mt-3 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs shadow-sm transition-colors text-center"
                      >
                        Direct Ambulance Here &rarr;
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {/* Travel Time & Distance */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">
                    Driving Time & Distance
                  </td>
                  {comparedHospitals.map((hosp) => (
                    <td key={hosp.id} className="p-4 border-l border-slate-200">
                      {typeof hosp.drivingTimeMin === 'number' && typeof hosp.distanceKm === 'number' ? (
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <Clock className="w-4 h-4 text-primary-600" />
                          <span>{hosp.drivingTimeMin} minutes</span>
                          <span className="text-slate-400 font-normal">({hosp.distanceKm} km)</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                          <Clock className="w-4 h-4 text-slate-400" />
                          <span>Distance & ETA N/A</span>
                        </div>
                      )}
                    </td>
                  ))}
                </tr>

                {/* ICU Bed Availability */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">
                    Available ICU Beds
                  </td>
                  {comparedHospitals.map((hosp) => (
                    <td key={hosp.id} className="p-4 border-l border-slate-200">
                      <span className={`text-sm font-extrabold ${hosp.beds.availableIcu > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                        {hosp.beds.availableIcu} Available
                      </span>
                      <span className="text-slate-400 text-[11px] block">out of {hosp.beds.totalIcu} Total</span>
                    </td>
                  ))}
                </tr>

                {/* Emergency Room Beds */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">
                    General ER Resuscitation Beds
                  </td>
                  {comparedHospitals.map((hosp) => (
                    <td key={hosp.id} className="p-4 border-l border-slate-200">
                      <span className="text-sm font-bold text-slate-900">
                        {hosp.beds.availableGeneral} Available
                      </span>
                      <span className="text-slate-400 text-[11px] block">out of {hosp.beds.totalGeneral} Total</span>
                    </td>
                  ))}
                </tr>

                {/* Ventilators */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">
                    Mechanical Ventilators
                  </td>
                  {comparedHospitals.map((hosp) => (
                    <td key={hosp.id} className="p-4 border-l border-slate-200">
                      <span className="font-bold text-slate-800">
                        {hosp.beds.availableVentilators} units ready
                      </span>
                    </td>
                  ))}
                </tr>

                {/* On-Duty Specialists */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">
                    On-Duty Doctors (Specialists)
                  </td>
                  {comparedHospitals.map((hosp) => (
                    <td key={hosp.id} className="p-4 border-l border-slate-200">
                      <span className="font-bold text-primary-700">
                        {hosp.doctorsOnDuty.length} Specialists on Rotation
                      </span>
                      <div className="mt-1 space-y-0.5">
                        {hosp.doctorsOnDuty.slice(0, 2).map((d, i) => (
                          <span key={i} className="text-[11px] text-slate-500 block truncate">
                            • {d.name} ({d.specialty})
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Cath Lab Facility */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">
                    Cardiac Cath Lab (Angioplasty)
                  </td>
                  {comparedHospitals.map((hosp) => {
                    const hasCath = hosp.facilities.some((f) => f.type === 'CATH_LAB' && f.isOperational);
                    return (
                      <td key={hosp.id} className="p-4 border-l border-slate-200">
                        {hasCath ? (
                          <span className="text-emerald-700 font-bold flex items-center gap-1">
                            <Check className="w-4 h-4 text-emerald-600" /> Operational 24/7
                          </span>
                        ) : (
                          <span className="text-slate-400 flex items-center gap-1">
                            <X className="w-4 h-4 text-slate-300" /> Not Available
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* CT / MRI Diagnostics */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">
                    Emergency CT / MRI
                  </td>
                  {comparedHospitals.map((hosp) => {
                    const hasCt = hosp.facilities.some((f) => f.type === 'CT_SCAN' && f.isOperational);
                    return (
                      <td key={hosp.id} className="p-4 border-l border-slate-200">
                        {hasCt ? (
                          <span className="text-emerald-700 font-bold flex items-center gap-1">
                            <Check className="w-4 h-4 text-emerald-600" /> Emergency CT Operational
                          </span>
                        ) : (
                          <span className="text-slate-400 flex items-center gap-1">
                            <X className="w-4 h-4 text-slate-300" /> Not Available
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* In-House Blood Bank */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">
                    24/7 Blood Bank
                  </td>
                  {comparedHospitals.map((hosp) => {
                    const hasBlood = hosp.facilities.some((f) => f.type === 'BLOOD_BANK' && f.isOperational);
                    return (
                      <td key={hosp.id} className="p-4 border-l border-slate-200">
                        {hasBlood ? (
                          <span className="text-emerald-700 font-bold flex items-center gap-1">
                            <Check className="w-4 h-4 text-emerald-600" /> In-House Operational
                          </span>
                        ) : (
                          <span className="text-slate-400 flex items-center gap-1">
                            <X className="w-4 h-4 text-slate-300" /> External Tie-up Only
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>

                {/* Telemetry Freshness */}
                <tr className="hover:bg-slate-50/50">
                  <td className="p-4 font-bold text-slate-700 bg-slate-50/40">
                    Data Freshness & Telemetry
                  </td>
                  {comparedHospitals.map((hosp) => (
                    <td key={hosp.id} className="p-4 border-l border-slate-200">
                      {hosp.staleStatus !== 'FRESH' ? (
                        <StaleDataBadge hours={hosp.dataAgeHours} />
                      ) : (
                        <span className="text-emerald-700 font-bold text-xs flex items-center gap-1">
                          <Check className="w-4 h-4 text-emerald-600" /> Confirmed Live ({Math.round(hosp.dataAgeHours * 60)}m ago)
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};
