import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  User,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useToast } from '../../context/ToastContext';
import customerApi from '../../services/customerApi';
import { PORTAL_NAV_ITEMS } from './CustomerSidebar';
import ThemeToggleButton from '../common/ThemeToggleButton';
import ColorThemePicker from '../common/ColorThemePicker';
import DashboardSwitcher from '../common/DashboardSwitcher';
import { resolveNotificationRoute } from '../../utils/notificationLinks';

export default function CustomerHeader({ onOpenMobileMenu }) {
  const { customer, logoutCustomer, syncTick } = useCustomerAuth();
  const { addToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    customerApi
      .get('/customer/notifications')
      .then((res) => setNotifications(res.data?.notifications || []))
      .catch(() => {});
  }, [syncTick, location.pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeItem = PORTAL_NAV_ITEMS.find(
    (item) => item.path === location.pathname
  );

  const initials = (customer?.name || 'CU')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleMarkAllRead = async () => {
    try {
      await customerApi.put('/customer/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      addToast({
        title: 'Notifications cleared',
        message: 'All portal notifications marked as read.',
        type: 'success',
      });
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logoutCustomer();
    addToast({
      title: 'Signed out',
      message: 'You have signed out of the Customer Portal.',
      type: 'info',
    });
    navigate('/portal/login');
  };

  return (
    <header className="h-16 bg-white/95 backdrop-blur border-b border-[#E6EAF0] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl border border-[#E6EAF0] text-[#202B3C] hover:bg-[#F5F7FB] shrink-0"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav className="flex items-center gap-1.5 text-sm min-w-0 truncate">
          <Link
            to="/portal/dashboard"
            className="text-[#778398] hover:text-[#5367E8] font-medium hidden sm:inline shrink-0"
          >
            Customer Portal
          </Link>
          <span className="text-[#778398] hidden sm:inline shrink-0">/</span>
          <span className="font-semibold text-[#202B3C] truncate">
            {activeItem?.label || 'Overview'}
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <DashboardSwitcher />
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('nexora:open-palette'))}
          title="Quick Jump (Ctrl+K)"
          className="hidden xl:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-[#E6EAF0] bg-[#F5F7FB] hover:border-[#5367E8] text-xs text-[#778398] cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span>Quick Jump</span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-semibold bg-white border border-[#E6EAF0] rounded">
            Ctrl+K
          </kbd>
        </button>
        <ColorThemePicker />
        <ThemeToggleButton />
        {/* Notifications Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            className="relative p-2 rounded-xl border border-[#E6EAF0] bg-white hover:bg-[#F5F7FB] text-[#202B3C] cursor-pointer"
            aria-label="Notifications"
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
                className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] sm:w-96 bg-white border border-[#E6EAF0] rounded-2xl shadow-xl z-50 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-[#E6EAF0] flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-[#202B3C]">
                      Portal Notifications
                    </h3>
                    <p className="text-xs text-[#778398]">
                      {unreadCount} unread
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
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.slice(0, 6).map((item) => (
                      <div
                        key={item._id}
                        onClick={async () => {
                          await customerApi
                            .put(`/customer/notifications/${item._id}/read`)
                            .catch(() => {});
                          setNotifications((prev) =>
                            prev.map((n) =>
                              n._id === item._id ? { ...n, read: true } : n
                            )
                          );
                          setNotifOpen(false);
                          navigate(resolveNotificationRoute(item, true));
                        }}
                        className={`px-4 py-3 cursor-pointer hover:bg-[#F5F7FB] ${
                          !item.read ? 'bg-[#5367E8]/[0.04]' : ''
                        }`}
                      >
                        <div className="flex justify-between gap-2">
                          <p className="text-xs font-semibold text-[#202B3C]">
                            {item.title}
                          </p>
                          <span className="text-[11px] text-[#778398]">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-[#778398] mt-1">
                          {item.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <div className="px-4 py-2.5 bg-[#F5F7FB] border-t border-[#E6EAF0] text-center">
                  <Link
                    to="/portal/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-semibold text-[#5367E8] hover:underline"
                  >
                    View all notifications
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
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-xl border border-[#E6EAF0] hover:bg-[#F5F7FB] cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#5367E8] text-white text-xs font-semibold flex items-center justify-center">
              {initials}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-semibold text-[#202B3C]">
                {customer?.name}
              </p>
              <p className="text-[11px] text-[#778398]">{customer?.company}</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#778398] hidden sm:block" />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-2rem)] bg-white border border-[#E6EAF0] rounded-2xl shadow-xl py-1.5 z-50"
              >
                <div className="px-4 py-2.5 border-b border-[#E6EAF0]">
                  <p className="text-xs font-semibold text-[#202B3C] truncate">
                    {customer?.name}
                  </p>
                  <p className="text-[11px] text-[#778398] truncate">
                    {customer?.email}
                  </p>
                </div>
                <Link
                  to="/portal/profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#202B3C] hover:bg-[#F5F7FB]"
                >
                  <User className="w-4 h-4 text-[#778398]" />
                  My Profile
                </Link>
                <Link
                  to="/portal/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#202B3C] hover:bg-[#F5F7FB]"
                >
                  <Settings className="w-4 h-4 text-[#778398]" />
                  Account Settings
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
