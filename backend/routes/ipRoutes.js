const express = require('express');
const {
  getIpAddresses,
  createIpAddress,
  updateIpAddress,
  deleteIpAddress,
} = require('../controllers/ipController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getIpAddresses).post(authorize('admin', 'network_admin'), createIpAddress);
router
  .route('/:id')
  .put(authorize('admin', 'network_admin'), updateIpAddress)
  .delete(authorize('admin', 'network_admin'), deleteIpAddress);

module.exports = router;
