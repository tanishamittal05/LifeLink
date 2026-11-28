/**
 * LifeLink - Ambulance Controller
 */

const ambulanceService = require('../services/ambulanceService');
const { formatSuccess } = require('../utils/responseFormatter');

const ambulanceController = {
  async getAll(req, res, next) {
    try {
      const filters = {
        status: req.query.status,
        hospitalId: req.query.hospitalId,
        ambulanceType: req.query.ambulanceType,
      };
      const result = await ambulanceService.getAll(filters, req.user);
      return formatSuccess(res, 200, 'Ambulance fleet retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const guestToken = req.headers['x-guest-access-token'] || null;
      const result = await ambulanceService.getById(req.params.id, req.user, guestToken);
      return formatSuccess(res, 200, 'Ambulance details retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async updateStatus(req, res, next) {
    try {
      const { status, ...extraData } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await ambulanceService.updateStatus(
        req.params.id,
        status,
        extraData,
        req.user,
        ipAddress
      );
      return formatSuccess(res, 200, 'Ambulance status updated successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async dispatch(req, res, next) {
    try {
      const { emergencyId } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await ambulanceService.dispatchAmbulance(
        req.params.id,
        emergencyId,
        req.user,
        ipAddress
      );
      return formatSuccess(res, 200, 'Ambulance dispatched successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async simulateStep(req, res, next) {
    try {
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await ambulanceService.simulateStep(
        req.params.id,
        req.user,
        ipAddress
      );
      return formatSuccess(res, 200, 'Simulated movement step advanced successfully', result);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = ambulanceController;
