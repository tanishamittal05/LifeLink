/**
 * LifeLink - Two-Stage Hospital Ranking Engine
 * Implements approved Stage 1 (Hard Eligibility Filter) and Stage 2 (Composite Scoring)
 * with approved weights, stale telemetry penalty, and transparent score breakdowns.
 *
 * NOTE: Hospitals failing Stage 1 are strictly excluded from eligible recommendations
 * and returned separately with explicit elimination reasons.
 * Unknown resources are treated as unconfirmed (0 confirmed availability, 0 points).
 */

const { RANKING_WEIGHTS, NON_SPATIAL_RANKING_WEIGHTS, STALE_DATA_CONFIG } = require('../constants/rankingWeights');
const { EMERGENCY_CATEGORIES } = require('../constants/emergencyCategories');
const { RESOURCE_AVAILABILITY_STATE } = require('../constants/statuses');
const { calculateDistanceKm, estimateTravelTimeMinutes } = require('../utils/haversine');

class RankingService {
  /**
   * Rank a list of hospitals for a user at userLocation and emergency categoryId.
   * If userLocation is null or lacks valid coordinates, approved non-spatial MCDA weights are used.
   */
  rankHospitals(hospitals, userLocation = null, categoryId = 'cardiac') {
    const category = EMERGENCY_CATEGORIES.find((c) => c.id === categoryId.toLowerCase()) || {
      id: 'general',
      name: 'General Emergency',
      requiredDepartment: 'Emergency Medicine',
      requiredFacilities: ['ICU'],
    };

    const hasCallerCoords = Boolean(
      userLocation &&
      typeof userLocation.lat === 'number' &&
      typeof userLocation.lon === 'number' &&
      !isNaN(userLocation.lat) &&
      !isNaN(userLocation.lon)
    );

    const now = Date.now();

    const evaluatedHospitals = hospitals.map((hosp) => {
      // -------------------------------------------------------------
      // STAGE 1: HARD ELIGIBILITY FILTER
      // -------------------------------------------------------------
      let isEligible = true;
      const eliminationReasons = [];

      // 1. Verification status check
      if (hosp.verification_status !== 'VERIFIED') {
        isEligible = false;
        eliminationReasons.push(
          `Hospital verification status is '${hosp.verification_status || 'UNVERIFIED'}' (Must be VERIFIED)`
        );
      }

      // 2. Emergency department diversion check
      if (hosp.ed_status === 'ON_DIVERSION') {
        isEligible = false;
        eliminationReasons.push('Emergency Department is currently on diversion');
      }

      // 3. Required clinical department check
      const requiredDept = category.requiredDepartment;
      const hasDept = hosp.departments?.some(
        (d) => d.name.toLowerCase() === requiredDept.toLowerCase() && d.isActive === true
      );
      if (!hasDept) {
        isEligible = false;
        eliminationReasons.push(
          `Required clinical department '${requiredDept}' is inactive or absent`
        );
      }

      // 4. Critical facility operational check (Non-negotiable)
      const requiredFacilities = category.requiredFacilities || [];
      const missingFacilities = [];
      requiredFacilities.forEach((reqFac) => {
        const fac = hosp.facilities?.find((f) => f.type === reqFac && f.isOperational === true);
        if (!fac) {
          missingFacilities.push(reqFac);
        }
      });

      if (missingFacilities.length > 0) {
        isEligible = false;
        eliminationReasons.push(
          `Non-negotiable critical facilities unavailable: ${missingFacilities.join(', ')}`
        );
      }

      // -------------------------------------------------------------
      // DISTANCE & TRAVEL TIME COMPUTATION
      // -------------------------------------------------------------
      let distanceKm = null;
      let estimatedTimeMinutes = null;
      let scoreDistance = null;

      if (hasCallerCoords) {
        distanceKm = calculateDistanceKm(
          userLocation.lat,
          userLocation.lon,
          hosp.coordinates?.lat,
          hosp.coordinates?.lon
        );
        estimatedTimeMinutes = estimateTravelTimeMinutes(distanceKm);

        scoreDistance = 10;
        if (distanceKm <= 3.0) scoreDistance = 100;
        else if (distanceKm <= 6.0) scoreDistance = 85;
        else if (distanceKm <= 10.0) scoreDistance = 70;
        else if (distanceKm <= 15.0) scoreDistance = 50;
        else if (distanceKm <= 25.0) scoreDistance = 30;
        else scoreDistance = 10;
      }

      // -------------------------------------------------------------
      // STAGE 2: MULTI-CRITERIA DECISION ANALYSIS (MCDA) SCORING
      // -------------------------------------------------------------

      // 1. Emergency Capability Score (Spatial: 20%, Non-Spatial: 25%)
      let scoreEmergCapability = 50;
      if (hosp.trauma_level === 1) scoreEmergCapability = 100;
      else if (hosp.trauma_level === 2) scoreEmergCapability = 80;
      else if (hosp.trauma_level === 3) scoreEmergCapability = 60;

      if (hosp.ed_status === 'CRITICAL_CAPACITY') {
        scoreEmergCapability *= 0.70; // High crowd load penalty
      }

      // 2. Department & Facility Match Score (Spatial: 25%, Non-Spatial: 30%)
      let scoreDeptFacility = 0;
      if (hasDept) scoreDeptFacility += 40; // 40 pts for active primary department

      if (requiredFacilities.length > 0) {
        const operationalCount = requiredFacilities.filter((reqFac) =>
          hosp.facilities?.some((f) => f.type === reqFac && f.isOperational === true)
        ).length;
        scoreDeptFacility += (operationalCount / requiredFacilities.length) * 60; // 60 pts for facilities
      } else {
        scoreDeptFacility += 60;
      }

      // 3. Doctor Availability Score (Spatial: 15%, Non-Spatial: 15%)
      // Unknown doctor data treated strictly as 0 confirmed availability (0 points)
      let scoreDoctors = 0;
      let confirmedDoctorsCount = 0;
      if (Array.isArray(hosp.doctorsOnDuty) && hosp.doctorsOnDuty.length > 0) {
        const relevantDocs = hosp.doctorsOnDuty.filter(
          (d) =>
            d.status === 'ON_DUTY' &&
            (d.specialty?.toLowerCase().includes(requiredDept.toLowerCase()) ||
              d.specialty?.toLowerCase().includes('emergency'))
        );
        confirmedDoctorsCount = relevantDocs.length;

        if (relevantDocs.length >= 2) scoreDoctors = 100;
        else if (relevantDocs.length === 1) scoreDoctors = 75;
        else if (hosp.doctorsOnDuty.some((d) => d.status === 'ON_CALL')) scoreDoctors = 40;
        else scoreDoctors = 0;
      } else {
        scoreDoctors = 0; // Unreported / unknown roster awards 0 points
      }

      // 4. Bed & ICU Availability Score (Spatial: 15%, Non-Spatial: 20%)
      // Unknown bed data treated strictly as 0 confirmed availability (0 points)
      let scoreBeds = 0;
      let confirmedAvailableIcu = 0;
      let confirmedAvailableGeneral = 0;
      if (hosp.beds && typeof hosp.beds === 'object') {
        const availIcu = typeof hosp.beds.availableIcu === 'number' ? hosp.beds.availableIcu : 0;
        const availVents =
          typeof hosp.beds.availableVentilators === 'number'
            ? hosp.beds.availableVentilators
            : 0;
        const availGen =
          typeof hosp.beds.availableGeneral === 'number' ? hosp.beds.availableGeneral : 0;
        confirmedAvailableIcu = availIcu;
        confirmedAvailableGeneral = availGen;

        if (availIcu >= 5) scoreBeds = 80;
        else if (availIcu >= 3) scoreBeds = 60;
        else if (availIcu >= 1) scoreBeds = 40;
        else scoreBeds = 0;

        if (availVents >= 3) scoreBeds += 20;
        else if (availVents >= 1) scoreBeds += 10;
      } else {
        scoreBeds = 0; // Unreported / unknown bed inventory awards 0 points
      }

      // 5. Ambulance Availability Score (Spatial: 10%, Non-Spatial: 10%)
      // Unknown ambulance data treated strictly as 0 confirmed availability (0 points)
      let scoreAmbulance = 0;
      let confirmedAls = 0;
      let confirmedBls = 0;
      if (hosp.ambulancesAvailable && typeof hosp.ambulancesAvailable === 'object') {
        const als =
          typeof hosp.ambulancesAvailable.als === 'number' ? hosp.ambulancesAvailable.als : 0;
        const bls =
          typeof hosp.ambulancesAvailable.bls === 'number' ? hosp.ambulancesAvailable.bls : 0;
        confirmedAls = als;
        confirmedBls = bls;

        if (als >= 2) scoreAmbulance = 100;
        else if (als === 1) scoreAmbulance = 80;
        else if (bls >= 2) scoreAmbulance = 60;
        else if (bls === 1) scoreAmbulance = 40;
        else scoreAmbulance = 0;
      } else {
        scoreAmbulance = 0; // Unreported / unknown fleet awards 0 points
      }

      // Composite Raw Score (0 - 100)
      let rawScore = 0;
      if (hasCallerCoords) {
        rawScore =
          scoreEmergCapability * RANKING_WEIGHTS.EMERGENCY_CAPABILITY +
          scoreDeptFacility * RANKING_WEIGHTS.DEPARTMENT_FACILITY_MATCH +
          scoreDoctors * RANKING_WEIGHTS.DOCTOR_AVAILABILITY +
          scoreBeds * RANKING_WEIGHTS.BED_ICU_AVAILABILITY +
          scoreDistance * RANKING_WEIGHTS.DISTANCE_TRAVEL_TIME +
          scoreAmbulance * RANKING_WEIGHTS.AMBULANCE_AVAILABILITY;
      } else {
        // Approved Non-Spatial MCDA Weights (30% Dept/Facility, 25% Emergency Capability, 20% Beds, 15% Doctors, 10% Ambulances)
        rawScore =
          scoreDeptFacility * NON_SPATIAL_RANKING_WEIGHTS.DEPARTMENT_FACILITY_MATCH +
          scoreEmergCapability * NON_SPATIAL_RANKING_WEIGHTS.EMERGENCY_CAPABILITY +
          scoreBeds * NON_SPATIAL_RANKING_WEIGHTS.BED_ICU_AVAILABILITY +
          scoreDoctors * NON_SPATIAL_RANKING_WEIGHTS.DOCTOR_AVAILABILITY +
          scoreAmbulance * NON_SPATIAL_RANKING_WEIGHTS.AMBULANCE_AVAILABILITY;
      }

      // -------------------------------------------------------------
      // STALE TELEMETRY HANDLING & CLASSIFICATION
      // -------------------------------------------------------------
      const lastUpdateEpoch = hosp.last_resource_update
        ? new Date(hosp.last_resource_update).getTime()
        : 0;
      const ageHours = lastUpdateEpoch ? (now - lastUpdateEpoch) / (1000 * 60 * 60) : 999;

      let resourceState = RESOURCE_AVAILABILITY_STATE.VERIFIED;
      let stalePenaltyApplied = false;
      let staleMultiplier = 1.0;

      if (!hosp.last_resource_update) {
        resourceState = RESOURCE_AVAILABILITY_STATE.UNKNOWN;
      } else if (ageHours > STALE_DATA_CONFIG.THRESHOLD_HOURS) {
        resourceState = RESOURCE_AVAILABILITY_STATE.STALE;
        stalePenaltyApplied = true;
        staleMultiplier = STALE_DATA_CONFIG.PENALTY_MULTIPLIER; // Approved 0.85 multiplier
      }

      let finalScore = parseFloat((rawScore * staleMultiplier).toFixed(1));

      // Ineligible hospitals in Stage 1 receive a final suitability score of 0
      if (!isEligible) {
        finalScore = 0;
      }

      return {
        ...hosp,
        isEligible,
        eliminationReasons,
        finalScore,
        rawScore: parseFloat(rawScore.toFixed(1)),
        stalePenaltyApplied,
        staleMultiplier,
        resourceState,
        telemetryAgeMinutes: Math.floor(ageHours * 60),
        distanceKm,
        estimatedTimeMinutes,
        rankingMode: hasCallerCoords ? 'SPATIAL_MCDA' : 'NON_SPATIAL_FALLBACK',
        scoreBreakdown: {
          emergencyCapability: parseFloat(scoreEmergCapability.toFixed(1)),
          departmentFacilityMatch: parseFloat(scoreDeptFacility.toFixed(1)),
          doctorAvailability: parseFloat(scoreDoctors.toFixed(1)),
          bedIcuAvailability: parseFloat(scoreBeds.toFixed(1)),
          distanceTravelTime: scoreDistance !== null ? parseFloat(scoreDistance.toFixed(1)) : null,
          ambulanceAvailability: parseFloat(scoreAmbulance.toFixed(1)),
        },
        confirmedResourceAvailability: {
          icuBeds: confirmedAvailableIcu,
          generalBeds: confirmedAvailableGeneral,
          doctorsOnDuty: confirmedDoctorsCount,
          alsAmbulances: confirmedAls,
          blsAmbulances: confirmedBls,
          isIcuConfirmed: confirmedAvailableIcu > 0,
          isDoctorConfirmed: confirmedDoctorsCount > 0,
          isAmbulanceConfirmed: confirmedAls + confirmedBls > 0,
        },
      };
    });

    // Partition into eligible recommendations and excluded institutions
    const eligibleHospitals = [];
    const excludedHospitals = [];

    evaluatedHospitals.forEach((hosp) => {
      if (hosp.isEligible) {
        eligibleHospitals.push(hosp);
      } else {
        excludedHospitals.push({
          id: hosp.id,
          name: hosp.name,
          verification_status: hosp.verification_status,
          ed_status: hosp.ed_status,
          trauma_level: hosp.trauma_level,
          address: hosp.address,
          coordinates: hosp.coordinates,
          isEligible: false,
          finalScore: 0,
          rawScore: hosp.rawScore,
          eliminationReasons: hosp.eliminationReasons,
          resourceState: hosp.resourceState,
          distanceKm: hosp.distanceKm,
          estimatedTimeMinutes: hosp.estimatedTimeMinutes,
        });
      }
    });

    // Sort eligible recommendations by finalScore descending
    eligibleHospitals.sort((a, b) => b.finalScore - a.finalScore);

    return {
      eligibleHospitals, // Only hospitals passing Stage 1! Ineligible hospitals strictly excluded from recommendations.
      excludedHospitals, // Separately returned with explicit reasons
      totalEvaluated: hospitals.length,
      eligibleCount: eligibleHospitals.length,
      excludedCount: excludedHospitals.length,
      rankingMode: hasCallerCoords ? 'SPATIAL_MCDA' : 'NON_SPATIAL_FALLBACK',
      categoryEvaluated: {
        id: category.id,
        name: category.name,
        requiredDepartment: category.requiredDepartment,
        requiredFacilities: category.requiredFacilities,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

const rankingService = new RankingService();
module.exports = rankingService;
