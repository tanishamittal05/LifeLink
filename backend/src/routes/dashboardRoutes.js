/**
 * LifeLink - Dashboard Routes
 * Dedicated, role-protected dashboard endpoints for all five platform roles.
 */

const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

// Citizen User Dashboard
router.get(
  '/user',
  authMiddleware,
  requireRole(ROLES.USER, ROLES.SUPER_ADMIN),
  dashboardController.getUserDashboard
);

// Hospital Administrator Dashboard
router.get(
  '/hospital-admin',
  authMiddleware,
  requireRole(ROLES.HOSPITAL_ADMIN, ROLES.SUPER_ADMIN),
  dashboardController.getHospitalAdminDashboard
);

// Doctor Dashboard
router.get(
  '/doctor',
  authMiddleware,
  requireRole(ROLES.DOCTOR, ROLES.SUPER_ADMIN),
  dashboardController.getDoctorDashboard
);

// Ambulance Operator Dashboard
router.get(
  '/ambulance-operator',
  authMiddleware,
  requireRole(ROLES.AMBULANCE_OPERATOR, ROLES.SUPER_ADMIN),
  dashboardController.getAmbulanceOperatorDashboard
);

// Super Administrator Platform Dashboard
router.get(
  '/super-admin',
  authMiddleware,
  requireRole(ROLES.SUPER_ADMIN),
  dashboardController.getSuperAdminDashboard
);

module.exports = router;
