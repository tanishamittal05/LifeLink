/**
 * LifeLink - Frontend Dashboard Service
 * Interacts with backend dedicated role-based dashboard telemetry and audit logs.
 */

import api from './api';

export const dashboardService = {
  /**
   * Citizen User Dashboard
   * GET /api/v1/dashboard/user
   */
  async getUserDashboard() {
    const response = await api.get('/dashboard/user');
    return response.data?.data;
  },

  /**
   * Hospital Administrator Dashboard
   * GET /api/v1/dashboard/hospital-admin
   */
  async getHospitalAdminDashboard(hospitalId = null) {
    const params = hospitalId ? { hospitalId } : {};
    const response = await api.get('/dashboard/hospital-admin', { params });
    return response.data?.data;
  },

  /**
   * Doctor Dashboard
   * GET /api/v1/dashboard/doctor
   */
  async getDoctorDashboard(doctorId = null, hospitalId = null) {
    const params = {};
    if (doctorId) params.doctorId = doctorId;
    if (hospitalId) params.hospitalId = hospitalId;
    const response = await api.get('/dashboard/doctor', { params });
    return response.data?.data;
  },

  /**
   * Ambulance Operator Dashboard
   * GET /api/v1/dashboard/ambulance-operator
   */
  async getAmbulanceOperatorDashboard(ambulanceId = null) {
    const params = ambulanceId ? { ambulanceId } : {};
    const response = await api.get('/dashboard/ambulance-operator', { params });
    return response.data?.data;
  },

  /**
   * Super Administrator Platform Dashboard
   * GET /api/v1/dashboard/super-admin
   */
  async getSuperAdminDashboard() {
    const response = await api.get('/dashboard/super-admin');
    return response.data?.data;
  },

  /**
   * Platform Audit Logs (Super Admin)
   * GET /api/v1/audit-logs
   */
  async getAuditLogs(filters = {}) {
    const response = await api.get('/audit-logs', { params: filters });
    return response.data?.data || [];
  },
};

export default dashboardService;
