# Hệ thống Lớp học Trực tuyến (Online Classroom - MERN Stack)

Nền tảng quản lý học tập trực tuyến (**EduClass**) được xây dựng bằng bộ công nghệ **MERN Stack** (**MongoDB, Express.js, React.js, Node.js**), hỗ trợ đầy đủ 3 vai trò người dùng: **Quản trị viên (Admin)**, **Giảng viên (Teacher)** và **Sinh viên (Student)**.

---

## 1. Tính năng chính

### Xác thực & Phân quyền (Authentication & Authorization)
- Đăng ký / Đăng nhập bảo mật với **JWT (JSON Web Token)** và mã hóa mật khẩu bằng **bcryptjs**.
- Phân quyền truy cập theo 3 vai trò (`admin`, `teacher`, `student`) ở cả Backend Middleware và Frontend Protected Routes.
- Kiểm tra trạng thái khóa tài khoản (`isActive`).

### Giảng viên (Teacher)
- Tạo, xem, cập nhật, xóa (CRUD) các khóa học/lớp học do mình phụ trách.
- Đăng tải tài liệu học tập đa định dạng: **tệp PDF** (upload trực tiếp hoặc URL), **Video link** (nhúng YouTube), và **Bài đọc**.
- Tạo bài tập (kèm hạn nộp, thang điểm tối đa, tệp đề bài đính kèm).
- Xem danh sách sinh viên đã ghi danh cùng % tiến trình học tập và chấm điểm bài nộp (nhập điểm + nhận xét).

### Sinh viên (Student)
- Duyệt danh sách các khóa học đang mở, tìm kiếm và lọc theo danh mục/trình độ, thực hiện **Ghi danh (Enroll)** hoặc hủy ghi danh.
- Truy cập nội dung bài học, tải tài liệu PDF, xem video bài giảng và đánh dấu hoàn thành từng tài liệu để theo dõi tiến trình (%).
- Nộp bài tập bằng văn bản hoặc tải tệp đính kèm và theo dõi điểm số, nhận xét từ giảng viên.

### Quản trị viên (Admin)
- Thống kê tổng quan toàn hệ thống.
- Quản lý tài khoản người dùng: tìm kiếm, lọc vai trò, **Khóa / Mở khóa** tài khoản, thay đổi vai trò.
- Quản lý danh mục khóa học (Categories) và giám sát trạng thái tất cả khóa học trên toàn hệ thống.

---

## 2. Cấu trúc thư mục

```text
Online Classroom/
├── .gitignore
├── package.json
├── README.md
├── docs/
│   ├── Bao_cao_Tieu_luan_Online_Classroom.pdf
│   └── screenshots/
├── server/
│   ├── config/          # Kết nối MongoDB
│   ├── controllers/     # Logic xử lý nghiệp vụ
│   ├── middleware/      # JWT Auth, RBAC, Multer upload, Error handling
│   ├── models/          # Mongoose Schemas (Users, Categories, Courses, Enrollments, Assignments, Submissions)
│   ├── routes/          # Định tuyến RESTful API
│   ├── uploads/         # Thư mục lưu tệp tải lên
│   ├── app.js
│   ├── server.js
│   ├── seed.js          # Script tạo dữ liệu mẫu
│   └── .env.example
└── client/
    ├── src/
    │   ├── components/  # Navbar, CourseCard, Modal, ProtectedRoute...
    │   ├── context/     # AuthContext, ToastContext
    │   ├── pages/       # Các trang giao diện chính
    │   └── services/    # Cấu hình Axios & JWT interceptor
    └── vite.config.js
```

---

## 3. Hướng dẫn cài đặt và khởi chạy cục bộ

### Yêu cầu môi trường
- **Node.js** >= 18.x
- **MongoDB** đang chạy cục bộ (`mongodb://127.0.0.1:27017`) hoặc chuỗi kết nối **MongoDB Atlas**.

### Bước 1: Cài đặt thư viện
Tại thư mục gốc của dự án:
```bash
npm run install-all
```
Hoặc cài đặt từng phần:
```bash
cd server && npm install
cd ../client && npm install
```

### Bước 2: Cấu hình biến môi trường
Tạo tệp `server/.env` từ tệp mẫu `server/.env.example`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/online_classroom
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### Bước 3: Khởi tạo dữ liệu mẫu (Seed Data)
```bash
npm run seed
```

### Bước 4: Khởi chạy Backend và Frontend
Mở 2 cửa sổ terminal:

**Terminal 1 (Backend API - Port 5000):**
```bash
cd server
npm run dev
```

**Terminal 2 (Frontend React - Port 5173):**
```bash
cd client
npm run dev
```

Sau đó truy cập trình duyệt tại: **http://localhost:5173**

---

## 4. Tài khoản mẫu để kiểm thử (Mật khẩu chung: `123456`)

| Vai trò | Email | Mô tả |
| :--- | :--- | :--- |
| **Quản trị viên (Admin)** | `admin@classroom.vn` | Quản lý người dùng, khóa/mở khóa, danh mục & khóa học |
| **Giảng viên (Teacher)** | `giangvien1@classroom.vn` | Quản lý lớp WEB301, DB204, đăng tài liệu, chấm bài |
| **Sinh viên (Student)** | `sinhvien1@classroom.vn` | Đã ghi danh lớp học, xem tiến trình và nộp bài |

---

## 5. Lưu ý khi đẩy mã nguồn lên GitHub
- Tệp `.gitignore` đã loại trừ sẵn `node_modules/`, `.env`, `client/dist/` và các tệp upload phát sinh khi chạy thử.
- **Không** xóa `.gitignore` và **không** commit tệp `server/.env` chứa khóa bí mật lên repository công khai.
