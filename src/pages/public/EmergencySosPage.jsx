import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  MapPin,
  Navigation,
  Phone,
  Shield,
  Clock,
  Heart,
  Truck,
  Building2,
  CheckCircle2,
  Share2,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  User,
  AlertTriangle,
  Loader2,
  Check,
  Radio
} from 'lucide-react';
import { EMERGENCY_CATEGORIES } from '../../data/mockEmergencies';
import { useEmergency } from '../../context/EmergencyContext';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Modal } from '../../components/common/Modal';
import { LocationPickerModal } from '../../components/maps/LocationPickerModal';
import { MapView } from '../../components/maps/MapView';
import { StatusBadge } from '../../components/common/StatusBadge';
import { hospitalService } from '../../services/hospitalService';
import { SyntheticDataBadge } from '../../components/common/Badge';

const FSM_STAGES = [
  { key: 'INITIATED', label: '1. Initiated' },
  { key: 'HOSPITAL_SELECTED', label: '2. Hosp Selected' },
  { key: 'AMBULANCE_REQUESTED', label: '3. Amb Assigned' },
  { key: 'ON_THE_WAY', label: '4. En Route' },
  { key: 'AT_SCENE', label: '5. At Scene' },
  { key: 'PATIENT_PICKED_UP', label: '6. Boarded' },
  { key: 'HOSPITAL_REACHED', label: '7. Admitted' },
];

const STAGE_ORDER = {
  INITIATED: 1,
  HOSPITAL_SELECTED: 2,
  AMBULANCE_REQUESTED: 3,
  DISPATCHED: 3,
  ON_THE_WAY: 4,
  AT_SCENE: 5,
  PATIENT_PICKED_UP: 6,
  HOSPITAL_REACHED: 7,
  COMPLETED: 8,
  CANCELLED: -1,
};

const isStageCompleted = (currentStatus, stageKey) => {
  const currentOrder = STAGE_ORDER[currentStatus] || 1;
  const stageOrder = STAGE_ORDER[stageKey] || 1;
  return currentOrder > stageOrder;
};

export const EmergencySosPage = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const preselectedCat = searchParams.get('category');
  const isExplicitTracking = searchParams.get('mode') === 'tracking';

  const { user, isAuthenticated } = useAuth();
  const socketCtx = useSocket();
  const isSocketConnected = socketCtx?.isConnected ?? false;

  const {
    userLocation,
    locationPermission,
    requestCurrentLocation,
    setManualAddressText,
    activeEmergency,
    assignedAmbulance,
    selectedHospital,
    loading: emergencyActionLoading,
    startEmergency,
    selectHospitalForEmergency,
    requestAmbulanceForEmergency,
    cancelActiveEmergency,
    clearActiveEmergency,
  } = useEmergency();

  // Wizard Steps: 1: Category & Location, 2: Patient Vitals, 3: Hospital Match & Dispatch Tracking
  const [step, setStep] = useState(isExplicitTracking && activeEmergency ? 3 : 1);
  const [selectedCategoryId, setSelectedCategoryId] = useState(preselectedCat || 'cardiac');
  const [patientDetails, setPatientDetails] = useState({
    name: user?.fullName || '',
    age: '',
    gender: 'Male',
    consciousness: 'Conscious', // Conscious, Semi-Conscious, Unconscious
    breathing: 'Normal', // Normal, Shallow, Difficulty, Not Breathing
    description: '',
  });
  const [callerPhone, setCallerPhone] = useState(user?.phone || '+91-98765-43210');
  const [notifyFamily, setNotifyFamily] = useState(true);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [rankedCandidates, setRankedCandidates] = useState([]);
  const [loadingHospitals, setLoadingHospitals] = useState(false);

  // Operational Action Loaders & State
  const [isSubmittingSos, setIsSubmittingSos] = useState(false);
  const [isSelectingHospital, setIsSelectingHospital] = useState(false);
  const [isDispatchingAmbulance, setIsDispatchingAmbulance] = useState(false);
  const [formError, setFormError] = useState(null);

  // Cancellation Modal State
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('Patient condition stabilized');
  const [isCancelling, setIsCancelling] = useState(false);

  // Auto-populate user contact if authenticated user logs in
  useEffect(() => {
    if (isAuthenticated && user) {
      if (!patientDetails.name && user.fullName) {
        setPatientDetails((prev) => ({ ...prev, name: user.fullName }));
      }
      if ((callerPhone === '+91-98765-43210' || !callerPhone) && user.phone) {
        setCallerPhone(user.phone);
      }
    }
  }, [isAuthenticated, user]);

  // If navigated with reset state (e.g. from navbar SOS button), force step to 1
  useEffect(() => {
    if (location.state?.reset) {
      setStep(1);
    }
  }, [location.state]);

  // Keep step in sync if activeEmergency is restored or updated
  useEffect(() => {
    if (activeEmergency && isExplicitTracking) {
      setStep(3);
    }
  }, [activeEmergency, isExplicitTracking]);

  // Load ranked hospitals when in step 3 or category changes
  useEffect(() => {
    const fetchHospitals = async () => {
      setLoadingHospitals(true);
      try {
        const cat = activeEmergency ? activeEmergency.category : selectedCategoryId;
        const res = await hospitalService.getRanked(userLocation, cat);
        setRankedCandidates(res || []);
      } catch (err) {
        console.error('[LifeLink Emergency] Hospital ranking query error:', err);
      } finally {
        setLoadingHospitals(false);
      }
    };
    fetchHospitals();
  }, [selectedCategoryId, userLocation, activeEmergency]);

  const handleStartSos = async () => {
    setFormError(null);
    if (!callerPhone || callerPhone.trim().length < 5) {
      setFormError('Please provide a valid contact phone number so emergency teams can reach you.');
      return;
    }

    if (!userLocation.address && !userLocation.hasCoordinates) {
      setFormError('Please provide a street address or landmark so emergency responders know where to dispatch help.');
      return;
    }

    setIsSubmittingSos(true);
    try {
      const categoryObj = EMERGENCY_CATEGORIES.find((c) => c.id === selectedCategoryId) || EMERGENCY_CATEGORIES[0];
      await startEmergency({
        categoryId: selectedCategoryId,
        category: categoryObj.name,
        patientDetails,
        callerPhone: callerPhone.trim(),
        callerName: patientDetails.name || (user ? user.fullName : 'Emergency Bystander'),
        notifyFamily,
      });
      setStep(3);
    } catch (err) {
      setFormError(err.message || 'Failed to initiate emergency SOS request.');
    } finally {
      setIsSubmittingSos(false);
    }
  };

  const handleSelectHospital = async (hosp) => {
    setIsSelectingHospital(true);
    try {
      await selectHospitalForEmergency(hosp);
    } catch (err) {
      console.error('[LifeLink Emergency] Hospital selection failed:', err);
    } finally {
      setIsSelectingHospital(false);
    }
  };

  const handleDispatchAmbulance = async (ambulanceType = 'ALS') => {
    setIsDispatchingAmbulance(true);
    try {
      await requestAmbulanceForEmergency(ambulanceType);
    } catch (err) {
      console.error('[LifeLink Emergency] Ambulance dispatch request failed:', err);
    } finally {
      setIsDispatchingAmbulance(false);
    }
  };

  const handleConfirmCancel = async () => {
    setIsCancelling(true);
    try {
      await cancelActiveEmergency(cancelReason);
      setIsCancelModalOpen(false);
    } catch (err) {
      console.error('[LifeLink Emergency] Cancellation failed:', err);
    } finally {
      setIsCancelling(false);
    }
  };

  const selectedCategoryObj = EMERGENCY_CATEGORIES.find((c) => c.id === selectedCategoryId) || EMERGENCY_CATEGORIES[0];

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        
        {/* Top Emergency Header */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-soft mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-red-600 flex items-center justify-center text-white shadow-emergency animate-pulse">
              <AlertCircle className="w-7 h-7 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Emergency Healthcare Response
                </h1>
                <SyntheticDataBadge />
              </div>
              <p className="text-xs text-slate-500">
                Zero mandatory registration • Real-time hospital readiness & smart ambulance dispatch
              </p>
            </div>
          </div>

          {/* Direct dial fallback button */}
          <a
            href="tel:112"
            className="w-full md:w-auto px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Phone className="w-4 h-4 text-red-400" />
            <span>Call 112 (Direct Dispatch)</span>
          </a>
        </div>

        {/* Active Emergency Banner (if ongoing session exists) */}
        {activeEmergency && step === 1 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
              <div>
                <p className="text-xs font-bold text-amber-900">
                  Active Emergency Ticket: {activeEmergency.ticketNumber} ({activeEmergency.status.replace(/_/g, ' ')})
                </p>
                <p className="text-[11px] text-amber-700">
                  Category: <strong>{activeEmergency.category}</strong>. You can monitor live ambulance tracking or start a new SOS request.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => setStep(3)}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm"
              >
                View Live Tracking
              </button>
              <button
                onClick={() => clearActiveEmergency()}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs"
              >
                Reset Session
              </button>
            </div>
          </div>
        )}

        {/* -------------------------------------------------------- */}
        {/* STEP 1: CATEGORY SELECTION & LOCATION ACQUISITION         */}
        {/* -------------------------------------------------------- */}
        {step === 1 && (
          <div className="space-y-6">
            
            {/* Location Awareness Card */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Navigation className="w-5 h-5 text-primary-600 animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Incident Location Telemetry
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    userLocation.hasCoordinates
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {userLocation.acquisitionMode.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsLocationModalOpen(true)}
                    className="text-xs font-bold text-primary-600 hover:text-primary-700 bg-primary-50 px-3 py-1.5 rounded-lg border border-primary-200 transition-colors flex items-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Pick on Map / Landmark</span>
                  </button>
                  <button
                    onClick={requestCurrentLocation}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                    title="Retry Device GPS"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Location Status Display */}
              <div className="mt-3 flex items-start gap-2 text-xs font-semibold text-slate-800">
                <MapPin className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <span>
                  {userLocation.address || 'No location specified yet'}
                  {typeof userLocation.lat === 'number' && typeof userLocation.lon === 'number'
                    ? ` (${userLocation.lat.toFixed(4)}, ${userLocation.lon.toFixed(4)})`
                    : ' (Coordinates unavailable)'}
                </span>
              </div>

              {/* GPS Denied / Missing Coordinates Guidance Banner */}
              {(!userLocation.hasCoordinates || locationPermission === 'denied') && (
                <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1 flex-1">
                    <p className="font-bold">
                      {locationPermission === 'denied'
                        ? 'Device Geolocation Permission Denied'
                        : 'Incident Coordinates Not Confirmed'}
                    </p>
                    <p className="text-amber-800 text-[11px] leading-relaxed">
                      GPS coordinates could not be detected. Responders need location information to navigate. Please enter your street address or landmark below, or select a confirmed location on the map.
                    </p>
                    <div className="pt-2">
                      <input
                        type="text"
                        placeholder="Enter street address, sector, or landmark (e.g. Near Metro Station Gate 2, Ring Road)"
                        value={userLocation.address || ''}
                        onChange={(e) => setManualAddressText(e.target.value)}
                        className="w-full p-2 bg-white rounded-lg border border-amber-300 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Emergency Category Picker */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-soft">
              <h2 className="text-base font-extrabold text-slate-900 mb-1">
                Select Medical Emergency Category
              </h2>
              <p className="text-xs text-slate-500 mb-5">
                Categorizing ensures Stage 1 filters for certified departments (Cath Lab, Trauma OT, Neuro-ICU)
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {EMERGENCY_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`p-4 rounded-xl text-left border transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'bg-red-50/80 border-red-500 ring-2 ring-red-500/20 shadow-md'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            cat.urgency === 'CRITICAL' ? 'bg-red-600 text-white' : 'bg-amber-600 text-white'
                          }`}>
                            {cat.urgency}
                          </span>
                          <span className="text-xs font-bold text-slate-400">Match: {cat.requiredDepartment}</span>
                        </div>
                        <h3 className="font-extrabold text-sm text-slate-900">{cat.name}</h3>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{cat.description}</p>
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-100/80 flex items-center justify-between text-xs font-semibold">
                        <span className="text-slate-400">Required: {cat.requiredFacilities.join(', ')}</span>
                        <span className={`text-xs ${isSelected ? 'text-red-700 font-bold' : 'text-slate-400'}`}>
                          {isSelected ? 'Selected ✓' : 'Select'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Step 1 Actions */}
              <div className="mt-8 pt-5 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
                <Link to="/" className="text-xs font-bold text-slate-500 hover:text-slate-700 py-1">
                  Cancel
                </Link>
                <button
                  onClick={() => setStep(2)}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <span>Continue to Patient Details</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* -------------------------------------------------------- */}
        {/* STEP 2: PATIENT VITALS & EMERGENCY DESCRIPTION            */}
        {/* -------------------------------------------------------- */}
        {step === 2 && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-soft space-y-6">
            <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-900">Patient Status & Incident Description</h2>
                <p className="text-xs text-slate-500">Provide optional clinical details so incoming resuscitation bays can prepare.</p>
              </div>
              <button
                onClick={() => setStep(1)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Patient Name (or "Unknown Bystander")</label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={patientDetails.name}
                  onChange={(e) => setPatientDetails({ ...patientDetails, name: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Approximate Age</label>
                <input
                  type="number"
                  placeholder="e.g. 45"
                  value={patientDetails.age}
                  onChange={(e) => setPatientDetails({ ...patientDetails, age: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Consciousness Level</label>
                <select
                  value={patientDetails.consciousness}
                  onChange={(e) => setPatientDetails({ ...patientDetails, consciousness: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                >
                  <option value="Conscious">Alert & Conscious</option>
                  <option value="Semi-Conscious">Confused / Drowsy / Semi-Conscious</option>
                  <option value="Unconscious">Unconscious / Unresponsive</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Breathing State</label>
                <select
                  value={patientDetails.breathing}
                  onChange={(e) => setPatientDetails({ ...patientDetails, breathing: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                >
                  <option value="Normal">Normal Breathing</option>
                  <option value="Difficulty">Severe Shortness of Breath / Wheezing</option>
                  <option value="Not Breathing">Not Breathing (Cardiac Arrest / CPR needed)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 block mb-1">Incident / Symptom Notes</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Sudden severe chest tightness radiating to left arm. Sweating profusely."
                  value={patientDetails.description}
                  onChange={(e) => setPatientDetails({ ...patientDetails, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Caller / Contact Phone Number</label>
                <input
                  type="tel"
                  value={callerPhone}
                  onChange={(e) => setCallerPhone(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="familyAlert"
                  checked={notifyFamily}
                  onChange={(e) => setNotifyFamily(e.target.checked)}
                  className="w-4 h-4 text-primary-600 rounded"
                />
                <label htmlFor="familyAlert" className="text-xs font-semibold text-slate-700">
                  Generate emergency alert tracking link for family contacts
                </label>
              </div>
            </div>

            {/* Form Validation Error Banner */}
            {formError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-900">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="font-semibold">{formError}</p>
              </div>
            )}

            {/* Launch Emergency Trigger Button */}
            <div className="pt-6 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={isSubmittingSos}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 py-1 transition-colors"
              >
                Back to Category
              </button>
              <button
                type="button"
                onClick={handleStartSos}
                disabled={isSubmittingSos}
                className={`w-full sm:w-auto px-6 sm:px-8 py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-emergency-600 hover:from-red-700 hover:to-emergency-700 text-white font-black text-xs sm:text-sm shadow-emergency transition-all flex items-center justify-center gap-2 text-center ${
                  isSubmittingSos ? 'opacity-80 cursor-not-allowed' : 'animate-pulse-fast'
                }`}
              >
                {isSubmittingSos ? (
                  <>
                    <Loader2 className="w-5 h-5 flex-shrink-0 animate-spin" />
                    <span>TRANSMITTING SOS DISPATCH...</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span>CONFIRM & GENERATE SOS TICKET</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* -------------------------------------------------------- */}
        {/* STEP 3: LIVE EMERGENCY TRACKING & DISPATCH DASHBOARD      */}
        {/* -------------------------------------------------------- */}
        {step === 3 && activeEmergency && (
          <div className="space-y-6">
            
            {/* Active Ticket Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-red-950 rounded-2xl p-6 text-white shadow-xl border border-slate-700">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 bg-teal-950 px-2 py-0.5 rounded border border-teal-800">
                      Active Emergency Session
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      isAuthenticated
                        ? 'bg-blue-950 text-blue-300 border border-blue-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}>
                      {isAuthenticated ? 'Authenticated Account' : 'Guest Emergency Access (Signed Access Token)'}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${isSocketConnected ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
                      {isSocketConnected ? 'Live Stream Connected' : 'Connecting Stream...'}
                    </span>
                  </div>

                  <h2 className="text-2xl font-black text-white mt-1.5 tracking-tight">
                    Ticket: {activeEmergency.ticketNumber}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Category: <strong className="text-red-400">{activeEmergency.categoryName || activeEmergency.category}</strong> • Caller: {activeEmergency.callerName || 'Emergency Caller'}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <StatusBadge status={activeEmergency.status} />
                  {activeEmergency.status !== 'CANCELLED' && activeEmergency.status !== 'COMPLETED' ? (
                    <button
                      type="button"
                      onClick={() => setIsCancelModalOpen(true)}
                      className="px-3 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-700 text-xs font-bold text-white shadow-sm flex items-center gap-1.5 transition-colors border border-red-500"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Cancel Emergency</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        clearActiveEmergency();
                        setStep(1);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-bold text-white shadow-sm flex items-center gap-1.5 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Start New Emergency</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Cancelled Alert Banner */}
              {activeEmergency.status === 'CANCELLED' && (
                <div className="mt-4 p-3 bg-red-950/80 border border-red-800 rounded-xl text-xs text-red-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                    <span>
                      Incident cancelled ({activeEmergency.cancellationReason || 'by requester'}). Assigned fleet units have been released.
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      clearActiveEmergency();
                      setStep(1);
                    }}
                    className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold text-[11px] shadow-sm flex-shrink-0"
                  >
                    Start New SOS
                  </button>
                </div>
              )}

              {/* Read-Only Linear FSM State Progression Indicator */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Mission Progression Lifecycle
                  </span>
                  <span className="text-[10px] text-slate-400 italic">
                    (Operational status updates automatically via real-time telemetry)
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 text-[10px] text-center font-bold">
                  {FSM_STAGES.map((st) => {
                    const isCurrent = activeEmergency.status === st.key;
                    const isPassed = isStageCompleted(activeEmergency.status, st.key);
                    return (
                      <div
                        key={st.key}
                        className={`p-2 rounded-lg border transition-all ${
                          isCurrent
                            ? 'bg-red-600 text-white border-red-500 shadow-md ring-2 ring-red-400/50 animate-pulse'
                            : isPassed
                            ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                            : 'bg-slate-800/80 text-slate-500 border-slate-700/60'
                        }`}
                      >
                        {isPassed && <span className="mr-1 text-emerald-400">✓</span>}
                        {st.label}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Split Screen: Telemetry Map & Recommended Hospitals */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: Live Map & Ambulance Status (7 Cols) */}
              <div className="lg:col-span-7 space-y-6">
                
                {/* Live Leaflet Map */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <Navigation className="w-4 h-4 text-primary-600" />
                      Incident Telemetry & Transit Route
                    </span>
                    <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Live Telemetry Stream
                    </span>
                  </div>

                  <MapView
                    center={[
                      typeof userLocation?.lat === 'number' ? userLocation.lat : 28.6139,
                      typeof userLocation?.lon === 'number' ? userLocation.lon : 77.2090,
                    ]}
                    zoom={13}
                    userLocation={userLocation}
                    hospitals={rankedCandidates.slice(0, 4)}
                    ambulances={assignedAmbulance ? [assignedAmbulance] : []}
                    className="h-80 w-full"
                  />
                </div>

                {/* Assigned Ambulance Telemetry Card */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Truck className="w-5 h-5 text-red-600" />
                      <h3 className="font-extrabold text-sm text-slate-900">
                        {assignedAmbulance
                          ? `Dispatched Ambulance: ${assignedAmbulance.vehicleNumber || assignedAmbulance.publicLabel || 'Unit Assigned'}`
                          : 'Ambulance Dispatch'}
                      </h3>
                    </div>
                    {assignedAmbulance && (
                      <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                        {assignedAmbulance.ambulanceType || 'ALS'} Unit
                      </span>
                    )}
                  </div>

                  {assignedAmbulance ? (
                    <div className="mt-4 space-y-3">
                      <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 text-center text-xs">
                        <div>
                          <span className="text-slate-400 block text-[10px]">ETA</span>
                          <strong className="text-sm text-red-600 font-extrabold">
                            {assignedAmbulance.etaMinutes ?? assignedAmbulance.estimatedMinutes ?? 8} mins
                          </strong>
                        </div>
                        <div className="border-x border-slate-200">
                          <span className="text-slate-400 block text-[10px]">Crew Contact</span>
                          <strong className="text-xs text-slate-800 font-bold truncate block">
                            {assignedAmbulance.driverName || 'Designated Driver'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Tracking Mode</span>
                          <strong className="text-[10px] text-teal-700 font-bold font-mono">
                            {assignedAmbulance.trackingMode || 'SIMULATED_DEMO_TRACKING'}
                          </strong>
                        </div>
                      </div>

                      {assignedAmbulance.driverPhone && (
                        <div className="flex items-center justify-between gap-3 pt-2">
                          <a
                            href={`tel:${assignedAmbulance.driverPhone}`}
                            className="flex-1 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs text-center flex items-center justify-center gap-2 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" /> Call Driver ({assignedAmbulance.driverPhone})
                          </a>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-4 text-center py-4">
                      <p className="text-xs text-slate-500 mb-3">
                        No ambulance dispatched yet. Summon the nearest Advanced Life Support unit:
                      </p>
                      <button
                        type="button"
                        onClick={() => handleDispatchAmbulance('ALS')}
                        disabled={isDispatchingAmbulance}
                        className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-2 mx-auto disabled:opacity-75"
                      >
                        {isDispatchingAmbulance ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Claiming & Dispatching Fleet Unit...</span>
                          </>
                        ) : (
                          <>
                            <Truck className="w-4 h-4" />
                            <span>Dispatch ALS Ambulance Now</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

              </div>

              {/* Right Column: Two-Stage Matched Hospitals (5 Cols) */}
              <div className="lg:col-span-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-slate-900">
                    Two-Stage Matched Hospitals
                  </h3>
                  <span className="text-[10px] text-slate-500 font-bold">
                    {rankedCandidates.length} Eligible Facilities
                  </span>
                </div>

                <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                  {rankedCandidates.map((hosp, idx) => {
                    const isSelected =
                      selectedHospital?.id === hosp.id || activeEmergency.hospital?.id === hosp.id;
                    return (
                      <div
                        key={hosp.id}
                        className={`p-4 rounded-2xl border transition-all ${
                          isSelected
                            ? 'bg-emerald-50/80 border-emerald-500 shadow-md ring-2 ring-emerald-500/20'
                            : 'bg-white hover:bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-black text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                            #{idx + 1} • {hosp.suitabilityScore}% Match
                          </span>
                          <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-primary-600" />
                            {hosp.drivingTimeMin ? `${hosp.drivingTimeMin} mins` : 'ETA calculating'}
                            {hosp.distanceKm !== null && hosp.distanceKm !== undefined ? ` (${hosp.distanceKm} km)` : ''}
                          </span>
                        </div>

                        <h4 className="font-extrabold text-xs text-slate-900 leading-snug line-clamp-1">
                          {hosp.name}
                        </h4>

                        <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-600">
                          <span>ICU: <strong className="text-emerald-700">{hosp.beds?.availableIcu ?? 0}</strong></span>
                          <span>ER: <strong className="text-slate-900">{hosp.beds?.availableGeneral ?? 0}</strong></span>
                          <span>Specialists: <strong className="text-primary-700">{hosp.doctorsOnDuty?.length ?? 0}</strong></span>
                        </div>

                        {hosp.reasons && hosp.reasons[0] && (
                          <p className="mt-2 text-[11px] text-slate-500 line-clamp-1">
                            • {hosp.reasons[0]}
                          </p>
                        )}

                        <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <Link
                            to={`/hospitals/${hosp.id}`}
                            className="text-[11px] font-bold text-slate-600 hover:text-primary-600"
                          >
                            View Details
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleSelectHospital(hosp)}
                            disabled={isSelectingHospital || isSelected}
                            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                              isSelected
                                ? 'bg-emerald-600 text-white cursor-default'
                                : 'bg-primary-600 hover:bg-primary-700 text-white'
                            }`}
                          >
                            {isSelected ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Destination Set ✓</span>
                              </>
                            ) : isSelectingHospital ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Selecting...</span>
                              </>
                            ) : (
                              <span>Select Destination</span>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* Geolocation Fallback Modal */}
      <LocationPickerModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
      />

      {/* Emergency Cancellation Confirmation Modal */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title="Confirm Emergency Incident Cancellation"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="p-3 bg-red-50 rounded-xl border border-red-200 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-red-900">
              <p className="font-bold">Are you sure you want to cancel this emergency incident?</p>
              <p className="mt-1 text-red-700 leading-relaxed">
                Cancelling will release any dispatched ambulance unit back to fleet operations and notify medical staff that assistance is no longer required.
              </p>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Reason for Cancellation
            </label>
            <select
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white font-medium"
            >
              <option value="Patient condition stabilized">Patient condition stabilized</option>
              <option value="Alternative transport / private vehicle arranged">Alternative transport / private vehicle arranged</option>
              <option value="Emergency resolved by bystander or first aid on scene">Emergency resolved by bystander / first aid on scene</option>
              <option value="Test request / Accidental SOS activation">Test request / Accidental SOS activation</option>
              <option value="Other">Other reason</option>
            </select>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsCancelModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              disabled={isCancelling}
            >
              Keep Emergency Active
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              disabled={isCancelling}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5"
            >
              {isCancelling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              <span>{isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
