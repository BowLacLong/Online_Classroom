const Category = require('../models/Category');
const Course = require('../models/Course');
const { asyncHandler, AppError } = require('../utils/asyncHandler');

const toSlug = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// @desc    Lấy danh sách tất cả danh mục
// @route   GET /api/categories
// @access  Public
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();
  const counts = await Course.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = {};
  counts.forEach((c) => {
    if (c._id) countMap[c._id.toString()] = c.count;
  });

  const data = categories.map((cat) => ({
    ...cat,
    courseCount: countMap[cat._id.toString()] || 0,
  }));

  res.json({ success: true, data });
});

// @desc    Tạo danh mục khóa học mới
// @route   POST /api/categories
// @access  Private/Admin
const createCategory = asyncHandler(async (req, res) => {
  const { name, description, color } = req.body;
  if (!name || !name.trim()) {
    throw new AppError('Vui lòng nhập tên danh mục', 400);
  }

  const slug = toSlug(name);
  const exists = await Category.findOne({ $or: [{ name: name.trim() }, { slug }] });
  if (exists) {
    throw new AppError('Danh mục này đã tồn tại', 400);
  }

  const category = await Category.create({
    name: name.trim(),
    slug,
    description: description || '',
    color: color || '#4F46E5',
  });

  res.status(201).json({
    success: true,
    message: 'Tạo danh mục thành công',
    data: category,
  });
});

// @desc    Cập nhật danh mục
// @route   PUT /api/categories/:id
// @access  Private/Admin
const updateCategory = asyncHandler(async (req, res) => {
  const { name, description, color } = req.body;
  const category = await Category.findById(req.params.id);

  if (!category) {
    throw new AppError('Không tìm thấy danh mục', 404);
  }

  if (name && name.trim()) {
    category.name = name.trim();
    category.slug = toSlug(name);
  }
  if (description !== undefined) category.description = description;
  if (color) category.color = color;

  await category.save();

  res.json({
    success: true,
    message: 'Cập nhật danh mục thành công',
    data: category,
  });
});

// @desc    Xóa danh mục
// @route   DELETE /api/categories/:id
// @access  Private/Admin
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Không tìm thấy danh mục', 404);
  }

  const inUseCount = await Course.countDocuments({ category: category._id });
  if (inUseCount > 0) {
    throw new AppError(
      `Không thể xóa danh mục đang được ${inUseCount} khóa học sử dụng`,
      400
    );
  }

  await category.deleteOne();

  res.json({
    success: true,
    message: 'Đã xóa danh mục thành công',
  });
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
