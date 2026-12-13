import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  KeyRound,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import PasswordInput from '../../components/common/PasswordInput';
import nexoraLogo from '../../assets/nexora-logo.png';

export default function RegisterPage() {
  const { registerStaff, verifyStaffRegistrationOtp, sendStaffOtp, loading } =
    useAuth();
  const { addToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'sales_executive',
    jobTitle: '',
    department: '',
    phone: '',
    password: '',
  });
  const [step, setStep] = useState('form'); // 'form' | 'otp' | 'pending_approval'
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    const res = await registerStaff(form);
    if (res.ok) {
      addToast({
        title: 'Verification OTP Sent',
        message: `Check ${form.email} for your 6-digit registration code.`,
        type: 'success',
      });
      setInfo(res.message);
      setStep('otp');
    } else {
      setError(res.message);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    const res = await verifyStaffRegistrationOtp({
      email: form.email,
      otp: otp.trim(),
    });
    if (res.ok) {
      addToast({
        title: 'Email Verified',
        message: 'Awaiting Admin approval to unlock login access.',
        type: 'success',
      });
      setInfo(res.message);
      setStep('pending_approval');
    } else {
      setError(res.message);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    const res = await sendStaffOtp({ email: form.email, purpose: 'register' });
    if (res.ok) {
      addToast({
        title: 'OTP Resent',
        message: `A fresh verification code was sent to ${form.email}.`,
        type: 'success',
      });
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg bg-white border border-[#E6EAF0] rounded-2xl shadow-sm p-7 sm:p-8"
      >
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#778398] hover:text-[#202B3C] mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Staff Login
        </Link>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] p-1">
            <img
              src={nexoraLogo}
              alt="NEXORA CRM"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#202B3C] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#5367E8]" />
              Staff Account Registration
            </h1>
            <p className="text-xs text-[#778398]">
              Requires Email OTP verification &amp; Administrator login approval.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}
        {info && step !== 'pending_approval' && (
          <div className="mb-4 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-800">
            {info}
          </div>
        )}

        {step === 'form' && (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Alex Morgan"
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                  Work Email *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@company.com"
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                  Requested Role *
                </label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
                >
                  <option value="sales_executive">Sales Executive</option>
                  <option value="marketing_manager">Marketing Manager</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                  Phone
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 (415) 555-0188"
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                  Job Title
                </label>
                <input
                  type="text"
                  value={form.jobTitle}
                  onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
                  placeholder="Account Executive"
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="Enterprise Sales"
                  className="w-full px-3 py-2 text-xs bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1">
                Password (min 6 characters) *
              </label>
              <PasswordInput
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                minLength={6}
                placeholder="Create a secure password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? 'Sending Verification OTP...' : 'Register & Send Email OTP'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#F5F7FB] border border-[#E6EAF0] text-xs text-[#202B3C] flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#5367E8] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Verify your email address</p>
                <p className="text-[#778398] mt-0.5">
                  Enter the 6-digit OTP sent to <strong>{form.email}</strong>.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202B3C] mb-1.5">
                6-Digit Email OTP *
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#778398] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full pl-10 pr-4 py-2.5 text-sm font-mono tracking-[0.25em] bg-[#F5F7FB] border border-[#E6EAF0] rounded-xl focus:outline-none focus:bg-white focus:border-[#5367E8]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full py-2.5 px-4 rounded-xl bg-[#5367E8] hover:bg-[#4255D6] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Verifying OTP...' : 'Verify Email OTP'}</span>
            </button>

            <button
              type="button"
              onClick={handleResendOtp}
              disabled={loading}
              className="w-full py-2 text-xs font-semibold text-[#5367E8] hover:underline cursor-pointer"
            >
              Resend Verification Code
            </button>
          </form>
        )}

        {step === 'pending_approval' && (
          <div className="space-y-4 text-center py-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#202B3C]">
                Email Verified — Awaiting Admin Approval
              </h2>
              <p className="text-xs text-[#778398] mt-1.5 leading-relaxed">
                An email notification was sent to Administrators to review{' '}
                <strong>{form.email}</strong>. Once approved, you will receive an
                email confirmation and can sign in immediately.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
              <Clock className="w-3.5 h-3.5" />
              Approval Status: Pending Administrator Review
            </div>
            <div className="pt-2">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#202B3C] text-white text-xs font-semibold hover:bg-slate-800"
              >
                Go to Sign In
              </Link>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
