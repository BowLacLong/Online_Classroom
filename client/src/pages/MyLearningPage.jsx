import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, ClipboardCheck, Award, ArrowRight } from 'lucide-react';
import api from '../services/api';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';

export default function MyLearningPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/enrollments/my-courses'), api.get('/assignments/my-submissions')])
      .then(([enrollRes, subRes]) => {
        setEnrollments(enrollRes.data.data);
        setSubmissions(subRes.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const avgProgress =
    enrollments.length > 0
      ? Math.round(enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length)
      : 0;

  const gradedSubs = submissions.filter((s) => s.status === 'graded' && s.score !== null);
  const avgScore =
    gradedSubs.length > 0
      ? (gradedSubs.reduce((sum, s) => sum + s.score, 0) / gradedSubs.length).toFixed(1)
      : '--';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Góc Học tập của Tôi
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Theo dõi tiến trình khóa học và kết quả bài tập đã nộp
          </p>
        </div>
        <Link
          to="/courses"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
        >
          Tìm thêm khóa học
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Khóa học đã ghi danh"
          value={enrollments.length}
          icon={BookOpen}
          color="indigo"
        />
        <StatCard
          title="Tiến trình trung bình"
          value={`${avgProgress}%`}
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Bài tập đã nộp"
          value={submissions.length}
          icon={ClipboardCheck}
          color="sky"
        />
        <StatCard
          title="Điểm trung bình"
          value={avgScore}
          subtitle={`${gradedSubs.length} bài đã chấm`}
          icon={Award}
          color="amber"
        />
      </div>

      {/* Enrolled Courses */}
      <h2 className="mb-4 text-lg font-bold text-slate-900">Các khóa học đang theo học</h2>
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : enrollments.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Bạn chưa ghi danh khóa học nào"
          description="Hãy khám phá thư viện khóa học đang mở và chọn lớp học phù hợp."
          action={
            <Link
              to="/courses"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Khám phá khóa học
            </Link>
          }
        />
      ) : (
        <div className="mb-10 grid gap-5 md:grid-cols-2">
          {enrollments.map((item) => (
            <div
              key={item._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                    {item.course.code}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      item.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
                    {item.status === 'completed' ? 'Hoàn thành' : 'Đang học'}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{item.course.title}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Giảng viên: {item.course.teacher?.name}
                </p>
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>
                    Đã học {item.completedCount}/{item.totalMaterials} tài liệu
                  </span>
                  <span>{item.progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500">
                    Bài tập đã nộp: {item.submittedCount}/{item.assignmentCount}
                  </span>
                  <Link
                    to={`/courses/${item.course._id}`}
                    className="inline-flex items-center gap-1 text-sm font-bold text-indigo-600 hover:text-indigo-700"
                  >
                    Tiếp tục học
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Submissions & Grades */}
      <h2 className="mb-4 text-lg font-bold text-slate-900">Kết quả bài tập & Điểm số</h2>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {submissions.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Bạn chưa nộp bài tập nào.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Khóa học</th>
                  <th className="px-5 py-3.5 font-semibold">Bài tập</th>
                  <th className="px-5 py-3.5 font-semibold">Ngày nộp</th>
                  <th className="px-5 py-3.5 font-semibold">Trạng thái</th>
                  <th className="px-5 py-3.5 font-semibold">Điểm số</th>
                  <th className="px-5 py-3.5 font-semibold">Nhận xét</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((sub) => (
                  <tr key={sub._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-medium text-slate-800">
                      {sub.course?.code} - {sub.course?.title}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{sub.assignment?.title}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {new Date(sub.submittedAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-5 py-3.5">
                      {sub.status === 'graded' ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          Đã chấm điểm
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                          Chờ chấm
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      {sub.score !== null ? `${sub.score}/${sub.assignment?.maxScore}` : '--'}
                    </td>
                    <td className="max-w-xs truncate px-5 py-3.5 text-xs text-slate-600">
                      {sub.feedback || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
