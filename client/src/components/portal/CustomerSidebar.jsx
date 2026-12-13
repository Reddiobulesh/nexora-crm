import { NavLink } from 'react-router-dom';
import {
  Activity,
  Bell,
  Briefcase,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  Settings,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import nexoraLogo from '../../assets/nexora-logo.png';

export const PORTAL_NAV_ITEMS = [
  { label: 'Overview', path: '/portal/dashboard', icon: LayoutDashboard },
  { label: 'My Profile', path: '/portal/profile', icon: User },
  { label: 'My Enquiries', path: '/portal/enquiries', icon: HelpCircle },
  { label: 'My Deals', path: '/portal/deals', icon: Briefcase },
  { label: 'My Appointments', path: '/portal/appointments', icon: CalendarClock },
  { label: 'My Activities', path: '/portal/activities', icon: Activity },
  { label: 'Support Tickets', path: '/portal/tickets', icon: LifeBuoy },
  { label: 'Notifications', path: '/portal/notifications', icon: Bell },
  { label: 'Announcements', path: '/portal/announcements', icon: Megaphone },
  { label: 'Documents', path: '/portal/documents', icon: FileText },
  { label: 'Account Settings', path: '/portal/settings', icon: Settings },
];

export default function CustomerSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const renderNav = (isMobile = false) => (
    <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-1">
      {PORTAL_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => isMobile && onCloseMobile()}
            title={collapsed && !isMobile ? item.label : undefined}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#5367E8] text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`
            }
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
      {/* Desktop Collapsible Sidebar (Matches Admin/Sales/Marketing #17243A) */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 256 }}
        transition={{ duration: 0.22, ease: 'easeInOut' }}
        className="hidden lg:flex flex-col shrink-0 bg-[#17243A] text-white h-screen sticky top-0 border-r border-white/10 select-none z-40"
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
              <img
                src={nexoraLogo}
                alt="NEXORA Portal"
                className="w-full h-full object-contain"
              />
            </div>
            {!collapsed && (
              <div className="leading-tight truncate">
                <span className="font-bold tracking-tight text-white text-base">
                  NEXORA
                </span>
                <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#12A8A0]/20 text-[#12A8A0]">
                  PORTAL
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderNav(false)}

        {!collapsed && (
          <div className="p-3 m-3 rounded-xl bg-white/5 border border-white/10 shrink-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Sparkles className="w-3.5 h-3.5 text-[#12A8A0]" />
              <span>Customer Portal</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              Direct workspace synced with your NEXORA account team.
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
              <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center overflow-hidden">
                    <img
                      src={nexoraLogo}
                      alt="NEXORA Portal"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="font-bold tracking-tight text-base">
                    NEXORA PORTAL
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderNav(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
