/**
 * LifeLink - Emergency Assistance Service
 * Connects frontend to backend /api/v1/emergencies REST API and manages guest tokens.
 */

import api, { setGuestAccessToken, clearGuestAccessToken } from './api';

export const emergencyService = {
  /**
   * Initiate emergency (zero mandatory registration)
   * Supports authenticated citizen users and anonymous guests.
   * If anonymous, the backend generates and returns guestAccessToken.
   */
  async createEmergency(requestData) {
    const payload = {
      categoryId:
        requestData.categoryId ||
        (requestData.category ? requestData.category.toLowerCase().replace(/ emergencies?| & neurological|road accidents & /gi, '').trim() : 'other'),
      callerPhone: requestData.callerPhone || null,
      callerName: requestData.callerName || 'Emergency Caller',
      location: {
        address: requestData.location?.address || null,
        lat: typeof requestData.location?.lat === 'number' ? requestData.location.lat : null,
        lon: typeof requestData.location?.lon === 'number' ? requestData.location.lon : null,
        acquisitionMode: requestData.location?.acquisitionMode || 'UNKNOWN',
      },
      patientDetails: requestData.patientDetails || {},
      notes: requestData.notes || requestData.patientDetails?.description || '',
      notifyFamily: Boolean(requestData.notifyFamily),
    };

    const response = await api.post('/emergencies', payload);
    const data = response.data?.data || response.data;

    // Persist session-scoped guest emergency access token if returned
    if (data.guestAccessToken) {
      setGuestAccessToken(data.guestAccessToken);
    }

    return data;
  },

  /**
   * Get single emergency by ticket number or ID
   */
  async getByTicket(ticketNumber) {
    const response = await api.get(`/emergencies/${encodeURIComponent(ticketNumber)}`);
    return response.data?.data || response.data;
  },

  async getById(id) {
    const response = await api.get(`/emergencies/${encodeURIComponent(id)}`);
    return response.data?.data || response.data;
  },

  /**
   * Select receiving hospital for active emergency
   */
  async selectHospital(emergencyId, hospitalId) {
    const response = await api.post(`/emergencies/${encodeURIComponent(emergencyId)}/select-hospital`, {
      hospitalId,
    });
    return response.data?.data || response.data;
  },

  /**
   * Request ambulance dispatch for active emergency
   */
  async requestAmbulance(emergencyId, ambulanceType = 'ALS') {
    const response = await api.post(`/emergencies/${encodeURIComponent(emergencyId)}/request-ambulance`, {
      ambulanceType,
    });
    return response.data?.data || response.data;
  },

  /**
   * Cancel an emergency
   */
  async cancelEmergency(emergencyId, reason = 'Cancelled by user / caller') {
    const response = await api.post(`/emergencies/${encodeURIComponent(emergencyId)}/cancel`, {
      reason,
    });
    clearGuestAccessToken();
    return response.data?.data || response.data;
  },

  /**
   * Operational status transitions.
   * Note: Requesters cannot advance operational statuses directly.
   * Enforced on backend by roleMiddleware.
   */
  async updateStatus(id, newStatus, extraData = {}) {
    const response = await api.patch(`/emergencies/${encodeURIComponent(id)}/status`, {
      status: newStatus,
      ...extraData,
    });
    return response.data?.data || response.data;
  },

  /**
   * Get active emergencies (authenticated users or dashboards)
   */
  async getActive(filters = {}) {
    try {
      const response = await api.get('/emergencies', { params: filters });
      const list = response.data?.data || response.data || [];
      return Array.isArray(list)
        ? list.filter((e) => e.status !== 'COMPLETED' && e.status !== 'CANCELLED')
        : [];
    } catch {
      return [];
    }
  },

  /**
   * Get all emergencies (authenticated users or dashboards)
   */
  async getAll(filters = {}) {
    try {
      const response = await api.get('/emergencies', { params: filters });
      const list = response.data?.data || response.data || [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  },
};
