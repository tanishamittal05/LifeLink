/**
 * LifeLink - Dashboard Controller
 * Serves role-protected dashboard telemetry for all 5 platform roles.
 */

const dashboardService = require('../services/dashboardService');
const { formatSuccess } = require('../utils/responseFormatter');

const dashboardController = {
  async getUserDashboard(req, res, next) {
    try {
      const result = await dashboardService.getUserDashboard(req.user.id);
      return formatSuccess(res, 200, 'Citizen dashboard retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async getHospitalAdminDashboard(req, res, next) {
    try {
      const isSuperAdmin = req.user.role === 'SUPER_ADMIN';
      const requestedHospitalId = req.query.hospitalId;

      if (requestedHospitalId && !isSuperAdmin && requestedHospitalId !== req.user.hospitalId) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot access dashboard telemetry for other hospitals.',
        });
      }

      const targetHospitalId = isSuperAdmin ? (requestedHospitalId || req.user.hospitalId) : req.user.hospitalId;
      if (!targetHospitalId) {
        return res.status(400).json({
          success: false,
          message: 'No hospital ID associated with this account or provided in query.',
        });
      }

      const result = await dashboardService.getHospitalAdminDashboard(targetHospitalId);
      return formatSuccess(res, 200, 'Hospital admin dashboard retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async getDoctorDashboard(req, res, next) {
    try {
      const isSuperAdmin = req.user.role === 'SUPER_ADMIN';
      const requestedDoctorId = req.query.doctorId;

      if (requestedDoctorId && !isSuperAdmin && requestedDoctorId !== req.user.doctorId) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot access dashboard telemetry for other doctors.',
        });
      }

      const targetDoctorId = isSuperAdmin ? (requestedDoctorId || req.user.doctorId) : req.user.doctorId;
      if (!targetDoctorId) {
        return res.status(400).json({
          success: false,
          message: 'No doctor ID associated with this account or provided in query.',
        });
      }

      const targetHospitalId = isSuperAdmin ? req.query.hospitalId || req.user.hospitalId : req.user.hospitalId;
      const result = await dashboardService.getDoctorDashboard(targetDoctorId, targetHospitalId);
      return formatSuccess(res, 200, 'Doctor dashboard retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async getAmbulanceOperatorDashboard(req, res, next) {
    try {
      const isSuperAdmin = req.user.role === 'SUPER_ADMIN';
      const requestedAmbulanceId = req.query.ambulanceId;

      if (requestedAmbulanceId && !isSuperAdmin && requestedAmbulanceId !== req.user.ambulanceId) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You cannot access dashboard telemetry for other ambulances.',
        });
      }

      const targetAmbulanceId = isSuperAdmin ? (requestedAmbulanceId || req.user.ambulanceId) : req.user.ambulanceId;
      if (!targetAmbulanceId) {
        return res.status(400).json({
          success: false,
          message: 'No ambulance ID associated with this account or provided in query.',
        });
      }

      const result = await dashboardService.getAmbulanceOperatorDashboard(targetAmbulanceId);
      return formatSuccess(res, 200, 'Ambulance operator dashboard retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async getSuperAdminDashboard(req, res, next) {
    try {
      const result = await dashboardService.getSuperAdminDashboard();
      return formatSuccess(res, 200, 'Super admin platform telemetry retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = dashboardController;
