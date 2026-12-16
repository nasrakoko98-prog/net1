const express = require('express');
const {
  getDevices,
  getDeviceById,
  createDevice,
  updateDevice,
  deleteDevice,
  pingDevice,
  getTopology,
} = require('../controllers/deviceController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.get('/topology', getTopology);
router.route('/').get(getDevices).post(authorize('admin', 'network_admin'), createDevice);
router
  .route('/:id')
  .get(getDeviceById)
  .put(authorize('admin', 'network_admin'), updateDevice)
  .delete(authorize('admin', 'network_admin'), deleteDevice);
router.post('/:id/ping', pingDevice);

module.exports = router;
