const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getAllUsers,
  toggleUserStatus,
  updateUserRole,
  getAllCoursesAdmin,
  updateCourseStatusAdmin,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect, authorize('admin'));

router.get('/stats', getDashboardStats);
router.get('/users', getAllUsers);
router.put('/users/:id/toggle-status', toggleUserStatus);
router.put('/users/:id/role', updateUserRole);
router.get('/courses', getAllCoursesAdmin);
router.put('/courses/:id/status', updateCourseStatusAdmin);

module.exports = router;
