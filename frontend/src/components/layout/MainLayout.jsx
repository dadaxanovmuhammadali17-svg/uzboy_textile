import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard,
  Users,
  Scissors,
  CreditCard,
  UserCheck,
  CalendarCheck,
  Wallet,
  HandCoins,
  Receipt,
  Vault,
  BarChart3,
  History,
  ShieldCheck,
  Settings,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  LogOut,
  AlertTriangle,
} from 'lucide-react';
import { NAV_ITEMS, STATUS_LABELS } from '../../utils/constants';
import { formatUzbekLongDate } from '../../utils/formatters';
import { logout } from '../../store/slices/authSlice';
import {
  toggleSidebarCollapsed,
  setMobileDrawerOpen,
  showToast,
} from '../../store/slices/uiSlice';
import { authApi } from '../../api/authApi';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const ICON_COMPONENTS = {
  LayoutDashboard,
  Users,
  Scissors,
  CreditCard,
  UserCheck,
  CalendarCheck,
  Wallet,
  HandCoins,
  Receipt,
  Vault,
  BarChart3,
  History,
  ShieldCheck,
  Settings,
};

export const MainLayout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isMockMode } = useSelector((state) => state.auth);
  const { sidebarCollapsed, mobileDrawerOpen } = useSelector((state) => state.ui);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user?.role)
  );

  const currentNav =
    visibleNavItems.find((item) =>
      item.path === '/'
        ? location.pathname === '/'
        : location.pathname.startsWith(item.path)
    ) || visibleNavItems[0];

  const handleLogout = async () => {
    await authApi.logout();
    dispatch(logout());
    setLogoutDialogOpen(false);
    showToast(dispatch, {
      type: 'info',
      title: 'Tizimdan chiqildi',
      message: 'Sessiya yakunlandi.',
    });
    navigate('/login');
  };

  const renderNavLinks = (isMobile = false) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {visibleNavItems.map((item) => {
        const Icon = ICON_COMPONENTS[item.icon] || LayoutDashboard;
        const collapsed = !isMobile && sidebarCollapsed;
        return (
          <NavLink
            key={item.key}
            to={item.path}
            end={item.path === '/'}
            onClick={() => isMobile && dispatch(setMobileDrawerOpen(false))}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                  : 'text-slate-300 hover:text-white hover:bg-[#1A1F2B]'
              } ${collapsed ? 'justify-center px-2' : ''}`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#0B0D12] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#11141C] border-r border-[#252B38] transition-all duration-200 ${
          sidebarCollapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#252B38]">
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white shrink-0">
                U
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">Uzboy Textile</p>
                <p className="text-[11px] text-slate-400 truncate">Boshqaruv tizimi</p>
              </div>
            </div>
          ) : (
            <div className="w-8 h-8 mx-auto rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white">
              U
            </div>
          )}
        </div>

        {renderNavLinks(false)}

        <div className="p-3 border-t border-[#252B38] space-y-2">
          <button
            type="button"
            onClick={() => dispatch(toggleSidebarCollapsed())}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-[#1A1F2B] transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Menyuni yig‘ish</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setLogoutDialogOpen(true)}
            title="Chiqish"
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition-colors ${
              sidebarCollapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Chiqish</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => dispatch(setMobileDrawerOpen(false))}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#11141C] border-r border-[#252B38] flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#252B38]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white">
                  U
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Uzboy Textile</p>
                  <p className="text-[11px] text-slate-400">Boshqaruv tizimi</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => dispatch(setMobileDrawerOpen(false))}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#252B38]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavLinks(true)}
            <div className="p-3 border-t border-[#252B38]">
              <button
                type="button"
                onClick={() => {
                  dispatch(setMobileDrawerOpen(false));
                  setLogoutDialogOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                <span>Chiqish</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-6 bg-[#11141C]/90 backdrop-blur-xs border-b border-[#252B38] flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => dispatch(setMobileDrawerOpen(true))}
              className="lg:hidden p-2 rounded-lg border border-[#252B38] text-slate-300 hover:text-white hover:bg-[#1A1F2B]"
              aria-label="Menyuni ochish"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {currentNav?.label || 'Boshqaruv paneli'}
              </p>
              <p className="text-xs text-slate-400 hidden sm:block">
                {formatUzbekLongDate(new Date())}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isMockMode && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30">
                <AlertTriangle className="w-3.5 h-3.5" />
                Namuna rejim
              </span>
            )}
            <div className="flex items-center gap-2.5 pl-3 border-l border-[#252B38]">
              <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-xs font-semibold text-indigo-300">
                {(user?.fullName || user?.username || 'A').charAt(0).toUpperCase()}
              </div>
              <div className="hidden sm:block text-right">
                <p className="text-xs font-medium text-white leading-tight">
                  {user?.fullName || user?.username}
                </p>
                <p className="text-[11px] text-slate-400 leading-tight">
                  {STATUS_LABELS[user?.role] || user?.role}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        isOpen={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        onConfirm={handleLogout}
        title="Tizimdan chiqish"
        message="Haqiqatan ham tizimdan chiqmoqchimisiz?"
        confirmLabel="Chiqish"
        variant="danger"
      />
    </div>
  );
};
