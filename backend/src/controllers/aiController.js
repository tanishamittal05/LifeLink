/**
 * LifeLink - AI Controller
 */

const aiService = require('../services/aiService');
const { formatSuccess } = require('../utils/responseFormatter');

const aiController = {
  async triage(req, res, next) {
    try {
      const { symptoms, duration } = req.body;
      const result = await aiService.triageSymptoms(symptoms, duration);
      return formatSuccess(res, 200, 'Triage analysis completed successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async forecastBeds(req, res, next) {
    try {
      const hours = req.query.hours ? parseInt(req.query.hours, 10) : 24;
      const result = await aiService.getBedForecast(hours);
      return formatSuccess(res, 200, 'Bed demand forecast calculated successfully', result);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = aiController;
