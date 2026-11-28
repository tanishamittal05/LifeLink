/**
 * LifeLink - Two-Stage Smart Hospital Suitability & Ranking Engine
 * Implements the approved multi-criteria decision algorithm from Phase 1:
 * Stage 1: Hard Eligibility Filtering
 * Stage 2: Weighted Suitability Scoring (20% Emergency, 25% Dept, 15% Doctor, 15% Bed/ICU, 15% Travel Time, 10% Ambulance)
 * Stale Data Penalty Multiplier:
 *   - <= 2 hours: 1.0 (Fresh)
 *   - 2h to 6h: 0.85 (-15%)
 *   - > 6 hours: 0.70 (-30%)
 */

import { EMERGENCY_CATEGORIES } from '../data/mockEmergencies';

// Haversine formula for distance calculation between two lat/lon pairs
export const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(1));
};

// Travel time estimator (assuming urban road tortuosity factor 1.41 at 30 km/h average speed)
export const estimateTravelTimeMin = (distanceKm) => {
  const roadDistance = distanceKm * 1.41;
  const timeMinutes = Math.ceil((roadDistance / 30) * 60);
  return Math.max(3, timeMinutes); // Minimum 3 minutes
};

// Check data freshness in hours
export const getDataAgeHours = (lastUpdateIso) => {
  if (!lastUpdateIso) return 999;
  const diffMs = Date.now() - new Date(lastUpdateIso).getTime();
  return parseFloat((diffMs / (1000 * 60 * 60)).toFixed(1));
};

/**
 * Execute Two-Stage Hospital Ranking
 * @param {Array} hospitals - List of hospital objects
 * @param {Object} userLocation - { lat, lon }
 * @param {string} categoryId - e.g. 'cardiac', 'stroke', 'trauma'
 * @returns {Array} Ranked and scored hospitals with explainability breakdown
 */
export const rankHospitals = (hospitals, userLocation = { lat: 28.5355, lon: 77.2432 }, categoryId = 'cardiac') => {
  const categoryConfig = EMERGENCY_CATEGORIES.find((c) => c.id === categoryId) || EMERGENCY_CATEGORIES[0];

  // -------------------------------------------------------------
  // STAGE 1: HARD ELIGIBILITY FILTERING
  // -------------------------------------------------------------
  const eligibleHospitals = hospitals.filter((hosp) => {
    // 1. Must be verified
    if (hosp.verification_status !== 'VERIFIED') return false;

    // 2. Emergency department must not be on diversion
    if (hosp.ed_status === 'ON_DIVERSION') return false;

    // 3. Must have the required department active
    const hasDept = hosp.departments.some(
      (d) => d.name.toLowerCase().includes(categoryConfig.requiredDepartment.toLowerCase()) && d.isActive
    );
    if (!hasDept) return false;

    // 4. Must have at least one emergency or ICU bed available
    const hasBed = (hosp.beds.availableGeneral > 0 || hosp.beds.availableIcu > 0);
    if (!hasBed) return false;

    return true;
  });

  // -------------------------------------------------------------
  // STAGE 2: WEIGHTED SUITABILITY SCORING
  // -------------------------------------------------------------
  const scoredHospitals = eligibleHospitals.map((hosp) => {
    const distanceKm = calculateDistanceKm(
      userLocation.lat,
      userLocation.lon,
      hosp.coordinates.lat,
      hosp.coordinates.lon
    );
    const drivingTimeMin = estimateTravelTimeMin(distanceKm);
    const dataAgeHours = getDataAgeHours(hosp.last_resource_update);

    // 1. Emergency Capability (20%)
    const traumaBonus = hosp.trauma_level === 1 ? 40 : hosp.trauma_level === 2 ? 25 : 15;
    const capacityScore = Math.min(60, (hosp.beds.totalGeneral / 50) * 60);
    const sEmergency = Math.min(100, capacityScore + traumaBonus);

    // 2. Department & Facility Match (25%)
    let sDept = 50; // Department exists and active
    const criticalFacilities = categoryConfig.requiredFacilities || [];
    let matchedFacilities = 0;
    criticalFacilities.forEach((reqType) => {
      const isOp = hosp.facilities.some((f) => f.type === reqType && f.isOperational);
      if (isOp) matchedFacilities++;
    });
    const facilityRatio = criticalFacilities.length > 0 ? (matchedFacilities / criticalFacilities.length) : 1;
    sDept += facilityRatio * 50;

    // 3. Doctor Availability (15%)
    const specialists = hosp.doctorsOnDuty.filter((doc) =>
      doc.specialty.toLowerCase().includes(categoryConfig.requiredDepartment.toLowerCase())
    );
    const sDoctor = Math.min(100, (specialists.length * 40) + (hosp.doctorsOnDuty.length * 10));

    // 4. Bed & ICU Availability (15%)
    const icuRatio = hosp.beds.totalIcu > 0 ? (hosp.beds.availableIcu / hosp.beds.totalIcu) : 0;
    const erRatio = hosp.beds.totalGeneral > 0 ? (hosp.beds.availableGeneral / hosp.beds.totalGeneral) : 0;
    const sBed = Math.min(100, (0.6 * icuRatio + 0.4 * erRatio) * 100);

    // 5. Distance / Travel Time (15%) - Linear decay over 45 minutes
    const sDistance = Math.max(0, 100 * (1 - drivingTimeMin / 45));

    // 6. Ambulance Availability (10%)
    const sAmbulance = Math.min(
      100,
      ((hosp.ambulancesAvailable.als || 0) * 30) + ((hosp.ambulancesAvailable.bls || 0) * 15)
    );

    // Raw Score (0 to 100)
    const rawScore = (
      0.20 * sEmergency +
      0.25 * sDept +
      0.15 * sDoctor +
      0.15 * sBed +
      0.15 * sDistance +
      0.10 * sAmbulance
    );

    // Stale Data Penalty Multiplier
    let stalePenaltyMultiplier = 1.0;
    let staleStatus = 'FRESH'; // FRESH, STALE, HIGH_STALE
    if (dataAgeHours > 6) {
      stalePenaltyMultiplier = 0.70; // 30% reduction
      staleStatus = 'HIGH_STALE';
    } else if (dataAgeHours > 2) {
      stalePenaltyMultiplier = 0.85; // 15% reduction
      staleStatus = 'STALE';
    }

    const finalScore = parseFloat((rawScore * stalePenaltyMultiplier).toFixed(1));

    // Transparent Explainability Reasons
    const reasons = [
      `Stage 1 Verified: Active ${categoryConfig.requiredDepartment} & ED Open`,
      `${hosp.beds.availableIcu} ICU & ${hosp.beds.availableGeneral} General ER Beds Open`,
      `${specialists.length} on-duty ${categoryConfig.requiredDepartment} specialist(s)`,
      `Estimated driving time: ${drivingTimeMin} mins (${distanceKm} km)`,
    ];

    if (staleStatus !== 'FRESH') {
      reasons.push(`Warning: Data updated ${dataAgeHours} hours ago (Penalty applied)`);
    } else {
      reasons.push(`Fresh Telemetry: Updated ${Math.round(dataAgeHours * 60)} mins ago`);
    }

    return {
      ...hosp,
      distanceKm,
      drivingTimeMin,
      dataAgeHours,
      staleStatus,
      suitabilityScore: finalScore,
      rawScore: parseFloat(rawScore.toFixed(1)),
      reasons,
      scoreBreakdown: {
        emergencyCapability: parseFloat(sEmergency.toFixed(1)),
        departmentMatch: parseFloat(sDept.toFixed(1)),
        doctorAvailability: parseFloat(sDoctor.toFixed(1)),
        bedAvailability: parseFloat(sBed.toFixed(1)),
        travelTime: parseFloat(sDistance.toFixed(1)),
        ambulanceAvailability: parseFloat(sAmbulance.toFixed(1)),
        staleMultiplier: stalePenaltyMultiplier,
      }
    };
  });

  // Sort descending by final suitability score
  return scoredHospitals.sort((a, b) => b.suitabilityScore - a.suitabilityScore);
};
