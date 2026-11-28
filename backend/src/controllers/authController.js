/**
 * LifeLink - Authentication Controller
 * Handles incoming auth HTTP requests and formats responses.
 */

const authService = require('../services/authService');
const { formatSuccess } = require('../utils/responseFormatter');

const authController = {
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await authService.login(email, password, ipAddress);
      return formatSuccess(res, 200, 'Login successful', result);
    } catch (error) {
      next(error);
    }
  },

  async register(req, res, next) {
    try {
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await authService.register(req.body, ipAddress);
      return formatSuccess(res, 201, 'User account registered successfully', result);
    } catch (error) {
      next(error);
    }
  },

  async logout(req, res, next) {
    try {
      const token = req.token;
      const ipAddress = req.ip || req.connection.remoteAddress;
      await authService.logout(token, req.user, ipAddress);
      return formatSuccess(res, 200, 'Logged out successfully. Token invalidated.');
    } catch (error) {
      next(error);
    }
  },

  async getMe(req, res, next) {
    try {
      const user = await authService.getMe(req.user.id);
      return formatSuccess(res, 200, 'User profile retrieved successfully', user);
    } catch (error) {
      next(error);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const ipAddress = req.ip || req.connection.remoteAddress;
      const updatedUser = await authService.updateProfile(req.user.id, req.body, ipAddress);
      return formatSuccess(res, 200, 'Profile updated successfully', updatedUser);
    } catch (error) {
      next(error);
    }
  },

  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;
      const result = await authService.forgotPassword(email, ipAddress);
      return formatSuccess(res, 200, result.message, result);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = authController;
