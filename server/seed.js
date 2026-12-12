require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const Course = require('./models/Course');
const Enrollment = require('./models/Enrollment');
const Assignment = require('./models/Assignment');
const Submission = require('./models/Submission');

const createSamplePdf = (filePath, titleText, bodyLines) => {
  const clean = (str) =>
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[()\\]/g, '');

  const lines = [clean(titleText), '', ...bodyLines.map(clean)];
  let textOps = 'BT\n/F1 16 Tf\n50 760 Td\n';
  lines.forEach((line, idx) => {
    if (idx === 1) {
      textOps += '/F1 11 Tf\n0 -24 Td\n';
    } else if (idx > 1) {
      textOps += '0 -18 Td\n';
    }
    textOps += `(${line}) Tj\n`;
  });
  textOps += 'ET';

  const objects = [];
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n'
  );
  objects.push(
    `4 0 obj\n<< /Length ${Buffer.byteLength(textOps, 'utf8')} >>\nstream\n${textOps}\nendstream\nendobj\n`
  );
  objects.push(
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  );

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  fs.writeFileSync(filePath, pdf, 'utf8');
};

const seedData = async () => {
  await connectDB();

  const uploadDir = path.join(__dirname, 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  createSamplePdf(
    path.join(uploadDir, 'sample-mern-syllabus.pdf'),
    'De cuong mon hoc: Phat trien Ung dung Web MERN Stack',
    [
      '1. Muc tieu hoc phan: Xay dung he thong Full-stack voi MongoDB, Express, React, Node.js.',
      '2. Noi dung chinh:',
      '   - Tuan 1-2: Node.js, Express.js va kien truc RESTful API',
      '   - Tuan 3-4: MongoDB, Mongoose Schema va Validation',
      '   - Tuan 5-6: Xac thuc JWT va Phan quyen RBAC (Admin, Teacher, Student)',
      '   - Tuan 7-9: React Functional Components, Hooks, Context API va Tailwind CSS',
      '3. Danh gia: Bai tap thuc hanh (40%) + Do an cuoi ky (60%).',
    ]
  );

  createSamplePdf(
    path.join(uploadDir, 'sample-mongodb-indexing.pdf'),
    'Tai lieu MongoDB: Thiet ke Schema va Indexing',
    [
      '1. Embedding vs Referencing trong thiet ke co so du lieu tai lieu.',
      '2. Su dung Compound Index de toi uu truy van va rang buoc duy nhat.',
      '3. Aggregation Pipeline: $match, $group, $lookup, $project.',
    ]
  );

  await Promise.all([
    Submission.deleteMany({}),
    Assignment.deleteMany({}),
    Enrollment.deleteMany({}),
    Course.deleteMany({}),
    Category.deleteMany({}),
    User.deleteMany({}),
  ]);

  const users = await User.create([
    {
      name: 'Quản trị viên Hệ thống',
      email: 'admin@classroom.vn',
      password: '123456',
      role: 'admin',
      isActive: true,
      bio: 'Quản trị viên nền tảng Lớp học Trực tuyến',
    },
    {
      name: 'TS. Nguyễn Văn Minh',
      email: 'giangvien1@classroom.vn',
      password: '123456',
      role: 'teacher',
      isActive: true,
      bio: 'Giảng viên bộ môn Công nghệ Web & Hệ thống phân tán',
    },
    {
      name: 'ThS. Trần Thị Lan Anh',
      email: 'giangvien2@classroom.vn',
      password: '123456',
      role: 'teacher',
      isActive: true,
      bio: 'Giảng viên Khoa học Dữ liệu & Kỹ thuật Phần mềm',
    },
    {
      name: 'Lê Hoàng Nam',
      email: 'sinhvien1@classroom.vn',
      password: '123456',
      role: 'student',
      studentCode: 'SV2026001',
      isActive: true,
      bio: 'Sinh viên năm 3 ngành Kỹ thuật Phần mềm',
    },
    {
      name: 'Phạm Minh Thư',
      email: 'sinhvien2@classroom.vn',
      password: '123456',
      role: 'student',
      studentCode: 'SV2026002',
      isActive: true,
      bio: 'Sinh viên ngành Công nghệ Thông tin',
    },
    {
      name: 'Võ Quốc Bảo',
      email: 'sinhvien3@classroom.vn',
      password: '123456',
      role: 'student',
      studentCode: 'SV2026003',
      isActive: true,
    },
    {
      name: 'Nguyễn Tạm Khóa',
      email: 'locked@classroom.vn',
      password: '123456',
      role: 'student',
      studentCode: 'SV2026999',
      isActive: false,
    },
  ]);

  const [, teacher1, teacher2, student1, student2, student3] = users;

  const categories = await Category.create([
    {
      name: 'Lập trình Web',
      slug: 'lap-trinh-web',
      description: 'Các khóa học về HTML, CSS, JavaScript, React, Node.js và MERN Stack.',
      color: '#4F46E5',
    },
    {
      name: 'Cơ sở dữ liệu',
      slug: 'co-so-du-lieu',
      description: 'Thiết kế dữ liệu quan hệ SQL và NoSQL với MongoDB.',
      color: '#0EA5E9',
    },
    {
      name: 'Trí tuệ nhân tạo',
      slug: 'tri-tue-nhan-tao',
      description: 'Nhập môn Machine Learning, Deep Learning và xử lý dữ liệu.',
      color: '#10B981',
    },
    {
      name: 'Kỹ thuật phần mềm',
      slug: 'ky-thuat-phan-mem',
      description: 'Quy trình phát triển phần mềm, kiểm thử và DevOps.',
      color: '#F59E0B',
    },
  ]);

  const [catWeb, catDb, catAi, catSe] = categories;

  const courses = await Course.create([
    {
      title: 'Phát triển Ứng dụng Web với MERN Stack',
      code: 'WEB301',
      description:
        'Khóa học thực chiến xây dựng hệ thống web hoàn chỉnh bằng MongoDB, Express.js, React.js và Node.js, tích hợp xác thực JWT và phân quyền theo vai trò.',
      category: catWeb._id,
      teacher: teacher1._id,
      level: 'Trung cấp',
      status: 'open',
      materials: [
        {
          title: 'Đề cương chi tiết môn học MERN Stack (PDF)',
          type: 'pdf',
          description: 'Tài liệu đề cương, lộ trình 9 tuần và tiêu chí đánh giá học phần.',
          fileUrl: '/uploads/sample-mern-syllabus.pdf',
          fileName: 'sample-mern-syllabus.pdf',
          order: 1,
        },
        {
          title: 'Video bài giảng: Tổng quan kiến trúc MERN Stack',
          type: 'video',
          description: 'Video hướng dẫn luồng dữ liệu từ React Frontend qua Express API tới MongoDB.',
          videoUrl: 'https://www.youtube.com/watch?v=7CqJlxBYj-M',
          order: 2,
        },
        {
          title: 'Bài đọc: Chuẩn thiết kế RESTful API & Xử lý lỗi',
          type: 'reading',
          description: 'Hướng dẫn tách lớp Routes, Controllers, Models và Error Handling middleware.',
          content:
            'Trong Express.js, việc tách biệt rõ ràng giữa Routes (định tuyến), Controllers (xử lý logic nghiệp vụ) và Models (định nghĩa lược đồ dữ liệu Mongoose) giúp mã nguồn dễ bảo trì và mở rộng.\n\n1. Routes: Chỉ chịu trách nhiệm ánh xạ HTTP Method + URL tới Controller tương ứng và gắn Middleware bảo vệ (protect, authorize).\n2. Controllers: Nhận dữ liệu từ req, tương tác với Model, và trả về JSON chuẩn hóa.\n3. Error Middleware: Bắt toàn bộ lỗi tập trung qua hàm next(err), xử lý lỗi Mongoose CastError, ValidationError và Duplicate Key (11000) nhất quán.',
          order: 3,
        },
      ],
    },
    {
      title: 'Hệ quản trị Cơ sở dữ liệu NoSQL & MongoDB',
      code: 'DB204',
      description:
        'Nắm vững thiết kế Document Schema với Mongoose, tối ưu hóa truy vấn bằng Index và xử lý phân tích dữ liệu với Aggregation Pipeline.',
      category: catDb._id,
      teacher: teacher1._id,
      level: 'Cơ bản',
      status: 'open',
      materials: [
        {
          title: 'Slide: Thiết kế Schema và Indexing trong MongoDB',
          type: 'pdf',
          description: 'So sánh mô hình nhúng (Embedding) và tham chiếu (Referencing).',
          fileUrl: '/uploads/sample-mongodb-indexing.pdf',
          fileName: 'sample-mongodb-indexing.pdf',
          order: 1,
        },
        {
          title: 'Bài đọc: Tìm hiểu Aggregation Pipeline',
          type: 'reading',
          description: 'Các giai đoạn $match, $group, $lookup thường dùng trong thực tế.',
          content:
            'Aggregation Pipeline trong MongoDB xử lý dữ liệu qua chuỗi các stage nối tiếp nhau.\n\n- $match: Lọc document ngay đầu pipeline để tận dụng Index.\n- $group: Gom nhóm theo khóa (ví dụ theo courseId) để đếm số lượng sinh viên ghi danh.\n- $lookup: Thực hiện phép nối dữ liệu giữa các collection khi cần tổng hợp báo cáo.',
          order: 2,
        },
      ],
    },
    {
      title: 'Nhập môn Học máy và Khoa học Dữ liệu',
      code: 'AI102',
      description:
        'Trang bị nền tảng về hồi quy, phân lớp, chuẩn hóa dữ liệu và đánh giá mô hình Machine Learning trên các bài toán thực tiễn.',
      category: catAi._id,
      teacher: teacher2._id,
      level: 'Cơ bản',
      status: 'open',
      materials: [
        {
          title: 'Video: Giới thiệu Machine Learning cho người mới bắt đầu',
          type: 'video',
          description: 'Phân biệt Supervised Learning, Unsupervised Learning và Reinforcement Learning.',
          videoUrl: 'https://www.youtube.com/watch?v=GwIo3gDZCVQ',
          order: 1,
        },
        {
          title: 'Bài đọc: Quy trình 6 bước xây dựng mô hình ML',
          type: 'reading',
          description: 'Từ thu thập dữ liệu, làm sạch, trích xuất đặc trưng đến kiểm thử.',
          content:
            'Một dự án Học máy tiêu chuẩn gồm 6 bước cốt lõi:\n1. Xác định bài toán và chỉ số đánh giá (Accuracy, F1-score, RMSE).\n2. Thu thập và khám phá dữ liệu (EDA).\n3. Tiền xử lý và chia tập Train/Validation/Test.\n4. Huấn luyện mô hình cơ sở (Baseline).\n5. Tinh chỉnh siêu tham số.\n6. Triển khai và giám sát mô hình.',
          order: 2,
        },
      ],
    },
    {
      title: 'Kiểm thử và Đảm bảo Chất lượng Phần mềm',
      code: 'SE401',
      description:
        'Phương pháp luận kiểm thử phần mềm hiện đại: Unit Test, Integration Test, End-to-End Test và quy trình CI/CD.',
      category: catSe._id,
      teacher: teacher2._id,
      level: 'Nâng cao',
      status: 'open',
      materials: [
        {
          title: 'Bài đọc: Kim tự tháp kiểm thử (Testing Pyramid)',
          type: 'reading',
          description: 'Cân bằng giữa Unit Test, Integration Test và UI Test.',
          content:
            'Kim tự tháp kiểm thử khuyến nghị số lượng lớn Unit Test chạy nhanh ở tầng đáy, vừa phải Integration Test ở tầng giữa để kiểm chứng API + Database, và một tập hợp nhỏ End-to-End Test cho các luồng nghiệp vụ quan trọng nhất.',
          order: 1,
        },
      ],
    },
  ]);

  const [courseWeb, courseDb, courseAi] = courses;

  const assignments = await Assignment.create([
    {
      course: courseWeb._id,
      teacher: teacher1._id,
      title: 'Bài tập 1: Thiết kế Schema MongoDB cho Lớp học Trực tuyến',
      description:
        'Hãy mô tả cấu trúc các collection Users, Courses, Enrollments, Assignments và quan hệ tham chiếu giữa chúng.',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      maxScore: 10,
    },
    {
      course: courseWeb._id,
      teacher: teacher1._id,
      title: 'Bài tập 2: Xây dựng Middleware xác thực JWT & Phân quyền',
      description:
        'Viết middleware kiểm tra Bearer Token và phân quyền 3 vai trò Admin, Teacher, Student. Nộp mã nguồn hoặc tóm tắt giải pháp.',
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      maxScore: 10,
    },
    {
      course: courseDb._id,
      teacher: teacher1._id,
      title: 'Thực hành truy vấn Aggregation Pipeline',
      description:
        'Viết câu lệnh aggregate thống kê số lượng sinh viên theo từng khóa học và điểm trung bình bài tập.',
      dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      maxScore: 10,
    },
    {
      course: courseAi._id,
      teacher: teacher2._id,
      title: 'Bài tập 1: Phân tích khám phá dữ liệu (EDA)',
      description:
        'Trình bày các bước phát hiện giá trị thiếu (missing values) và ngoại lai (outliers) trước khi huấn luyện mô hình.',
      dueDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
      maxScore: 10,
    },
  ]);

  const [assignWeb1, assignWeb2, assignDb1] = assignments;

  await Enrollment.create([
    {
      student: student1._id,
      course: courseWeb._id,
      completedMaterials: [courseWeb.materials[0]._id, courseWeb.materials[1]._id],
      progress: 67,
      status: 'active',
    },
    {
      student: student1._id,
      course: courseDb._id,
      completedMaterials: [courseDb.materials[0]._id],
      progress: 50,
      status: 'active',
    },
    {
      student: student2._id,
      course: courseWeb._id,
      completedMaterials: [courseWeb.materials[0]._id],
      progress: 33,
      status: 'active',
    },
    {
      student: student2._id,
      course: courseAi._id,
      completedMaterials: courseAi.materials.map((m) => m._id),
      progress: 100,
      status: 'completed',
    },
    {
      student: student3._id,
      course: courseWeb._id,
      completedMaterials: [],
      progress: 0,
      status: 'active',
    },
  ]);

  await Submission.create([
    {
      assignment: assignWeb1._id,
      course: courseWeb._id,
      student: student1._id,
      textContent:
        'Em đã thiết kế 5 collection gồm Users, Categories, Courses (nhúng subdocument materials), Enrollments (compound unique index student + course), Assignments và Submissions để quản lý chấm điểm.',
      score: 9.5,
      feedback: 'Thiết kế rất chuẩn xác, biết kết hợp compound index để tránh ghi danh trùng lặp.',
      status: 'graded',
      gradedAt: new Date(),
    },
    {
      assignment: assignWeb2._id,
      course: courseWeb._id,
      student: student1._id,
      textContent:
        'Em sử dụng jsonwebtoken để xác thực chữ ký JWT từ header Authorization: Bearer <token>, kiểm tra isActive của user rồi chuyển qua authorize(...roles).',
      status: 'submitted',
    },
    {
      assignment: assignWeb1._id,
      course: courseWeb._id,
      student: student2._id,
      textContent:
        'Bài làm: Hệ thống sử dụng Mongoose Schema với ObjectId ref để liên kết Course -> Teacher và Enrollment -> Student.',
      status: 'submitted',
    },
    {
      assignment: assignDb1._id,
      course: courseDb._id,
      student: student1._id,
      textContent:
        'db.enrollments.aggregate([{ $group: { _id: "$course", totalStudents: { $sum: 1 } } }])',
      score: 9,
      feedback: 'Đúng cú pháp và tối ưu.',
      status: 'graded',
      gradedAt: new Date(),
    },
  ]);

  console.log('Seed data created successfully!');
  console.log('Demo accounts (password: 123456):');
  console.log('  Admin:    admin@classroom.vn');
  console.log('  Teacher:  giangvien1@classroom.vn');
  console.log('  Student:  sinhvien1@classroom.vn');
  await mongoose.connection.close();
};

seedData().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
