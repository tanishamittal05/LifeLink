/**
 * LifeLink - Hospital Routes
 */

const express = require('express');
const hospitalController = require('../controllers/hospitalController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

// Public Discovery & Comparison
router.get('/', hospitalController.getAll);
router.get('/ranked', hospitalController.getRanked);
router.post('/compare', hospitalController.compare);
router.get('/:id', hospitalController.getById);

// Hospital Admin & Super Admin Telemetry Controls
router.patch(
  '/:id/beds',
  authMiddleware,
  requireRole(ROLES.HOSPITAL_ADMIN, ROLES.SUPER_ADMIN),
  hospitalController.updateBeds
);

router.patch(
  '/:id/ed-status',
  authMiddleware,
  requireRole(ROLES.HOSPITAL_ADMIN, ROLES.SUPER_ADMIN),
  hospitalController.updateEdStatus
);

// Super Admin Only: Verification Status
router.patch(
  '/:id/verification',
  authMiddleware,
  requireRole(ROLES.SUPER_ADMIN),
  hospitalController.updateVerification
);

module.exports = router;
