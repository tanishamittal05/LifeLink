/**
 * LifeLink - Emergency Routes
 * Public zero-registration SOS endpoints and operational status controls.
 */

const express = require('express');
const emergencyController = require('../controllers/emergencyController');
const { authMiddleware, optionalAuthMiddleware } = require('../middleware/authMiddleware');
const { sosLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Public Zero-Registration SOS Endpoint
router.post('/', sosLimiter, optionalAuthMiddleware, emergencyController.create);

// Public Ticket Tracker (Accessible with ticket number or emergency ID)
router.get('/:idOrTicketNumber', optionalAuthMiddleware, emergencyController.getById);

// Public/Semi-Public SOS lifecycle actions for active incident
router.post('/:id/select-hospital', optionalAuthMiddleware, emergencyController.selectHospital);
router.post('/:id/request-ambulance', optionalAuthMiddleware, emergencyController.requestAmbulance);
router.post('/:id/cancel', optionalAuthMiddleware, emergencyController.cancel);
router.patch('/:id/status', optionalAuthMiddleware, emergencyController.updateStatus);

// Protected Incident Listing (For dashboards and historical tracking)
router.get('/', authMiddleware, emergencyController.list);

module.exports = router;
