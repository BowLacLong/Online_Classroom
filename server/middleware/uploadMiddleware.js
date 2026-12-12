const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { AppError } = require('../utils/asyncHandler');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadDir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname);
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 50);
    cb(null, `${Date.now()}-${baseName}${ext}`);
  },
});

const allowedExtensions = /\.(pdf|doc|docx|ppt|pptx|txt|zip|rar|png|jpg|jpeg)$/i;

const fileFilter = (req, file, cb) => {
  if (allowedExtensions.test(path.extname(file.originalname))) {
    cb(null, true);
  } else {
    cb(
      new AppError(
        'Định dạng tệp không được hỗ trợ. Vui lòng chọn PDF, DOC, DOCX, PPT, TXT, ZIP hoặc ảnh PNG/JPG',
        400
      )
    );
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 15 * 1024 * 1024 },
});

module.exports = upload;
