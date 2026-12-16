const express = require('express');
const { getReports, getReportById, generateReport, deleteReport } = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getReports);
router.get('/:id', getReportById);
router.post('/generate', generateReport);
router.delete('/:id', authorize('admin', 'network_admin'), deleteReport);

module.exports = router;
