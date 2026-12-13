import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  KeyRound,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useToast } from '../../context/ToastContext';
import PasswordInput from '../../components/common/PasswordInput';
import AuthShowcase from '../../components/auth/AuthShowcase';
import ThemeToggleButton from '../../components/common/ThemeToggleButton';

export default function CustomerLoginPage() {
  const navigate = useNavigate();
  const {
    loginCustomer,
    sendCustomerOtp,
    verifyCustomerLoginOtp,
    verifyCustomerRegistrationOtp,
    loading,
  } = useCustomerAuth();
  const { addToast } = useToast();

  const [authMethod, setAuthMethod] = useState('password'); // 'password' | 'otp'
  const [step, setStep] = useState('credentials'); // 'credentials' | 'verify_login_otp' | 'verify_email_otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (authMethod === 'otp') {
      const res = await sendCustomerOtp({ email, purpose: 'login' });
      if (res.ok) {
        addToast({
          title: 'Login OTP Sent',
          message: 'Check your email inbox for your 6-digit login code.',
          type: 'success',
        });
        setNotice(res.message);
        setStep('verify_login_otp');
      } else {
        setError(res.message);
      }
      return;
    }

    const res = await loginCustomer({ email, password, rememberMe });
    if (res.ok && res.requiresOtp) {
      addToast({
        title: 'Login Verification Sent',
        message: 'Enter the 6-digit OTP emailed to you.',
        type: 'info',
      });
      setNotice(res.message);
      setStep('verify_login_otp');
      return;
    }

    if (res.ok) {
      addToast({
        title: `Welcome, ${res.customer.name}`,
        message: 'Signed in to NEXORA Customer Portal.',
        type: 'success',
      });
      navigate('/portal/dashboard', { replace: true });
      return;
    }

    if (res.code === 'EMAIL_NOT_VERIFIED') {
      setNotice(res.message);
      setStep('verify_email_otp');
    } else {
      setError(res.message);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');

    if (step === 'verify_email_otp') {
      const res = await verifyCustomerRegistrationOtp({ email, otp });
      if (res.ok) {
        addToast({
          title: 'Email Verified',
          message: res.message,
          type: 'success',
        });
        setStep('credentials');
        setOtp('');
        setNotice(res.message);
      } else {
        setError(res.message);
      }
      return;
    }

    const res = await verifyCustomerLoginOtp({ email, otp, rememberMe });
    if (res.ok) {
      addToast({
        title: `Welcome, ${res.customer.name}`,
        message: 'Verified & signed in to NEXORA Customer Portal.',
        type: 'success',
      });
      navigate('/portal/dashboard', { replace: true });
    } else {
      setError(res.message);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    const purpose = step === 'verify_email_otp' ? 'register' : 'login';
    const res = await sendCustomerOtp({ email, purpose });
    if (res.ok) {
      addToast({
        title: 'OTP Resent',
        message: 'A new 6-digit verification code was sent to your email.',
        type: 'success',
      });
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex flex-col lg:flex-row">
      {/* Responsive Brand & Looping Portal Showcase */}
      <AuthShowcase variant="customer" />

      {/* Right Login Card */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8 lg:p-10 relative">
        <div className="w-full max-w-md flex justify-end mb-3 lg:mb-0 lg:w-auto lg:absolute lg:top-5 lg:right-5">
          <ThemeToggleButton />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white border border-[#E6EAF0] rounded-2xl shadow-sm p-5 sm:p-8"
        >

          <h2 className="text-2xl font-bold text-[#202B3C] tracking-tight">
            Customer Portal Sign In
          </h2>
          <p className="text-sm text-[#778398] mt-1">
            Sign in with Password + OTP or Email OTP verification.
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
              <Clock className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && !error && (
            <div className="mt-4 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-800">
              {notice}
            </div>
          )}

          {step === 'credentials' ? (
            <>
              <div className="mt-4 grid grid-cols-2 gap-1.5 bg-[#F5F7FB] p-1 rounded-xl border border-[#E6EAF0]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('password');
                    setError('');
                  }}
                  className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    authMethod === 'password'
                      ? 'bg-white text-[#202B3C] shadow-xs'
                      : 'text-[#778398]'
                  }`}
                >
                  Password + OTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('otp');
                    setError('');
                  }}
                  className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    authMethod === 'otp'
                      ? 'bg-white text-[#202B3C] shadow-xs'
                      : 'text-[#778398]'
                  }`}
                >
                  Email OTP Login
                </button>
              </div>

              <form onSubmit={handleCredentialsSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#202B3C] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#778398] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
                    />
                  </div>
                </div>

                {authMethod === 'password' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-[#202B3C]">
                        Password
                      </label>
                      <Link
                        to="/portal/forgot-password"
                        className="text-xs font-medium text-[#5367E8] hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <PasswordInput
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                    />
                  </div>
                )}

                <label className="inline-flex items-center gap-2 text-xs text-[#778398] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[#E6EAF0] text-[#5367E8]"
                  />
                  Remember me
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {loading
                      ? 'Sending OTP...'
                      : authMethod === 'otp'
                        ? 'Send Login OTP'
                        : 'Continue to OTP Verification'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
              <div className="p-3 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] text-xs text-[#202B3C]">
                Enter the 6-digit OTP sent to <strong>{email}</strong>.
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
                      : 'Verify OTP & Enter Portal'}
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

          <div className="mt-5 pt-5 border-t border-[#E6EAF0] space-y-2.5">
            <p className="text-xs text-center text-[#778398]">
              New to NEXORA?{' '}
              <Link
                to="/portal/register"
                className="font-semibold text-[#5367E8] hover:underline"
              >
                Create Customer Account
              </Link>
            </p>
            <p className="text-xs text-center text-[#778398]">
              Looking for Admin, Sales, or Marketing?{' '}
              <Link to="/login" className="font-semibold text-[#5367E8] hover:underline">
                All Dashboard Logins →
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
