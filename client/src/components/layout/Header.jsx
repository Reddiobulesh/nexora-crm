import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  CheckCheck,
  ChevronDown,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ROUTE_TITLES, SIDEBAR_ITEMS } from '../../config/navigation';
import {
  formatRoleLabel,
  getDashboardPathByRole,
  useAuth,
} from '../../context/AuthContext';
import { useCrm } from '../../context/CrmContext';
import { useToast } from '../../context/ToastContext';
import ThemeToggleButton from '../common/ThemeToggleButton';
import ColorThemePicker from '../common/ColorThemePicker';
import DashboardSwitcher from '../common/DashboardSwitcher';
import { resolveNotificationRoute } from '../../utils/notificationLinks';

export default function Header({ onOpenMobileMenu }) {
  const { user, logout } = useAuth();
  const {
    leads,
    customers,
    deals,
    products,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCrm();
  const { addToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const baseRouteKey = `/${location.pathname.split('/').slice(1, 3).join('/')}`;
  const routeMeta =
    ROUTE_TITLES[location.pathname] ||
    ROUTE_TITLES[`/${location.pathname.split('/')[1]}`] ||
    ROUTE_TITLES[baseRouteKey] || {
      title: 'Workspace',
      group: 'NEXORA CRM',
    };

  // Global search across permitted modules AND live CRM records
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const results = [];

    SIDEBAR_ITEMS.filter(
      (item) =>
        user?.role &&
        item.roles.includes(user.role) &&
        item.label.toLowerCase().includes(q)
    )
      .slice(0, 3)
      .forEach((item) => {
        results.push({
          id: `mod-${item.key}`,
          group: 'Module',
          label: item.label,
          sub: 'Navigate to page',
          path:
            item.key === 'dashboard'
              ? getDashboardPathByRole(user?.role)
              : item.path,
          icon: item.icon,
        });
      });

    leads
      .filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.company.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((l) => {
        results.push({
          id: l._id,
          group: 'Lead',
          label: l.name,
          sub: `${l.company} · ${l.status}`,
          path: `/leads/${l._id}`,
          icon: UserPlus,
        });
      });

    customers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.company.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((c) => {
        results.push({
          id: c._id,
          group: 'Customer',
          label: c.company,
          sub: `${c.name} · $${c.lifetimeValue.toLocaleString()} LTV`,
          path: `/customers/${c._id}`,
          icon: Users,
        });
      });

    deals
      .filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.company.toLowerCase().includes(q)
      )
      .slice(0, 2)
      .forEach((d) => {
        results.push({
          id: d._id,
          group: 'Deal',
          label: d.title,
          sub: `${d.stage} · $${d.value.toLocaleString()}`,
          path: `/deals/${d._id}`,
          icon: Briefcase,
        });
      });

    products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
      )
      .slice(0, 2)
      .forEach((p) => {
        results.push({
          id: p._id,
          group: 'Product',
          label: p.name,
          sub: `${p.sku} · $${p.price.toLocaleString()}`,
          path: '/products',
          icon: Package,
        });
      });

    return results.slice(0, 8);
  }, [searchQuery, user?.role, leads, customers, deals, products]);

  const initials = (user?.name || 'NX')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleMarkAllRead = () => {
    markAllNotificationsRead();
    addToast({
      title: 'Notifications cleared',
      message: 'All notifications marked as read.',
      type: 'success',
    });
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    addToast({
      title: 'Signed out',
      message: 'You have been securely logged out.',
      type: 'info',
    });
    navigate('/login');
  };

  const formatTimeAgo = (iso) => {
    const mins = Math.max(
      1,
      Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
    );
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <header className="h-16 bg-white/95 backdrop-blur border-b border-[#E6EAF0] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      {/* Left: Mobile Menu + Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl border border-[#E6EAF0] text-[#202B3C] hover:bg-[#F5F7FB] shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-sm min-w-0 truncate"
        >
          <Link
            to={getDashboardPathByRole(user?.role)}
            className="text-[#778398] hover:text-[#5367E8] font-medium hidden sm:inline shrink-0"
          >
            NEXORA
          </Link>
          <span className="text-[#778398] hidden sm:inline shrink-0">/</span>
          <span className="text-[#778398] hidden xl:inline shrink-0">
            {routeMeta.group}
          </span>
          <span className="text-[#778398] hidden xl:inline shrink-0">/</span>
          <span className="font-semibold text-[#202B3C] truncate">
            {routeMeta.title}
          </span>
        </nav>
      </div>

      {/* Right: Quick Command + Global Search + Theme + Notifications + Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <DashboardSwitcher />
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('nexora:open-palette'))}
          title="Quick Command Palette (Ctrl+K)"
          className="hidden 2xl:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-[#E6EAF0] bg-[#F5F7FB] hover:border-[#5367E8] text-xs text-[#778398] cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span>Quick Jump</span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-semibold bg-white border border-[#E6EAF0] rounded">
            Ctrl+K
          </kbd>
        </button>

        {/* Global Search */}
        <div className="relative hidden lg:block w-48 xl:w-64 shrink-0">
          <Search className="w-4 h-4 text-[#778398] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            placeholder="Global search: leads, customers, deals..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl text-[#202B3C] placeholder:text-[#778398] focus:outline-none focus:bg-white focus:border-[#5367E8] transition-colors"
          />
          {searchFocused && searchQuery.trim() && (
            <div className="absolute left-0 right-0 mt-2 bg-white border border-[#E6EAF0] rounded-2xl shadow-xl py-1.5 z-30 max-h-96 overflow-y-auto">
              {searchResults.length === 0 ? (
                <p className="px-4 py-3 text-xs text-[#778398]">
                  No matching CRM records found.
                </p>
              ) : (
                searchResults.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseDown={() => {
                        navigate(item.path);
                        setSearchQuery('');
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#F5F7FB] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 rounded-lg bg-[#5367E8]/10 text-[#5367E8] shrink-0">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#202B3C] truncate">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-[#778398] truncate">
                            {item.sub}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[#F5F7FB] text-[#778398] shrink-0">
                        {item.group}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Theme & Color Accent Picker */}
        <ColorThemePicker />
        <ThemeToggleButton />

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            className="relative p-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-[#202B3C] transition-colors cursor-pointer"
            aria-label="Open notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#5367E8] text-white text-[10px] font-semibold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] sm:w-96 bg-white border border-[#E6EAF0] rounded-2xl shadow-xl z-50 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-[#E6EAF0] flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-[#202B3C]">
                      Notifications
                    </h3>
                    <p className="text-xs text-[#778398]">
                      {unreadCount} unread updates
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#5367E8] hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-[#E6EAF0]">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-[#778398]">
                      You&apos;re all caught up!
                    </p>
                  ) : (
                    notifications.slice(0, 6).map((item) => (
                      <div
                        key={item._id}
                        onClick={() => {
                          markNotificationRead(item._id);
                          setNotifOpen(false);
                          navigate(resolveNotificationRoute(item, false));
                        }}
                        className={`px-4 py-3 cursor-pointer hover:bg-[#F5F7FB] transition-colors ${
                          !item.read ? 'bg-[#5367E8]/[0.04]' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-[#202B3C]">
                            {item.title}
                          </p>
                          <span className="text-[11px] text-[#778398] shrink-0">
                            {formatTimeAgo(item.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-[#778398] mt-1 leading-relaxed">
                          {item.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <div className="px-4 py-2.5 bg-[#F5F7FB] border-t border-[#E6EAF0] text-center">
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-semibold text-[#5367E8] hover:underline"
                  >
                    Open Notification Center
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-xl border border-[#E6EAF0] hover:bg-[#F5F7FB] transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#5367E8] text-white text-xs font-semibold flex items-center justify-center">
              {initials}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-semibold text-[#202B3C]">
                {user?.name || 'User'}
              </p>
              <p className="text-[11px] text-[#778398]">
                {formatRoleLabel(user?.role)}
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#778398] hidden sm:block" />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-2rem)] bg-white border border-[#E6EAF0] rounded-2xl shadow-xl py-1.5 z-50"
              >
                <div className="px-4 py-2.5 border-b border-[#E6EAF0]">
                  <p className="text-xs font-semibold text-[#202B3C] truncate">
                    {user?.name}
                  </p>
                  <p className="text-[11px] text-[#778398] truncate">
                    {user?.email}
                  </p>
                </div>
                <Link
                  to="/settings?tab=profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#202B3C] hover:bg-[#F5F7FB]"
                >
                  <User className="w-4 h-4 text-[#778398]" />
                  Profile & Preferences
                </Link>
                <Link
                  to="/settings?tab=company"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#202B3C] hover:bg-[#F5F7FB]"
                >
                  <Settings className="w-4 h-4 text-[#778398]" />
                  Workspace Settings
                </Link>
                <div className="my-1 border-t border-[#E6EAF0]" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 text-left cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
