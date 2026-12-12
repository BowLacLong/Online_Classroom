const { AppError } = require('../utils/asyncHandler');

const notFound = (req, res, next) => {
  next(new AppError(`Không tìm thấy đường dẫn: ${req.originalUrl}`, 404));
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);
  let message = err.message || 'Đã xảy ra lỗi máy chủ';

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 404;
    message = 'Không tìm thấy dữ liệu với mã định danh được cung cấp';
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0];
    const fieldLabels = {
      email: 'Email',
      code: 'Mã khóa học',
      name: 'Tên',
      slug: 'Đường dẫn',
    };
    const label = fieldLabels[field] || field || 'Giá trị';
    message = `${label} đã tồn tại trong hệ thống`;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join('. ');
  }

  // Multer file size / upload error
  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Kích thước tệp tải lên vượt quá giới hạn 15MB';
    } else {
      message = `Lỗi tải tệp: ${err.message}`;
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
