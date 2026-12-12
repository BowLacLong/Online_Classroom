import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  BookOpen,
  LayoutDashboard,
  ShieldCheck,
  UserCircle,
  LogOut,
  Menu,
  X,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  admin: { label: 'Quản trị viên', badge: 'bg-purple-100 text-purple-700' },
  teacher: { label: 'Giảng viên', badge: 'bg-amber-100 text-amber-700' },
  student: { label: 'Sinh viên', badge: 'bg-emerald-100 text-emerald-700' },
};

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const roleMeta = user ? ROLE_LABELS[user.role] : null;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">EduClass</span>
              <span className="hidden text-xs font-medium text-slate-500 sm:block">
                Lớp học Trực tuyến
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/courses" className={navLinkClass}>
              <BookOpen className="h-4 w-4" />
              Khóa học
            </NavLink>

            {isAuthenticated && user?.role === 'student' && (
              <NavLink to="/my-learning" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" />
                Học tập của tôi
              </NavLink>
            )}

            {isAuthenticated && user?.role === 'teacher' && (
              <NavLink to="/teacher" className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" />
                Quản lý giảng dạy
              </NavLink>
            )}

            {isAuthenticated && user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-4 w-4" />
                Quản trị hệ thống
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 transition hover:border-indigo-200 hover:bg-indigo-50/40"
              >
                <UserCircle className="h-5 w-5 text-indigo-600" />
                <div className="text-left">
                  <div className="text-xs font-semibold text-slate-900">{user.name}</div>
                  {roleMeta && (
                    <span
                      className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${roleMeta.badge}`}
                    >
                      {roleMeta.label}
                    </span>
                  )}
                </div>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogIn className="h-4 w-4" />
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Mở menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            <NavLink to="/courses" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <BookOpen className="h-4 w-4" />
              Khóa học
            </NavLink>
            {isAuthenticated && user?.role === 'student' && (
              <NavLink
                to="/my-learning"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard className="h-4 w-4" />
                Học tập của tôi
              </NavLink>
            )}
            {isAuthenticated && user?.role === 'teacher' && (
              <NavLink to="/teacher" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <LayoutDashboard className="h-4 w-4" />
                Quản lý giảng dạy
              </NavLink>
            )}
            {isAuthenticated && user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <ShieldCheck className="h-4 w-4" />
                Quản trị hệ thống
              </NavLink>
            )}

            <div className="my-2 border-t border-slate-100" />
            {isAuthenticated ? (
              <>
                <NavLink to="/profile" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <UserCircle className="h-4 w-4" />
                  Hồ sơ cá nhân ({user.name})
                </NavLink>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Đăng xuất
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg border border-slate-200 py-2 text-center text-sm font-medium text-slate-700"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg bg-indigo-600 py-2 text-center text-sm font-semibold text-white"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
