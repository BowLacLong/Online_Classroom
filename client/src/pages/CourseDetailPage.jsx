import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  FileText,
  Video,
  FileDown,
  CheckCircle2,
  Circle,
  ClipboardList,
  Upload,
  Clock,
  Award,
  Users,
  Lock,
  ExternalLink,
} from 'lucide-react';
import api, { getFileUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';

const getYoutubeEmbedUrl = (url) => {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
};

export default function CourseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [course, setCourse] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [activeTab, setActiveTab] = useState('materials');
  const [expandedMaterial, setExpandedMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  // Submission Modal
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [textContent, setTextContent] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchCourseDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/courses/${id}`);
      const courseData = res.data.data;
      setCourse(courseData);
      if (courseData.materials?.length > 0 && !expandedMaterial) {
        setExpandedMaterial(courseData.materials[0]._id);
      }

      const canLoadAssignments =
        courseData.isEnrolled ||
        user?.role === 'admin' ||
        (user && courseData.teacher?._id === user._id);

      if (canLoadAssignments) {
        const assignRes = await api.get(`/assignments/course/${id}`);
        setAssignments(assignRes.data.data);
      } else {
        setAssignments([]);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, user, showToast]);

  useEffect(() => {
    fetchCourseDetail();
  }, [fetchCourseDetail]);

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setEnrolling(true);
    try {
      await api.post(`/enrollments/${id}`);
      showToast('Ghi danh khóa học thành công!');
      fetchCourseDetail();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setEnrolling(false);
    }
  };

  const handleUnenroll = async () => {
    setEnrolling(true);
    try {
      await api.delete(`/enrollments/${id}`);
      showToast('Đã hủy ghi danh khóa học', 'info');
      fetchCourseDetail();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setEnrolling(false);
    }
  };

  const handleToggleProgress = async (materialId) => {
    try {
      const res = await api.put(`/enrollments/${id}/progress/${materialId}`);
      setCourse((prev) => ({
        ...prev,
        myEnrollment: res.data.data,
      }));
      showToast('Đã cập nhật tiến trình học tập');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openSubmitModal = (assignment) => {
    setSelectedAssignment(assignment);
    setTextContent(assignment.mySubmission?.textContent || '');
    setFile(null);
  };

  const handleSubmitAssignment = async (e) => {
    e.preventDefault();
    if (!selectedAssignment) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      if (textContent.trim()) formData.append('textContent', textContent.trim());
      if (file) formData.append('file', file);

      await api.post(`/assignments/${selectedAssignment._id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast('Nộp bài tập thành công!');
      setSelectedAssignment(null);
      fetchCourseDetail();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center">
        <p className="text-slate-600">Không tìm thấy thông tin khóa học.</p>
        <Link to="/courses" className="mt-4 inline-block font-semibold text-indigo-600">
          Quay lại danh sách khóa học
        </Link>
      </div>
    );
  }

  const completedSet = new Set(
    (course.myEnrollment?.completedMaterials || []).map((m) => m.toString())
  );
  const progress = course.myEnrollment?.progress || 0;
  const isOwner = user && course.teacher?._id === user._id;
  const canAccessContent = course.isEnrolled || isOwner || user?.role === 'admin';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/courses"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại danh sách khóa học
      </Link>

      {/* Course Header */}
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="flex-1">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: `${course.category?.color || '#4F46E5'}18`,
                  color: course.category?.color || '#4F46E5',
                }}
              >
                {course.category?.name}
              </span>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
                {course.code}
              </span>
              <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                {course.level}
              </span>
            </div>

            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{course.title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              {course.description}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-5 text-sm text-slate-600">
              <span>
                Giảng viên: <strong className="text-slate-900">{course.teacher?.name}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-slate-400" />
                {course.enrollmentCount} sinh viên đã ghi danh
              </span>
              <span className="flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-slate-400" />
                {course.materials?.length || 0} tài liệu
              </span>
              <span className="flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4 text-slate-400" />
                {course.assignmentCount || 0} bài tập
              </span>
            </div>
          </div>

          <div className="w-full shrink-0 lg:w-72">
            {isOwner ? (
              <Link
                to={`/teacher/courses/${course._id}`}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
              >
                Quản lý lớp học này
              </Link>
            ) : !isAuthenticated ? (
              <Link
                to="/login"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
              >
                Đăng nhập để ghi danh
              </Link>
            ) : user?.role === 'student' ? (
              course.isEnrolled ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="mb-2 flex items-center justify-between text-sm font-bold text-emerald-800">
                    <span>Tiến trình học tập</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-emerald-200">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <button
                    onClick={handleUnenroll}
                    disabled={enrolling}
                    className="w-full rounded-lg border border-rose-200 bg-white py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Hủy ghi danh khóa học
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleEnroll}
                  disabled={enrolling}
                  className="w-full rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {enrolling ? 'Đang xử lý...' : 'Ghi danh vào khóa học'}
                </button>
              )
            ) : null}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('materials')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition ${
            activeTab === 'materials'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Tài liệu bài học ({course.materials?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('assignments')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition ${
            activeTab === 'assignments'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Bài tập ({course.assignmentCount || 0})
        </button>
      </div>

      {/* Materials Tab */}
      {activeTab === 'materials' && (
        <div className="space-y-4">
          {course.materials?.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Giảng viên chưa đăng tải tài liệu nào cho khóa học này.
            </div>
          ) : (
            course.materials.map((mat, index) => {
              const isCompleted = completedSet.has(mat._id.toString());
              const isExpanded = expandedMaterial === mat._id;
              const embedUrl = getYoutubeEmbedUrl(mat.videoUrl);

              const typeBadge = {
                pdf: { label: 'Tài liệu PDF', icon: FileDown, cls: 'bg-rose-50 text-rose-700' },
                video: { label: 'Video bài giảng', icon: Video, cls: 'bg-sky-50 text-sky-700' },
                reading: { label: 'Bài đọc', icon: FileText, cls: 'bg-amber-50 text-amber-700' },
              }[mat.type];
              const TypeIcon = typeBadge.icon;

              return (
                <div
                  key={mat._id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div
                      onClick={() =>
                        canAccessContent && setExpandedMaterial(isExpanded ? null : mat._id)
                      }
                      className={`flex flex-1 items-center gap-3 ${canAccessContent ? 'cursor-pointer' : ''}`}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                        {index + 1}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-900">{mat.title}</h3>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${typeBadge.cls}`}
                          >
                            <TypeIcon className="h-3 w-3" />
                            {typeBadge.label}
                          </span>
                        </div>
                        {mat.description && (
                          <p className="mt-0.5 text-xs text-slate-500">{mat.description}</p>
                        )}
                      </div>
                    </div>

                    {mat.locked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                        <Lock className="h-4 w-4" />
                        Ghi danh để xem
                      </span>
                    ) : (
                      <div className="flex items-center gap-3">
                        {course.isEnrolled && user?.role === 'student' && (
                          <button
                            onClick={() => handleToggleProgress(mat._id)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                              isCompleted
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {isCompleted ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                Đã hoàn thành
                              </>
                            ) : (
                              <>
                                <Circle className="h-4 w-4" />
                                Đánh dấu hoàn thành
                              </>
                            )}
                          </button>
                        )}
                        <button
                          onClick={() => setExpandedMaterial(isExpanded ? null : mat._id)}
                          className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          {isExpanded ? 'Thu gọn' : 'Xem nội dung'}
                        </button>
                      </div>
                    )}
                  </div>

                  {!mat.locked && isExpanded && (
                    <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4">
                      {mat.type === 'pdf' && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              {mat.fileName || 'Tài liệu PDF đính kèm'}
                            </p>
                            <p className="text-xs text-slate-500">
                              Nhấn nút bên cạnh để mở xem hoặc tải tài liệu về máy
                            </p>
                          </div>
                          <a
                            href={getFileUrl(mat.fileUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                          >
                            <FileDown className="h-4 w-4" />
                            Mở / Tải PDF
                          </a>
                        </div>
                      )}

                      {mat.type === 'video' && (
                        <div className="space-y-3">
                          {embedUrl ? (
                            <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-black">
                              <iframe
                                src={embedUrl}
                                title={mat.title}
                                className="h-full w-full"
                                allowFullScreen
                              />
                            </div>
                          ) : (
                            <a
                              href={mat.videoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
                            >
                              <ExternalLink className="h-4 w-4" />
                              Mở liên kết video bài giảng
                            </a>
                          )}
                        </div>
                      )}

                      {mat.type === 'reading' && (
                        <div className="whitespace-pre-line rounded-xl border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-700">
                          {mat.content}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Assignments Tab */}
      {activeTab === 'assignments' && (
        <div className="space-y-4">
          {!canAccessContent ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Lock className="mx-auto mb-2 h-7 w-7 text-slate-400" />
              <p className="text-sm font-medium text-slate-600">
                Vui lòng ghi danh khóa học để xem và nộp bài tập.
              </p>
            </div>
          ) : assignments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Chưa có bài tập nào được giao trong khóa học này.
            </div>
          ) : (
            assignments.map((assign) => {
              const sub = assign.mySubmission;
              return (
                <div
                  key={assign._id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex-1">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">{assign.title}</h3>
                        {sub?.status === 'graded' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                            <Award className="h-3.5 w-3.5" />
                            Điểm: {sub.score}/{assign.maxScore}
                          </span>
                        ) : sub ? (
                          <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                            Đã nộp - Chờ chấm
                          </span>
                        ) : (
                          user?.role === 'student' && (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                              Chưa nộp bài
                            </span>
                          )
                        )}
                      </div>
                      <p className="text-sm text-slate-600">{assign.description}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          Hạn nộp: {new Date(assign.dueDate).toLocaleDateString('vi-VN')}
                        </span>
                        <span>Thang điểm: {assign.maxScore}</span>
                        {assign.attachmentUrl && (
                          <a
                            href={getFileUrl(assign.attachmentUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-indigo-600 hover:underline"
                          >
                            Tải đề bài đính kèm
                          </a>
                        )}
                      </div>

                      {sub && (
                        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                          <p className="font-semibold text-slate-700">Bài nộp của bạn:</p>
                          {sub.textContent && (
                            <p className="mt-1 whitespace-pre-line text-slate-600">{sub.textContent}</p>
                          )}
                          {sub.fileUrl && (
                            <a
                              href={getFileUrl(sub.fileUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1.5 inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                            >
                              <FileDown className="h-3.5 w-3.5" />
                              {sub.fileName || 'Tệp bài làm đã nộp'}
                            </a>
                          )}
                          {sub.feedback && (
                            <div className="mt-2 border-t border-slate-200 pt-2 text-emerald-800">
                              <strong>Nhận xét của giảng viên:</strong> {sub.feedback}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {user?.role === 'student' && sub?.status !== 'graded' && (
                      <button
                        onClick={() => openSubmitModal(assign)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
                      >
                        <Upload className="h-4 w-4" />
                        {sub ? 'Nộp lại bài' : 'Nộp bài tập'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Submit Assignment Modal */}
      <Modal
        isOpen={Boolean(selectedAssignment)}
        onClose={() => setSelectedAssignment(null)}
        title={`Nộp bài: ${selectedAssignment?.title || ''}`}
      >
        <form onSubmit={handleSubmitAssignment} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Nội dung bài làm (Văn bản / Link GitHub)
            </label>
            <textarea
              rows={4}
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="Nhập câu trả lời hoặc dán liên kết bài làm của bạn..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Hoặc tải lên tệp đính kèm (PDF, DOCX, ZIP, Ảnh)
            </label>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files[0] || null)}
              className="w-full rounded-xl border border-slate-300 p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelectedAssignment(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Đang nộp...' : 'Xác nhận nộp bài'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
