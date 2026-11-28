import api from './api';

/**
 * Normalizes hospital response object from backend repository / ranking service
 */
const normalizeHospital = (hosp) => {
  if (!hosp) return null;
  return {
    ...hosp,
    suitabilityScore: hosp.finalScore ?? hosp.suitabilityScore ?? 0,
    drivingTimeMin: hosp.estimatedTimeMinutes ?? hosp.drivingTimeMin ?? null,
    distanceKm: hosp.distanceKm ?? null,
    staleStatus: hosp.resourceState || (hosp.stalePenaltyApplied ? 'STALE' : 'FRESH'),
    dataAgeHours:
      typeof hosp.telemetryAgeMinutes === 'number'
        ? Number((hosp.telemetryAgeMinutes / 60).toFixed(1))
        : 0.5,
    is_synthetic_data: true,
  };
};

export const hospitalService = {
  // Get all hospitals with optional filters (verification_status, ed_status, city)
  async getAll(filters = {}) {
    const response = await api.get('/hospitals', { params: filters });
    const list = response.data?.data || [];
    return list.map(normalizeHospital);
  },

  // Get single hospital by ID
  async getById(id) {
    const response = await api.get(`/hospitals/${id}`);
    const hosp = response.data?.data;
    if (!hosp) throw new Error(`Hospital '${id}' not found`);
    return normalizeHospital(hosp);
  },

  // Get ranked hospitals using Two-Stage algorithm
  async getRanked(userLocation = null, categoryId = 'cardiac') {
    const params = {};
    if (
      userLocation &&
      typeof userLocation.lat === 'number' &&
      typeof userLocation.lon === 'number' &&
      !isNaN(userLocation.lat) &&
      !isNaN(userLocation.lon)
    ) {
      params.lat = userLocation.lat;
      params.lon = userLocation.lon;
    }
    if (categoryId) {
      params.categoryId = categoryId;
    }

    const response = await api.get('/hospitals/ranked', { params });
    const payload = response.data?.data || {};

    const eligible = (payload.eligibleHospitals || []).map(normalizeHospital);
    const excluded = (payload.excludedHospitals || []).map(normalizeHospital);

    // Attach Two-Stage metadata for components needing exclusion details
    eligible.excludedHospitals = excluded;
    eligible.rankingMode = payload.rankingMode || 'NON_SPATIAL_FALLBACK';
    eligible.totalEvaluated = payload.totalEvaluated || eligible.length;
    eligible.eligibleCount = payload.eligibleCount || eligible.length;
    eligible.excludedCount = payload.excludedCount || excluded.length;
    eligible.categoryEvaluated = payload.categoryEvaluated || null;
    eligible.timestamp = payload.timestamp || new Date().toISOString();

    return eligible;
  },

  // Compare multiple hospitals by ID
  async compare(hospitalIds = []) {
    const response = await api.post('/hospitals/compare', { hospitalIds });
    const list = response.data?.data || [];
    return list.map(normalizeHospital);
  },

  // Hospital Admin: Update Bed Inventory & Ventilators
  async updateBeds(hospitalId, newBeds) {
    const response = await api.patch(`/hospitals/${hospitalId}/beds`, newBeds);
    return normalizeHospital(response.data?.data);
  },

  // Hospital Admin: Toggle Emergency Department Status
  async updateEdStatus(hospitalId, newStatus) {
    const response = await api.patch(`/hospitals/${hospitalId}/ed-status`, {
      ed_status: newStatus,
    });
    return normalizeHospital(response.data?.data);
  },

  // Super Admin: Verify / Reject Hospital
  async updateVerification(hospitalId, status) {
    const response = await api.patch(`/hospitals/${hospitalId}/verification`, {
      verification_status: status,
    });
    return normalizeHospital(response.data?.data);
  },
};
