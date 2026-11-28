/**
 * LifeLink - System Statuses & Finite State Machine Enums
 * Controls state lifecycles across Emergency, Hospital ED, Doctor, and Ambulance units.
 */

// Emergency Request Lifecycle
const EMERGENCY_STATUS = Object.freeze({
  INITIATED: 'INITIATED',
  HOSPITAL_SELECTED: 'HOSPITAL_SELECTED',
  AMBULANCE_REQUESTED: 'AMBULANCE_REQUESTED',
  DISPATCHED: 'DISPATCHED',
  ON_THE_WAY: 'ON_THE_WAY',
  AT_SCENE: 'AT_SCENE',
  PATIENT_PICKED_UP: 'PATIENT_PICKED_UP',
  HOSPITAL_REACHED: 'HOSPITAL_REACHED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
});

// Hospital Emergency Department Operational Status
const HOSPITAL_ED_STATUS = Object.freeze({
  OPEN: 'OPEN',
  CRITICAL_CAPACITY: 'CRITICAL_CAPACITY',
  ON_DIVERSION: 'ON_DIVERSION',
});

// Hospital Institutional Verification Status
const HOSPITAL_VERIFICATION_STATUS = Object.freeze({
  VERIFIED: 'VERIFIED',
  PENDING: 'PENDING',
  REJECTED: 'REJECTED',
});

// Doctor Clinical Duty Status
const DOCTOR_DUTY_STATUS = Object.freeze({
  ON_DUTY: 'ON_DUTY',
  ON_CALL: 'ON_CALL',
  IN_SURGERY: 'IN_SURGERY',
  OFF_DUTY: 'OFF_DUTY',
});

// Ambulance Mission Status
const AMBULANCE_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  ASSIGNED: 'ASSIGNED',
  ACCEPTED: 'ACCEPTED',
  ON_THE_WAY: 'ON_THE_WAY',
  ARRIVED: 'ARRIVED',
  PATIENT_PICKED_UP: 'PATIENT_PICKED_UP',
  HOSPITAL_REACHED: 'HOSPITAL_REACHED',
  COMPLETED: 'COMPLETED',
  OFFLINE: 'OFFLINE',
});

// Ambulance Telemetry Tracking Modes
// NOTE: Only SIMULATED_DEMO_TRACKING is functional in Phase 3.
// LIVE_GPS is an architectural interface specification reserved for future OBD-II hardware integration.
const TRACKING_MODES = Object.freeze({
  SIMULATED_DEMO_TRACKING: 'SIMULATED_DEMO_TRACKING',
  LIVE_GPS: 'LIVE_GPS (FUTURE EXTENSION - NOT FUNCTIONAL)',
});

// Four Resource Telemetry States (as clarified in architectural requirements)
const RESOURCE_AVAILABILITY_STATE = Object.freeze({
  VERIFIED: 'VERIFIED',       // Confirmed by administrator update within the last 2 hours
  STALE: 'STALE',             // Telemetry older than 2 hours (incurs 0.85 ranking penalty)
  UNAVAILABLE: 'UNAVAILABLE', // Explicitly zero capacity or non-operational
  UNKNOWN: 'UNKNOWN',         // Unreported or unverified; treated as 0 confirmed availability
});

module.exports = {
  EMERGENCY_STATUS,
  HOSPITAL_ED_STATUS,
  HOSPITAL_VERIFICATION_STATUS,
  DOCTOR_DUTY_STATUS,
  AMBULANCE_STATUS,
  TRACKING_MODES,
  RESOURCE_AVAILABILITY_STATE,
};
