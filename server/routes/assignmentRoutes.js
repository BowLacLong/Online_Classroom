const express = require('express');
const router = express.Router();
const {
  getAssignmentsByCourse,
  createAssignment,
  deleteAssignment,
  submitAssignment,
  getAssignmentSubmissions,
  gradeSubmission,
  getMySubmissions,
} = require('../controllers/assignmentController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/my-submissions', protect, authorize('student'), getMySubmissions);
router
  .route('/course/:courseId')
  .get(protect, getAssignmentsByCourse)
  .post(protect, authorize('teacher', 'admin'), upload.single('attachment'), createAssignment);

router.delete('/:id', protect, authorize('teacher', 'admin'), deleteAssignment);
router.post('/:id/submit', protect, authorize('student'), upload.single('file'), submitAssignment);
router.get('/:id/submissions', protect, authorize('teacher', 'admin'), getAssignmentSubmissions);
router.put(
  '/submissions/:submissionId/grade',
  protect,
  authorize('teacher', 'admin'),
  gradeSubmission
);

module.exports = router;
