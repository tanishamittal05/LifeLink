/**
 * LifeLink - Two-Stage Hospital Ranking Weights & Parameters
 * Approved Multi-Criteria Decision Analysis (MCDA) formulations from Phase 1 & Phase 3.
 */

const RANKING_WEIGHTS = Object.freeze({
  EMERGENCY_CAPABILITY: 0.20,     // 20%
  DEPARTMENT_FACILITY_MATCH: 0.25, // 25%
  DOCTOR_AVAILABILITY: 0.15,      // 15%
  BED_ICU_AVAILABILITY: 0.15,     // 15%
  DISTANCE_TRAVEL_TIME: 0.15,     // 15%
  AMBULANCE_AVAILABILITY: 0.10,   // 10%
});

const NON_SPATIAL_RANKING_WEIGHTS = Object.freeze({
  DEPARTMENT_FACILITY_MATCH: 0.30, // 30%
  EMERGENCY_CAPABILITY: 0.25,      // 25%
  BED_ICU_AVAILABILITY: 0.20,      // 20%
  DOCTOR_AVAILABILITY: 0.15,       // 15%
  AMBULANCE_AVAILABILITY: 0.10,    // 10%
});

// Stale telemetry data threshold and penalty factor
const STALE_DATA_CONFIG = Object.freeze({
  THRESHOLD_HOURS: 2.0,           // Data older than 2 hours is classified as STALE
  PENALTY_MULTIPLIER: 0.85,       // Multiplied against Stage 2 composite score (-15%)
});

module.exports = {
  RANKING_WEIGHTS,
  NON_SPATIAL_RANKING_WEIGHTS,
  STALE_DATA_CONFIG,
};

