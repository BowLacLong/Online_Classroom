import { Link } from 'react-router-dom';
import { Users, FileText, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function CourseCard({ course }) {
  const categoryColor = course.category?.color || '#4F46E5';

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
      <div
        className="relative h-2.5 w-full"
        style={{ backgroundColor: categoryColor }}
      />
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={{
              backgroundColor: `${categoryColor}18`,
              color: categoryColor,
            }}
          >
            {course.category?.name || 'Chưa phân loại'}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono font-semibold text-slate-600">
            {course.code}
          </span>
        </div>

        <h3 className="mb-2 line-clamp-2 text-lg font-bold text-slate-900 group-hover:text-indigo-600">
          {course.title}
        </h3>

        <p className="mb-4 line-clamp-2 flex-1 text-sm text-slate-600">
          {course.description}
        </p>

        <div className="mb-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="font-medium text-slate-700">
            GV: {course.teacher?.name || 'Giảng viên'}
          </span>
          <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
            {course.level}
          </span>
        </div>

        {course.isEnrolled && (
          <div className="mb-3 rounded-xl bg-emerald-50 p-2.5">
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-emerald-700">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Đã ghi danh
              </span>
              <span>{course.myProgress ?? 0}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-200">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${course.myProgress ?? 0}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <FileText className="h-3.5 w-3.5" />
              {course.materialCount ?? course.materials?.length ?? 0} tài liệu
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {course.enrollmentCount ?? 0} học viên
            </span>
          </div>

          <Link
            to={`/courses/${course._id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Chi tiết
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
