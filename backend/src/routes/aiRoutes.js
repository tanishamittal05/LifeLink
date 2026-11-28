/**
 * LifeLink - AI Routes
 */

const express = require('express');
const aiController = require('../controllers/aiController');
const { optionalAuthMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/triage', optionalAuthMiddleware, aiController.triage);
router.get('/forecast/beds', optionalAuthMiddleware, aiController.forecastBeds);

module.exports = router;
