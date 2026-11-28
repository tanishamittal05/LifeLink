/**
 * LifeLink - Ambulance Routes
 */

const express = require('express');
const ambulanceController = require('../controllers/ambulanceController');
const { authMiddleware, optionalAuthMiddleware } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.get('/', optionalAuthMiddleware, ambulanceController.getAll);
router.get('/:id', optionalAuthMiddleware, ambulanceController.getById);

// Mission dispatch and status updates
router.patch(
  '/:id/status',
  authMiddleware,
  requireRole(ROLES.AMBULANCE_OPERATOR, ROLES.HOSPITAL_ADMIN, ROLES.SUPER_ADMIN),
  ambulanceController.updateStatus
);

router.post(
  '/:id/dispatch',
  authMiddleware,
  requireRole(ROLES.AMBULANCE_OPERATOR, ROLES.HOSPITAL_ADMIN, ROLES.SUPER_ADMIN),
  ambulanceController.dispatch
);

// Demonstration movement simulator step
router.post('/:id/simulate-step', optionalAuthMiddleware, ambulanceController.simulateStep);

module.exports = router;
