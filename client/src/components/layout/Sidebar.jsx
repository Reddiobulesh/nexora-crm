import { NavLink, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SIDEBAR_ITEMS } from '../../config/navigation';
import { getDashboardPathByRole, useAuth } from '../../context/AuthContext';
import nexoraLogo from '../../assets/nexora-logo.png';

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { user } = useAuth();
  const location = useLocation();

  const visibleItems = SIDEBAR_ITEMS.filter(
    (item) => user?.role && item.roles.includes(user.role)
  );

  const renderLinks = (isMobile = false) => (
    <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-1">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        const targetPath =
          item.key === 'dashboard'
            ? getDashboardPathByRole(user?.role)
            : item.path;
        const isActive =
          location.pathname === targetPath ||
          (item.key !== 'dashboard' && location.pathname.startsWith(`${targetPath}/`));

        return (
          <NavLink
            key={item.key}
            to={targetPath}
            onClick={() => isMobile && onCloseMobile()}
            title={collapsed && !isMobile ? item.label : undefined}
            className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              isActive
                ? 'bg-[#5367E8] text-white shadow-sm'
                : 'text-slate-300 hover:bg-white/8 hover:text-white'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {(!collapsed || isMobile) && (
              <span className="truncate">{item.label}</span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 256 }}
        transition={{ duration: 0.22, ease: 'easeInOut' }}
        className="hidden lg:flex flex-col shrink-0 bg-[#17243A] text-white h-screen sticky top-0 border-r border-white/10 select-none z-30"
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
              <img
                src={nexoraLogo}
                alt="NEXORA CRM"
                className="w-full h-full object-contain"
              />
            </div>
            {!collapsed && (
              <div className="leading-tight truncate">
                <span className="font-bold tracking-tight text-white text-base">
                  NEXORA
                </span>
                <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#12A8A0]/20 text-[#12A8A0]">
                  CRM
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderLinks(false)}

        {!collapsed && (
          <div className="p-3 m-3 rounded-xl bg-white/5 border border-white/10 shrink-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Sparkles className="w-3.5 h-3.5 text-[#12A8A0]" />
              <span>Enterprise Suite</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              Role-scoped workspace with real-time pipeline & workflow automation.
            </p>
          </div>
        )}
      </motion.aside>

      {/* Mobile Slide-Over Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="relative w-72 max-w-[85vw] bg-[#17243A] text-white flex flex-col h-full shadow-2xl z-10"
            >
              <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center overflow-hidden">
                    <img
                      src={nexoraLogo}
                      alt="NEXORA CRM"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="font-bold tracking-tight text-base">
                    NEXORA CRM
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                  aria-label="Close navigation menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderLinks(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
