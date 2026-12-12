import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  FileText,
  Video,
  FileDown,
  Trash2,
  ClipboardList,
  Users,
  Award,
  CheckCircle2,
} from 'lucide-react';
import api, { getFileUrl } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';

export default function TeacherCourseManagePage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [course, setCourse] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [activeTab, setActiveTab] = useState('materials');
  const [loading, setLoading] = useState(true);

  // Add Material Modal
  const [matModalOpen, setMatModalOpen] = useState(false);
  const [matForm, setMatForm] = useState({
    title: '',
    type: 'pdf',
    description: '',
    fileUrl: '',
    videoUrl: '',
    content: '',
  });
  const [matFile, setMatFile] = useState(null);
  const [savingMat, setSavingMat] = useState(false);

  // Add Assignment Modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    maxScore: 10,
  });
  const [assignFile, setAssignFile] = useState(null);
  const [savingAssign, setSavingAssign] = useState(false);

  // Grading Modal
  const [gradingData, setGradingData] = useState(null);
  const [gradeInputs, setGradeInputs] = useState({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, aRes, sRes] = await Promise.all([
        api.get(`/courses/${id}`),
        api.get(`/assignments/course/${id}`),
        api.get(`/enrollments/course/${id}/students`),
      ]);
      setCourse(cRes.data.data);
      setAssignments(aRes.data.data);
      setStudents(sRes.data.data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    setSavingMat(true);
    try {
      const fd = new FormData();
      fd.append('title', matForm.title);
      fd.append('type', matForm.type);
      fd.append('description', matForm.description);
      if (matForm.type === 'pdf') {
        if (matFile) fd.append('file', matFile);
        else if (matForm.fileUrl) fd.append('fileUrl', matForm.fileUrl);
      } else if (matForm.type === 'video') {
        fd.append('videoUrl', matForm.videoUrl);
      } else {
        fd.append('content', matForm.content);
      }

      await api.post(`/courses/${id}/materials`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast('Đã đăng tải tài liệu thành công!');
      setMatModalOpen(false);
      setMatForm({ title: '', type: 'pdf', description: '', fileUrl: '', videoUrl: '', content: '' });
      setMatFile(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingMat(false);
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    if (!window.confirm('Xóa tài liệu này khỏi khóa học?')) return;
    try {
      await api.delete(`/courses/${id}/materials/${materialId}`);
      showToast('Đã xóa tài liệu');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    setSavingAssign(true);
    try {
      const fd = new FormData();
      fd.append('title', assignForm.title);
      fd.append('description', assignForm.description);
      fd.append('dueDate', assignForm.dueDate);
      fd.append('maxScore', assignForm.maxScore);
      if (assignFile) fd.append('attachment', assignFile);

      await api.post(`/assignments/course/${id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast('Tạo bài tập mới thành công!');
      setAssignModalOpen(false);
      setAssignForm({ title: '', description: '', dueDate: '', maxScore: 10 });
      setAssignFile(null);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingAssign(false);
    }
  };

  const handleDeleteAssignment = async (assignmentId) => {
    if (!window.confirm('Xóa bài tập này cùng toàn bộ bài nộp liên quan?')) return;
    try {
      await api.delete(`/assignments/${assignmentId}`);
      showToast('Đã xóa bài tập');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openSubmissionsModal = async (assignmentId) => {
    try {
      const res = await api.get(`/assignments/${assignmentId}/submissions`);
      const data = res.data.data;
      setGradingData(data);
      const inputs = {};
      data.submissions.forEach((s) => {
        inputs[s._id] = {
          score: s.score ?? '',
          feedback: s.feedback ?? '',
        };
      });
      setGradeInputs(inputs);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleGrade = async (submissionId) => {
    const val = gradeInputs[submissionId];
    try {
      const res = await api.put(`/assignments/submissions/${submissionId}/grade`, {
        score: val?.score,
        feedback: val?.feedback || '',
      });
      showToast('Đã chấm điểm bài nộp!');
      setGradingData((prev) => ({
        ...prev,
        submissions: prev.submissions.map((s) =>
          s._id === submissionId ? res.data.data : s
        ),
      }));
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/teacher"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại danh sách lớp giảng dạy
      </Link>

      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-700">
              {course?.code}
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">{course?.title}</h1>
          </div>
          <Link
            to={`/courses/${id}`}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Xem giao diện sinh viên
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200">
        {[
          { key: 'materials', label: `Tài liệu (${course?.materials?.length || 0})`, icon: FileText },
          { key: 'assignments', label: `Bài tập & Chấm điểm (${assignments.length})`, icon: ClipboardList },
          { key: 'students', label: `Sinh viên ghi danh (${students.length})`, icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition ${
                activeTab === tab.key
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Materials Management */}
      {activeTab === 'materials' && (
        <div>
          <div className="mb-4 flex justify-end">
            <button
              onClick={() => setMatModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Đăng tải tài liệu mới
            </button>
          </div>
          <div className="space-y-3">
            {course?.materials?.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                Chưa có tài liệu nào. Nhấn &ldquo;Đăng tải tài liệu mới&rdquo; để bắt đầu.
              </div>
            ) : (
              course.materials.map((m, idx) => (
                <div
                  key={m._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900">{m.title}</h3>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-600">
                          {m.type}
                        </span>
                      </div>
                      {m.description && <p className="text-xs text-slate-500">{m.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {m.fileUrl && (
                      <a
                        href={getFileUrl(m.fileUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        Mở PDF
                      </a>
                    )}
                    {m.videoUrl && (
                      <a
                        href={m.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Link Video
                      </a>
                    )}
                    <button
                      onClick={() => handleDeleteMaterial(m._id)}
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Assignments Management */}
      {activeTab === 'assignments' && (
        <div>
          <div className="mb-4 flex justify-end">
            <button
              onClick={() => setAssignModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Tạo bài tập mới
            </button>
          </div>
          <div className="space-y-3">
            {assignments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                Chưa có bài tập nào được tạo cho khóa học này.
              </div>
            ) : (
              assignments.map((a) => (
                <div
                  key={a._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                >
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{a.title}</h3>
                    <p className="mt-1 text-xs text-slate-600">{a.description}</p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                      <span>Hạn nộp: {new Date(a.dueDate).toLocaleDateString('vi-VN')}</span>
                      <span>Thang điểm: {a.maxScore}</span>
                      <span className="font-semibold text-indigo-600">
                        Đã nộp: {a.submissionCount} &middot; Đã chấm: {a.gradedCount}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openSubmissionsModal(a._id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Award className="h-4 w-4" />
                      Xem bài nộp & Chấm điểm
                    </button>
                    <button
                      onClick={() => handleDeleteAssignment(a._id)}
                      className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Enrolled Students */}
      {activeTab === 'students' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {students.length === 0 ? (
            <p className="p-10 text-center text-sm text-slate-500">
              Chưa có sinh viên nào ghi danh vào lớp học này.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Mã SV</th>
                    <th className="px-5 py-3.5 font-semibold">Họ và tên</th>
                    <th className="px-5 py-3.5 font-semibold">Email</th>
                    <th className="px-5 py-3.5 font-semibold">Ngày ghi danh</th>
                    <th className="px-5 py-3.5 font-semibold">Tiến trình học</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                        {item.student?.studentCode || '—'}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        {item.student?.name}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{item.student?.email}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(item.enrolledAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${item.progress}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-700">{item.progress}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: Add Material */}
      <Modal
        isOpen={matModalOpen}
        onClose={() => setMatModalOpen(false)}
        title="Đăng tải tài liệu khóa học"
      >
        <form onSubmit={handleAddMaterial} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Tiêu đề tài liệu</label>
            <input
              type="text"
              required
              value={matForm.title}
              onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
              placeholder="VD: Slide Chương 1 - Giới thiệu MERN"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Loại tài liệu</label>
            <select
              value={matForm.type}
              onChange={(e) => setMatForm({ ...matForm, type: e.target.value })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              <option value="pdf">Tệp PDF (Upload hoặc URL)</option>
              <option value="video">Video Link (YouTube / URL)</option>
              <option value="reading">Bài đọc (Văn bản)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Mô tả ngắn</label>
            <input
              type="text"
              value={matForm.description}
              onChange={(e) => setMatForm({ ...matForm, description: e.target.value })}
              placeholder="Tóm tắt nội dung tài liệu"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          {matForm.type === 'pdf' && (
            <div className="space-y-2 rounded-xl bg-slate-50 p-3">
              <label className="block text-xs font-semibold text-slate-700">Tải lên tệp PDF</label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx"
                onChange={(e) => setMatFile(e.target.files[0] || null)}
                className="w-full text-xs"
              />
              <p className="text-center text-xs text-slate-400">— hoặc nhập đường dẫn PDF —</p>
              <input
                type="text"
                value={matForm.fileUrl}
                onChange={(e) => setMatForm({ ...matForm, fileUrl: e.target.value })}
                placeholder="https://example.com/slide.pdf"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none"
              />
            </div>
          )}

          {matForm.type === 'video' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Đường dẫn Video (YouTube)
              </label>
              <input
                type="url"
                required
                value={matForm.videoUrl}
                onChange={(e) => setMatForm({ ...matForm, videoUrl: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          )}

          {matForm.type === 'reading' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nội dung bài đọc
              </label>
              <textarea
                required
                rows={5}
                value={matForm.content}
                onChange={(e) => setMatForm({ ...matForm, content: e.target.value })}
                placeholder="Nhập nội dung kiến thức chi tiết cho sinh viên..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMatModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingMat}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700"
            >
              {savingMat ? 'Đang tải lên...' : 'Đăng tải'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create Assignment */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Tạo bài tập mới"
      >
        <form onSubmit={handleCreateAssignment} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Tiêu đề bài tập</label>
            <input
              type="text"
              required
              value={assignForm.title}
              onChange={(e) => setAssignForm({ ...assignForm, title: e.target.value })}
              placeholder="VD: Bài tập thực hành RESTful API"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Hạn nộp bài</label>
              <input
                type="date"
                required
                value={assignForm.dueDate}
                onChange={(e) => setAssignForm({ ...assignForm, dueDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Điểm tối đa</label>
              <input
                type="number"
                min={1}
                max={100}
                value={assignForm.maxScore}
                onChange={(e) => setAssignForm({ ...assignForm, maxScore: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Yêu cầu bài tập</label>
            <textarea
              required
              rows={4}
              value={assignForm.description}
              onChange={(e) => setAssignForm({ ...assignForm, description: e.target.value })}
              placeholder="Mô tả chi tiết yêu cầu và tiêu chí chấm điểm..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tệp đề bài đính kèm (Tùy chọn)
            </label>
            <input
              type="file"
              onChange={(e) => setAssignFile(e.target.files[0] || null)}
              className="w-full text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingAssign}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700"
            >
              {savingAssign ? 'Đang tạo...' : 'Tạo bài tập'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Grade Submissions */}
      <Modal
        isOpen={Boolean(gradingData)}
        onClose={() => setGradingData(null)}
        title={`Chấm điểm: ${gradingData?.assignment?.title || ''}`}
        maxWidth="max-w-3xl"
      >
        {gradingData && (
          <div className="space-y-5">
            {gradingData.submissions.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Chưa có sinh viên nào nộp bài tập này.
              </p>
            ) : (
              gradingData.submissions.map((sub) => (
                <div
                  key={sub._id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900">{sub.student?.name}</span>
                      <span className="ml-2 text-xs text-slate-500">
                        ({sub.student?.studentCode || sub.student?.email})
                      </span>
                    </div>
                    {sub.status === 'graded' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Đã chấm: {sub.score}/{gradingData.assignment.maxScore}
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                        Chờ chấm điểm
                      </span>
                    )}
                  </div>

                  {sub.textContent && (
                    <p className="mb-2 rounded-xl bg-white p-3 text-sm text-slate-700">
                      {sub.textContent}
                    </p>
                  )}
                  {sub.fileUrl && (
                    <a
                      href={getFileUrl(sub.fileUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      Tải bài làm: {sub.fileName}
                    </a>
                  )}

                  <div className="mt-2 grid gap-2 sm:grid-cols-4">
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={gradingData.assignment.maxScore}
                      placeholder={`Điểm (0-${gradingData.assignment.maxScore})`}
                      value={gradeInputs[sub._id]?.score ?? ''}
                      onChange={(e) =>
                        setGradeInputs({
                          ...gradeInputs,
                          [sub._id]: { ...gradeInputs[sub._id], score: e.target.value },
                        })
                      }
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                    />
                    <input
                      type="text"
                      placeholder="Nhận xét cho sinh viên..."
                      value={gradeInputs[sub._id]?.feedback ?? ''}
                      onChange={(e) =>
                        setGradeInputs({
                          ...gradeInputs,
                          [sub._id]: { ...gradeInputs[sub._id], feedback: e.target.value },
                        })
                      }
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 sm:col-span-2"
                    />
                    <button
                      onClick={() => handleGrade(sub._id)}
                      className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                    >
                      Lưu điểm
                    </button>
                  </div>
                </div>
              ))
            )}

            {gradingData.unsubmittedStudents?.length > 0 && (
              <div className="border-t border-slate-200 pt-4">
                <p className="mb-2 text-xs font-bold uppercase text-slate-500">
                  Sinh viên chưa nộp ({gradingData.unsubmittedStudents.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {gradingData.unsubmittedStudents.map((st) => (
                    <span
                      key={st._id}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600"
                    >
                      {st.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
