import React, { useState, useEffect, useCallback, useRef } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { ambulanceService } from '../../services/ambulanceService';
import { dashboardService } from '../../services/dashboardService';
import { useNotification } from '../../context/NotificationContext';
import { useSocket, useSocketEvent } from '../../context/SocketContext';
import {
  Truck,
  MapPin,
  Navigation,
  Phone,
  CheckCircle2,
  Clock,
  Activity,
  AlertCircle,
  Radio,
  Sliders,
  Play,
  Pause,
  RefreshCw,
  FastForward
} from 'lucide-react';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SyntheticDataBadge } from '../../components/common/Badge';
import { MapView } from '../../components/maps/MapView';

export const AmbulanceDashboard = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();
  const { joinAmbulance, leaveAmbulance } = useSocket();

  const ambulanceId = user?.ambulanceId || 'amb-001';

  const [dashboardData, setDashboardData] = useState(null);
  const [ambulance, setAmbulance] = useState(null);
  const [activeEmergency, setActiveEmergency] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [simulating, setSimulating] = useState(false);
  const simulationTimerRef = useRef(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await dashboardService.getAmbulanceOperatorDashboard(ambulanceId);
      setDashboardData(data);
      setAmbulance(data.ambulance);
      setActiveEmergency(data.activeMission);
    } catch (err) {
      console.error('Failed to load ambulance dashboard:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load ambulance console');
    } finally {
      setLoading(false);
    }
  }, [ambulanceId]);

  useEffect(() => {
    loadData();
    joinAmbulance(ambulanceId);

    return () => {
      leaveAmbulance(ambulanceId);
      if (simulationTimerRef.current) {
        clearInterval(simulationTimerRef.current);
      }
    };
  }, [ambulanceId, joinAmbulance, leaveAmbulance, loadData]);

  // Real-time synchronization
  useSocketEvent('ambulance_status_updated', (payload) => {
    if (payload?.id === ambulanceId || payload?.ambulanceId === ambulanceId) {
      setAmbulance((prev) => ({ ...prev, ...payload }));
    }
  });

  useSocketEvent('ambulance_location_updated', (payload) => {
    if (payload?.id === ambulanceId || payload?.ambulanceId === ambulanceId) {
      setAmbulance((prev) => ({
        ...prev,
        currentLocation: payload.currentLocation || payload.coordinates || prev?.currentLocation,
        speedKmh: payload.speedKmh ?? prev?.speedKmh,
        etaMinutes: payload.etaMinutes ?? prev?.etaMinutes,
      }));
    }
  });

  useSocketEvent('mission_assigned', (payload) => {
    loadData();
  });

  useSocketEvent('emergency_status_updated', (payload) => {
    if (activeEmergency && payload?.ticketNumber === activeEmergency.ticketNumber) {
      setActiveEmergency((prev) => ({ ...prev, ...payload }));
    }
  });

  // Handle FSM Status Progression
  const handleProgressStatus = async (newStatus) => {
    if (!ambulance) return;
    try {
      const updatedAmb = await ambulanceService.updateStatus(ambulance.id, newStatus);
      setAmbulance(updatedAmb);

      addNotification({
        type: 'info',
        title: 'Mission Status Progressed',
        message: `Ambulance status is now ${newStatus.replace(/_/g, ' ')}.`,
      });
    } catch (err) {
      addNotification({
        type: 'warning',
        title: 'Status Update Failed',
        message: err.response?.data?.message || err.message,
      });
    }
  };

  // Toggle Tracking Mode (SIMULATED_DEMO_TRACKING vs LIVE_GPS)
  const handleToggleMode = () => {
    const nextMode = ambulance?.trackingSource === 'LIVE_GPS' ? 'SIMULATED_DEMO_TRACKING' : 'LIVE_GPS';
    setAmbulance((prev) => ({ ...prev, trackingSource: nextMode }));
    addNotification({
      type: 'info',
      title: 'Tracking Telemetry Mode Changed',
      message: `Mode set to: ${nextMode}`,
    });
  };

  // Single step forward on simulated route via backend POST /simulate-step
  const handleStepSimulation = async () => {
    if (!ambulance) return;
    try {
      const result = await ambulanceService.simulateStep(ambulance.id);
      if (result?.ambulance) {
        setAmbulance(result.ambulance);
      }
      addNotification({
        type: 'success',
        title: 'Simulated Step Advanced',
        message: `ETA: ${result?.etaMinutes ?? 0} mins | Remaining: ${result?.remainingDistanceKm ?? 0} km`,
      });
    } catch (err) {
      addNotification({
        type: 'warning',
        title: 'Simulation Step Error',
        message: err.response?.data?.message || err.message,
      });
    }
  };

  // Continuous simulated movement playback calling backend simulateStep
  const handleRunSimulatedMovement = () => {
    if (simulating) {
      if (simulationTimerRef.current) {
        clearInterval(simulationTimerRef.current);
        simulationTimerRef.current = null;
      }
      setSimulating(false);
      return;
    }

    setSimulating(true);
    addNotification({
      type: 'success',
      title: 'Waypoint Simulation Active [SIMULATED_DEMO_TRACKING]',
      message: 'Vehicle is advancing along backend waypoints every 3 seconds.',
    });

    let count = 0;
    simulationTimerRef.current = setInterval(async () => {
      count++;
      try {
        const result = await ambulanceService.simulateStep(ambulance.id);
        if (result?.ambulance) {
          setAmbulance(result.ambulance);
        }
        if (result?.routeProgressPercent >= 100 || count >= 10) {
          clearInterval(simulationTimerRef.current);
          simulationTimerRef.current = null;
          setSimulating(false);
          addNotification({
            type: 'emergency',
            title: 'Simulation Destination Reached',
            message: `Ambulance ${ambulance.vehicleNumber} completed simulated transit.`,
          });
        }
      } catch (e) {
        clearInterval(simulationTimerRef.current);
        simulationTimerRef.current = null;
        setSimulating(false);
      }
    }, 3000);
  };

  if (loading || !ambulance) {
    return (
      <DashboardLayout title="Ambulance Telemetry Console">
        <div className="text-center py-16">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500 font-bold">Connecting to vehicle telemetry stream...</p>
        </div>
      </DashboardLayout>
    );
  }

  const fsmSteps = [
    { key: 'ACCEPTED', label: '1. Accept Dispatch' },
    { key: 'ON_THE_WAY', label: '2. En Route to Patient' },
    { key: 'ARRIVED', label: '3. Arrived at Scene' },
    { key: 'PATIENT_PICKED_UP', label: '4. Patient Onboard' },
    { key: 'HOSPITAL_REACHED', label: '5. Hospital Reached' },
    { key: 'AVAILABLE', label: '6. Ready for Next' },
  ];

  const currentLocation = ambulance.currentLocation || { lat: 28.5675, lon: 77.2155 };
  const equipment = dashboardData?.equipmentChecklist || ambulance.equipment || ['Defibrillator', 'Ventilator', 'ECG Monitor', 'Oxygen Cylinder'];

  return (
    <DashboardLayout
      title={`Ambulance Unit ${ambulance.vehicleNumber} – Fleet Console`}
      subtitle={`Base: ${ambulance.hospitalName || 'AIIMS New Delhi'} • Unit Type: ${ambulance.ambulanceType} (Advanced Life Support)`}
    >
      <div className="space-y-6">
        
        {/* Demonstration Disclaimer Banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-center justify-between text-xs text-amber-900 font-medium">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>
              <strong>Demonstration Telemetry:</strong> Vehicle location updates are powered by <code>SIMULATED_DEMO_TRACKING</code>. No physical emergency vehicles are active.
            </span>
          </div>
          <SyntheticDataBadge />
        </div>

        {/* Top Control Bar: Tracking Mode & Status */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center text-white">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Mission Status:</span>
                <StatusBadge status={ambulance.currentStatus} />
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Driver: <strong className="text-slate-800">{ambulance.driverName || 'Suraj Kumar'}</strong> • Phone: {ambulance.driverPhone || '+91-98111-22334'}
              </p>
            </div>
          </div>

          {/* Tracking Mode Switcher (Hardware GPS vs Simulated Demo) */}
          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Telemetry Interface:</span>
              <span className={`text-xs font-mono font-bold ${
                ambulance.trackingSource === 'LIVE_GPS' ? 'text-amber-700' : 'text-primary-700'
              }`}>
                {ambulance.trackingSource === 'LIVE_GPS' 
                  ? 'HARDWARE GPS (DISCONNECTED - EMULATED)' 
                  : 'SIMULATED_DEMO_TRACKING'}
              </span>
            </div>

            <button
              onClick={handleToggleMode}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 border border-slate-200 transition-colors"
            >
              Toggle Mode
            </button>
          </div>
        </div>

        {ambulance.trackingSource === 'LIVE_GPS' && (
          <div className="p-3 bg-slate-100 rounded-xl border border-slate-200 text-[11px] text-slate-600">
            ℹ️ <strong>Hardware Interface Status:</strong> Physical AIS-140 GPS tracker is currently disconnected. Telemetry is emulated using synthetic coordinate playback for academic evaluation.
          </div>
        )}

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="Telemetry Vehicle Speed"
            value={`${ambulance.speedKmh || 45} km/h`}
            subtext="Simulated live speed"
            icon={Activity}
            color="red"
          />
          <StatCard
            title="Active Assignment"
            value={activeEmergency ? activeEmergency.ticketNumber : "Available"}
            subtext={activeEmergency ? `Condition: ${activeEmergency.category}` : "Ready for dispatch"}
            icon={CheckCircle2}
            color="emerald"
          />
          <StatCard
            title="Onboard Equipment"
            value={`${equipment.length} Items`}
            subtext="ALS Certified Equipment"
            icon={Radio}
            color="teal"
          />
        </div>

        {/* Active Mission Telemetry Map & Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Map View (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-4 border border-slate-200 shadow-soft space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-red-600" />
                Demonstration Vehicle Navigation Stream [SIMULATED]
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                {ambulance.trackingSource === 'LIVE_GPS' ? 'EMULATED GPS' : 'SIMULATED_DEMO_TRACKING'}
              </span>
            </div>

            <MapView
              center={[currentLocation.lat, currentLocation.lon]}
              zoom={13}
              ambulances={[ambulance]}
              userLocation={activeEmergency?.location?.coordinates ? {
                lat: activeEmergency.location.coordinates.lat,
                lon: activeEmergency.location.coordinates.lon,
                address: activeEmergency.location.address || 'Patient Pickup Scene'
              } : { lat: 28.5355, lon: 77.2432, address: 'Patient Pickup: Greater Kailash II' }}
              className="h-96 w-full"
            />

            {/* Simulated Demo Waypoint Player */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-slate-800 block">Demonstration Waypoint Playback</span>
                <span className="text-[10px] text-slate-500">Advances vehicle position along backend waypoints via <code>POST /simulate-step</code>.</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleStepSimulation}
                  disabled={simulating}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-sm flex items-center gap-1 disabled:opacity-50"
                  title="Advance 1 step"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>Step</span>
                </button>
                <button
                  onClick={handleRunSimulatedMovement}
                  className={`px-4 py-2 rounded-xl text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-colors ${
                    simulating ? 'bg-amber-600 hover:bg-amber-700' : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {simulating ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause Playback</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>[DEMO] Run Simulated Transit</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* FSM Progression Controls & Patient Vitals (5 Cols) */}
          <div className="lg:col-span-5 space-y-5">
            
            {/* Mission Finite State Machine Buttons */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Advance Mission FSM Lifecycle:</span>
              </h3>

              <div className="space-y-2">
                {fsmSteps.map((step) => {
                  const isCurrent = ambulance.currentStatus === step.key;
                  return (
                    <button
                      key={step.key}
                      onClick={() => handleProgressStatus(step.key)}
                      className={`w-full p-2.5 rounded-xl text-left text-xs font-bold border transition-all flex items-center justify-between ${
                        isCurrent
                          ? 'bg-red-600 text-white border-red-700 shadow-md ring-2 ring-red-400/50'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      <span>{step.label}</span>
                      {isCurrent && <span className="text-[10px] bg-red-800 px-2 py-0.5 rounded">Active</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Patient Incident Telemetry Card */}
            {activeEmergency ? (
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-black text-red-600 font-mono">{activeEmergency.ticketNumber}</span>
                  <span className="text-xs font-bold text-slate-800">{activeEmergency.category}</span>
                </div>

                <div className="text-xs space-y-1.5">
                  <p className="text-slate-600">
                    <strong className="text-slate-900">Pickup Point:</strong> {activeEmergency.location?.address || activeEmergency.location?.landmark || 'GPS Landmark Coordinates'}
                  </p>
                  <p className="text-slate-600">
                    <strong className="text-slate-900">Caller:</strong> {activeEmergency.callerName} ({activeEmergency.callerPhone || 'Protected'})
                  </p>
                  <p className="text-slate-600">
                    <strong className="text-slate-900">Destination Hospital:</strong> {activeEmergency.selectedHospital?.name || activeEmergency.hospitalName || 'AIIMS Apex Trauma Center'}
                  </p>
                </div>

                {activeEmergency.callerPhone && (
                  <a
                    href={`tel:${activeEmergency.callerPhone}`}
                    className="w-full mt-2 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Caller / Bystander</span>
                  </a>
                )}
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center text-slate-400 text-xs">
                No active mission currently assigned. Status is ready for emergency dispatch.
              </div>
            )}

            {/* Equipment Checklist */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-soft">
              <h4 className="text-xs font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                <Radio className="w-4 h-4 text-teal-600" />
                <span>Onboard Life Support Equipment Checklist</span>
              </h4>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                {equipment.map((item, idx) => (
                  <div key={idx} className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center gap-1.5 text-slate-700 font-medium">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">{item}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>

      </div>
    </DashboardLayout>
  );
};

export default AmbulanceDashboard;
