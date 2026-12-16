const express = require('express');
const { getMonitoringData, triggerTelemetrySample } = require('../controllers/monitoringController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/', getMonitoringData);
router.post('/sample', triggerTelemetrySample);

module.exports = router;
