const User = require('../models/User');
const Course = require('../models/Course');
const Category = require('../models/Category');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { asyncHandler, AppError } = require('../utils/asyncHandler');

// @desc    Thống kê tổng quan hệ thống cho Admin
// @route   GET /api/admin/stats
// @access  Private/Admin
const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalStudents,
    totalTeachers,
    lockedUsers,
    totalCourses,
    openCourses,
    totalCategories,
    totalEnrollments,
    totalAssignments,
    totalSubmissions,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher' }),
    User.countDocuments({ isActive: false }),
    Course.countDocuments(),
    Course.countDocuments({ status: 'open' }),
    Category.countDocuments(),
    Enrollment.countDocuments(),
    Assignment.countDocuments(),
    Submission.countDocuments(),
  ]);

  res.json({
    success: true,
    data: {
      users: { total: totalUsers, students: totalStudents, teachers: totalTeachers, locked: lockedUsers },
      courses: { total: totalCourses, open: openCourses },
      categories: totalCategories,
      enrollments: totalEnrollments,
      assignments: totalAssignments,
      submissions: totalSubmissions,
    },
  });
});

// @desc    Lấy danh sách tất cả người dùng
// @route   GET /api/admin/users
// @access  Private/Admin
const getAllUsers = asyncHandler(async (req, res) => {
  const { search, role, isActive } = req.query;
  const filter = {};

  if (role) filter.role = role;
  if (isActive === 'true') filter.isActive = true;
  if (isActive === 'false') filter.isActive = false;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { studentCode: { $regex: search, $options: 'i' } },
    ];
  }

  const users = await User.find(filter).select('-password').sort({ createdAt: -1 }).lean();

  res.json({ success: true, data: users });
});

// @desc    Khóa hoặc mở khóa tài khoản người dùng
// @route   PUT /api/admin/users/:id/toggle-status
// @access  Private/Admin
const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new AppError('Không tìm thấy người dùng', 404);
  }

  if (user._id.toString() === req.user._id.toString()) {
    throw new AppError('Không thể tự khóa tài khoản quản trị đang đăng nhập', 400);
  }

  user.isActive = !user.isActive;
  await user.save();

  res.json({
    success: true,
    message: user.isActive ? 'Đã mở khóa tài khoản thành công' : 'Đã khóa tài khoản thành công',
    data: user,
  });
});

// @desc    Cập nhật vai trò người dùng
// @route   PUT /api/admin/users/:id/role
// @access  Private/Admin
const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['admin', 'teacher', 'student'].includes(role)) {
    throw new AppError('Vai trò không hợp lệ', 400);
  }

  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new AppError('Không tìm thấy người dùng', 404);
  }

  if (user._id.toString() === req.user._id.toString() && role !== 'admin') {
    throw new AppError('Không thể tự hạ quyền của tài khoản đang đăng nhập', 400);
  }

  user.role = role;
  await user.save();

  res.json({
    success: true,
    message: 'Đã cập nhật vai trò người dùng',
    data: user,
  });
});

// @desc    Quản lý danh sách khóa học toàn hệ thống
// @route   GET /api/admin/courses
// @access  Private/Admin
const getAllCoursesAdmin = asyncHandler(async (req, res) => {
  const { search, category, status } = req.query;
  const filter = {};
  if (category) filter.category = category;
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
    ];
  }

  const courses = await Course.find(filter)
    .populate('category', 'name slug color')
    .populate('teacher', 'name email isActive')
    .sort({ createdAt: -1 })
    .lean();

  const courseIds = courses.map((c) => c._id);
  const enrollCounts = await Enrollment.aggregate([
    { $match: { course: { $in: courseIds } } },
    { $group: { _id: '$course', count: { $sum: 1 } } },
  ]);
  const enrollMap = Object.fromEntries(enrollCounts.map((e) => [e._id.toString(), e.count]));

  const data = courses.map((c) => ({
    ...c,
    materialCount: c.materials ? c.materials.length : 0,
    enrollmentCount: enrollMap[c._id.toString()] || 0,
  }));

  res.json({ success: true, data });
});

// @desc    Admin cập nhật trạng thái khóa học
// @route   PUT /api/admin/courses/:id/status
// @access  Private/Admin
const updateCourseStatusAdmin = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['open', 'closed', 'draft'].includes(status)) {
    throw new AppError('Trạng thái khóa học không hợp lệ', 400);
  }

  const course = await Course.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  )
    .populate('category', 'name slug color')
    .populate('teacher', 'name email');

  if (!course) {
    throw new AppError('Không tìm thấy khóa học', 404);
  }

  res.json({
    success: true,
    message: 'Đã cập nhật trạng thái khóa học',
    data: course,
  });
});

module.exports = {
  getDashboardStats,
  getAllUsers,
  toggleUserStatus,
  updateUserRole,
  getAllCoursesAdmin,
  updateCourseStatusAdmin,
};
