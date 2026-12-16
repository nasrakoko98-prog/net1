const express = require('express');
const {
  getSwitches,
  getSwitchById,
  createSwitch,
  updateSwitch,
  deleteSwitch,
  updateSwitchPort,
  addVlan,
  deleteVlan,
} = require('../controllers/switchController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getSwitches).post(authorize('admin', 'network_admin'), createSwitch);
router
  .route('/:id')
  .get(getSwitchById)
  .put(authorize('admin', 'network_admin'), updateSwitch)
  .delete(authorize('admin', 'network_admin'), deleteSwitch);

router.put('/:id/ports/:portNumber', authorize('admin', 'network_admin'), updateSwitchPort);
router.post('/:id/vlans', authorize('admin', 'network_admin'), addVlan);
router.delete('/:id/vlans/:vlanId', authorize('admin', 'network_admin'), deleteVlan);

module.exports = router;
