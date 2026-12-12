import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  BookOpen,
  FolderKanban,
  ShieldAlert,
  Lock,
  Unlock,
  Plus,
  Pencil,
  Trash2,
  Search,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('users');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [courses, setCourses] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', description: '', color: '#4F46E5' });

  const loadStats = useCallback(async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data.data);
    } catch {}
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const params = {};
      if (userSearch.trim()) params.search = userSearch.trim();
      if (roleFilter) params.role = roleFilter;
      const res = await api.get('/admin/users', { params });
      setUsers(res.data.data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [userSearch, roleFilter, showToast]);

  const loadCategories = useCallback(async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data.data);
    } catch {}
  }, []);

  const loadCourses = useCallback(async () => {
    try {
      const res = await api.get('/admin/courses');
      setCourses(res.data.data);
    } catch {}
  }, []);

  useEffect(() => {
    loadStats();
    loadCategories();
    loadCourses();
  }, [loadStats, loadCategories, loadCourses]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 150);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const handleToggleLock = async (user) => {
    try {
      const res = await api.put(`/admin/users/${user._id}/toggle-status`);
      showToast(res.data.message);
      loadUsers();
      loadStats();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.put(`/admin/users/${userId}/role`, { role: newRole });
      showToast('Đã cập nhật vai trò người dùng');
      loadUsers();
      loadStats();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openCatModal = (cat = null) => {
    setEditingCat(cat);
    setCatForm(
      cat
        ? { name: cat.name, description: cat.description || '', color: cat.color || '#4F46E5' }
        : { name: '', description: '', color: '#4F46E5' }
    );
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCat) {
        await api.put(`/categories/${editingCat._id}`, catForm);
        showToast('Cập nhật danh mục thành công');
      } else {
        await api.post('/categories', catForm);
        showToast('Thêm danh mục mới thành công');
      }
      setCatModalOpen(false);
      loadCategories();
      loadStats();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Xóa danh mục "${cat.name}"?`)) return;
    try {
      await api.delete(`/categories/${cat._id}`);
      showToast('Đã xóa danh mục');
      loadCategories();
      loadStats();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCourseStatus = async (courseId, status) => {
    try {
      await api.put(`/admin/courses/${courseId}/status`, { status });
      showToast('Đã cập nhật trạng thái khóa học');
      loadCourses();
      loadStats();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCourse = async (course) => {
    if (!window.confirm(`Xóa khóa học "${course.title}" khỏi hệ thống?`)) return;
    try {
      await api.delete(`/courses/${course._id}`);
      showToast('Đã xóa khóa học');
      loadCourses();
      loadStats();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Bảng điều khiển Quản trị viên
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Quản lý tài khoản người dùng, danh mục khóa học và giám sát toàn hệ thống
        </p>
      </div>

      {/* Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Tổng người dùng"
          value={stats?.users?.total ?? 0}
          subtitle={`${stats?.users?.teachers ?? 0} GV · ${stats?.users?.students ?? 0} SV`}
          icon={Users}
          color="indigo"
        />
        <StatCard
          title="Tài khoản đang khóa"
          value={stats?.users?.locked ?? 0}
          icon={ShieldAlert}
          color="rose"
        />
        <StatCard
          title="Danh mục khóa học"
          value={stats?.categories ?? 0}
          icon={FolderKanban}
          color="amber"
        />
        <StatCard
          title="Tổng khóa học"
          value={stats?.courses?.total ?? 0}
          subtitle={`${stats?.courses?.open ?? 0} đang mở · ${stats?.enrollments ?? 0} lượt ghi danh`}
          icon={BookOpen}
          color="emerald"
        />
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200">
        {[
          { key: 'users', label: `Quản lý người dùng (${users.length})`, icon: Users },
          { key: 'categories', label: `Danh mục khóa học (${categories.length})`, icon: FolderKanban },
          { key: 'courses', label: `Tất cả khóa học (${courses.length})`, icon: BookOpen },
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

      {/* Users Management */}
      {activeTab === 'users' && (
        <div>
          <div className="mb-4 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm theo tên, email, mã sinh viên..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500"
            >
              <option value="">Tất cả vai trò</option>
              <option value="student">Sinh viên</option>
              <option value="teacher">Giảng viên</option>
              <option value="admin">Quản trị viên</option>
            </select>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Người dùng</th>
                    <th className="px-5 py-3.5 font-semibold">Email</th>
                    <th className="px-5 py-3.5 font-semibold">Vai trò</th>
                    <th className="px-5 py-3.5 font-semibold">Trạng thái</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{u.name}</div>
                        {u.studentCode && (
                          <div className="font-mono text-xs text-slate-500">{u.studentCode}</div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                      <td className="px-5 py-3.5">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u._id, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                        >
                          <option value="student">Sinh viên</option>
                          <option value="teacher">Giảng viên</option>
                          <option value="admin">Quản trị viên</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5">
                        {u.isActive ? (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            Đang hoạt động
                          </span>
                        ) : (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                            Đã khóa
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => handleToggleLock(u)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            u.isActive
                              ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {u.isActive ? (
                            <>
                              <Lock className="h-3.5 w-3.5" />
                              Khóa tài khoản
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3.5 w-3.5" />
                              Mở khóa
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Categories Management */}
      {activeTab === 'categories' && (
        <div>
          <div className="mb-4 flex justify-end">
            <button
              onClick={() => openCatModal(null)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Thêm danh mục mới
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {categories.map((cat) => (
              <div
                key={cat._id}
                className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="mt-1 h-4 w-4 shrink-0 rounded-full"
                    style={{ backgroundColor: cat.color || '#4F46E5' }}
                  />
                  <div>
                    <h3 className="font-bold text-slate-900">{cat.name}</h3>
                    <p className="mt-1 text-xs text-slate-500">{cat.description || 'Không có mô tả'}</p>
                    <span className="mt-2 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      {cat.courseCount || 0} khóa học
                    </span>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => openCatModal(cat)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteCategory(cat)}
                    className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All Courses Management */}
      {activeTab === 'courses' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Mã & Tên khóa học</th>
                  <th className="px-5 py-3.5 font-semibold">Danh mục</th>
                  <th className="px-5 py-3.5 font-semibold">Giảng viên</th>
                  <th className="px-5 py-3.5 font-semibold">Học viên</th>
                  <th className="px-5 py-3.5 font-semibold">Trạng thái</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <span className="mr-2 rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                        {c.code}
                      </span>
                      <span className="font-semibold text-slate-900">{c.title}</span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{c.category?.name}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-700">{c.teacher?.name}</td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">
                      {c.enrollmentCount}
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={c.status}
                        onChange={(e) => handleCourseStatus(c._id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="open">Đang mở</option>
                        <option value="closed">Đã đóng</option>
                        <option value="draft">Bản nháp</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => handleDeleteCourse(c)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Category Modal */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Chỉnh sửa danh mục' : 'Thêm danh mục khóa học'}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Tên danh mục</label>
            <input
              type="text"
              required
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              placeholder="VD: An toàn thông tin"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Màu nhãn</label>
            <input
              type="color"
              value={catForm.color}
              onChange={(e) => setCatForm({ ...catForm, color: e.target.value })}
              className="h-10 w-20 cursor-pointer rounded-lg border border-slate-300 p-1"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Mô tả</label>
            <textarea
              rows={3}
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white hover:bg-indigo-700"
            >
              {editingCat ? 'Lưu cập nhật' : 'Tạo danh mục'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
