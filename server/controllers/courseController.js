const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { asyncHandler, AppError } = require('../utils/asyncHandler');

const verifyCourseOwnership = (course, user) => {
  if (user.role === 'admin') return true;
  return course.teacher.toString() === user._id.toString();
};

// @desc    Lấy danh sách khóa học đang mở (Public)
// @route   GET /api/courses
// @access  Public (Optional Auth)
const getCourses = asyncHandler(async (req, res) => {
  const { search, category, level, status } = req.query;
  const filter = {};

  filter.status = status || 'open';
  if (category) filter.category = category;
  if (level) filter.level = level;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const courses = await Course.find(filter)
    .populate('category', 'name slug color')
    .populate('teacher', 'name email bio')
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);
  const enrollCounts = await Enrollment.aggregate([
    { $match: { course: { $in: courseIds } } },
    { $group: { _id: '$course', count: { $sum: 1 } } },
  ]);
  const enrollMap = {};
  enrollCounts.forEach((e) => {
    enrollMap[e._id.toString()] = e.count;
  });

  let myEnrollMap = {};
  if (req.user) {
    const myEnrollments = await Enrollment.find({
      student: req.user._id,
      course: { $in: courseIds },
    }).lean();
    myEnrollments.forEach((e) => {
      myEnrollMap[e.course.toString()] = e;
    });
  }

  const data = courses.map((c) => {
    const myEnroll = myEnrollMap[c._id.toString()];
    return {
      ...c,
      materialCount: c.materials ? c.materials.length : 0,
      enrollmentCount: enrollMap[c._id.toString()] || 0,
      isEnrolled: Boolean(myEnroll),
      myProgress: myEnroll ? myEnroll.progress : 0,
    };
  });

  res.json({ success: true, data });
});

// @desc    Lấy danh sách khóa học của giảng viên đang đăng nhập
// @route   GET /api/courses/teacher/my-courses
// @access  Private/Teacher
const getTeacherCourses = asyncHandler(async (req, res) => {
  const courses = await Course.find({ teacher: req.user._id })
    .populate('category', 'name slug color')
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);

  const [enrollCounts, assignCounts] = await Promise.all([
    Enrollment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]),
    Assignment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: '$course', count: { $sum: 1 } } },
    ]),
  ]);

  const enrollMap = Object.fromEntries(enrollCounts.map((e) => [e._id.toString(), e.count]));
  const assignMap = Object.fromEntries(assignCounts.map((a) => [a._id.toString(), a.count]));

  const data = courses.map((c) => ({
    ...c,
    materialCount: c.materials ? c.materials.length : 0,
    enrollmentCount: enrollMap[c._id.toString()] || 0,
    assignmentCount: assignMap[c._id.toString()] || 0,
  }));

  res.json({ success: true, data });
});

// @desc    Xem chi tiết một khóa học
// @route   GET /api/courses/:id
// @access  Public (Optional Auth)
const getCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id)
    .populate('category', 'name slug color')
    .populate('teacher', 'name email bio')
    .lean();

  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404);
  }

  const enrollmentCount = await Enrollment.countDocuments({ course: course._id });
  const assignmentCount = await Assignment.countDocuments({ course: course._id });

  let myEnrollment = null;
  if (req.user) {
    myEnrollment = await Enrollment.findOne({
      student: req.user._id,
      course: course._id,
    }).lean();
  }

  const isOwnerOrAdmin =
    req.user &&
    (req.user.role === 'admin' || course.teacher._id.toString() === req.user._id.toString());

  // Ẩn nội dung chi tiết bài giảng nếu là khách chưa ghi danh (chỉ hiện tiêu đề & loại tài liệu để xem trước)
  const canViewMaterials = Boolean(myEnrollment) || isOwnerOrAdmin;
  const materials = (course.materials || [])
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((m) =>
      canViewMaterials
        ? m
        : {
            _id: m._id,
            title: m.title,
            type: m.type,
            description: m.description,
            order: m.order,
            locked: true,
          }
    );

  res.json({
    success: true,
    data: {
      ...course,
      materials,
      enrollmentCount,
      assignmentCount,
      isEnrolled: Boolean(myEnrollment),
      myEnrollment,
    },
  });
});

// @desc    Tạo khóa học mới
// @route   POST /api/courses
// @access  Private/Teacher
const createCourse = asyncHandler(async (req, res) => {
  const { title, code, description, category, level, status, thumbnail } = req.body;

  if (!title || !code || !description || !category) {
    throw new AppError('Vui lòng điền đầy đủ tên, mã lớp, danh mục và mô tả khóa học', 400);
  }

  const course = await Course.create({
    title,
    code: code.toUpperCase().trim(),
    description,
    category,
    teacher: req.user._id,
    level: level || 'Cơ bản',
    status: status || 'open',
    thumbnail: thumbnail || '',
  });

  const populated = await Course.findById(course._id)
    .populate('category', 'name slug color')
    .populate('teacher', 'name email');

  res.status(201).json({
    success: true,
    message: 'Tạo khóa học thành công',
    data: populated,
  });
});

// @desc    Cập nhật khóa học
// @route   PUT /api/courses/:id
// @access  Private/Teacher (Owner) or Admin
const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404);
  }

  if (!verifyCourseOwnership(course, req.user)) {
    throw new AppError('Bạn không có quyền chỉnh sửa khóa học này', 403);
  }

  const { title, code, description, category, level, status, thumbnail } = req.body;
  if (title) course.title = title;
  if (code) course.code = code.toUpperCase().trim();
  if (description) course.description = description;
  if (category) course.category = category;
  if (level) course.level = level;
  if (status) course.status = status;
  if (thumbnail !== undefined) course.thumbnail = thumbnail;

  await course.save();

  const updated = await Course.findById(course._id)
    .populate('category', 'name slug color')
    .populate('teacher', 'name email');

  res.json({
    success: true,
    message: 'Cập nhật khóa học thành công',
    data: updated,
  });
});

// @desc    Xóa khóa học
// @route   DELETE /api/courses/:id
// @access  Private/Teacher (Owner) or Admin
const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404);
  }

  if (!verifyCourseOwnership(course, req.user)) {
    throw new AppError('Bạn không có quyền xóa khóa học này', 403);
  }

  await Promise.all([
    Enrollment.deleteMany({ course: course._id }),
    Assignment.deleteMany({ course: course._id }),
    Submission.deleteMany({ course: course._id }),
    course.deleteOne(),
  ]);

  res.json({
    success: true,
    message: 'Đã xóa khóa học và toàn bộ dữ liệu liên quan',
  });
});

// @desc    Thêm tài liệu vào khóa học (PDF / Video link / Bài đọc)
// @route   POST /api/courses/:id/materials
// @access  Private/Teacher (Owner)
const addMaterial = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404);
  }

  if (!verifyCourseOwnership(course, req.user)) {
    throw new AppError('Bạn không có quyền thêm tài liệu vào khóa học này', 403);
  }

  const { title, type, description, fileUrl, videoUrl, content, order } = req.body;

  if (!title || !type) {
    throw new AppError('Vui lòng nhập tiêu đề và chọn loại tài liệu', 400);
  }

  let resolvedFileUrl = fileUrl || '';
  let resolvedFileName = '';
  if (req.file) {
    resolvedFileUrl = `/uploads/${req.file.filename}`;
    resolvedFileName = req.file.originalname;
  }

  if (type === 'pdf' && !resolvedFileUrl) {
    throw new AppError('Vui lòng tải lên tệp PDF hoặc nhập đường dẫn PDF', 400);
  }
  if (type === 'video' && !videoUrl) {
    throw new AppError('Vui lòng nhập đường dẫn video bài giảng', 400);
  }
  if (type === 'reading' && !content) {
    throw new AppError('Vui lòng nhập nội dung bài đọc', 400);
  }

  course.materials.push({
    title,
    type,
    description: description || '',
    fileUrl: resolvedFileUrl,
    fileName: resolvedFileName,
    videoUrl: videoUrl || '',
    content: content || '',
    order: order !== undefined ? Number(order) : course.materials.length + 1,
  });

  await course.save();

  // Cập nhật lại phần trăm tiến trình của các sinh viên đã ghi danh
  const enrollments = await Enrollment.find({ course: course._id });
  const totalMaterials = course.materials.length;
  await Promise.all(
    enrollments.map((enrollment) => {
      const completedCount = enrollment.completedMaterials.length;
      enrollment.progress = totalMaterials > 0 ? Math.round((completedCount / totalMaterials) * 100) : 0;
      enrollment.status = enrollment.progress === 100 && totalMaterials > 0 ? 'completed' : 'active';
      return enrollment.save();
    })
  );

  res.status(201).json({
    success: true,
    message: 'Đã thêm tài liệu vào khóa học',
    data: course.materials[course.materials.length - 1],
  });
});

// @desc    Xóa tài liệu khỏi khóa học
// @route   DELETE /api/courses/:id/materials/:materialId
// @access  Private/Teacher (Owner)
const deleteMaterial = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404);
  }

  if (!verifyCourseOwnership(course, req.user)) {
    throw new AppError('Bạn không có quyền xóa tài liệu này', 403);
  }

  const material = course.materials.id(req.params.materialId);
  if (!material) {
    throw new AppError('Không tìm thấy tài liệu', 404);
  }

  material.deleteOne();
  await course.save();

  // Cập nhật lại progress cho sinh viên
  const enrollments = await Enrollment.find({ course: course._id });
  const totalMaterials = course.materials.length;
  await Promise.all(
    enrollments.map((enrollment) => {
      enrollment.completedMaterials = enrollment.completedMaterials.filter(
        (mId) => mId.toString() !== req.params.materialId
      );
      enrollment.progress =
        totalMaterials > 0
          ? Math.round((enrollment.completedMaterials.length / totalMaterials) * 100)
          : 0;
      enrollment.status = enrollment.progress === 100 && totalMaterials > 0 ? 'completed' : 'active';
      return enrollment.save();
    })
  );

  res.json({
    success: true,
    message: 'Đã xóa tài liệu thành công',
  });
});

module.exports = {
  getCourses,
  getTeacherCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addMaterial,
  deleteMaterial,
};
