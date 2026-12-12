const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { asyncHandler, AppError } = require('../utils/asyncHandler');

// @desc    Lấy danh sách bài tập của một khóa học
// @route   GET /api/assignments/course/:courseId
// @access  Private (Enrolled Student / Course Teacher / Admin)
const getAssignmentsByCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404);
  }

  const isTeacherOrAdmin =
    req.user.role === 'admin' || course.teacher.toString() === req.user._id.toString();

  if (!isTeacherOrAdmin) {
    const enrolled = await Enrollment.findOne({
      student: req.user._id,
      course: course._id,
    });
    if (!enrolled) {
      throw new AppError('Vui lòng ghi danh khóa học để xem bài tập', 403);
    }
  }

  const assignments = await Assignment.find({ course: course._id })
    .sort({ dueDate: 1 })
    .lean();

  if (isTeacherOrAdmin) {
    const submissions = await Submission.find({ course: course._id }).lean();
    const data = assignments.map((a) => {
      const subs = submissions.filter((s) => s.assignment.toString() === a._id.toString());
      return {
        ...a,
        submissionCount: subs.length,
        gradedCount: subs.filter((s) => s.status === 'graded').length,
      };
    });
    return res.json({ success: true, data });
  }

  const mySubs = await Submission.find({
    course: course._id,
    student: req.user._id,
  }).lean();
  const subMap = Object.fromEntries(mySubs.map((s) => [s.assignment.toString(), s]));

  const data = assignments.map((a) => ({
    ...a,
    mySubmission: subMap[a._id.toString()] || null,
  }));

  res.json({ success: true, data });
});

// @desc    Giảng viên tạo bài tập mới cho khóa học
// @route   POST /api/assignments/course/:courseId
// @access  Private/Teacher (Owner)
const createAssignment = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404);
  }

  if (
    req.user.role !== 'admin' &&
    course.teacher.toString() !== req.user._id.toString()
  ) {
    throw new AppError('Bạn không có quyền tạo bài tập cho khóa học này', 403);
  }

  const { title, description, dueDate, maxScore } = req.body;
  if (!title || !description || !dueDate) {
    throw new AppError('Vui lòng điền tiêu đề, yêu cầu và hạn nộp bài tập', 400);
  }

  const assignment = await Assignment.create({
    course: course._id,
    teacher: req.user._id,
    title,
    description,
    dueDate,
    maxScore: maxScore ? Number(maxScore) : 10,
    attachmentUrl: req.file ? `/uploads/${req.file.filename}` : '',
    attachmentName: req.file ? req.file.originalname : '',
  });

  res.status(201).json({
    success: true,
    message: 'Tạo bài tập thành công',
    data: assignment,
  });
});

// @desc    Xóa bài tập
// @route   DELETE /api/assignments/:id
// @access  Private/Teacher (Owner) or Admin
const deleteAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    throw new AppError('Không tìm thấy bài tập', 404);
  }

  if (
    req.user.role !== 'admin' &&
    assignment.teacher.toString() !== req.user._id.toString()
  ) {
    throw new AppError('Bạn không có quyền xóa bài tập này', 403);
  }

  await Promise.all([
    Submission.deleteMany({ assignment: assignment._id }),
    assignment.deleteOne(),
  ]);

  res.json({
    success: true,
    message: 'Đã xóa bài tập thành công',
  });
});

// @desc    Sinh viên nộp bài tập (text hoặc upload file)
// @route   POST /api/assignments/:id/submit
// @access  Private/Student
const submitAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) {
    throw new AppError('Không tìm thấy bài tập', 404);
  }

  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: assignment.course,
  });
  if (!enrollment) {
    throw new AppError('Bạn phải ghi danh khóa học mới có thể nộp bài tập', 403);
  }

  const { textContent } = req.body;
  const hasFile = Boolean(req.file);
  const hasText = Boolean(textContent && textContent.trim());

  if (!hasFile && !hasText) {
    throw new AppError('Vui lòng nhập nội dung bài làm hoặc đính kèm tệp', 400);
  }

  let submission = await Submission.findOne({
    assignment: assignment._id,
    student: req.user._id,
  });

  if (submission) {
    if (submission.status === 'graded') {
      throw new AppError('Bài tập đã được giảng viên chấm điểm, không thể nộp lại', 400);
    }
    if (hasText) submission.textContent = textContent.trim();
    if (hasFile) {
      submission.fileUrl = `/uploads/${req.file.filename}`;
      submission.fileName = req.file.originalname;
    }
    submission.submittedAt = new Date();
    await submission.save();
  } else {
    submission = await Submission.create({
      assignment: assignment._id,
      course: assignment.course,
      student: req.user._id,
      textContent: hasText ? textContent.trim() : '',
      fileUrl: hasFile ? `/uploads/${req.file.filename}` : '',
      fileName: hasFile ? req.file.originalname : '',
    });
  }

  res.status(201).json({
    success: true,
    message: 'Nộp bài tập thành công',
    data: submission,
  });
});

// @desc    Giảng viên xem tất cả bài nộp của một bài tập
// @route   GET /api/assignments/:id/submissions
// @access  Private/Teacher (Owner) or Admin
const getAssignmentSubmissions = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id).populate(
    'course',
    'title code teacher'
  );
  if (!assignment) {
    throw new AppError('Không tìm thấy bài tập', 404);
  }

  if (
    req.user.role !== 'admin' &&
    assignment.teacher.toString() !== req.user._id.toString()
  ) {
    throw new AppError('Bạn không có quyền xem bài nộp của bài tập này', 403);
  }

  const [submissions, enrollments] = await Promise.all([
    Submission.find({ assignment: assignment._id })
      .populate('student', 'name email studentCode')
      .sort({ submittedAt: -1 })
      .lean(),
    Enrollment.find({ course: assignment.course._id })
      .populate('student', 'name email studentCode')
      .lean(),
  ]);

  const submittedIds = new Set(submissions.map((s) => s.student._id.toString()));
  const unsubmittedStudents = enrollments
    .map((e) => e.student)
    .filter((st) => st && !submittedIds.has(st._id.toString()));

  res.json({
    success: true,
    data: {
      assignment,
      submissions,
      unsubmittedStudents,
    },
  });
});

// @desc    Giảng viên chấm điểm bài nộp
// @route   PUT /api/assignments/submissions/:submissionId/grade
// @access  Private/Teacher (Owner)
const gradeSubmission = asyncHandler(async (req, res) => {
  const submission = await Submission.findById(req.params.submissionId).populate('assignment');
  if (!submission) {
    throw new AppError('Không tìm thấy bài nộp', 404);
  }

  const assignment = submission.assignment;
  if (
    req.user.role !== 'admin' &&
    assignment.teacher.toString() !== req.user._id.toString()
  ) {
    throw new AppError('Bạn không có quyền chấm bài tập này', 403);
  }

  const { score, feedback } = req.body;
  const numericScore = Number(score);

  if (score === undefined || score === '' || Number.isNaN(numericScore)) {
    throw new AppError('Vui lòng nhập điểm số hợp lệ', 400);
  }
  if (numericScore < 0 || numericScore > assignment.maxScore) {
    throw new AppError(`Điểm phải nằm trong khoảng từ 0 đến ${assignment.maxScore}`, 400);
  }

  submission.score = numericScore;
  submission.feedback = feedback || '';
  submission.status = 'graded';
  submission.gradedAt = new Date();

  await submission.save();

  const populated = await Submission.findById(submission._id).populate(
    'student',
    'name email studentCode'
  );

  res.json({
    success: true,
    message: 'Chấm điểm bài tập thành công',
    data: populated,
  });
});

// @desc    Sinh viên xem lịch sử bài nộp và điểm số của mình
// @route   GET /api/assignments/my-submissions
// @access  Private/Student
const getMySubmissions = asyncHandler(async (req, res) => {
  const submissions = await Submission.find({ student: req.user._id })
    .populate('assignment', 'title maxScore dueDate')
    .populate('course', 'title code')
    .sort({ submittedAt: -1 })
    .lean();

  res.json({ success: true, data: submissions });
});

module.exports = {
  getAssignmentsByCourse,
  createAssignment,
  deleteAssignment,
  submitAssignment,
  getAssignmentSubmissions,
  gradeSubmission,
  getMySubmissions,
};
