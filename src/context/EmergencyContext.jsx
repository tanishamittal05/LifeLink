import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { emergencyService } from '../services/emergencyService';
import { useNotification } from './NotificationContext';
import { getSocket, joinEmergencyRoom, leaveEmergencyRoom } from '../services/socket';
import { getGuestAccessToken, clearGuestAccessToken } from '../services/api';

const EmergencyContext = createContext(null);

const STORAGE_KEY = 'lifelink_active_emergency';

export const EmergencyProvider = ({ children }) => {
  const { addNotification } = useNotification();

  // User current location state - strictly starts with null coordinates
  // Never invent or silently substitute coordinates when location is unavailable!
  const [userLocation, setUserLocation] = useState({
    lat: null,
    lon: null,
    address: '',
    acquisitionMode: 'UNKNOWN', // 'BROWSER_GPS' | 'MANUAL_MAP_PIN' | 'LANDMARK_TEXT' | 'UNKNOWN'
    hasCoordinates: false,
  });
  const [locationPermission, setLocationPermission] = useState('prompt'); // 'prompt' | 'granted' | 'denied'

  // Active Emergency Ticket State
  const [activeEmergency, setActiveEmergency] = useState(null);
  const [assignedAmbulance, setAssignedAmbulance] = useState(null);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Request browser geolocation with strict error/denial messaging
  const requestCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationPermission('denied');
      addNotification({
        type: 'warning',
        title: 'Geolocation Not Supported',
        message: 'Your browser does not support GPS. Please select your location on the map or enter a landmark manually.',
        duration: 6000,
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = parseFloat(position.coords.latitude.toFixed(5));
        const lon = parseFloat(position.coords.longitude.toFixed(5));
        setUserLocation({
          lat,
          lon,
          address: `GPS: ${lat.toFixed(4)}, ${lon.toFixed(4)}`,
          acquisitionMode: 'BROWSER_GPS',
          hasCoordinates: true,
        });
        setLocationPermission('granted');
      },
      (err) => {
        console.warn('[LifeLink Emergency] Geolocation access denied or unavailable:', err.message);
        setLocationPermission('denied');
        setUserLocation((prev) => ({
          ...prev,
          lat: null,
          lon: null,
          acquisitionMode: prev.address ? 'LANDMARK_TEXT' : 'UNKNOWN',
          hasCoordinates: false,
        }));
        addNotification({
          type: 'info',
          title: 'Location Permission Denied',
          message: 'GPS access denied. Responders need location information — please enter an address or choose a location on the map.',
          duration: 6000,
        });
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  }, [addNotification]);

  // Set location manually via map pin or landmark selection
  const setManualLocation = useCallback((lat, lon, address = 'Manual Selected Location') => {
    setUserLocation({
      lat: parseFloat(lat),
      lon: parseFloat(lon),
      address,
      acquisitionMode: 'MANUAL_MAP_PIN',
      hasCoordinates: true,
    });
    setLocationPermission('granted');
    addNotification({
      type: 'info',
      title: 'Location Set',
      message: `Set to: ${address}`,
      duration: 3000,
    });
  }, [addNotification]);

  // Set manual landmark / street address text without device coordinates
  const setManualAddressText = useCallback((address) => {
    setUserLocation((prev) => ({
      ...prev,
      address,
      acquisitionMode: 'LANDMARK_TEXT',
      lat: null,
      lon: null,
      hasCoordinates: false,
    }));
  }, []);

  // Restore and verify active emergency on mount
  useEffect(() => {
    const restoreActiveEmergency = async () => {
      try {
        const saved = sessionStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
        if (!saved) return;
        const parsed = JSON.parse(saved);
        const ticket = parsed.ticketNumber || parsed.id;
        if (!ticket) return;

        // Query backend for live ticket state
        const live = await emergencyService.getByTicket(ticket);
        if (live && live.status !== 'COMPLETED' && live.status !== 'CANCELLED') {
          setActiveEmergency(live);
          if (live.ambulance) setAssignedAmbulance(live.ambulance);
          if (live.hospital) setSelectedHospital(live.hospital);
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(live));
        } else {
          sessionStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(STORAGE_KEY);
          clearGuestAccessToken();
        }
      } catch (err) {
        console.warn('[LifeLink Emergency] Failed to restore active emergency session:', err.message);
        sessionStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(STORAGE_KEY);
      }
    };

    restoreActiveEmergency();
  }, []);

  // Real-time Socket.IO synchronization for active emergency
  useEffect(() => {
    if (!activeEmergency?.ticketNumber) return;

    const ticketNumber = activeEmergency.ticketNumber;
    const guestToken = getGuestAccessToken();

    // 1. Join canonical emergency room
    joinEmergencyRoom(ticketNumber, guestToken);

    // 2. Subscribe to real-time events
    const socket = getSocket();

    const handleStatusUpdate = (updatedPayload) => {
      if (!updatedPayload) return;
      if (
        updatedPayload.ticketNumber === ticketNumber ||
        updatedPayload.id === activeEmergency.id
      ) {
        setActiveEmergency((prev) => {
          const merged = { ...prev, ...updatedPayload };
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          return merged;
        });

        if (updatedPayload.ambulance) {
          setAssignedAmbulance(updatedPayload.ambulance);
        }
        if (updatedPayload.hospital) {
          setSelectedHospital(updatedPayload.hospital);
        }

        addNotification({
          type: 'info',
          title: 'Emergency Status Update',
          message: `Mission progress: ${updatedPayload.status.replace(/_/g, ' ')}`,
          duration: 5000,
        });

        // If completed or cancelled, clean up guest token and session
        if (updatedPayload.status === 'COMPLETED' || updatedPayload.status === 'CANCELLED') {
          clearGuestAccessToken();
          sessionStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(STORAGE_KEY);
          leaveEmergencyRoom(ticketNumber);
        }
      }
    };

    const handleAmbulanceLocation = (telemetry) => {
      if (telemetry?.currentLocation) {
        setAssignedAmbulance((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            currentLocation: telemetry.currentLocation,
            etaMinutes: telemetry.etaMinutes ?? prev.etaMinutes,
            speedKmh: telemetry.speedKmh ?? prev.speedKmh,
            trackingMode: telemetry.trackingMode || 'SIMULATED_DEMO_TRACKING',
          };
        });
      }
    };

    const handleAmbulanceArrived = () => {
      addNotification({
        type: 'emergency',
        title: 'Ambulance At Scene',
        message: 'The dispatched ambulance has arrived at the incident location.',
        duration: 8000,
      });
    };

    socket.on('emergency_status_updated', handleStatusUpdate);
    socket.on('ambulance_location_updated', handleAmbulanceLocation);
    socket.on('ambulance_arrived', handleAmbulanceArrived);

    return () => {
      socket.off('emergency_status_updated', handleStatusUpdate);
      socket.off('ambulance_location_updated', handleAmbulanceLocation);
      socket.off('ambulance_arrived', handleAmbulanceArrived);
      leaveEmergencyRoom(ticketNumber);
    };
  }, [activeEmergency?.ticketNumber, activeEmergency?.id, addNotification]);

  // Initiate an emergency SOS request
  const startEmergency = async ({ category, categoryId, patientDetails, callerPhone, callerName, notifyFamily = true }) => {
    setLoading(true);
    setError(null);
    try {
      let newTicket = await emergencyService.createEmergency({
        categoryId: categoryId || category,
        category,
        location: userLocation,
        patientDetails,
        callerPhone,
        callerName,
        notifyFamily,
      });

      setActiveEmergency(newTicket);
      if (newTicket.ambulance) setAssignedAmbulance(newTicket.ambulance);
      if (newTicket.hospital) setSelectedHospital(newTicket.hospital);
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(newTicket));

      // If a destination hospital was pre-selected, auto-bind to the new ticket
      if (selectedHospital?.id && !newTicket.hospital) {
        try {
          const withHosp = await emergencyService.selectHospital(newTicket.id, selectedHospital.id);
          newTicket = { ...newTicket, ...withHosp };
          setActiveEmergency(newTicket);
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(newTicket));
        } catch (hospErr) {
          console.warn('[LifeLink Emergency] Preselected hospital could not be automatically bound:', hospErr);
        }
      }

      addNotification({
        type: 'emergency',
        title: 'Emergency SOS Initiated!',
        message: `Ticket ID: ${newTicket.ticketNumber}. Hospital readiness and dispatch matching active.`,
        duration: 7000,
      });

      return newTicket;
    } catch (err) {
      const msg = err.message || 'Failed to initiate emergency SOS';
      setError(msg);
      addNotification({
        type: 'warning',
        title: 'Emergency Initiation Error',
        message: msg,
      });
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Select hospital for active emergency (or pre-select for new SOS)
  const selectHospitalForEmergency = async (hospital) => {
    const hospitalId = typeof hospital === 'object' ? hospital.id : hospital;
    const hospitalObj = typeof hospital === 'object' ? hospital : { id: hospitalId };
    setSelectedHospital(hospitalObj);

    if (!activeEmergency) {
      addNotification({
        type: 'info',
        title: 'Destination Selected',
        message: `${hospitalObj.name || 'Hospital'} chosen as destination. Launch emergency SOS to dispatch.`,
      });
      return hospitalObj;
    }

    setLoading(true);
    try {
      const updated = await emergencyService.selectHospital(activeEmergency.id, hospitalId);
      setSelectedHospital(updated.hospital || hospitalObj);
      setActiveEmergency((prev) => {
        const merged = { ...prev, ...updated };
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      });

      addNotification({
        type: 'success',
        title: 'Hospital Selected',
        message: `${updated.hospital?.name || 'Hospital'} selected as destination.`,
      });
      return updated;
    } catch (err) {
      addNotification({
        type: 'warning',
        title: 'Hospital Selection Error',
        message: err.message || 'Failed to set destination hospital.',
      });
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Request ambulance for active emergency
  const requestAmbulanceForEmergency = async (ambulanceType = 'ALS') => {
    if (!activeEmergency) return;
    setLoading(true);
    try {
      const updated = await emergencyService.requestAmbulance(activeEmergency.id, ambulanceType);
      if (updated.ambulance) {
        setAssignedAmbulance(updated.ambulance);
      }
      setActiveEmergency((prev) => {
        const merged = { ...prev, ...updated };
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      });

      addNotification({
        type: 'emergency',
        title: 'Ambulance Dispatched!',
        message: `${updated.ambulance?.ambulanceType || ambulanceType} Ambulance dispatched. ETA: ${updated.ambulance?.etaMinutes || 8} mins.`,
        duration: 8000,
      });
      return updated;
    } catch (err) {
      addNotification({
        type: 'warning',
        title: 'Ambulance Request Error',
        message: err.message || 'No available ambulances could be dispatched.',
      });
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Cancel active emergency
  const cancelActiveEmergency = async (reason = 'Cancelled by user / caller') => {
    if (!activeEmergency) return;
    setLoading(true);
    try {
      const updated = await emergencyService.cancelEmergency(activeEmergency.id, reason);
      setActiveEmergency((prev) => ({
        ...prev,
        ...updated,
        status: 'CANCELLED',
      }));
      if (activeEmergency?.ticketNumber) {
        leaveEmergencyRoom(activeEmergency.ticketNumber);
      }
      setAssignedAmbulance(null);
      clearGuestAccessToken();
      sessionStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(STORAGE_KEY);

      addNotification({
        type: 'info',
        title: 'Emergency Cancelled',
        message: `Incident ${activeEmergency.ticketNumber} has been cancelled.`,
      });
      return updated;
    } catch (err) {
      addNotification({
        type: 'warning',
        title: 'Cancellation Error',
        message: err.message || 'Failed to cancel emergency.',
      });
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Status updates for authorized staff
  const updateEmergencyStatus = async (newStatus) => {
    if (!activeEmergency) return;
    try {
      const updated = await emergencyService.updateStatus(activeEmergency.id, newStatus);
      setActiveEmergency(updated);
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    } catch (err) {
      addNotification({
        type: 'warning',
        title: 'Status Update Denied',
        message: err.message || 'You are not authorized to directly change operational status.',
      });
      throw err;
    }
  };

  // Clear / Reset Active Emergency Session
  const clearActiveEmergency = () => {
    if (activeEmergency?.ticketNumber) {
      leaveEmergencyRoom(activeEmergency.ticketNumber);
    }
    setActiveEmergency(null);
    setAssignedAmbulance(null);
    setSelectedHospital(null);
    setError(null);
    clearGuestAccessToken();
    sessionStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <EmergencyContext.Provider
      value={{
        userLocation,
        locationPermission,
        activeEmergency,
        assignedAmbulance,
        selectedHospital,
        loading,
        error,
        requestCurrentLocation,
        setManualLocation,
        setManualAddressText,
        startEmergency,
        selectHospitalForEmergency,
        requestAmbulanceForEmergency,
        cancelActiveEmergency,
        updateEmergencyStatus,
        clearActiveEmergency,
      }}
    >
      {children}
    </EmergencyContext.Provider>
  );
};

export const useEmergency = () => {
  const context = useContext(EmergencyContext);
  if (!context) {
    throw new Error('useEmergency must be used within an EmergencyProvider');
  }
  return context;
};
