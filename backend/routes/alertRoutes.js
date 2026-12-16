const express = require('express');
const {
  getAlerts,
  createAlert,
  acknowledgeAlert,
  resolveAlert,
  acknowledgeAllAlerts,
  deleteAlert,
} = require('../controllers/alertController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.put('/acknowledge-all', authorize('admin', 'network_admin'), acknowledgeAllAlerts);
router.route('/').get(getAlerts).post(authorize('admin', 'network_admin'), createAlert);
router.put('/:id/acknowledge', authorize('admin', 'network_admin'), acknowledgeAlert);
router.put('/:id/resolve', authorize('admin', 'network_admin'), resolveAlert);
router.delete('/:id', authorize('admin', 'network_admin'), deleteAlert);

module.exports = router;
