/**
 * LifeLink - Doctor Service
 * Connects to backend doctor API routes for roster lookups, duty status toggles, and roster management.
 */

import api from './api';

export const doctorService = {
  /**
   * Get all doctors (with optional filters)
   * GET /api/v1/doctors
   */
  async getAll(filters = {}) {
    const response = await api.get('/doctors', { params: filters });
    return response.data?.data || [];
  },

  /**
   * Get doctors by hospital ID
   * GET /api/v1/doctors/hospital/:hospitalId
   */
  async getByHospital(hospitalId) {
    const response = await api.get(`/doctors/hospital/${hospitalId}`);
    return response.data?.data || [];
  },

  /**
   * Get doctor by ID
   * GET /api/v1/doctors/:id
   */
  async getById(id) {
    const response = await api.get(`/doctors/${id}`);
    return response.data?.data;
  },

  /**
   * Toggle doctor duty status (ON_DUTY, ON_CALL, IN_SURGERY, OFF_DUTY)
   * PATCH /api/v1/doctors/:id/duty-status
   */
  async updateDutyStatus(id, dutyStatus) {
    const response = await api.patch(`/doctors/${id}/duty-status`, { dutyStatus });
    return response.data?.data;
  },

  /**
   * Add a new doctor to a hospital roster (Hospital Admin or Super Admin)
   * POST /api/v1/doctors
   */
  async createDoctor(doctorData) {
    const response = await api.post('/doctors', doctorData);
    return response.data?.data;
  },
};

export default doctorService;
