import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  Compass,
  MapPin,
  Clock,
  Bed,
  Stethoscope,
  ChevronDown,
  GitCompare,
  SlidersHorizontal,
  X,
  AlertTriangle,
  Loader2,
  Building2,
  RefreshCw,
  Phone
} from 'lucide-react';
import { hospitalService } from '../../services/hospitalService';
import { HospitalCard } from '../../components/hospital/HospitalCard';
import { MapView } from '../../components/maps/MapView';
import { LocationPickerModal } from '../../components/maps/LocationPickerModal';
import { useEmergency } from '../../context/EmergencyContext';
import { EMERGENCY_CATEGORIES } from '../../data/mockEmergencies';
import { SyntheticDataBadge } from '../../components/common/Badge';

export const HospitalFinderPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    userLocation,
    locationPermission,
    requestCurrentLocation,
    selectHospitalForEmergency,
    activeEmergency,
  } = useEmergency();

  const [hospitals, setHospitals] = useState([]);
  const [rankingMeta, setRankingMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [icuOnly, setIcuOnly] = useState(false);
  const [openEdOnly, setOpenEdOnly] = useState(true);
  const [sortBy, setSortBy] = useState('suitability'); // suitability, distance, beds
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'cardiac'
  );
  const [comparedHospitals, setComparedHospitals] = useState([]);
  const [selectedHospitalMap, setSelectedHospitalMap] = useState(null);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  const loadHospitals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await hospitalService.getRanked(userLocation, selectedCategory);
      setHospitals(data || []);
      setRankingMeta({
        rankingMode:
          data.rankingMode ||
          (userLocation?.hasCoordinates ? 'SPATIAL_MCDA' : 'NON_SPATIAL_FALLBACK'),
        totalEvaluated: data.totalEvaluated || (data || []).length,
        eligibleCount: data.eligibleCount || (data || []).length,
        excludedCount: data.excludedHospitals?.length || 0,
        categoryEvaluated: data.categoryEvaluated,
      });
    } catch (err) {
      console.error('[LifeLink HospitalFinder] Error loading hospitals:', err);
      setError(err.message || 'Failed to retrieve hospital ranking data from backend.');
    } finally {
      setLoading(false);
    }
  }, [userLocation, selectedCategory]);

  useEffect(() => {
    loadHospitals();
  }, [loadHospitals]);

  const handleToggleCompare = (hospital) => {
    setComparedHospitals((prev) => {
      const exists = prev.some((h) => h.id === hospital.id);
      if (exists) {
        return prev.filter((h) => h.id !== hospital.id);
      } else {
        if (prev.length >= 3) {
          alert('You can compare a maximum of 3 hospitals side-by-side.');
          return prev;
        }
        return [...prev, hospital];
      }
    });
  };

  const filteredHospitals = useMemo(() => {
    return hospitals
      .filter((hosp) => {
        // Search query filter (matches hospital name, street address, or city)
        const q = searchQuery.toLowerCase().trim();
        const matchesQuery =
          !q ||
          hosp.name?.toLowerCase().includes(q) ||
          hosp.address?.toLowerCase().includes(q) ||
          hosp.city?.toLowerCase().includes(q);

        // Department filter
        const matchesDept =
          selectedDept === 'ALL' ||
          hosp.departments?.some(
            (d) => d.name?.toLowerCase().includes(selectedDept.toLowerCase()) && d.isActive
          );

        // Confirmed ICU availability filter (never presents unknown resources as confirmed)
        const matchesIcu =
          !icuOnly ||
          (hosp.resourceState !== 'UNKNOWN' &&
            typeof hosp.beds?.availableIcu === 'number' &&
            hosp.beds.availableIcu > 0);

        // Open ED filter
        const matchesEd = !openEdOnly || hosp.ed_status === 'OPEN';

        return matchesQuery && matchesDept && matchesIcu && matchesEd;
      })
      .sort((a, b) => {
        if (sortBy === 'distance') {
          const distA = typeof a.distanceKm === 'number' ? a.distanceKm : 99999;
          const distB = typeof b.distanceKm === 'number' ? b.distanceKm : 99999;
          return distA - distB;
        }
        if (sortBy === 'beds') {
          const bedsA = typeof a.beds?.availableGeneral === 'number' ? a.beds.availableGeneral : 0;
          const bedsB = typeof b.beds?.availableGeneral === 'number' ? b.beds.availableGeneral : 0;
          return bedsB - bedsA;
        }
        return (b.suitabilityScore || 0) - (a.suitabilityScore || 0);
      });
  }, [hospitals, searchQuery, selectedDept, icuOnly, openEdOnly, sortBy]);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Active Emergency Incident Banner (if ongoing session exists) */}
        {activeEmergency && (
          <div className="bg-gradient-to-r from-red-900 to-slate-900 text-white rounded-2xl p-4 shadow-md border border-red-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-red-400 animate-ping flex-shrink-0" />
              <div>
                <p className="text-xs font-black tracking-wide">
                  ACTIVE EMERGENCY INCIDENT: {activeEmergency.ticketNumber} ({activeEmergency.status?.replace(/_/g, ' ')})
                </p>
                <p className="text-[11px] text-red-200">
                  Selecting a hospital below directly sets the destination facility for this mission.
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate('/emergency')}
              className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs shadow-sm flex-shrink-0"
            >
              View Active SOS
            </button>
          </div>
        )}

        {/* Location & Ranking Mode Telemetry Awareness Bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-soft flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                userLocation?.hasCoordinates
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                  : 'bg-amber-50 text-amber-600 border border-amber-200'
              }`}
            >
              <Compass className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-slate-800">
                  {userLocation?.hasCoordinates
                    ? 'Spatial MCDA Ranking Active'
                    : 'Non-Spatial MCDA Ranking Active'}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    userLocation?.hasCoordinates
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {userLocation?.acquisitionMode?.replace(/_/g, ' ') || 'UNKNOWN'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {userLocation?.hasCoordinates
                  ? `Caller GPS confirmed (${userLocation.lat.toFixed(4)}, ${userLocation.lon.toFixed(4)}) • Road distance & driving times active`
                  : userLocation?.address
                  ? `Landmark: "${userLocation.address}" • Distance & ETA N/A (Weights: 30% Dept/Facility, 25% Capability, 20% Beds, 15% Docs, 10% Amb)`
                  : 'Caller GPS unavailable • Distance & ETA N/A (Weights: 30% Dept/Facility, 25% Capability, 20% Beds, 15% Docs, 10% Amb)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="flex-1 sm:flex-none px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold text-slate-700 text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-primary-600" />
              <span>Choose on Map</span>
            </button>
            <button
              type="button"
              onClick={requestCurrentLocation}
              className="flex-1 sm:flex-none px-3 py-1.5 rounded-xl bg-primary-50 hover:bg-primary-100 text-primary-700 font-bold text-xs border border-primary-200 transition-colors flex items-center justify-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5 text-primary-600" />
              <span>Detect GPS</span>
            </button>
          </div>
        </div>

        {/* Header & Filter Controls */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Smart Hospital Finder</h1>
                <SyntheticDataBadge />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Two-stage suitability ranking based on verified emergency bed capacity, on-duty specialists, and driving times.
              </p>
            </div>

            {/* Emergency Category Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600">Emergency Target:</span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-xs font-bold text-primary-900 bg-primary-50 border border-primary-200 rounded-xl px-3 py-2 focus:outline-none"
              >
                {EMERGENCY_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search Bar & Filters */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search hospital name, area, or city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
            </div>

            {/* Department Filter */}
            <div>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none font-medium"
              >
                <option value="ALL">All Clinical Departments</option>
                <option value="Emergency Medicine">Emergency Medicine</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Neurology">Neurology</option>
                <option value="Orthopedics & Trauma">Orthopedics & Trauma</option>
                <option value="Pulmonology">Pulmonology</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="General Surgery">General Surgery</option>
                <option value="Obstetrics & Gynecology">Obstetrics & Gynecology</option>
              </select>
            </div>

            {/* Sort Dropdown */}
            <div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none font-medium"
              >
                <option value="suitability">Sort: Suitability Score (Highest)</option>
                <option value="distance">Sort: Distance (Nearest First)</option>
                <option value="beds">Sort: Available Beds (Most First)</option>
              </select>
            </div>

            {/* Checkbox Toggles */}
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-700 px-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={icuOnly}
                  onChange={(e) => setIcuOnly(e.target.checked)}
                  className="w-4 h-4 text-primary-600 rounded"
                />
                <span>ICU Bed Open</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={openEdOnly}
                  onChange={(e) => setOpenEdOnly(e.target.checked)}
                  className="w-4 h-4 text-primary-600 rounded"
                />
                <span>ER Open Only</span>
              </label>
            </div>

          </div>
        </div>

        {/* Main Content Layout: Map & List Side by Side */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Interactive Leaflet Map (5 cols on Desktop) */}
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="sticky top-24 bg-white rounded-2xl p-4 border border-slate-200/90 shadow-soft">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Interactive Cartographic View
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {filteredHospitals.length} markers plotted
                </span>
              </div>
              <MapView
                center={
                  userLocation?.hasCoordinates && typeof userLocation.lat === 'number'
                    ? [userLocation.lat, userLocation.lon]
                    : [28.6139, 77.2090]
                }
                zoom={12}
                userLocation={userLocation?.hasCoordinates ? userLocation : null}
                hospitals={filteredHospitals}
                selectedHospitalId={selectedHospitalMap?.id}
                onHospitalSelect={(hosp) => setSelectedHospitalMap(hosp)}
                className="h-[320px] sm:h-[420px] lg:h-[520px] w-full"
              />
            </div>
          </div>

          {/* Right Column: Hospital Cards Grid (7 cols on Desktop) */}
          <div className="lg:col-span-7 order-1 lg:order-2 space-y-4">
            
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
              <span>Showing {filteredHospitals.length} hospitals matching criteria</span>
              <span className="truncate max-w-[250px]">
                {userLocation?.hasCoordinates
                  ? `Location: ${userLocation.address || 'GPS Coordinates Confirmed'}`
                  : userLocation?.address
                  ? `Landmark: ${userLocation.address}`
                  : 'Location: Coordinates Unavailable'}
              </span>
            </div>

            {/* Loading State */}
            {loading ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 shadow-soft">
                <Loader2 className="w-9 h-9 text-primary-600 animate-spin mx-auto mb-3" />
                <p className="text-xs text-slate-700 font-extrabold">Evaluating Two-Stage Hospital Rankings...</p>
                <p className="text-[11px] text-slate-400 mt-1">Filtering Stage 1 eligibility & calculating MCDA suitability scores</p>
              </div>
            ) : error ? (
              /* Error State */
              <div className="text-center py-14 bg-white rounded-2xl border border-red-200 p-6 shadow-soft">
                <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-2" />
                <h3 className="text-sm font-extrabold text-slate-900">Hospital Discovery Error</h3>
                <p className="text-xs text-red-600 mt-1 max-w-md mx-auto">{error}</p>
                <button
                  type="button"
                  onClick={loadHospitals}
                  className="mt-4 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Connection</span>
                </button>
              </div>
            ) : filteredHospitals.length === 0 ? (
              /* Empty State */
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 p-8 shadow-soft">
                <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-800">No Hospitals Match Your Filter Criteria</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Try broadening your search query, unchecking ICU filters, or switching clinical categories.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDept('ALL');
                    setIcuOnly(false);
                    setOpenEdOnly(false);
                    setSearchQuery('');
                  }}
                  className="mt-4 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              /* Hospital Cards Grid */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredHospitals.map((hosp) => (
                  <HospitalCard
                    key={hosp.id}
                    hospital={hosp}
                    onSelectForEmergency={async (h) => {
                      await selectHospitalForEmergency(h);
                      navigate('/emergency');
                    }}
                    onToggleCompare={handleToggleCompare}
                    isCompared={comparedHospitals.some((c) => c.id === hosp.id)}
                  />
                ))}
              </div>
            )}

          </div>

        </div>

        {/* Floating Bottom Comparison Drawer (if hospitals selected) */}
        {comparedHospitals.length > 0 && (
          <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white p-3 sm:p-4 rounded-2xl shadow-2xl border border-slate-700 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4 max-w-[calc(100vw-2rem)] w-max animate-bounce-short">
            <div className="flex items-center gap-2">
              <GitCompare className="w-4 h-4 sm:w-5 sm:h-5 text-teal-400 flex-shrink-0" />
              <span className="text-xs font-bold truncate">
                {comparedHospitals.length} Hospital(s) Selected
              </span>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => {
                  const ids = comparedHospitals.map((h) => h.id).join(',');
                  navigate(`/compare?ids=${ids}`);
                }}
                className="px-3 sm:px-4 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-600 text-slate-950 font-black text-xs shadow-md transition-colors whitespace-nowrap"
              >
                Compare &rarr;
              </button>
              <button
                type="button"
                onClick={() => setComparedHospitals([])}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
                aria-label="Clear selection"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Geolocation Map Pin Modal */}
      <LocationPickerModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
      />
    </div>
  );
};
