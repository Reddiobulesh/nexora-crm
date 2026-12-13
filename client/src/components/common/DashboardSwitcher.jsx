import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  ChevronDown,
  LayoutGrid,
  Megaphone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  ROLES,
  getDashboardPathByRole,
  useAuth,
} from '../../context/AuthContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useToast } from '../../context/ToastContext';

const DASHBOARD_OPTIONS = [
  {
    key: 'admin',
    label: 'Admin Dashboard',
    sub: 'Full CRM & Analytics',
    icon: ShieldCheck,
    role: ROLES.ADMIN,
  },
  {
    key: 'sales',
    label: 'Sales Executive',
    sub: 'Pipeline, Leads & Deals',
    icon: Briefcase,
    role: ROLES.SALES,
  },
  {
    key: 'marketing',
    label: 'Marketing Manager',
    sub: 'Campaigns, Segments & ROI',
    icon: Megaphone,
    role: ROLES.MARKETING,
  },
  {
    key: 'customer',
    label: 'Customer Portal',
    sub: 'Enquiries, Deals & Support',
    icon: UserCheck,
    role: 'customer',
  },
];

export default function DashboardSwitcher() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { isCustomerAuthenticated } = useCustomerAuth();
  const { addToast } = useToast();
  const [open, setOpen] = useState(false);

  const isPortal = location.pathname.startsWith('/portal');
  const activeKey = isPortal
    ? 'customer'
    : user?.role === ROLES.ADMIN
      ? 'admin'
      : user?.role === ROLES.SALES
        ? 'sales'
        : user?.role === ROLES.MARKETING
          ? 'marketing'
          : 'admin';

  const handleSwitch = (opt) => {
    setOpen(false);
    if (opt.role === 'customer') {
      if (isCustomerAuthenticated) {
        navigate('/portal/dashboard');
      } else {
        addToast({
          title: 'Customer Portal Sign-In Required',
          message: 'Please sign in with your Customer Portal credentials or Email OTP.',
          type: 'info',
        });
        navigate('/portal/login');
      }
      return;
    }

    if (user?.role === opt.role) {
      navigate(getDashboardPathByRole(opt.role));
      return;
    }

    addToast({
      title: `${opt.label} Login`,
      message: `Please authenticate as ${opt.label} using Password or Email OTP.`,
      type: 'info',
    });
    navigate(`/login?role=${opt.key}`);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#E6EAF0] bg-[#F5F7FB] hover:border-[#5367E8] text-xs font-semibold text-[#202B3C] cursor-pointer"
        title="Switch Role Dashboard"
      >
        <LayoutGrid className="w-3.5 h-3.5 text-[#5367E8]" />
        <span className="hidden sm:inline">Dashboards</span>
        <ChevronDown className="w-3.5 h-3.5 text-[#778398]" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] bg-white border border-[#E6EAF0] rounded-2xl shadow-xl p-2 z-50 space-y-1"
          >
            <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#778398]">
              Switch Dashboard View
            </p>
            {DASHBOARD_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = activeKey === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleSwitch(opt)}
                  className={`w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#5367E8]/10 text-[#5367E8]'
                      : 'text-[#202B3C] hover:bg-[#F5F7FB]'
                  }`}
                >
                  <div
                    className={`p-1.5 rounded-lg shrink-0 ${
                      active
                        ? 'bg-[#5367E8] text-white'
                        : 'bg-[#F5F7FB] text-[#5367E8]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{opt.label}</p>
                    <p className="text-[11px] text-[#778398] truncate">
                      {opt.sub}
                    </p>
                  </div>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
