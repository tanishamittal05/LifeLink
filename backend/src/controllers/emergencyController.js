/**
 * LifeLink - Emergency Controller
 * Handles emergency dispatch HTTP actions.
 */

const emergencyService = require('../services/emergencyService');
const { formatSuccess } = require('../utils/responseFormatter');

const emergencyController = {
  async create(req, res, next) {
    try {
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await emergencyService.createEmergency(req.body, req.user, ipAddress);
      return formatSuccess(res, 201, 'Emergency SOS initiated successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const guestToken = req.headers['x-guest-access-token'] || null;
      const result = await emergencyService.getEmergency(
        req.params.idOrTicketNumber,
        req.user,
        guestToken
      );
      return formatSuccess(res, 200, 'Emergency details retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async updateStatus(req, res, next) {
    try {
      const { status, ...extraData } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await emergencyService.updateStatus(
        req.params.id,
        status,
        extraData,
        req.user,
        ipAddress
      );
      return formatSuccess(res, 200, 'Emergency status updated successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async selectHospital(req, res, next) {
    try {
      const { hospitalId } = req.body;
      const guestToken = req.headers['x-guest-access-token'] || null;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await emergencyService.selectHospital(
        req.params.id,
        hospitalId,
        req.user,
        guestToken,
        ipAddress
      );
      return formatSuccess(res, 200, 'Destination hospital selected successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async requestAmbulance(req, res, next) {
    try {
      const { ambulanceType } = req.body;
      const guestToken = req.headers['x-guest-access-token'] || null;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await emergencyService.requestAmbulance(
        req.params.id,
        ambulanceType,
        req.user,
        guestToken,
        ipAddress
      );
      return formatSuccess(res, 200, 'Ambulance requested and dispatched successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async cancel(req, res, next) {
    try {
      const { reason } = req.body;
      const guestToken = req.headers['x-guest-access-token'] || null;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await emergencyService.cancelEmergency(
        req.params.id,
        reason,
        req.user,
        guestToken,
        ipAddress
      );
      return formatSuccess(res, 200, 'Emergency ticket cancelled successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async list(req, res, next) {
    try {
      const filters = {
        status: req.query.status,
        categoryId: req.query.categoryId,
        limit: req.query.limit,
      };
      const result = await emergencyService.listEmergencies(filters, req.user);
      return formatSuccess(res, 200, 'Emergencies retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = emergencyController;
