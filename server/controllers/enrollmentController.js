const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { asyncHandler, AppError } = require('../utils/asyncHandler');

// @desc    Sinh viên ghi danh vào khóa học
// @route   POST /api/enrollments/:courseId
// @access  Private/Student
const enrollCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404);
  }

  if (course.status !== 'open') {
    throw new AppError('Khóa học này hiện không mở ghi danh', 400);
  }

  const existing = await Enrollment.findOne({
    student: req.user._id,
    course: course._id,
  });

  if (existing) {
    throw new AppError('Bạn đã ghi danh khóa học này rồi', 400);
  }

  const enrollment = await Enrollment.create({
    student: req.user._id,
    course: course._id,
  });

  res.status(201).json({
    success: true,
    message: 'Ghi danh khóa học thành công',
    data: enrollment,
  });
});

// @desc    Sinh viên hủy ghi danh khóa học
// @route   DELETE /api/enrollments/:courseId
// @access  Private/Student
const unenrollCourse = asyncHandler(async (req, res) => {
  const enrollment = await Enrollment.findOneAndDelete({
    student: req.user._id,
    course: req.params.courseId,
  });

  if (!enrollment) {
    throw new AppError('Bạn chưa ghi danh khóa học này', 404);
  }

  res.json({
    success: true,
    message: 'Đã hủy ghi danh khóa học',
  });
});

// @desc    Lấy danh sách khóa học sinh viên đã ghi danh + tiến trình
// @route   GET /api/enrollments/my-courses
// @access  Private/Student
const getMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .populate({
      path: 'course',
      populate: [
        { path: 'category', select: 'name slug color' },
        { path: 'teacher', select: 'name email' },
      ],
    })
    .sort({ enrolledAt: -1 })
    .lean();

  const validEnrollments = enrollments.filter((e) => e.course);
  const courseIds = validEnrollments.map((e) => e.course._id);

  const [assignments, submissions] = await Promise.all([
    Assignment.find({ course: { $in: courseIds } }).lean(),
    Submission.find({ student: req.user._id, course: { $in: courseIds } }).lean(),
  ]);

  const data = validEnrollments.map((e) => {
    const courseAssignments = assignments.filter(
      (a) => a.course.toString() === e.course._id.toString()
    );
    const courseSubmissions = submissions.filter(
      (s) => s.course.toString() === e.course._id.toString()
    );
    return {
      ...e,
      totalMaterials: e.course.materials ? e.course.materials.length : 0,
      completedCount: e.completedMaterials ? e.completedMaterials.length : 0,
      assignmentCount: courseAssignments.length,
      submittedCount: courseSubmissions.length,
    };
  });

  res.json({ success: true, data });
});

// @desc    Đánh dấu hoàn thành / bỏ hoàn thành một tài liệu
// @route   PUT /api/enrollments/:courseId/progress/:materialId
// @access  Private/Student
const toggleMaterialProgress = asyncHandler(async (req, res) => {
  const { courseId, materialId } = req.params;

  const [course, enrollment] = await Promise.all([
    Course.findById(courseId),
    Enrollment.findOne({ student: req.user._id, course: courseId }),
  ]);

  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404);
  }
  if (!enrollment) {
    throw new AppError('Bạn cần ghi danh khóa học trước', 403);
  }

  const materialExists = course.materials.id(materialId);
  if (!materialExists) {
    throw new AppError('Không tìm thấy tài liệu trong khóa học', 404);
  }

  const idx = enrollment.completedMaterials.findIndex(
    (id) => id.toString() === materialId
  );

  if (idx === -1) {
    enrollment.completedMaterials.push(materialId);
  } else {
    enrollment.completedMaterials.splice(idx, 1);
  }

  const total = course.materials.length;
  enrollment.progress =
    total > 0 ? Math.round((enrollment.completedMaterials.length / total) * 100) : 0;
  enrollment.status = enrollment.progress === 100 && total > 0 ? 'completed' : 'active';

  await enrollment.save();

  res.json({
    success: true,
    message: 'Đã cập nhật tiến trình học tập',
    data: enrollment,
  });
});

// @desc    Giảng viên xem danh sách sinh viên đã ghi danh vào lớp
// @route   GET /api/enrollments/course/:courseId/students
// @access  Private/Teacher (Owner) or Admin
const getCourseStudents = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404);
  }

  if (
    req.user.role !== 'admin' &&
    course.teacher.toString() !== req.user._id.toString()
  ) {
    throw new AppError('Bạn không có quyền xem danh sách sinh viên của lớp này', 403);
  }

  const enrollments = await Enrollment.find({ course: course._id })
    .populate('student', 'name email studentCode isActive createdAt')
    .sort({ enrolledAt: -1 })
    .lean();

  res.json({ success: true, data: enrollments });
});

module.exports = {
  enrollCourse,
  unenrollCourse,
  getMyEnrollments,
  toggleMaterialProgress,
  getCourseStudents,
};
