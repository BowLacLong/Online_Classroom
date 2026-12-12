const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { asyncHandler, AppError } = require('../utils/asyncHandler');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  studentCode: user.studentCode,
  bio: user.bio,
  createdAt: user.createdAt,
});

// @desc    Đăng ký tài khoản mới
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, studentCode } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Vui lòng điền đầy đủ họ tên, email và mật khẩu', 400);
  }

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    throw new AppError('Email này đã được đăng ký trong hệ thống', 400);
  }

  const allowedRole = role === 'teacher' ? 'teacher' : 'student';

  const user = await User.create({
    name,
    email,
    password,
    role: allowedRole,
    studentCode: studentCode || '',
  });

  res.status(201).json({
    success: true,
    message: 'Đăng ký tài khoản thành công',
    data: {
      user: sanitizeUser(user),
      token: generateToken(user._id),
    },
  });
});

// @desc    Đăng nhập hệ thống
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Vui lòng nhập email và mật khẩu', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    throw new AppError('Email hoặc mật khẩu không chính xác', 401);
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    throw new AppError('Email hoặc mật khẩu không chính xác', 401);
  }

  if (!user.isActive) {
    throw new AppError('Tài khoản của bạn đã bị khóa bởi quản trị viên', 403);
  }

  res.json({
    success: true,
    message: 'Đăng nhập thành công',
    data: {
      user: sanitizeUser(user),
      token: generateToken(user._id),
    },
  });
});

// @desc    Lấy thông tin người dùng hiện tại
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: sanitizeUser(req.user),
  });
});

// @desc    Cập nhật thông tin cá nhân
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio, studentCode, currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!user) {
    throw new AppError('Không tìm thấy tài khoản', 404);
  }

  if (name) user.name = name.trim();
  if (bio !== undefined) user.bio = bio;
  if (studentCode !== undefined) user.studentCode = studentCode;

  if (newPassword) {
    if (!currentPassword) {
      throw new AppError('Vui lòng nhập mật khẩu hiện tại để đổi mật khẩu', 400);
    }
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      throw new AppError('Mật khẩu hiện tại không chính xác', 400);
    }
    if (newPassword.length < 6) {
      throw new AppError('Mật khẩu mới phải có ít nhất 6 ký tự', 400);
    }
    user.password = newPassword;
  }

  await user.save();

  res.json({
    success: true,
    message: 'Cập nhật hồ sơ thành công',
    data: sanitizeUser(user),
  });
});

module.exports = { register, login, getMe, updateProfile };
