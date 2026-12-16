const express = require('express');
const { getUsers, getUserById, createUser, updateUser, deleteUser } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);
router.use(authorize('admin', 'network_admin'));

router.route('/').get(getUsers).post(authorize('admin'), createUser);
router.route('/:id').get(getUserById).put(authorize('admin'), updateUser).delete(authorize('admin'), deleteUser);

module.exports = router;
