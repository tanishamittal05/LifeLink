/**
 * LifeLink - Doctor Controller
 */

const doctorService = require('../services/doctorService');
const { formatSuccess } = require('../utils/responseFormatter');

const doctorController = {
  async getAll(req, res, next) {
    try {
      const result = await doctorService.getAll();
      return formatSuccess(res, 200, 'Doctors roster retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const result = await doctorService.getById(req.params.id);
      return formatSuccess(res, 200, 'Doctor profile retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async getByHospital(req, res, next) {
    try {
      const result = await doctorService.getByHospital(req.params.hospitalId);
      return formatSuccess(res, 200, 'Hospital doctors roster retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async updateDutyStatus(req, res, next) {
    try {
      const { dutyStatus } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await doctorService.updateDutyStatus(
        req.params.id,
        dutyStatus,
        req.user,
        ipAddress
      );
      return formatSuccess(res, 200, 'Doctor duty status updated successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async createDoctor(req, res, next) {
    try {
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await doctorService.createDoctor(req.body, req.user, ipAddress);
      return formatSuccess(res, 201, 'Doctor added to roster successfully', result);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = doctorController;
