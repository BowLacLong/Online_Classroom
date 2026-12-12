import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  GraduationCap,
  ShieldCheck,
  Users,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import CourseCard from '../components/CourseCard';

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const [featuredCourses, setFeaturedCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/courses')
      .then((res) => setFeaturedCourses(res.data.data.slice(0, 3)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const getDashboardPath = () => {
    if (!user) return '/courses';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'teacher') return '/teacher';
    return '/my-learning';
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-3.5 py-1 text-xs font-semibold text-indigo-200">
                <Sparkles className="h-3.5 w-3.5" />
                Nền tảng Lớp học Trực tuyến - MERN Stack
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-tight">
                Học tập chủ động, giảng dạy hiệu quả mọi lúc mọi nơi
              </h1>
              <p className="mt-4 max-w-xl text-base text-indigo-100/90 sm:text-lg">
                Hệ thống quản lý lớp học trực tuyến toàn diện cho phép giảng viên xây dựng khóa học,
                đăng tải tài liệu, giao và chấm bài tập; sinh viên ghi danh, theo dõi tiến trình và
                nộp bài dễ dàng.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-900 shadow-lg transition hover:bg-indigo-50"
                >
                  Khám phá khóa học
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {isAuthenticated ? (
                  <Link
                    to={getDashboardPath()}
                    className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-800/50 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700/60"
                  >
                    Vào bảng điều khiển
                  </Link>
                ) : (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-800/50 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700/60"
                  >
                    Đăng nhập hệ thống
                  </Link>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                <GraduationCap className="mb-3 h-7 w-7 text-emerald-300" />
                <h3 className="font-bold text-white">Sinh viên</h3>
                <p className="mt-1 text-sm text-indigo-100/80">
                  Ghi danh khóa học, học tài liệu PDF/Video, theo dõi % tiến trình và nộp bài trực tuyến.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                <BookOpen className="mb-3 h-7 w-7 text-amber-300" />
                <h3 className="font-bold text-white">Giảng viên</h3>
                <p className="mt-1 text-sm text-indigo-100/80">
                  Quản lý lớp học, đăng tải bài giảng đa định dạng, giao bài tập và chấm điểm nhanh chóng.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                <ShieldCheck className="mb-3 h-7 w-7 text-purple-300" />
                <h3 className="font-bold text-white">Quản trị viên</h3>
                <p className="mt-1 text-sm text-indigo-100/80">
                  Kiểm soát tài khoản người dùng (Khóa/Mở khóa) và quản lý danh mục khóa học toàn hệ thống.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur">
                <Users className="mb-3 h-7 w-7 text-sky-300" />
                <h3 className="font-bold text-white">Bảo mật JWT</h3>
                <p className="mt-1 text-sm text-indigo-100/80">
                  Xác thực JSON Web Token, mã hóa mật khẩu Bcrypt và phân quyền RBAC chặt chẽ.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Khóa học đang mở</h2>
            <p className="mt-1 text-sm text-slate-600">
              Chọn khóa học phù hợp để bắt đầu hành trình học tập ngay hôm nay
            </p>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Xem tất cả khóa học
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredCourses.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        )}
      </section>

      {/* Highlights */}
      <section className="border-t border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {[
              'Theo dõi tiến trình hoàn thành từng bài học theo thời gian thực',
              'Hỗ trợ tải lên tệp PDF, nhúng Video bài giảng và bài đọc chi tiết',
              'Nộp bài tập bằng văn bản hoặc tệp đính kèm, nhận điểm và nhận xét từ giảng viên',
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 rounded-xl bg-slate-50 p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <p className="text-sm font-medium text-slate-700">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
