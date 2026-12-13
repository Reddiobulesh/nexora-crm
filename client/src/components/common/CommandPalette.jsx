import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LayoutGrid, Moon, Palette, Search, Sparkles, Sun, X } from 'lucide-react';
import { SIDEBAR_ITEMS } from '../../config/navigation';
import { ROLES, getDashboardPathByRole, useAuth } from '../../context/AuthContext';
import { ACCENT_THEMES, useTheme } from '../../context/ThemeContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { PORTAL_NAV_ITEMS } from '../portal/CustomerSidebar';

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { isCustomerAuthenticated } = useCustomerAuth();
  const { isDark, toggleTheme, setAccent } = useTheme();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
        else window.dispatchEvent(new CustomEvent('nexora:open-palette'));
      }
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const actions = useMemo(() => {
    const list = [];
    if (isCustomerAuthenticated && window.location.pathname.startsWith('/portal')) {
      PORTAL_NAV_ITEMS.forEach((item) => {
        list.push({
          id: `portal-${item.path}`,
          label: item.label,
          group: 'Customer Portal',
          icon: item.icon,
          run: () => navigate(item.path),
        });
      });
    } else if (isAuthenticated && user?.role) {
      SIDEBAR_ITEMS.filter((i) => i.roles.includes(user.role)).forEach((item) => {
        const path =
          item.key === 'dashboard'
            ? getDashboardPathByRole(user.role)
            : item.path;
        list.push({
          id: `staff-${item.key}`,
          label: item.label,
          group: 'Navigate',
          icon: item.icon,
          run: () => navigate(path),
        });
      });
    }

    list.push(
      {
        id: 'dash-admin',
        label: 'Open Admin Dashboard',
        group: 'Dashboards',
        icon: LayoutGrid,
        run: () => navigate(user?.role === ROLES.ADMIN ? '/admin/dashboard' : '/login?role=admin'),
      },
      {
        id: 'dash-sales',
        label: 'Open Sales Executive Dashboard',
        group: 'Dashboards',
        icon: LayoutGrid,
        run: () => navigate(user?.role === ROLES.SALES ? '/sales/dashboard' : '/login?role=sales'),
      },
      {
        id: 'dash-marketing',
        label: 'Open Marketing Manager Dashboard',
        group: 'Dashboards',
        icon: LayoutGrid,
        run: () =>
          navigate(user?.role === ROLES.MARKETING ? '/marketing/dashboard' : '/login?role=marketing'),
      },
      {
        id: 'dash-customer',
        label: 'Open Customer Portal Dashboard',
        group: 'Dashboards',
        icon: LayoutGrid,
        run: () => navigate(isCustomerAuthenticated ? '/portal/dashboard' : '/portal/login'),
      }
    );

    list.push({
      id: 'toggle-theme',
      label: isDark ? 'Switch to Light (White) Mode' : 'Switch to Dark Mode',
      group: 'Appearance',
      icon: isDark ? Sun : Moon,
      run: toggleTheme,
    });

    Object.values(ACCENT_THEMES).forEach((themeItem) => {
      list.push({
        id: `accent-${themeItem.key}`,
        label: `Color Theme: ${themeItem.label}`,
        group: 'Color Palette',
        icon: Palette,
        run: () => setAccent(themeItem.key),
      });
    });

    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (a) =>
        a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
    );
  }, [
    query,
    isAuthenticated,
    isCustomerAuthenticated,
    user?.role,
    isDark,
    toggleTheme,
    setAccent,
    navigate,
  ]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="relative w-full max-w-lg bg-white border border-[#E6EAF0] rounded-2xl shadow-2xl overflow-hidden z-10"
          >
            <div className="px-4 py-3 border-b border-[#E6EAF0] flex items-center gap-3">
              <Search className="w-4 h-4 text-[#5367E8]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a page or command (e.g. Dark Mode, Leads, Deals)..."
                className="flex-1 text-sm bg-transparent focus:outline-none text-[#202B3C]"
              />
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-lg text-[#778398] hover:text-[#202B3C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {actions.map((act) => {
                const Icon = act.icon || Sparkles;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      act.run();
                      setQuery('');
                      onClose();
                    }}
                    className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left hover:bg-[#5367E8]/10 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-[#5367E8]" />
                      <span className="text-xs font-semibold text-[#202B3C]">
                        {act.label}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold uppercase text-[#778398]">
                      {act.group}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
