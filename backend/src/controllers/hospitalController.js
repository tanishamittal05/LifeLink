/**
 * LifeLink - Hospital Controller
 */

const hospitalService = require('../services/hospitalService');
const { formatSuccess } = require('../utils/responseFormatter');

const hospitalController = {
  async getAll(req, res, next) {
    try {
      const filters = {
        verification_status: req.query.verification_status,
        ed_status: req.query.ed_status,
        city: req.query.city,
      };
      const result = await hospitalService.getAll(filters);
      return formatSuccess(res, 200, 'Hospitals retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async getRanked(req, res, next) {
    try {
      const lat = req.query.lat !== undefined && req.query.lat !== '' ? parseFloat(req.query.lat) : null;
      const lon = req.query.lon !== undefined && req.query.lon !== '' ? parseFloat(req.query.lon) : null;
      const userLocation =
        lat !== null && lon !== null && !isNaN(lat) && !isNaN(lon)
          ? { lat, lon }
          : null;
      const categoryId = req.query.categoryId || 'cardiac';

      const result = await hospitalService.getRanked(userLocation, categoryId);
      return formatSuccess(res, 200, 'Ranked hospitals calculated successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async compare(req, res, next) {
    try {
      const { hospitalIds } = req.body;
      const result = await hospitalService.compare(hospitalIds);
      return formatSuccess(res, 200, 'Hospital comparison data retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const result = await hospitalService.getById(req.params.id);
      return formatSuccess(res, 200, 'Hospital details retrieved successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async updateBeds(req, res, next) {
    try {
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await hospitalService.updateBeds(
        req.params.id,
        req.body,
        req.user,
        ipAddress
      );
      return formatSuccess(res, 200, 'Hospital bed inventory updated successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async updateEdStatus(req, res, next) {
    try {
      const { ed_status } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await hospitalService.updateEdStatus(
        req.params.id,
        ed_status,
        req.user,
        ipAddress
      );
      return formatSuccess(res, 200, 'Hospital ED status updated successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async updateVerification(req, res, next) {
    try {
      const { verification_status } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await hospitalService.updateVerification(
        req.params.id,
        verification_status,
        req.user,
        ipAddress
      );
      return formatSuccess(res, 200, 'Hospital verification status updated successfully', result);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = hospitalController;
