import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Clock,
  KeyRound,
  Mail,
  Megaphone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  ROLES,
  getDashboardPathByRole,
  useAuth,
} from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import PasswordInput from '../../components/common/PasswordInput';
import AuthShowcase from '../../components/auth/AuthShowcase';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';

const LOGIN_DASHBOARD_TABS = [
  {
    key: ROLES.ADMIN,
    queryKey: 'admin',
    label: 'Admin',
    fullLabel: 'Admin Dashboard',
    icon: ShieldCheck,
  },
  {
    key: ROLES.SALES,
    queryKey: 'sales',
    label: 'Sales',
    fullLabel: 'Sales Executive Dashboard',
    icon: Briefcase,
  },
  {
    key: ROLES.MARKETING,
    queryKey: 'marketing',
    label: 'Marketing',
    fullLabel: 'Marketing Manager Dashboard',
    icon: Megaphone,
  },
  {
    key: 'customer',
    queryKey: 'customer',
    label: 'Customer',
    fullLabel: 'Customer Portal Dashboard',
    icon: UserCheck,
  },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    login,
    sendStaffOtp,
    verifyStaffLoginOtp,
    verifyStaffRegistrationOtp,
    loading: staffLoading,
  } = useAuth();
  const {
    loginCustomer,
    sendCustomerOtp,
    verifyCustomerLoginOtp,
    verifyCustomerRegistrationOtp,
    loading: customerLoading,
  } = useCustomerAuth();
  const { addToast } = useToast();

  const [selectedDashboard, setSelectedDashboard] = useState(ROLES.ADMIN);
  const [authMethod, setAuthMethod] = useState('password'); // 'password' | 'otp'
  const [step, setStep] = useState('credentials'); // 'credentials' | 'verify_login_otp' | 'verify_email_otp'
  const [email, setEmail] = useState('admin@nexoracrm.com');
  const [password, setPassword] = useState('Nexora@123');
  const [otp, setOtp] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');

  useEffect(() => {
    const qRole = searchParams.get('role');
    if (qRole) {
      const matched = LOGIN_DASHBOARD_TABS.find(
        (t) => t.queryKey === qRole || t.key === qRole
      );
      if (matched) {
        setSelectedDashboard(matched.key);
        if (matched.key === ROLES.ADMIN) {
          setEmail('admin@nexoracrm.com');
          setPassword('Nexora@123');
        } else {
          setEmail('');
          setPassword('');
        }
      }
    }
  }, [searchParams]);

  const activeTab =
    LOGIN_DASHBOARD_TABS.find((t) => t.key === selectedDashboard) ||
    LOGIN_DASHBOARD_TABS[0];
  const loading = staffLoading || customerLoading;
  const isCustomerMode = selectedDashboard === 'customer';

  const handleSelectTab = (tab) => {
    setSelectedDashboard(tab.key);
    setStep('credentials');
    setOtp('');
    setError('');
    setStatusNotice('');
    if (tab.key === ROLES.ADMIN) {
      setEmail('admin@nexoracrm.com');
      setPassword('Nexora@123');
    } else {
      setEmail('');
      setPassword('');
    }
  };

  const handleSuccessRedirect = (res) => {
    if (isCustomerMode) {
      addToast({
        title: `Welcome, ${res.customer.name}`,
        message: 'Verified & signed in to Customer Portal Dashboard.',
        type: 'success',
      });
      navigate('/portal/dashboard', { replace: true });
    } else {
      addToast({
        title: `Welcome back, ${res.user.name}`,
        message: 'Login OTP verified. Workspace unlocked.',
        type: 'success',
      });
      navigate(getDashboardPathByRole(res.user.role), { replace: true });
    }
  };

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatusNotice('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (authMethod === 'otp') {
      const res = isCustomerMode
        ? await sendCustomerOtp({ email, purpose: 'login' })
        : await sendStaffOtp({ email, purpose: 'login' });

      if (res.ok) {
        addToast({
          title: 'Login OTP Sent',
          message: 'Check your email inbox for the 6-digit code.',
          type: 'success',
        });
        setStatusNotice(res.message);
        setStep('verify_login_otp');
      } else if (res.code === 'EMAIL_NOT_VERIFIED') {
        const resendRes = isCustomerMode
          ? await sendCustomerOtp({ email, purpose: 'register' })
          : await sendStaffOtp({ email, purpose: 'register' });
        setStatusNotice(
          resendRes.ok
            ? 'Your email is not verified yet. A 6-digit verification OTP has been sent to your inbox.'
            : res.message
        );
        setStep('verify_email_otp');
      } else {
        setError(res.message);
      }
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    const res = isCustomerMode
      ? await loginCustomer({ email, password, rememberMe })
      : await login({ email, password, rememberMe });

    if (res.ok && res.requiresOtp) {
      addToast({
        title: 'Login Verification Required',
        message: 'We sent a 6-digit verification OTP to your email.',
        type: 'info',
      });
      setStatusNotice(res.message);
      setStep('verify_login_otp');
      return;
    }

    if (res.ok) {
      handleSuccessRedirect(res);
      return;
    }

    if (res.code === 'EMAIL_NOT_VERIFIED') {
      setStatusNotice(res.message);
      setStep('verify_email_otp');
    } else {
      setError(res.message);
    }
  };

  const handleVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (step === 'verify_email_otp') {
      const res = isCustomerMode
        ? await verifyCustomerRegistrationOtp({ email, otp })
        : await verifyStaffRegistrationOtp({ email, otp });

      if (res.ok) {
        addToast({
          title: 'Email Verified',
          message: res.message,
          type: 'success',
        });
        setStep('credentials');
        setOtp('');
        setStatusNotice(res.message);
      } else {
        setError(res.message);
      }
      return;
    }

    const res = isCustomerMode
      ? await verifyCustomerLoginOtp({ email, otp, rememberMe })
      : await verifyStaffLoginOtp({ email, otp, rememberMe });

    if (res.ok) {
      handleSuccessRedirect(res);
    } else {
      setError(res.message);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    const purpose = step === 'verify_email_otp' ? 'register' : 'login';
    const res = isCustomerMode
      ? await sendCustomerOtp({ email, purpose })
      : await sendStaffOtp({ email, purpose });
    if (res.ok) {
      addToast({
        title: 'OTP Resent',
        message: 'A new 6-digit verification code has been emailed.',
        type: 'success',
      });
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex flex-col lg:flex-row">
      {/* Responsive Brand & Looping CRM Showcase */}
      <AuthShowcase variant="staff" />

      {/* Right Login Panel */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 lg:p-10 relative">
        <div className="w-full max-w-md flex justify-end mb-3 lg:mb-0 lg:w-auto lg:absolute lg:top-5 lg:right-5">
          <ThemeToggleButton />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="w-full max-w-md bg-white border border-[#E6EAF0] rounded-2xl shadow-sm p-5 sm:p-8"
        >

          <h2 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Sign in to your workspace
          </h2>
          <p className="text-sm text-[#778398] mt-1">
            Select a role portal and authenticate with Password + OTP or Email OTP.
          </p>

          {/* 4 Dashboard Role Selector Tabs */}
          <div className="mt-5">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#778398] mb-1.5">
              Select Dashboard Role
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#F5F7FB] p-1 rounded-xl border border-[#E6EAF0]">
              {LOGIN_DASHBOARD_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = selectedDashboard === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleSelectTab(tab)}
                    className={`py-2 px-1.5 rounded-lg text-[11px] font-semibold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#5367E8] text-white shadow-sm'
                        : 'text-[#778398] hover:text-[#202B3C]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 leading-relaxed flex items-start gap-2">
              <Clock className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {statusNotice && !error && (
            <div className="mt-4 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-800 leading-relaxed">
              {statusNotice}
            </div>
          )}

          {step === 'credentials' ? (
            <>
              {/* Auth Method Toggle */}
              <div className="mt-4 grid grid-cols-2 gap-1.5 bg-[#F5F7FB] p-1 rounded-xl border border-[#E6EAF0]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('password');
                    setError('');
                  }}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    authMethod === 'password'
                      ? 'bg-white text-[#202B3C] shadow-xs'
                      : 'text-[#778398]'
                  }`}
                >
                  Password + OTP Verify
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('otp');
                    setError('');
                  }}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    authMethod === 'otp'
                      ? 'bg-white text-[#202B3C] shadow-xs'
                      : 'text-[#778398]'
                  }`}
                >
                  Email OTP Login
                </button>
              </div>

              <form onSubmit={handleCredentialsSubmit} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-xs font-semibold text-[#202B3C] mb-1.5"
                  >
                    {isCustomerMode ? 'Customer Email' : 'Work Email'}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#778398] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isCustomerMode ? 'you@company.com' : 'name@company.com'}
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl text-[#202B3C] placeholder:text-[#778398] focus:outline-none focus:bg-white focus:border-[#5367E8] transition-colors"
                    />
                  </div>
                </div>

                {authMethod === 'password' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="password"
                        className="block text-xs font-semibold text-[#202B3C]"
                      >
                        Password
                      </label>
                      <Link
                        to={
                          isCustomerMode
                            ? '/portal/forgot-password'
                            : '/forgot-password'
                        }
                        className="text-xs font-medium text-[#5367E8] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <PasswordInput
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs text-[#778398] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[#E6EAF0] text-[#5367E8] focus:ring-[#5367E8]"
                    />
                    Remember me
                  </label>
                  <Link
                    to={isCustomerMode ? '/portal/register' : '/register'}
                    className="text-xs font-semibold text-[#5367E8] hover:underline"
                  >
                    Create {isCustomerMode ? 'Customer' : 'Staff'} Account →
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  <span>
                    {loading
                      ? selectedDashboard === ROLES.ADMIN && authMethod === 'password'
                        ? 'Signing in...'
                        : 'Sending Verification OTP...'
                      : authMethod === 'otp'
                        ? `Send Login OTP (${activeTab.label})`
                        : selectedDashboard === ROLES.ADMIN
                          ? 'Sign In to Admin Dashboard'
                          : `Continue to ${activeTab.label} OTP Verification`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={handleVerifyOtpSubmit} className="mt-5 space-y-4">
              <div className="p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] text-xs text-[#202B3C]">
                Enter the 6-digit verification code emailed for{' '}
                <strong>{email}</strong>.
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202B3C] mb-1.5">
                  6-Digit Verification OTP
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#778398] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full pl-10 pr-4 py-2.5 text-sm font-mono tracking-[0.28em] bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-2.5 px-4 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {loading
                    ? 'Verifying...'
                    : step === 'verify_email_otp'
                      ? 'Verify Registration Email'
                      : 'Verify OTP & Sign In'}
                </span>
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep('credentials');
                    setOtp('');
                    setError('');
                  }}
                  className="inline-flex items-center gap-1 text-[#778398] hover:text-[#202B3C] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="font-semibold text-[#5367E8] hover:underline cursor-pointer"
                >
                  Resend OTP Code
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
}
