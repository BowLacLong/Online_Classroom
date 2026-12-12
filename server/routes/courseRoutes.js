const express = require('express');
const router = express.Router();
const {
  getCourses,
  getTeacherCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addMaterial,
  deleteMaterial,
} = require('../controllers/courseController');
const { protect, optionalProtect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/teacher/my-courses', protect, authorize('teacher', 'admin'), getTeacherCourses);

router
  .route('/')
  .get(optionalProtect, getCourses)
  .post(protect, authorize('teacher', 'admin'), createCourse);

router
  .route('/:id')
  .get(optionalProtect, getCourseById)
  .put(protect, authorize('teacher', 'admin'), updateCourse)
  .delete(protect, authorize('teacher', 'admin'), deleteCourse);

router.post(
  '/:id/materials',
  protect,
  authorize('teacher', 'admin'),
  upload.single('file'),
  addMaterial
);
router.delete(
  '/:id/materials/:materialId',
  protect,
  authorize('teacher', 'admin'),
  deleteMaterial
);

module.exports = router;
