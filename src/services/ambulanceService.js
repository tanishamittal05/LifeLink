/**
 * LifeLink - Ambulance Service
 * Connects to backend ambulance API routes for fleet telemetry, status progression, dispatch, and demo simulation.
 */

import api from './api';

export const ambulanceService = {
  /**
   * Get all ambulances (with optional filters)
   * GET /api/v1/ambulances
   */
  async getAll(filters = {}) {
    const response = await api.get('/ambulances', { params: filters });
    return response.data?.data || [];
  },

  /**
   * Get ambulance by ID
   * GET /api/v1/ambulances/:id
   */
  async getById(id) {
    const response = await api.get(`/ambulances/${id}`);
    return response.data?.data;
  },

  /**
   * Update ambulance status (ACCEPTED, ON_THE_WAY, ARRIVED, PATIENT_PICKED_UP, HOSPITAL_REACHED, COMPLETED, AVAILABLE)
   * PATCH /api/v1/ambulances/:id/status
   */
  async updateStatus(id, status, extraData = {}) {
    const response = await api.patch(`/ambulances/${id}/status`, { status, ...extraData });
    return response.data?.data;
  },

  /**
   * Dispatch ambulance to an emergency ticket
   * POST /api/v1/ambulances/:id/dispatch
   */
  async dispatchAmbulance(id, emergencyId) {
    const response = await api.post(`/ambulances/${id}/dispatch`, { emergencyId });
    return response.data?.data;
  },

  /**
   * Advance vehicle movement by one simulation waypoint step
   * POST /api/v1/ambulances/:id/simulate-step
   */
  async simulateStep(id) {
    const response = await api.post(`/ambulances/${id}/simulate-step`);
    return response.data?.data;
  },
};

export default ambulanceService;
