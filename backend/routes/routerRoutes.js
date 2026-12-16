const express = require('express');
const {
  getRouters,
  getRouterById,
  createRouter,
  updateRouter,
  deleteRouter,
  addInterface,
  updateInterface,
  deleteInterface,
} = require('../controllers/routerController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getRouters).post(authorize('admin', 'network_admin'), createRouter);
router
  .route('/:id')
  .get(getRouterById)
  .put(authorize('admin', 'network_admin'), updateRouter)
  .delete(authorize('admin', 'network_admin'), deleteRouter);

router.post('/:id/interfaces', authorize('admin', 'network_admin'), addInterface);
router.put('/:id/interfaces/:ifaceId', authorize('admin', 'network_admin'), updateInterface);
router.delete('/:id/interfaces/:ifaceId', authorize('admin', 'network_admin'), deleteInterface);

module.exports = router;
