/**
 * LifeLink - Doctor Routes
 */

const express = require('express');
const doctorController = require('../controllers/doctorController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.get('/', doctorController.getAll);
router.get('/hospital/:hospitalId', doctorController.getByHospital);
router.get('/:id', doctorController.getById);

// Update duty status: Doctor, Hospital Admin, or Super Admin
router.patch(
  '/:id/duty-status',
  authMiddleware,
  requireRole(ROLES.DOCTOR, ROLES.HOSPITAL_ADMIN, ROLES.SUPER_ADMIN),
  doctorController.updateDutyStatus
);

// Add doctor to roster: Hospital Admin of that hospital or Super Admin
router.post(
  '/',
  authMiddleware,
  requireRole(ROLES.HOSPITAL_ADMIN, ROLES.SUPER_ADMIN),
  doctorController.createDoctor
);

module.exports = router;
