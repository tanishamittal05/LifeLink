/**
 * LifeLink - Audit Log Routes (Super Admin)
 */

const express = require('express');
const auditLogRepository = require('../repositories/auditLogRepository');
const { authMiddleware } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants/roles');
const { formatSuccess } = require('../utils/responseFormatter');

const router = express.Router();

router.get(
  '/',
  authMiddleware,
  requireRole(ROLES.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const filters = {
        action: req.query.action,
        userId: req.query.userId,
        resourceType: req.query.resourceType,
        limit: req.query.limit,
      };
      const logs = await auditLogRepository.getAll(filters);
      return formatSuccess(res, 200, 'Audit logs retrieved successfully', logs);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
